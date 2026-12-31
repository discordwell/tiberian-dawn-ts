/*
**	Command & Conquer(tm)
**	Copyright 2025 Electronic Arts Inc.
**
**	This program is free software: you can redistribute it and/or modify
**	it under the terms of the GNU General Public License as published by
**	the Free Software Foundation, either version 3 of the License, or
**	(at your option) any later version.
**
**	This program is distributed in the hope that it will be useful,
**	but WITHOUT ANY WARRANTY; without even the implied warranty of
**	MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
**	GNU General Public License for more details.
**
**	You should have received a copy of the GNU General Public License
**	along with this program.  If not, see <http://www.gnu.org/licenses/>.
*/

// Translated to TypeScript and changed: FINDPATH.CPP. Its methods of FootClass are functions here, with the object as first parameter.

// The path algorithm works by following a LOS path to the target. If it
// collides with an impassable spot, it uses an Edge following routine to
// get around it. The edge follower moves along the edge in a clockwise or
// counter clockwise fashion until finding the destination spot. The
// destination is determined by Find_Path. It is the first passable that
// can be reached (so it will handle the doughnut case, where there is
// a passable in the center of an unreachable area).

import {
  Adjacent_Cell, Cell_X, Cell_Y, Coord_Cell, Dir_Facing, Direction_Cell, FACING_NE, FACING_NONE, FACING_S, FACING_SE, G, GAME_NORMAL,
  MAP_CELL_TOTAL, MOVE_MOVING_BLOCK, MOVE_OK, Map, type CELL, type FacingType, type FootClass, type MoveType, type Ref,
} from './all.ts'

/*
**	When an edge search is started, it can be performed CLOCKwise or
**	COUNTERCLOCKwise direction.
*/
const CLOCK = 1 // Clockwise.
const COUNTERCLOCK = -1 // Counterclockwise.

/** The marker to signify the end of the path list. */
const END = FACING_NONE

/** The place of a command that `Optimize_Moves` has eliminated. */
const EMPTY = -2

/** Maximum lookahead cells. The lists have room for two more. */
const MAX_MLIST_SIZE = 300
const THREAT_THRESHOLD = 5

/** PathType of DEFINES.H. Command and Overlap belong to whoever asks for the path. */
export class PathType {
  Start = 0
  Cost = 0
  Length = 0
  Command: Int32Array | null = null
  Overlap: Uint32Array | null = null
  LastOverlap = 0
  LastFixup = 0
}

/** The facing from one cell to another. */
const CELL_FACING = (a: CELL, b: CELL): FacingType => Dir_Facing(Direction_Cell(a, b))

export const Opposite = (face: FacingType): FacingType => face ^ 4

export const Next_Direction = (facing: FacingType, dir: number): FacingType => (facing + dir) & 0x07

// Nothing below keeps a value for later: each call of `Find_Path` starts it anew.

const MainOverlap = new Uint32Array(MAP_CELL_TOTAL / 32) // overlap list for the main path
const LeftOverlap = new Uint32Array(MAP_CELL_TOTAL / 32) // overlap list for the left path
const RightOverlap = new Uint32Array(MAP_CELL_TOTAL / 32) // overlap list for the right path

let DestLocation: CELL = 0

/**
 * On which side of a line a point lies.
 *
 * Assuming (x1,z1) is north, (x2,z2) is south: 0 is on the line, above 0 is east of it, below 0 is west of it.
 */
export function Point_Relative_To_Line(x: number, z: number, x1: number, z1: number, x2: number, z2: number): number {
  return ((x - x2) * (z1 - z2) - (z - z2) * (x1 - x2)) | 0
}

/**
 * Unravels a loop in the movement path.
 *
 * While in the midst of the Follow Edge logic, it is possible (due to the
 * fact that we support diagonal movement) to begin looping around a
 * column of some type.  The Unravel loop function will scan backward
 * through the list and fixup the path to try to prevent the loop.
 *
 * `cell` is the cell we tried to enter that generated the double overlap condition, and `dir` the direction we tried to
 * enter it from. (sx, sy) and (dx, dy) are the ends of this path segment. Returns false when the loop can not be unravelled.
 */
export function Unravel_Loop(
  foot: FootClass, path: PathType, cell: Ref<CELL>, dir: Ref<FacingType>, sx: number, sy: number, dx: number, dy: number, threshhold: MoveType,
): boolean {
  /*
  ** Walk back to the actual cell before we advanced our position
  */
  let curr_dir = dir.Value
  let curr_pos = Adjacent_Cell(cell.Value, Opposite(curr_dir))
  let idx = path.Length // start at the last position
  const Command = path.Command!
  let list = idx - 1 // point to the last command
  let last_was_line = false

  /*
  ** loop backward through the list searching for a point that is
  ** on the line.  If the point was a diagonal move then adjust
  ** it.
  */
  while (idx) {
    const checkx = Cell_X(curr_pos)
    const checky = Cell_Y(curr_pos)

    if (!Point_Relative_To_Line(checkx, checky, sx, sy, dx, dy) || last_was_line) {
      /*
      ** We have now found a point on the line.  Now we must check to see
      ** if we left the line on a diagonal.  If we did then we need to fix
      ** it up.
      */
      if (curr_dir & 1 && curr_pos !== path.LastFixup) {
        cell.Value = curr_pos
        // With idx 1 the C++ reads the byte in front of its list, and the direction decides where the search goes on. In the original
        // program that byte is the upper end of an argument, always 0, for moves_left. For moves_right it is one that nobody sets: 0 here too.
        dir.Value = Command[list - 1] ?? 0
        path.Length = idx
        path.LastFixup = curr_pos
        return true
      }

      last_was_line = !last_was_line
    }

    /*
    ** Since this cell will not be in the list, then pull out its cost
    */
    path.Cost -= Passable_Cell(foot, curr_pos, Command[list]!, -1, threshhold)

    /*
    ** Remove this cells flag from the overlap list for the path
    */
    path.Overlap![curr_pos >> 5]! &= ~(1 << ((curr_pos & 31) - 1))

    /*
    ** Adjust to the next list position and direction.
    */
    curr_dir = Command[list--]!
    curr_pos = Adjacent_Cell(curr_pos, Opposite(curr_dir))
    idx--
  }

  /*
  ** If we can't modify the list to eliminate the problem, then we have
  ** a larger problem in that we have deleted all of the cells in the
  ** list.
  */
  return false
}

/**
 * Registers a cell on our path and check for backtrack.
 *
 * This function adds a new cell to our path.  If the cell has already
 * been recorded as part of our path, then this function moves back down
 * the list truncating it at the point we registered that cell.  This
 * function will eliminate all backtracking from the list.
 *
 * Returns false when the path runs in a loop.
 */
export function Register_Cell(foot: FootClass, path: PathType, cell: CELL, dir: FacingType, cost: number, threshhold: MoveType): boolean {
  const Command = path.Command!
  const Overlap = path.Overlap!
  const pos = cell >> 5
  const bit = (cell & 31) - 1 // -1 is the highest bit: the processor takes 5 bits of it, and so does JavaScript

  /*
  ** See if this point has already been registered as on the list.  If so
  ** we need to truncate the list back to this point and register the
  ** new direction.
  */
  if (Overlap[pos]! & (1 << bit)) {
    /*
    ** If this is not a case of immediate back tracking then handle
    ** by searching the list to see what we find.  However is this is
    ** an immediate back track, then pop of the last direction
    ** and unflag the cell we are in (not the cell we are moving to).
    ** Note: That we do not check for a zero length cell because we
    ** could not have a duplicate unless there are cells in the list.
    */
    // With an empty list the C++ would read the byte in front of it: 0, as in `Unravel_Loop`.
    if ((Command[path.Length - 1] ?? 0) === Opposite(dir)) {
      // The original leaves the cost of the cell in the path's.
      const pos = Adjacent_Cell(cell, Opposite(dir))
      Overlap[pos >> 5]! &= ~(1 << ((pos & 31) - 1))
      path.Length--
    } else {
      /*
      ** If this overlap is in the same place as we had our last overlap
      ** then we are in a loop condition.  We need to signify that we
      ** cannot register this cell.
      */
      if (path.LastOverlap === cell) {
        return false
      } else {
        path.LastOverlap = cell
      }

      let pos = path.Start
      let newlen = 0
      let idx = 0

      /*
      ** Note that the cell has to be in this list, so theres no sense
      ** in checking whether we found it (famous last words).
      **
      ** PWG 8/16/95 - However there is no sense searching the list if
      **               the cell we have overlapped on is the cell we
      **               started in.
      */
      if (pos !== cell) {
        while (idx < path.Length) {
          pos = Adjacent_Cell(pos, Command[idx]!)
          if (pos === cell) {
            idx++
            break
          }
          idx++
        }
        newlen = idx
      }

      /*
      ** Now we are pointing at the next command in the list.  From here on
      ** out we need to unmark the fact that we have entered these cells and
      ** adjust the cost of our path to reflect that we have not entered
      ** then.
      */
      while (idx < path.Length) {
        pos = Adjacent_Cell(pos, Command[idx]!)
        path.Cost -= Passable_Cell(foot, pos, Command[idx]!, -1, threshhold)
        Overlap[pos >> 5]! &= ~(1 << ((pos & 31) - 1))
        idx++
      }
      path.Length = newlen
    }
  } else {
    /*
    ** Now we need to register the new direction, updating the cell structure
    ** and the cost.
    */
    const cpos = path.Length++
    Command[cpos] = dir // save of the direction we moved
    path.Cost += cost // figure new cost for cell
    Overlap[pos]! |= 1 << bit // mark the we have entered point
  }
  return true
}

/** The main path control. Every call of `Find_Path` returns this same one, as in the C++. */
const path = new PathType()

const pleft = new PathType() // Path control structures.
const pright = new PathType()
const moves_left = new Int32Array(MAX_MLIST_SIZE + 2) // Counterclockwise move list.
const moves_right = new Int32Array(MAX_MLIST_SIZE + 2) // Clockwise move list.

/** What the C++ does with `Mem_Copy` in front of `Follow_Edge`: `side` becomes a copy of the main path with its own lists. */
function Copy_Path(side: PathType, Command: Int32Array, Overlap: Uint32Array): void {
  Object.assign(side, path)
  side.Command = Command
  side.Overlap = Overlap
  Command.set(path.Command!.subarray(0, path.Length))
  Overlap.set(path.Overlap!)
}

/**
 * Finds a path from where the object is to the cell `dest`.
 *
 * It writes at most `maxlen` commands to `final_moves`, END included, and passes cells up to the difficulty `threshhold`.
 */
export function Find_Path(foot: FootClass, dest: CELL, final_moves: Int32Array | null, maxlen: number, threshhold: MoveType): PathType | null {
  const source = Coord_Cell(foot.Coord) // Source expressed as cell
  let next: CELL // Next cell to enter
  let startcell: CELL // Cell we started in
  let direction: FacingType // Working direction of look ahead.
  let newdir: FacingType // Tentative facing value.

  let left = false // Was leftward path legal?
  let right = false // Was rightward path legal?

  let unit_threat: number // Calculated unit threat rating
  let threat: number
  let threat_stage = 0 // The C++ sets it only for a team that goes round threats, and reads it only then.

  /*
  ** If we have been provided an illegal place to store our final moves
  ** then forget it.
  */
  if (!final_moves) return null

  if (foot.Team && foot.Team.Class.IsRoundAbout) {
    unit_threat = foot.Team.Risk
    threat_stage = 0
    threat = 0
  } else {
    unit_threat = threat = -1
  }

  DestLocation = dest

  /*
  ** Initialize the path structure so that we can keep track of the
  ** path.
  */
  path.Start = source
  path.Cost = 0
  path.Length = 0
  path.Command = final_moves
  path.Command[0] = END
  path.Overlap = MainOverlap
  path.LastOverlap = -1
  path.LastFixup = -1

  /*
  ** Clear the over lap list and then make sure that our starting position is marked
  ** on the overlap list.  (Otherwise the harvesters will drive in circles... )
  */
  path.Overlap.fill(0)
  path.Overlap[source >> 5]! |= 1 << ((source & 31) - 1)

  startcell = source

  /*
  **	Account for trailing end of list command, so reduce the maximum
  **	allowed legal commands to reflect this.
  */
  maxlen--

  /*
  **	As long as there is room to put commands in the movement command list,
  ** then put commands in it.  We build the path using the following
  ** methodology.
  **
  ** 1. Scan through the desired straight line path until we either hit an
  **    impassable or have created a valid path.
  **
  ** 2. If we have hit an impassable, walk through the impassable to make
  **    sure that there is a passable on the other side.  If there is not
  **    and we can not change the impassable, then this list is dead.
  **
  ** 3. Walk around the impassable on both the left and right edges and
  **    take the shorter of the two paths.
  **
  ** 4. Taking the new location as our start location start again with
  **    step #1.
  */
  let turns = 0
  top_of_list: while (path.Length < maxlen) {
    // The search can go round in circles, and the original never comes back then. One that ends has at most 64 turns (in 8 million maps
    // made by chance). This one has found no way.
    if (++turns > 250) {
      path.Length = 0
      path.Cost = 0
      break
    }

    /*
    **	Have we reached the destination already?  If so abort any further
    **	command building.
    */
    if (startcell === dest) {
      break
    }

    /*
    **	Find the absolute correct direction to reach the next straight
    ** line cell and what cell it is.
    */
    direction = CELL_FACING(startcell, dest)
    next = Adjacent_Cell(startcell, direction)

    /*
    **	If we can move here, then make this our next move.
    */
    const cost = Passable_Cell(foot, next, direction, threat, threshhold)
    if (cost) {
      Register_Cell(foot, path, next, direction, cost, threshhold)
    } else {
      /*
      **	If the impassable location is actually the destination,
      **	then stop here and consider this "good enough".
      */
      if (next === dest) break

      /*
      **	We could not move to the next cell, so follow through the
      **	impassable until we find a passable spot that can be reached.
      ** Once we find a passable, figure out the shortest path to it.
      ** Since we have variable passable conditions this is not as
      ** simple as it used to be.  The limiter loop below allows us to
      ** step through ten doughnuts before we give up.
      */
      for (let limiter = 0; limiter < 5; limiter++) {
        /*
        **	Get the next passable position by zipping through the
        ** impassable positions until a passable position is found
        **	or the destination is reached.
        */
        for (;;) {
          /*
          **	Move one step closer toward destination.
          */
          newdir = CELL_FACING(next, dest)
          next = Adjacent_Cell(next, newdir)

          /*
          ** If the cell is passable then we have been completely
          ** successful.  If the cell is not passable then continue.
          */
          if (Passable_Cell(foot, next, FACING_NONE, threat, threshhold) || next === dest) {
            break
          }

          // Here the C++ asks once more whether this is the destination, and would raise the tolerance of threats. That can no longer be.
        }

        /*
        **	Try to find a path to the passable position by following
        **	the edge of the blocking object in both CLOCKwise and
        **	COUNTERCLOCKwise fashions.
        */
        Copy_Path(pleft, moves_left, LeftOverlap)
        left = Follow_Edge(foot, startcell, next, pleft, COUNTERCLOCK, direction, threat, threat_stage, moves_left.length, threshhold)

        Copy_Path(pright, moves_right, RightOverlap)
        right = Follow_Edge(foot, startcell, next, pright, CLOCK, direction, threat, threat_stage, moves_right.length, threshhold)

        /*
        **	If we could find a path, break from this loop. Otherwise this
        **	means that we have found a "hole" of passable terrain that
        **	cannot be reached by normal means. Scan forward looking for
        **	the other side of the "doughnut".
        */
        if (left || right) break

        /*
        **	If no path can be found to the intermediate cell, then
        **	presume we have found a doughnut of some sort. Scan
        **	forward until the next impassable is found and then
        **	process this loop again.
        */
        do {
          /*
          **	If we reached destination while in this loop, we
          **	know that either the destination is impassible (if
          **	we are ignoring) or that we need to up our threat
          ** tolerance and try again.
          */
          if (next === dest) {
            if (threat !== -1) {
              threat = Next_Threat(threat_stage++, threat, unit_threat)
              continue top_of_list
            }
            break top_of_list
          }

          newdir = CELL_FACING(next, dest)
          next = Adjacent_Cell(next, newdir)
        } while (Passable_Cell(foot, next, newdir, threat, threshhold))
      }

      if (!left && !right) break

      /*
      **	We found a path around the impassable locations, so figure out
      **	which one was the smallest and copy those moves into the
      **	path.Command array.
      */
      let which = pleft // Which path to actually use.
      if (right) {
        which = pright
        if (left) {
          if (pleft.Length < pright.Length) {
            which = pleft
          } else {
            which = pright
          }
        }
      }

      /*
      **	Record as much as possible of the shorter of the two
      **	paths. The trailing EOL command is not copied because
      **	this may not be the end of the find path logic.
      */
      const len = Math.min(which.Length, maxlen) // Length of detour command list.
      if (len > 0) {
        path.Overlap.set(which.Overlap!)
        path.Command.set(which.Command!.subarray(0, len))
        path.Length = len
        path.Cost = which.Cost
        path.LastOverlap = -1
        path.LastFixup = -1
      } else {
        break
      }
    }
    startcell = next
  }

  /*
  **	Poke in the stop command.
  */
  if (path.Length < maxlen) {
    path.Command[path.Length++] = END
  }

  /*
  **	Optimize the move list but only necessary if
  **	diagonal moves are allowed.
  */
  Optimize_Moves(foot, path, threshhold)

  return path
}

/** Ups the tolerance of threats after the search failed in `stage`. */
function Next_Threat(stage: number, threat: number, unit_threat: number): number {
  switch (stage) {
    case 0:
      return unit_threat >> 1

    case 1:
      return (threat + unit_threat) | 0

    case 2:
      return -1
  }
  return threat
}

/**
 * Follow an edge to get around an impassable spot.
 *
 * `start` is the cell to head from, `target` the cell to head to, `search` the direction of search (1=clock, -1=counterclock)
 * and `olddir` the facing impassible direction from start. Returns whether a path could be found to the desired cell.
 */
export function Follow_Edge(
  foot: FootClass, start: CELL, target: CELL, path: PathType | null, search: number, olddir: FacingType, threat: number, _threat_stage: number, max_cells: number, threshhold: MoveType,
): boolean {
  let newdir: FacingType // Direction of facing before surrounding cell check.
  let oldcell: CELL // Current cell.
  let newcell: CELL // Tentative new cell.
  let cost = 0 // Working cost value.
  let online = true
  let oldval = 0
  let cellcount = 0
  let forceout = false
  let firstdir: FacingType = -1
  let firstcell: CELL = -1
  const startx = Cell_X(start)
  const starty = Cell_Y(start)
  const targetx = Cell_X(target)
  const targety = Cell_Y(target)

  if (!path) return false
  const Command = path.Command!
  path.LastOverlap = -1
  path.LastFixup = -1

  newdir = Next_Direction(olddir, search)
  oldcell = start
  newcell = Adjacent_Cell(oldcell, newdir)

  /*
  **	Continue until we find our target, find our original starting spot,
  **	or run out of moves.
  */
  while (path.Length < max_cells) {
    /*
    **	Look in all the adjacent cells to determine a passable one that
    **	most closely matches the desired direction (working in the specified
    **	direction).
    */
    newdir = olddir
    for (;;) {
      let forcefail = false // Is failure forced?

      /*
      **	Rotate 45/90 degrees in desired direction.
      */
      newdir = Next_Direction(newdir, search)

      /*
      **	If facing a diagonal we must check the next 90 degree location
      **	to make sure that we don't walk right by the destination. This
      **	will happen if the destination it is at the corner edge of an
      **	impassable that we are moving around.
      */
      if (newdir & FACING_NE) {
        let checkcell = Adjacent_Cell(oldcell, Next_Direction(newdir, search)) // Non-diagonal check cell.

        if (checkcell === target) {
          /*
          **	This only works if in fact, it is possible to move to the
          **	cell from the current location.
          */
          cost = Passable_Cell(foot, checkcell, Next_Direction(newdir, search), threat, threshhold)
          if (cost) {
            /*
            **	YES! The destination is at the corner of an impassable, so
            **	set the direction to point directly at it and then the
            **	scanning will terminate later.
            */
            newdir = Next_Direction(newdir, search)
            newcell = Adjacent_Cell(oldcell, newdir)
            break
          }
        }

        /*
        **	Perform special diagonal check. If the edge follower would cross the
        **	diagonal or fall on the diagonal line from the source, then consider
        **	that cell impassible. Otherwise, the find path algorithm will fail
        **	when there are two impassible locations located on a diagonal
        **	that is lined up between the source and destination location.
        **
        ** P.S. It might help if you check the right cell rather than using
        **      the value that just happened to be in checkcell.
        */
        checkcell = Adjacent_Cell(oldcell, newdir)

        const checkx = Cell_X(checkcell)
        const checky = Cell_Y(checkcell)
        const checkval = Point_Relative_To_Line(checkx, checky, startx, starty, targetx, targety)
        if (checkval && !online) {
          forcefail = (checkval ^ oldval) < 0
        } else {
          forcefail = false
        }
        /*
        ** The only exception to the above is when we are directly backtracking
        ** because we could be trying to escape from a culdesack!
        */
        if (forcefail && path.Length > 0 && (newdir ^ 4) === Command[path.Length - 1]) {
          forcefail = false
        }
      }

      /*
      **	If we have just checked the same heading we started with,
      **	we are surrounded by impassable characters and we exit.
      */
      if (newdir === olddir) {
        return false
      }

      /*
      **	Get the new cell.
      */
      newcell = Adjacent_Cell(oldcell, newdir)

      /*
      **	If we found a passable position, this is where we should move.
      */
      if (!forcefail && (cost = Passable_Cell(foot, newcell, newdir, threat, threshhold)) !== 0) {
        break
      } else {
        if (newcell === target) {
          forceout = true
          break
        }
      }
    }

    /*
    **	Record the direction.
    */
    if (!forceout) {
      /*
      ** Mark the cell because this is where we need to be.  If register
      ** cell fails then the list has been shortened and we need to adjust
      ** the new direction.
      */
      if (!Register_Cell(foot, path, newcell, newdir, cost, threshhold)) {
        /*
        ** The only reason we could not register a cell is that we are in
        ** a looping situation.  So we need to try and unravel the loop if
        ** we can.
        */
        const cell = { Value: newcell }
        const dir = { Value: newdir }
        if (!Unravel_Loop(foot, path, cell, dir, startx, starty, targetx, targety, threshhold)) {
          return false
        }
        newcell = cell.Value
        /*
        ** Since we need to eliminate a diagonal we must pretend the upon
        ** attaining this square, we were moving turned farther in the
        ** search direction then we really were.
        */
        newdir = Next_Direction(dir.Value, search * 2)
      }
      /*
      ** Find out which side of the line this cell is on.  If it is on
      ** a side, then store off that side.
      */
      const newx = Cell_X(newcell)
      const newy = Cell_Y(newcell)
      const val = Point_Relative_To_Line(newx, newy, startx, starty, targetx, targety)
      if (val) {
        oldval = val
        online = false
      } else {
        online = true
      }
      cellcount++
      if (cellcount === 100) {
        return false
      }
    }

    /*
    **	If we have found the target spot, we are done.
    */
    if (newcell === target) {
      Command[path.Length] = END
      return true
    }

    /*
    **	If we make a full circle back to our original spot, get out.
    */
    if (newcell === firstcell && newdir === firstdir) {
      return false
    }

    if (firstcell === -1) {
      firstcell = newcell
      firstdir = newdir
    }

    /*
    **	Because we moved, our facing is now incorrect. We want to face toward
    **	the impassable edge we are following (well, not actually toward, but
    **	a little past so that we can turn corners). We have to turn 45/90 degrees
    **	more than expected in anticipation of the pending 45/90 degree turn at
    **	the start of this loop.
    */
    olddir = Next_Direction(newdir, -search * 3)
    oldcell = newcell
  }

  /*
  **	The maximum search path is exhausted... abort with a failure.
  */
  return false
}

/*
**	Facing command pair adjustment table. Compare the facing difference between
**	the two commands. 0 means no optimization is possible. 3 means backtracking
**	so eliminate both commands. Any other value adjusts the first command facing.
*/
const _trans = [0, 0, 1, 2, 3, -2, -1, 0] // Smoothing.

/**
 * Optimizes the move list, and returns its new length with the END in it.
 *
 * EMPTY moves are used to hold the place of eliminated commands. Also, NEVER call this routine with a list that contains
 * illegal commands.
 */
export function Optimize_Moves(foot: FootClass, path: PathType | null, threshhold: MoveType): number {
  let cmd1: number // Floating first command pointer.
  let cmd2: number // Floating second command pointer.
  let newcmd: number // Calculated new optimized command.
  let newdir: FacingType // Tentative new direction for smoothing.
  let cell: CELL // Working cell (as it moves along path).

  /*
  **	Abort if there is any illegal parameter.
  */
  if (!path || !path.Command) return 0
  const Command = path.Command

  /*
  **	Optimization loop -- start scanning with the
  **	first pair of commands (if there are at least two
  **	in the command list).
  */
  Command[path.Length] = END // Force end of list.

  cell = path.Start
  if (path.Length > 1) {
    cmd2 = 1
    while (Command[cmd2] !== END) {
      /*
      **	Set the cmd1 pointer to point to the valid command closest, but
      **	previous to cmd2. Be sure not to go previous to the head of the
      **	command list.
      */
      cmd1 = cmd2 - 1
      while (Command[cmd1] === EMPTY && cmd1 !== 0) {
        cmd1--
      }

      /*
      **	If there isn't any valid previous command, then bump the
      **	cmd pointers to the next command pair and continue...
      */
      if (Command[cmd1] === EMPTY) {
        cmd2++
        continue
      }

      /*
      **	Fetch precalculated command change value. 0 means leave
      **	command set alone, 3 means backtrack and eliminate two
      **	commands. Any other value is new direction and eliminate
      **	one command.
      */
      newcmd = _trans[(Command[cmd2]! - Command[cmd1]!) & 0x07]!

      /*
      **	Check for backtracking. If this occurs, then eliminate the
      **	two commands. This is the easiest optimization.
      */
      if (newcmd === FACING_SE) {
        // The original does not take `cell` back here.
        Command[cmd1] = EMPTY
        Command[cmd2++] = EMPTY
        continue
      }

      /*
      **	If an optimization code was found the process it. The command is a facing
      **	offset to more directly travel toward the immediate destination cell.
      */
      if (newcmd) {
        /*
        **	Optimizations differ when dealing with diagonals. Especially when dealing
        **	with diagonals of 90 degrees. In such a case, 90 degree optimizations can
        **	only be optimized if the intervening cell is passable. The distance travelled
        **	is the same, but the path is less circuitous.
        */
        if (Command[cmd1]! & FACING_NE) {
          /*
          **	Diagonal optimizations are always only 45
          **	degree adjustments.
          */
          newdir = Next_Direction(Command[cmd1]!, newcmd < 0 ? -1 : 1)

          /*
          **	Diagonal 90 degree changes can be smoothed, although
          **	the path isn't any shorter.
          */
          if (Math.abs(newcmd) === 1) {
            if (Passable_Cell(foot, Adjacent_Cell(cell, newdir), newdir, -1, threshhold)) {
              Command[cmd2] = newdir
              Command[cmd1] = newdir
            }
            // BOB 16.12.92
            cell = Adjacent_Cell(cell, Command[cmd1]!)
            cmd2++
            continue
          }
        } else {
          newdir = Next_Direction(Command[cmd1]!, newcmd)
        }

        /*
        **	Allow shortening turn only on right angle moves that are based on
        **	90 degrees. Always allow 135 degree optimizations.
        */
        Command[cmd2] = newdir
        Command[cmd1] = EMPTY

        /*
        **	Backup what it thinks is the current cell.
        */
        while (Command[cmd1] === EMPTY && cmd1 !== 0) {
          cmd1--
        }
        if (Command[cmd1] !== EMPTY) {
          cell = Adjacent_Cell(cell, Next_Direction(Command[cmd1]!, FACING_S))
        } else {
          cell = path.Start
        }
        continue
      }

      /*
      **	Since we could not make an optimization, we move our
      **	head pointer forward.
      */
      cell = Adjacent_Cell(cell, Command[cmd1]!)
      cmd2++
    }
  }

  /*
  **	Pack the command list to remove any EMPTY command entries.
  */
  cmd1 = 0
  cmd2 = 0
  cell = path.Start
  path.Cost = 0
  path.Length = 0
  while (Command[cmd2] !== END) {
    if (Command[cmd2] !== EMPTY) {
      cell = Adjacent_Cell(cell, Command[cmd2]!)
      path.Cost += Passable_Cell(foot, cell, Command[cmd2]!, -1, threshhold)
      path.Length++
      Command[cmd1++] = Command[cmd2]!
    }
    cmd2++
  }
  path.Length++
  Command[cmd1] = END
  return path.Length
}

/**
 * A cell that the object can enter behind `dst` as seen from `src`, `start` or more and less than `max` cells away from it,
 * or -1.
 */
export function Safety_Point(foot: FootClass, src: CELL, dst: CELL, start: number, max: number): CELL {
  const dir = Next_Direction(CELL_FACING(src, dst) ^ 4, -1)

  /*
  ** Loop through the different acceptable distances.
  */
  for (let dist = start; dist < max; dist++) {
    /*
    ** Move to the starting location.
    */
    let next = dst

    for (let lp = 0; lp < dist; lp++) {
      next = Adjacent_Cell(next, dir)
    }

    if (dir & 1) {
      /*
      ** If our direction is diagonal than we need to check
      ** only one side which is as long as both of the old sides
      ** together.
      */
      for (let lp = 0; lp < dist << 1; lp++) {
        next = Adjacent_Cell(next, Next_Direction(dir, 3))
        if (foot.Can_Enter_Cell(next) === MOVE_OK) {
          return next
        }
      }
    } else {
      /*
      ** If our direction is not diagonal than we need to check two
      ** sides so that we are checking a corner like location.
      */
      for (let lp = 0; lp < dist; lp++) {
        next = Adjacent_Cell(next, Next_Direction(dir, 2))
        if (foot.Can_Enter_Cell(next) === MOVE_OK) {
          return next
        }
      }

      for (let lp = 0; lp < dist; lp++) {
        next = Adjacent_Cell(next, Next_Direction(dir, 4))
        if (foot.Can_Enter_Cell(next) === MOVE_OK) {
          return next
        }
      }
    }
  }
  return -1
}

/** By MoveType: what it costs to enter such a cell. */
const _value = [
  1, // MOVE_OK
  1, // MOVE_CLOAK
  3, // MOVE_MOVING_BLOCK
  8, // MOVE_DESTROYABLE
  10, // MOVE_TEMP
  0, // MOVE_NO
]

/** What it costs to enter the cell, or 0 when the object cannot, or when more than `threat` waits there. -1 looks at no threat. */
export function Passable_Cell(foot: FootClass, cell: CELL, face: FacingType, threat: number, threshhold: MoveType): number {
  const move = foot.Can_Enter_Cell(cell, face)

  if (move < MOVE_MOVING_BLOCK && foot.Distance_Cell(cell) > 1) threshhold = MOVE_MOVING_BLOCK

  if (move > threshhold) return 0

  if (G.GameToPlay === GAME_NORMAL) {
    if (threat !== -1) {
      if (Map.Cell_Distance(cell, DestLocation) > THREAT_THRESHOLD) {
        if (Map.Cell_Threat(cell, foot.Owner()) > threat) return 0
      }
    }
  }

  return _value[move]!
}

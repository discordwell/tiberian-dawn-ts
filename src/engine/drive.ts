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

// Translated to TypeScript and changed: DRIVE.CPP and its header.

import {
  Adjacent_Cell, Adjacent_Coord, As_Building, As_Cell, As_Target_Cell, As_Techno, Bound, CONQUER_PATH_MAX, Cardinal_To_Fixed, Cell_Coord, Cell_X, Cell_Y,
  Coord_Cell, Coord_X, Coord_Y, DIR_E, DIR_N, DIR_NE, DIR_NW, DIR_S, DIR_SE, DIR_SW, DIR_SW_X1, DIR_SW_X2, DIR_W, Dir_Facing, FACING_COUNT, FACING_N,
  FACING_NE, FACING_NONE, Facing_Dir, Fixed_To_Cardinal, FootClass, FootClass_PATH_RETRY, G, Ground, HOUSE_NONE, Is_Target_Infantry, Is_Target_Unit,
  Lepton_To_Cell, MAP_CELL_W, MARK_CHANGE, MARK_DOWN, MARK_UP, MISSION_ATTACK, MISSION_GUARD, MISSION_GUARD_AREA, MISSION_MOVE, MOVE_CLOAK,
  MOVE_DESTROYABLE, MOVE_MOVING_BLOCK, MOVE_NO, MOVE_OK, MOVE_TEMP, Map, OVERLAY_NONE, OVERLAY_SQUISH, Optimize_Moves, OverlayClass, OverlayTypeClass,
  PIXEL_LEPTON_W, RADIO_DOCKING, RADIO_HELLO, RADIO_OVER_OUT, RADIO_ROGER, RTTI_UNIT, SPEED_FLOAT, SPEED_HOVER, SPEED_TRACK, SPEED_WHEEL, STRUCT_REPAIR,
  Sound_Effect_Voctype_Coordinate_Int, Special, TARGET_NONE, Target_Legal, UNIT_GUNBOAT, UNIT_HARVESTER, UNIT_HOVER, UnitTypeClass,
  UnitTypeClass_FULL_LOAD_CREDITS, UnitTypeClass_STEP_COUNT, VOC_SCOLD, VOC_SQUISH2, WEAPON_FLAME_TONGUE, XYP_COORD, XY_Cell, XY_Coord,
  DriveClass_F_ as F_, DriveClass_F_D as F_D, DriveClass_F_T as F_T, DriveClass_F_X as F_X, DriveClass_F_Y as F_Y,
  type CellClass, type ObjectTypeClass, type PathType, type Ref, type UnitClass,
} from './all.ts'

interface TurnTrackType {
  readonly Track: number // Which track to use.
  readonly StartTrack: number // Track when starting from stand-still.
  readonly Facing: number // Facing when track has been completed.
  readonly Flag: number // List processing flag bits.
}

type TrackType = readonly [
  Offset: number, // Offset to origin coordinate.
  Facing: number, // Facing (primary track).
]

interface RawTrackType {
  readonly Track: readonly TrackType[] // Track list.
  readonly Jump: number // Index where track jumping is allowed.
  readonly Entry: number // Entry point if jumping to this track.
  readonly Cell: number // Per cell process should occur at this index.
}

/** CellClass::Flag.Occupy.Vehicle. */
const OCCUPY_VEHICLE = 0x20

/** How vehicles move along their tracks. UnitClass is its only heir in use. */
export class DriveClass extends FootClass {
  /** The control data that gives this unit its characteristics. */
  Class: UnitTypeClass = null!
  /** The number of "loads" of Tiberium that a harvester carries. */
  Tiberium: number = 0 // 8 bits, no sign
  IsHarvesting: boolean = false
  /** A transport that could not unload and leaves the map to try again later. It may disappear at the edge. */
  IsReturning: boolean = false
  /** The turret has to face as the body does. */
  IsTurretLockedDown: boolean = false
  /** A short track goes nowhere: a wheeled vehicle turns in place on it. */
  IsOnShortTrack: boolean = false
  /** Leptons of movement that did not make a whole step yet. */
  SpeedAccum: number = 0 // 8 bits, no sign
  /** The track being followed, -1 for none. */
  TrackNumber: number = 0 // 8 bits, with a sign
  TrackIndex: number = 0 // 8 bits, with a sign

  Construct_Drive_Void(): void {
    this.Construct_Foot_Void()
    this.Class = null!
  }

  Construct_Drive(classid: number, house: number): void {
    this.Construct_Foot(house)
    this.Class = UnitTypeClass.As_Reference(classid)

    /*
    **	For two shooters, clear out the second shot flag -- it will be set the first time
    **	the object fires. For non two shooters, set the flag since it will never be cleared
    **	and the second shot flag tells the system that normal rearm times apply -- this is
    **	what is desired for non two shooters.
    */
    this.IsSecondShot = !this.Class.IsTwoShooter
    this.IsHarvesting = false
    this.IsTurretLockedDown = false
    this.IsOnShortTrack = false
    this.IsReturning = false
    this.TrackNumber = -1
    this.TrackIndex = 0
    this.SpeedAccum = 0
    this.Tiberium = 0
    this.Strength = this.Class.MaxStrength
  }

  Destruct_Drive(): void {
    this.Destruct_Foot()
  }

  /** Takes one load of Tiberium out of the vehicle and returns what it is worth, 0 if there is none left. */
  override Offload_Tiberium_Bail(): number {
    if (this.Tiberium) {
      this.Tiberium--
      if (this.House.IsHuman) {
        return Math.trunc(UnitTypeClass_FULL_LOAD_CREDITS / UnitTypeClass_STEP_COUNT)
      }
      // The brackets are the original's: each load of a computer player is worth more than the whole harvester.
      return UnitTypeClass_FULL_LOAD_CREDITS + Math.trunc(Math.trunc(UnitTypeClass_FULL_LOAD_CREDITS / 3) / UnitTypeClass_STEP_COUNT)
    }
    return 0
  }

  /** Turns the vehicle: a tracked one in place, a wheeled one in short drives if Special.IsThreePoint is on. */
  Do_Turn(dir: number): void {
    if (dir !== this.PrimaryFacing.Current()) {
      /*
      **	Special rotation track is needed for units that
      **	cannot rotate in place.
      */
      if (Special.IsThreePoint && this.TrackNumber === -1 && this.Class.Speed === SPEED_WHEEL) {
        const facediff = Bound(this.PrimaryFacing.Difference(dir) >> 5, -2, 2) // Signed difference between current and desired facing.
        if (facediff) {
          const face = Dir_Facing(this.PrimaryFacing.Current()) // Current facing (ordinal value).

          this.IsOnShortTrack = true
          this.Force_Track(face * FACING_COUNT + ((face + facediff) & 0x07), this.Coord)

          this.Path[0] = FACING_NONE
          this.Set_Speed(0xFF) // Full speed.
        }
      } else {
        this.PrimaryFacing.Set_Desired(dir)
        if (Special.IsJurassic && G.AreThingiesEnabled && this.What_Am_I() === RTTI_UNIT && this.Class.IsPieceOfEight) this.PrimaryFacing.Set_Current(dir)
      }
    }
  }

  /** Runs over infantry that is close, if a computer player's vehicle can, and else goes to within range of the target. */
  override Approach_Target(): void {
    /*
    **	Only if there is a legal target should the approach check occur.
    */
    if (!this.House.IsHuman && Target_Legal(this.TarCom) && !Target_Legal(this.NavCom)) {
      /*
      **	Special case:
      **	If this is for a unit that can crush infantry, and the target is
      **	infantry, AND the infantry is pretty darn close, then just try
      **	to drive over the infantry instead of firing on it.
      */
      const target = As_Techno(this.TarCom)
      if (
        this.Class.Primary !== WEAPON_FLAME_TONGUE && this.Class.IsCrusher && this.Distance_Target(this.TarCom) < 0x0180 && target &&
        target.Class_Of().IsCrushable
      ) {
        this.Assign_Destination(this.TarCom)
        return
      }
    }

    /*
    **	In the other cases, uses the more complex "get to just within weapon range"
    **	algorithm.
    */
    super.Approach_Target()
  }

  override Class_Of(): ObjectTypeClass {
    return this.Class
  }

  /** Crushes the infantry in the cell, or only frightens it with `threaten`. */
  Overrun_Square(cell: number, threaten: boolean = true): void {
    const cellptr = Map.Cell(cell)

    if (this.Class.IsCrusher) {
      if (threaten) {
        /*
        **	If the cell contains infantry, then they will panic when a vehicle tries
        **	drive over them. Have the infantry run away instead.
        */
        if (cellptr.Flag & 0x1F) {
          /*
          **	Scattering is controlled by the game difficulty level.
          */
          if ((Special.IsDifficult || Special.IsScatter || G.Scenario > 8) && !Special.IsEasy) {
            cellptr.Incoming(0, true)
          }
        }
      } else {
        let object = cellptr.Cell_Occupier()
        let crushed = false
        while (object) {
          if (object.Class_Of().IsCrushable && !this.House.Is_Ally_Object(object) && this.Distance_Coordinate(object.Center_Coord()) < 0x80) {
            const next = object.Next
            crushed = true

            /*
            ** Record credit for the kill(s)
            */
            Sound_Effect_Voctype_Coordinate_Int(VOC_SQUISH2, this.Coord)
            object.Record_The_Kill(this)
            object.Mark(MARK_UP)
            object.Limbo()
            object.Delete()
            OverlayClass.New(OVERLAY_SQUISH, Coord_Cell(this.Coord))

            object = next
          } else {
            object = object.Next
          }
        }
        if (crushed) this.Do_Uncloak()
      }
    }
  }

  /** Sets the target of the movement and starts for it. */
  override Assign_Destination(target: number): void {
    if (!this.IsActive) return super.Assign_Destination(target)

    /*
    **	Abort early if there is anything wrong with the parameters
    **	or the unit already is assigned the specified destination.
    */
    if (target === this.NavCom) return

    const b = As_Building(target)

    /*
    **	Transport vehicles must tell all passengers that are about to load, that they
    **	cannot proceed. This is accomplished with a radio message to this effect.
    */
    if (this.In_Radio_Contact() && this.Class.IsTransporter && this.Contact_With_Whom()!.Is_Infantry()) {
      this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_OVER_OUT)
    }

    /*
    **	If the player clicked on a friendly repair facility and the repair
    **	facility is currently not involved with some other unit (radio or unloading).
    */
    if (b && b.Class.Type === STRUCT_REPAIR) {
      if (b.In_Radio_Contact()) {
        target = TARGET_NONE
      } else {
        /*
        **	Establish radio contact protocol. If the facility responds correctly,
        **	then remain in radio contact and proceed toward the desired destination.
        */
        if (this.Transmit_Message_Radiomessagetype_Radio(RADIO_HELLO, b) === RADIO_ROGER) {
          /*
          **	Last check to make sure that the loading square is free from permanent
          **	occupation (such as a building).
          */
          const cell = Coord_Cell(b.Center_Coord()) + (MAP_CELL_W - 1)
          if (Ground[Map.Cell(cell).Land_Type()]!.Cost[this.Class.Speed]) {
            if (this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_DOCKING) === RADIO_ROGER) {
              super.Assign_Destination(target)
              this.Path[0] = FACING_NONE
              return
            }

            /*
            **	Failure to establish a docking relationship with the refinery.
            **	Bail & await further instructions.
            */
            this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_OVER_OUT)
          }
        }
      }
    }

    /*
    **	Set the unit's navigation computer.
    */
    super.Assign_Destination(target)
    this.Path[0] = FACING_NONE // Force recalculation of path.
    if (!this.IsDriving) {
      this.Start_Of_Move()
    }
  }

  /**
   * Called when the vehicle has mostly or completely entered a cell, maybe in the middle of a track.
   * `center`: it stands safely at the center, not only close to it.
   */
  override Per_Cell_Process(center: boolean): void {
    const cell = Coord_Cell(this.Coord)

    /*
    **	Check to see if it has reached its destination. If so, then clear the NavCom
    **	regardless of the remaining path list.
    */
    if (center && As_Cell(this.NavCom) === cell) {
      this.IsTurretLockedDown = false
      this.NavCom = TARGET_NONE
      this.Path[0] = FACING_NONE
    }

    this.Lay_Track()

    super.Per_Cell_Process(center)
  }

  /** Nothing calls it. TurretClass's function of the name has no `const` in the C++ and so does not even override this one. */
  Ok_To_Move(_dir: number): boolean {
    return true
  }

  /** Moves and turns the vehicle. */
  override AI(): void {
    super.AI()

    /*
    **	If the unit is following a track, then continue
    **	to do so -- mindlessly.
    */
    if (this.TrackNumber !== -1) {
      /*
      **	Perform the movement accumulation.
      */
      this.While_Moving()
      if (!this.IsActive) return
      if (this.TrackNumber === -1 && (Target_Legal(this.NavCom) || this.Path[0] !== FACING_NONE)) {
        this.Start_Of_Move()
        this.While_Moving()
        if (!this.IsActive) return
      }
    } else {
      /*
      **	For tracked units that are rotating in place, perform the rotation now.
      */
      const speed = this.Class.Speed
      if (
        (speed === SPEED_FLOAT || speed === SPEED_HOVER || speed === SPEED_TRACK || (speed === SPEED_WHEEL && !Special.IsThreePoint)) &&
        this.PrimaryFacing.Is_Rotating()
      ) {
        if (this.PrimaryFacing.Rotation_Adjust(this.Class.ROT)) {
          this.Mark(MARK_CHANGE)
        }
        if (!this.IsRotating) {
          // It can have become a building in FootClass's part of this function, and then has only the functions of FootClass.
          if (this.IsActive) this.Per_Cell_Process(true)
          else super.Per_Cell_Process(true)
          if (!this.IsActive) return
        }
      } else {
        /*
        **	The unit has no track to follow, but if there
        **	is a navigation target or a remaining path,
        **	then start on a new track.
        */
        if (this.Mission !== MISSION_GUARD || this.NavCom !== TARGET_NONE) {
          if (Target_Legal(this.NavCom) || this.Path[0] !== FACING_NONE) {
            this.Start_Of_Move()
            this.While_Moving()
            if (!this.IsActive) return
          } else {
            this.Stop_Driver()
          }
        }
      }
    }
  }

  /** Starts on a track outside the normal movement system, such as a harvester that leaves the refinery. */
  Force_Track(track: number, coord: number): void {
    this.TrackNumber = track
    this.TrackIndex = 0
    this.Start_Driver({ Value: coord })
  }

  /** How full a harvester is: 0x0000 for empty and 0x0100 for full. */
  override Tiberium_Load(): number {
    if (this.Class.Type === UNIT_HARVESTER) {
      return Cardinal_To_Fixed(UnitTypeClass_STEP_COUNT, this.Tiberium)
    }
    return 0x0000
  }

  /** Sends a hovercraft off the map, if nothing is in its way. */
  Exit_Map(): void {
    if (this.Class.Type === UNIT_HOVER && !Target_Legal(this.NavCom)) {
      /*
      **	Scan a swath of cells from current position to the edge of the map and if
      **	there is any blocking object, just wait so to try again later.
      */
      this.Mark(MARK_UP)
      for (let x = Cell_X(Coord_Cell(this.Center_Coord())) - 1; x <= Cell_X(Coord_Cell(this.Center_Coord())) + 1; x++) {
        for (let y = Cell_Y(Coord_Cell(this.Center_Coord())) + 1; y < Map.MapCellY + Map.MapCellHeight; y++) {
          if (Map.Cell(XY_Cell(x, y)).Cell_Techno()) {
            this.Mark(MARK_DOWN)
            return
          }
        }
      }
      this.Mark(MARK_DOWN)

      /*
      **	A clear path to the map edge exists. Assign it as the navigation computer
      **	destination and let the transport move.
      */
      const cell = XY_Cell(Cell_X(Coord_Cell(this.Coord)), Map.MapCellY + Map.MapCellHeight)
      this.IsReturning = true
      this.Assign_Destination(As_Target_Cell(cell))
    }
  }

  /** Reserves the cells that the track leads through, or gives them free with MARK_UP. */
  Mark_Track(headto: number, type: number): void {
    const value = type !== MARK_UP

    if (headto) {
      if (!this.IsOnShortTrack && this.TrackNumber !== -1) {
        /*
        ** If we have not passed the per cell process point we need
        ** to deal with it.
        */
        const tracknum = TrackControl[this.TrackNumber]!.Track
        if (tracknum) {
          const { Track, Cell } = RawTracks[tracknum - 1]!
          if (Cell > -1 && this.TrackIndex < Cell) {
            const [offset, facing] = Track[Cell]!
            Occupy_Vehicle(this.Smooth_Turn(offset, { Value: facing }), value)
          }
        }
      }
      Occupy_Vehicle(headto, value)
    }
  }

  /** Lets a wheeled vehicle drive a curve at the start of its path instead of a three point turn. Only with Special.IsThreePoint. */
  override Fixup_Path(path: PathType | null): void {
    const stage = [FACING_N, FACING_N, FACING_N, FACING_N, FACING_N, FACING_N] // Prefix path elements.
    // The number of path adjusts, then the adjusts.
    const _path = [
      [2, 0, 2, 0, 0, 0],
      [3, 0, 2, 2, 0, 0],
      [4, 0, 2, 2, 0, 0],
      [4, 0, 2, 2, 1, 0],
    ]
    const _dpath = [
      [0, 0, 0, 0, 0, 0],
      [3, 0, 2, 2, 0, 0],
      [4, 0, 2, 2, 1, 0],
      [5, 0, 2, 2, 1, 0],
    ]

    /*
    **	Verify that the unit is valid and there is a path problem to resolve.
    */
    if (!path || path.Command![0] === FACING_NONE) {
      return
    }

    /*
    **	Only wheeled vehicles need a path fixup -- to avoid 3 point turns.
    */
    if (!Special.IsThreePoint || this.Class.Speed !== SPEED_WHEEL) {
      return
    }

    /*
    **	If the original path starts in the same direction as the unit, then
    **	there is no problem to resolve -- abort.
    */
    const command = path.Command!
    let facediff = this.PrimaryFacing.Difference(Facing_Dir(command[0]!)) >> 5 // The facing difference value (0..4 | 0..-4).

    if (!facediff) return

    const adjust = (Dir_Facing(this.PrimaryFacing.Current()) & FACING_NE ? _dpath : _path)[Math.abs(facediff) - FACING_NE]!
    let counter = adjust[0]! // Path addition

    /** Builds the prefix. False if the unit can't enter a cell of it. */
    const veer = (beside: (cell: number, facing: number) => number): boolean => {
      let cell = Coord_Cell(this.Coord) // Starting cell.
      let nextpath = Dir_Facing(this.PrimaryFacing.Current()) // Starting path.
      for (let index = 0; index < counter; index++) {
        /*
        **	Determine next path element and add it to the
        **	working path list.
        */
        nextpath = (facediff > 0 ? nextpath + adjust[1 + index]! : nextpath - adjust[1 + index]!) & 0x07
        stage[index] = nextpath
        cell = beside(cell, nextpath)
        if (this.Can_Enter_Cell(cell, nextpath) !== MOVE_OK) return false
      }
      return true
    }

    /*
    **	If veering to the left was not successful, then try veering
    **	to the right. This only makes sense if the vehicle is trying
    **	to turn 180 degrees. The two ways to the next cell differ at the
    **	edge of the 64 by 64 cells.
    */
    let ok = veer(Adjacent_Cell)
    if (!ok && Math.abs(facediff) === 4) {
      facediff = -facediff
      ok = veer((cell, facing) => Coord_Cell(Adjacent_Coord(Cell_Coord(cell), facing)))
    }

    /*
    **	If a legal path addition was created, then install it in place
    **	of the first path value. The initial path entry is to be replaced
    **	with a sequence of path entries that create smooth turning.
    */
    if (ok) {
      if (path.Length <= 1) {
        command.set(stage.slice(0, Math.max(counter, 1)))
        path.Length = counter
      } else {
        /*
        **	Optimize the transition path step from the smooth turn
        **	first part as it joins with the rest of the normal
        **	path. The normal prefix path steps are NOT to be optimized.
        */
        if (counter) {
          counter--
          command[0] = stage[counter]!
          Optimize_Moves(this, path, MOVE_OK)
        }

        /*
        **	If there is more than one prefix path element, then
        **	insert the rest now.
        */
        if (counter) {
          command.copyWithin(counter, 0, 40 - counter)
          command.set(stage.slice(0, counter))
          path.Length += counter
        }
      }
      command[path.Length] = FACING_NONE
    }
  }

  /** Moves along the track. Returns whether it should be called again. */
  While_Moving(): boolean {
    /*
    **	Perform quick legality checks.
    */
    if (!this.IsDriving || this.TrackNumber === -1 || (this.IsRotating && !this.Class.IsTurretEquipped)) {
      this.SpeedAccum = 0 // Kludge?  No speed should accumulate if movement is on hold.
      return false
    }

    /*
    **	If enough movement has accumulated so that the unit can
    **	visibly move on the map, then process accordingly.
    ** Slow the unit down if he's carrying a flag.
    */
    const maxspeed = (this as DriveClass as UnitClass).Flagged !== HOUSE_NONE ? this.Class.MaxSpeed >> 1 : this.Class.MaxSpeed
    let actual = this.SpeedAccum + Fixed_To_Cardinal(maxspeed, this.Speed) // Working movement addition value.

    if (actual > PIXEL_LEPTON_W) {
      let track = TrackControl[this.TrackNumber]!
      let raw = RawTracks[(this.IsOnShortTrack ? track.StartTrack : track.Track) - 1]!
      const nextface = this.Path[0]! // Next facing queued in path.

      /*
      **	Determine if there is a turn coming up. If there is
      **	a turn, then track jumping might occur.
      */
      let adj = nextface !== FACING_NONE && Dir_Facing(track.Facing) !== nextface

      /*
      **	Skip ahead the number of track steps required (limited only
      **	by track length). Set the unit to the new position and
      **	flag the unit accordingly.
      */
      this.Mark(MARK_UP)
      while (actual > PIXEL_LEPTON_W) {
        actual -= PIXEL_LEPTON_W

        const [offset, facing] = raw.Track[this.TrackIndex]!
        if (offset || !this.TrackIndex) {
          const dir = { Value: facing }
          this.Coord = this.Smooth_Turn(offset, dir)

          this.PrimaryFacing.Set(dir.Value)

          /*
          **	See if "per cell" processing is necessary.
          */
          if (this.TrackIndex && raw.Cell === this.TrackIndex) {
            this.Per_Cell_Process(false)
            if (!this.IsActive) {
              return false
            }
          }

          /*
          **	The unit could "jump tracks". Check to see if the unit should
          **	do so.
          */
          if (this.Class.Type !== UNIT_GUNBOAT && nextface !== FACING_NONE && adj && raw.Jump === this.TrackIndex && this.TrackIndex) {
            const tnum = Dir_Facing(track.Facing) * FACING_COUNT + nextface
            const newtrack = TrackControl[tnum]! // Proposed jump-to track.
            if (newtrack.Track && RawTracks[newtrack.Track - 1]!.Entry) {
              const oldspeed = this.Speed
              const c = Adjacent_Coord(this.Head_To_Coord(), nextface)

              switch (this.Can_Enter_Cell(Coord_Cell(c), nextface)) {
                case MOVE_OK: {
                  this.IsOnShortTrack = false // Shouldn't be necessary, but...
                  this.TrackNumber = tnum
                  track = newtrack

                  raw = RawTracks[track.Track - 1]!
                  this.TrackIndex = raw.Entry - 1 // Anticipate increment.
                  adj = false

                  this.Stop_Driver()
                  this.Per_Cell_Process(true)
                  // A unit that has just left the map for good goes on here, but reserves no cell: a deleted one has only the functions of FootClass.
                  const started = this.IsActive ? this.Start_Driver({ Value: c }) : super.Start_Driver({ Value: c })
                  if (started) {
                    this.Set_Speed(oldspeed)
                    this.Path.copyWithin(0, 1)
                    this.Path[CONQUER_PATH_MAX - 1] = FACING_NONE
                  } else {
                    this.Path[0] = FACING_NONE
                    this.TrackNumber = -1
                    actual = 0
                  }
                  break
                }

                case MOVE_CLOAK:
                  Map.Cell(Coord_Cell(c)).Shimmer()
                  break

                case MOVE_TEMP:
                  if (this.Class.Type === UNIT_HARVESTER || !this.House.IsHuman) {
                    Scatter_Cell(Map.Cell(Coord_Cell(c)))
                  }
                  break
              }
            }
          }
          this.TrackIndex++
        } else {
          actual = 0
          this.Coord = this.Head_To_Coord()
          this.Stop_Driver()
          this.TrackNumber = -1
          this.TrackIndex = 0

          /*
          **	Perform "per cell" activities.
          */
          this.Per_Cell_Process(true)

          break
        }
      }
      if (this.IsActive) {
        this.Mark(MARK_DOWN)
      }
    }

    /*
    **	Replace any remainder back into the unit's movement
    **	accumulator to be processed next pass.
    */
    this.SpeedAccum = actual
    return true
  }

  /** Tries to start toward the next cell of the path. Returns whether it should be called again because the start is delayed. */
  Start_Of_Move(): boolean {
    let facing = this.Path[0]! // Direction movement will commence.

    if (!Target_Legal(this.NavCom) && facing === FACING_NONE) {
      this.IsTurretLockedDown = false
      this.Stop_Driver()
      if (this.Mission === MISSION_MOVE) {
        this.Enter_Idle_Mode()
      }
      return false // Why is it calling this routine!?!
    }

    /*
    **	Reduce the path length if the target is a unit and the
    **	range to the unit is less than the precalculated path steps.
    */
    if (facing !== FACING_NONE) {
      if (Is_Target_Unit(this.NavCom) || Is_Target_Infantry(this.NavCom)) {
        const dist = Lepton_To_Cell(this.Distance_Target(this.NavCom))

        if (dist < CONQUER_PATH_MAX) {
          this.Path[dist] = FACING_NONE
          facing = this.Path[0]! // Maybe needed.
        }
      }
    }

    /*
    **	If the path is invalid at this point, then generate one. If
    **	generating a new path fails, then abort NavCom.
    */
    if (facing === FACING_NONE) {
      /*
      **	If after a path search, there is still no valid path, then set the
      **	NavCom to null and let the script take care of assigning a new
      **	navigation target.
      */
      if (!this.PathDelay.Expired()) {
        return false
      }
      if (!this.Basic_Path()) {
        if (this.Distance_Target(this.NavCom) < 0x0280 && (this.Mission === MISSION_MOVE || this.Mission === MISSION_GUARD_AREA)) {
          this.Assign_Destination(TARGET_NONE)
        } else {
          this.Scatter_Friend(Adjacent_Cell(Coord_Cell(this.Center_Coord()), Dir_Facing(this.PrimaryFacing.Current())))

          if (this.TryTryAgain) {
            this.TryTryAgain--
          } else {
            this.Assign_Destination(TARGET_NONE)
            if (this.IsNewNavCom) Sound_Effect_Voctype_Coordinate_Int(VOC_SCOLD) // Never: nobody sets it, in the original neither
            this.IsNewNavCom = false
          }
        }
        this.Stop_Driver()
        this.TrackNumber = -1
        this.IsTurretLockedDown = false
        return false
      }

      this.Scatter_Friend(Adjacent_Cell(Coord_Cell(this.Center_Coord()), this.Path[0]!))

      this.TryTryAgain = FootClass_PATH_RETRY
      facing = this.Path[0]!
    }

    if (this.Class.IsLockTurret || !this.Class.IsTurretEquipped) {
      this.IsTurretLockedDown = true
    }

    /*
    **	Determine the coordinate of the next cell to move into.
    */
    let dest = Adjacent_Coord(this.Coord, facing)
    const dir = Facing_Dir(facing) // Desired actual facing toward destination.

    /*
    **	Set the facing correctly if it isn't already correct. This
    **	means starting a rotation track if necessary.
    */
    if (this.PrimaryFacing.Difference(dir)) {
      /*
      **	Request a change of facing.
      */
      this.Do_Turn(dir)
      return true
    }

    /* NOTE:  Beyond this point, actual track assignment can begin.
    **
    **	If the cell to move into is impassable (probably for some unexpected
    **	reason), then abort the path list and set the speed to zero. The
    ** next time this routine is called, a new path will be generated.
    */
    let destcell = Coord_Cell(dest)
    this.Mark(MARK_UP)
    let cando = this.Can_Enter_Cell(destcell, facing)
    this.Mark(MARK_DOWN)

    if (cando !== MOVE_OK) {
      if (this.Mission === MISSION_MOVE && this.House.IsHuman && this.Distance_Target(this.NavCom) < 0x0200) {
        this.Assign_Destination(TARGET_NONE)
      }

      this.Disturb_Blockage(destcell, cando)

      this.Stop_Driver()
      if (cando !== MOVE_MOVING_BLOCK) {
        this.Path[0] = FACING_NONE // Path is blocked!
      }

      /*
      ** If blocked by a moving block then just exit start of move and
      ** try again next tick.
      */
      if (cando === MOVE_DESTROYABLE) {
        this.Attack_Blockage(destcell)
      } else {
        if (this.IsNewNavCom) Sound_Effect_Voctype_Coordinate_Int(VOC_SCOLD) // Never: nobody sets it, in the original neither
      }
      this.IsNewNavCom = false
      this.TrackNumber = -1
      return true
    }

    /*
    **	Determine the speed that the unit can travel to the desired square.
    */
    const ground = Map.Cell(destcell).Land_Type() // Ground unit is entering.
    let speed = Ground[ground]!.Cost[this.Class.Speed]!
    if (!speed) speed = 128

    /*
    **	A damaged unit has a reduced speed.
    */
    if (this.Class.MaxStrength >> 1 > this.Strength) {
      speed -= speed >> 2 // Three quarters speed.
    }
    if (speed !== this.Speed) {
      this.Set_Speed(speed) // Full speed.
    }

    /*
    **	The C++ makes the speed smaller here when the target is near, but never uses it again.
    */

    /*
    **	Reserve the destination cell so that it won't become
    **	occupied AS this unit is moving into it.
    */
    this.Overrun_Square(Coord_Cell(dest), true)

    /*
    **	Determine which track to use (based on recorded path).
    */
    let nextface = this.Path[1]!
    if (nextface === FACING_NONE) nextface = facing

    this.IsOnShortTrack = false
    this.TrackNumber = facing * FACING_COUNT + nextface
    if (TrackControl[this.TrackNumber]!.Track === 0) {
      this.Path[0] = FACING_NONE
      this.TrackNumber = -1
      return true
    }

    if (TrackControl[this.TrackNumber]!.Flag & F_D) {
      /*
      **	If the middle cell of a two cell track contains a crate,
      **	the check for goodies before movement starts.
      */
      if (!Map.Cell(destcell).Goodie_Check(this)) {
        cando = MOVE_NO
      } else {
        dest = Adjacent_Coord(dest, nextface)
        destcell = Coord_Cell(dest)
        // The crate can have blown the unit up. The original goes on then, with the functions of FootClass, here and in Start_Driver below.
        cando = this.IsActive ? this.Can_Enter_Cell(destcell) : super.Can_Enter_Cell(destcell)
      }

      if (cando !== MOVE_OK) {
        this.Disturb_Blockage(destcell, cando)

        this.Path[0] = FACING_NONE // Path is blocked!
        this.TrackNumber = -1
        dest = 0
        if (cando === MOVE_DESTROYABLE) {
          this.Attack_Blockage(destcell)
          this.IsNewNavCom = false
          this.TrackIndex = 0
          return true
        }
      } else {
        this.Path.copyWithin(0, 2)
        this.Path[CONQUER_PATH_MAX - 2] = FACING_NONE
        this.IsPlanningToLook = true
      }
    } else {
      this.Path.copyWithin(0, 1)
    }
    this.Path[CONQUER_PATH_MAX - 1] = FACING_NONE

    this.IsNewNavCom = false
    this.TrackIndex = 0
    const started = this.IsActive ? this.Start_Driver({ Value: dest }) : super.Start_Driver({ Value: dest })
    if (!started) {
      this.TrackNumber = -1
      this.Path[0] = FACING_NONE
      this.Set_Speed(0)
    }
    return false
  }

  /** Part of Start_Of_Move: if it is a friendly object that blocks the cell for now, it gets out of the way. */
  private Scatter_Friend(cell: number): void {
    if (Map.In_Radar(cell)) {
      if (this.Can_Enter_Cell(cell) === MOVE_TEMP) {
        const cellptr = Map.Cell(cell)
        const blockage = cellptr.Cell_Techno()
        if (blockage && this.House.Is_Ally_Object(blockage)) {
          Scatter_Cell(cellptr)
        }
      }
    }
  }

  /** Part of Start_Of_Move: a friendly object that is in the cell only for now leaves it, and a cloaked one shimmers. */
  private Disturb_Blockage(cell: number, cando: number): void {
    if (cando === MOVE_TEMP) {
      Scatter_Cell(Map.Cell(cell))
    }
    if (cando === MOVE_CLOAK) {
      Map.Cell(cell).Shimmer()
    }
  }

  /** Part of Start_Of_Move: attacks the enemy or the wall in the cell. */
  private Attack_Blockage(cell: number): void {
    const cellptr = Map.Cell(cell)
    const object = cellptr.Cell_Object()
    if (object) {
      if (!this.House.Is_Ally_Object(object)) {
        this.Override_Mission(MISSION_ATTACK, object.As_Target(), TARGET_NONE)
      }
    } else {
      if (cellptr.Overlay !== OVERLAY_NONE && OverlayTypeClass.As_Reference(cellptr.Overlay).IsWall) {
        this.Override_Mission(MISSION_ATTACK, As_Target_Cell(cell), TARGET_NONE)
      }
    }
  }

  /** Was to leave tracks on the ground. Empty in the original too. */
  Lay_Track(): void {}

  /** The coordinate for an offset of the current track. Turns `dir` as the track is turned. */
  Smooth_Turn(adj: number, dir: Ref<number>): number {
    let workdir = dir.Value
    // Per_Cell_Process can set a new destination to which there is no way, and then there is no track (-1).
    // The original reads what lies before the table: the last number of RawTracks, -1.
    const flags = TrackControl[this.TrackNumber]?.Flag ?? 0xFF

    let x = Coord_X(adj)
    let y = Coord_Y(adj)

    if (flags & F_T) {
      const temp = x
      x = y
      y = temp
      workdir = (DIR_W - workdir) & 0xFF
    }

    if (flags & F_X) {
      x = -x
      workdir = -workdir & 0xFF
    }

    if (flags & F_Y) {
      y = -y
      workdir = (DIR_S - workdir) & 0xFF
    }

    dir.Value = workdir

    return XY_Coord(Coord_X(this.Head_To_Coord()) + x, Coord_Y(this.Head_To_Coord()) + y)
  }
}

/** Whoever stands in the cell leaves it, as if the game had the option IsScatter on. */
function Scatter_Cell(cellptr: CellClass): void {
  const old = Special.IsScatter
  Special.IsScatter = true
  cellptr.Incoming(0, true)
  Special.IsScatter = old
}

/**
 * C++ `Map[Coord_Cell(coord)].Flag.Occupy.Vehicle = value`. Reinforcements may drive around the corner of the map, and a curve there leads through a cell above the first row.
 */
function Occupy_Vehicle(coord: number, value: boolean): void {
  const cellptr = Map.Cell(Coord_Cell(coord))
  if (value) cellptr.Flag |= OCCUPY_VEHICLE
  else cellptr.Flag &= ~OCCUPY_VEHICLE
}

/***************************************************************************
**	Smooth turn track tables. These are coordinate offsets from the center
**	of the destination cell. These are the raw tracks that are modified
**	by negating the X and Y portions as necessary. Also for reverse travelling
**	direction, the track list can be processed backward.
**
**	Track 1 = N
**	Track 2 = NE
**	Track 3 = N->NE 45 deg (double path consumption)
**	Track 4 = N->E 90 deg (double path consumption)
**	Track 5 = NE->SE 90 deg (double path consumption)
** Track 6 = NE->N 45 deg (double path consumption)
**	Track 7 = N->NE (facing change only)
**	Track 8 = NE->E (facing change only)
**	Track 9 = N->E (facing change only)
**	Track 10= NE->SE (facing change only)
**	Track 11= back up into refinery
**	Track 12= drive out of refinery
*/
const Track1: readonly TrackType[] = [
  [0x00F50000, 0], [0x00EA0000, 0], [0x00DF0000, 0], [0x00D40000, 0],
  [0x00C90000, 0], [0x00BE0000, 0], [0x00B30000, 0], [0x00A80000, 0],
  [0x009D0000, 0], [0x00920000, 0], [0x00870000, 0], [0x007C0000, 0],
  [0x00710000, 0], [0x00660000, 0], [0x005B0000, 0], [0x00500000, 0],
  [0x00450000, 0], [0x003A0000, 0], [0x002F0000, 0], [0x00240000, 0],
  [0x00190000, 0], [0x000E0000, 0], [0x00030000, 0], [0x00000000, 0],
]

const Track2: readonly TrackType[] = [
  [0x00F8FF08, 32], [0x00F0FF10, 32], [0x00E8FF18, 32], [0x00E0FF20, 32],
  [0x00D8FF28, 32], [0x00D0FF30, 32], [0x00C8FF38, 32], [0x00C0FF40, 32],
  [0x00B8FF48, 32], [0x00B0FF50, 32], [0x00A8FF58, 32], [0x00A0FF60, 32],
  [0x0098FF68, 32], [0x0090FF70, 32], [0x0088FF78, 32], [0x0080FF80, 32],
  [0x0078FF88, 32], [0x0070FF90, 32], [0x0068FF98, 32], [0x0060FFA0, 32],
  [0x0058FFA8, 32], [0x0050FFB0, 32], [0x0048FFB8, 32], [0x0040FFC0, 32],
  [0x0038FFC8, 32], [0x0030FFD0, 32], [0x0028FFD8, 32], [0x0020FFE0, 32],
  [0x0018FFE8, 32], [0x0010FFF0, 32], [0x0008FFF8, 32], [0x00000000, 32],
]

const Track3: readonly TrackType[] = [
  [0x01F5FF00, 0], [0x01EAFF00, 0], [0x01DFFF00, 0], [0x01D4FF00, 0],
  [0x01C9FF00, 0], [0x01BEFF00, 0], [0x01B3FF00, 0], [0x01A8FF00, 0],
  [0x019DFF00, 0], [0x0192FF00, 0], [0x0187FF00, 0], [0x0180FF00, 0],
  [0x0175FF00, 0], [0x016BFF00, 0], [0x0160FF02, 1], [0x0155FF04, 3],
  [0x014CFF06, 4], [0x0141FF08, 5], [0x0137FF0B, 7], [0x012EFF0F, 8],
  [0x0124FF13, 9], [0x011AFF17, 11], [0x0110FF1B, 12], [0x0107FF1F, 13],
  [0x00FCFF24, 15], [0x00F3FF28, 16], [0x00ECFF2C, 17], [0x00E0FF32, 19],
  [0x00D7FF36, 20], [0x00CFFF3D, 21], [0x00C6FF42, 23], [0x00BAFF49, 24],
  [0x00B0FF4D, 25], [0x00A8FF58, 27], [0x00A0FF60, 28], [0x0098FF68, 29],
  [0x0090FF70, 31], [0x0088FF78, 32], [0x0080FF80, 32], [0x0078FF88, 32],
  [0x0070FF90, 32], [0x0068FF98, 32], [0x0060FFA0, 32], [0x0058FFA8, 32],
  [0x0050FFB0, 32], [0x0048FFB8, 32], [0x0040FFC0, 32], [0x0038FFC8, 32],
  [0x0030FFD0, 32], [0x0028FFD8, 32], [0x0020FFE0, 32], [0x0018FFE8, 32],
  [0x0010FFF0, 32], [0x0008FFF8, 32], [0x00000000, 32],
]

const Track4: readonly TrackType[] = [
  [0x00F5FF00, 0], [0x00EBFF00, 0], [0x00E0FF00, 0], [0x00D5FF00, 0],
  [0x00CBFF01, 0], [0x00C0FF03, 0], [0x00B5FF05, 1], [0x00ABFF07, 1],
  [0x00A0FF0A, 2], [0x0095FF0D, 3], [0x008BFF10, 4], [0x0080FF14, 5],
  [0x0075FF18, 8], [0x006DFF1C, 12], [0x0063FF22, 16], [0x005AFF25, 20],
  [0x0052FF2B, 23], [0x0048FF32, 27], [0x0040FF37, 32], [0x0038FF3D, 36],
  [0x0030FF46, 39], [0x002BFF4F, 43], [0x0024FF58, 47], [0x0020FF60, 51],
  [0x001BFF6D, 54], [0x0017FF79, 57], [0x0014FF82, 60], [0x0011FF8F, 62],
  [0x000DFF98, 63], [0x0009FFA2, 64], [0x0006FFAC, 64], [0x0004FFB5, 66],
  [0x0003FFC0, 64], [0x0002FFCB, 64], [0x0001FFD5, 64], [0x0000FFE0, 64],
  [0x0000FFEB, 64], [0x0000FFF5, 64], [0x00000000, 64],
]

const Track5: readonly TrackType[] = [
  [0xFFF8FE08 | 0, 32], [0xFFF0FE10 | 0, 32], [0xFFE8FE18 | 0, 32], [0xFFE0FE20 | 0, 32],
  [0xFFD8FE28 | 0, 32], [0xFFD0FE30 | 0, 32], [0xFFC8FE38 | 0, 32], [0xFFC0FE40 | 0, 32],
  [0xFFB8FE48 | 0, 32], [0xFFB0FE50 | 0, 32], [0xFFA8FE58 | 0, 32], [0xFFA0FE60 | 0, 32],
  [0xFF98FE68 | 0, 32], [0xFF90FE70 | 0, 32], [0xFF88FE78 | 0, 32], [0xFF80FE80 | 0, 32],
  [0xFF78FE88 | 0, 32], [0xFF71FE90 | 0, 32], [0xFF6AFE97 | 0, 32], [0xFF62FE9F | 0, 32],
  [0xFF5AFEA8 | 0, 32], [0xFF53FEB0 | 0, 35], [0xFF4BFEB7 | 0, 38], [0xFF44FEBE | 0, 41],
  [0xFF3EFEC4 | 0, 44], [0xFF39FECE | 0, 47], [0xFF34FED8 | 0, 50], [0xFF30FEE0 | 0, 53],
  [0xFF2DFEEB | 0, 56], [0xFF2CFEF5 | 0, 59], [0xFF2BFF00 | 0, 62], [0xFF2CFF0B | 0, 66],
  [0xFF2DFF15 | 0, 69], [0xFF30FF1F | 0, 72], [0xFF34FF28 | 0, 75], [0xFF39FF30 | 0, 78],
  [0xFF3EFF3A | 0, 81], [0xFF44FF44 | 0, 84], [0xFF4BFF4B | 0, 87], [0xFF53FF50 | 0, 90],
  [0xFF5AFF58 | 0, 93], [0xFF62FF60 | 0, 96], [0xFF6AFF68 | 0, 96], [0xFF71FF70 | 0, 96],
  [0xFF78FF78 | 0, 96], [0xFF80FF80 | 0, 96], [0xFF88FF88 | 0, 96], [0xFF90FF90 | 0, 96],
  [0xFF98FF98 | 0, 96], [0xFFA0FFA0 | 0, 96], [0xFFA8FFA8 | 0, 96], [0xFFB0FFB0 | 0, 96],
  [0xFFB8FFB8 | 0, 96], [0xFFC0FFC0 | 0, 96], [0xFFC8FFC8 | 0, 96], [0xFFD0FFD0 | 0, 96],
  [0xFFD8FFD8 | 0, 96], [0xFFE0FFE0 | 0, 96], [0xFFE8FFE8 | 0, 96], [0xFFF0FFF0 | 0, 96],
  [0xFFF8FFF8 | 0, 96], [0x00000000, 96],
]

const Track6: readonly TrackType[] = [
  [0x0100FE00, 32], [0x00F8FE08, 32], [0x00F0FE10, 32], [0x00E8FE18, 32],
  [0x00E0FE20, 32], [0x00D8FE28, 32], [0x00D0FE30, 32], [0x00C8FE38, 32],
  [0x00C0FE40, 32], [0x00B8FE48, 32], [0x00B0FE50, 32], [0x00A8FE58, 32],
  [0x00A0FE60, 32], [0x0098FE68, 32], [0x0090FE70, 32], [0x0088FE78, 32],
  [0x0080FE80, 32], [0x0078FE88, 32], [0x0070FE90, 32], [0x0068FE98, 32],
  [0x0060FEA0, 32], [0x0058FEA8, 32], [0x0055FEAE, 32], [0x004EFEB8, 35],
  [0x0048FEC0, 37], [0x0042FEC9, 40], [0x003BFED2, 43], [0x0037FEDA, 45],
  [0x0032FEE3, 48], [0x002BFEEB, 51], [0x0026FEF5, 53], [0x0022FEFE, 56],
  [0x001CFF08, 59], [0x0019FF12, 61], [0x0015FF1B, 64], [0x0011FF26, 64],
  [0x000EFF30, 64], [0x000BFF39, 64], [0x0009FF43, 64], [0x0007FF4E, 64],
  [0x0005FF57, 64], [0x0003FF62, 64], [0x0001FF6D, 64], [0x0000FF77, 64],
  [0x0000FF80, 64], [0x0000FF8B, 64], [0x0000FF95, 64], [0x0000FFA0, 64],
  [0x0000FFAB, 64], [0x0000FFB5, 64], [0x0000FFC0, 64], [0x0000FFCB, 64],
  [0x0000FFD5, 64], [0x0000FFE0, 64], [0x0000FFEB, 64], [0x0000FFF5, 64],
  [0x00000000, 64],
]

const Track7: readonly TrackType[] = [
  [0x0006FFFF, 0], [0x000CFFFE, 4], [0x0011FFFC, 8], [0x0018FFFA, 12],
  [0x001FFFF6, 16], [0x0024FFF3, 19], [0x002BFFF0, 22], [0x0030FFFD, 23],
  [0x0035FFEB, 24], [0x0038FFE8, 25], [0x003CFFE6, 26], [0x0040FFE3, 27],
  [0x0043FFE0, 28], [0x0046FFDD, 29], [0x0043FFDF, 30], [0x0040FFE1, 30],
  [0x003CFFE3, 30], [0x0038FFE5, 30], [0x0035FFE7, 31], [0x0030FFE9, 31],
  [0x002BFFEB, 31], [0x0024FFED, 31], [0x001FFFF1, 31], [0x0018FFF4, 32],
  [0x0011FFF7, 32], [0x000CFFFA, 32], [0x0006FFFD, 32], [0x00000000, 32],
]

const Track8: readonly TrackType[] = [
  [0x0003FFFC, 32], [0x0006FFF7, 36], [0x000AFFF1, 40], [0x000CFFEB, 44],
  [0x000DFFE4, 46], [0x000EFFDC, 48], [0x000FFFD5, 50], [0x0010FFD0, 52],
  [0x0011FFC9, 54], [0x0012FFC2, 56], [0x0011FFC0, 58], [0x0010FFC2, 60],
  [0x000EFFC9, 62], [0x000CFFCF, 64], [0x000AFFD5, 64], [0x0008FFDA, 64],
  [0x0006FFE2, 64], [0x0004FFE9, 64], [0x0002FFEF, 64], [0x0001FFF5, 64],
  [0x0000FFF9, 64], [0x00000000, 64],
]

const Track9: readonly TrackType[] = [
  [0xFFF50002 | 0, 0], [0xFFEB0004 | 0, 2], [0xFFE00006 | 0, 4], [0xFFD50009 | 0, 6],
  [0xFFCE000C | 0, 9], [0xFFC8000F | 0, 11], [0xFFC00012 | 0, 13], [0xFFB80015 | 0, 16],
  [0xFFC00012 | 0, 18], [0xFFC8000E | 0, 20], [0xFFCE000A | 0, 22], [0xFFD50004 | 0, 24],
  [0xFFDE0000 | 0, 26], [0xFFE9FFF8 | 0, 28], [0xFFEEFFF2 | 0, 30], [0xFFF5FFEB | 0, 32],
  [0xFFFDFFE1 | 0, 34], [0x0002FFD8, 36], [0x0007FFD2, 39], [0x000BFFCB, 41],
  [0x0010FFC5, 43], [0x0013FFBE, 45], [0x0015FFB7, 48], [0x0013FFBE, 50],
  [0x0011FFC5, 52], [0x000BFFCC, 54], [0x0008FFD4, 56], [0x0005FFDF, 58],
  [0x0003FFEB, 62], [0x0001FFF5, 64], [0x00000000, 64],
]

const Track10: readonly TrackType[] = [
  [0xFFF6000B | 0, 32], [0xFFF00015 | 0, 37], [0xFFEB0020 | 0, 42], [0xFFE9002B | 0, 47],
  [0xFFE50032 | 0, 52], [0xFFE30038 | 0, 57], [0xFFE00040 | 0, 60], [0xFFE20038 | 0, 62],
  [0xFFE40032 | 0, 64], [0xFFE5002A | 0, 68], [0xFFE6001E | 0, 70], [0xFFE70015 | 0, 72],
  [0xFFE8000B | 0, 74], [0xFFE90000 | 0, 76], [0xFFE8FFF5 | 0, 78], [0xFFE7FFEB | 0, 80],
  [0xFFE6FFE0 | 0, 82], [0xFFE5FFD5 | 0, 84], [0xFFE4FFCE | 0, 86], [0xFFE2FFC5 | 0, 88],
  [0xFFE0FFC0 | 0, 90], [0xFFE3FFC5 | 0, 92], [0xFFE5FFCE | 0, 94], [0xFFE9FFD5 | 0, 95],
  [0xFFEBFFE0 | 0, 96], [0xFFF0FFEB | 0, 96], [0xFFF6FFF5 | 0, 96], [0x00000000, 96],
]

const Track11: readonly TrackType[] = [
  [0x01000000, DIR_SW], [0x00F30008, DIR_SW], [0x00E50010, DIR_SW_X1], [0x00D60018, DIR_SW_X1],
  [0x00C80020, DIR_SW_X1], [0x00B90028, DIR_SW_X1], [0x00AB0030, DIR_SW_X2], [0x009C0038, DIR_SW_X2],
  [0x008D0040, DIR_SW_X2], [0x007F0048, DIR_SW_X2], [0x00710050, DIR_SW_X2], [0x00640058, DIR_SW_X2],
  [0x00550060, DIR_SW_X2], [0x00000000, DIR_SW_X2],
]

const Track12: readonly TrackType[] = [
  [0xFF550060 | 0, DIR_SW_X2], [0xFF640058 | 0, DIR_SW_X2], [0xFF710050 | 0, DIR_SW_X2], [0xFF7F0048 | 0, DIR_SW_X2],
  [0xFF8D0040 | 0, DIR_SW_X2], [0xFF9C0038 | 0, DIR_SW_X2], [0xFFAB0030 | 0, DIR_SW_X2], [0xFFB90028 | 0, DIR_SW_X1],
  [0xFFC80020 | 0, DIR_SW_X1], [0xFFD60018 | 0, DIR_SW_X1], [0xFFE50010 | 0, DIR_SW_X1], [0xFFF30008 | 0, DIR_SW],
  [0x00000000, DIR_SW],
]

/*
**	Drive out of weapon's factory.
*/
const Track13: readonly TrackType[] = [
  [XYP_COORD(10, -21), DIR_SW - 10], [XYP_COORD(10, -21), DIR_SW - 10], [XYP_COORD(10, -20), DIR_SW - 10], [XYP_COORD(10, -20), DIR_SW - 10],
  [XYP_COORD(9, -18), DIR_SW - 10], [XYP_COORD(9, -18), DIR_SW - 10], [XYP_COORD(9, -17), DIR_SW - 10], [XYP_COORD(8, -16), DIR_SW - 10],
  [XYP_COORD(8, -15), DIR_SW - 10], [XYP_COORD(7, -14), DIR_SW - 10], [XYP_COORD(7, -13), DIR_SW - 10], [XYP_COORD(6, -12), DIR_SW - 10],
  [XYP_COORD(6, -11), DIR_SW - 10], [XYP_COORD(5, -10), DIR_SW - 10], [XYP_COORD(5, -9), DIR_SW - 10], [XYP_COORD(4, -8), DIR_SW - 10],
  [XYP_COORD(4, -7), DIR_SW - 10], [XYP_COORD(3, -6), DIR_SW - 10], [XYP_COORD(3, -5), DIR_SW - 9], [XYP_COORD(2, -4), DIR_SW - 7],
  [XYP_COORD(2, -3), DIR_SW - 5], [XYP_COORD(1, -2), DIR_SW - 3], [XYP_COORD(1, -1), DIR_SW - 1], [0x00000000, DIR_SW],
]

/*
**	There are a limited basic number of tracks that a vehicle can follow. These
**	are they. Each track can be interpreted differently but this is controlled
**	by the TrackControl structure elaborated elsewhere.
*/
const RawTracks: readonly RawTrackType[] = [
  { Track: Track1, Jump: -1, Entry: 0, Cell: -1 },
  { Track: Track2, Jump: -1, Entry: 0, Cell: -1 },
  { Track: Track3, Jump: 37, Entry: 12, Cell: 22 },
  { Track: Track4, Jump: 26, Entry: 11, Cell: 19 },
  { Track: Track5, Jump: 45, Entry: 15, Cell: 31 },
  { Track: Track6, Jump: 44, Entry: 16, Cell: 27 },
  { Track: Track7, Jump: -1, Entry: 0, Cell: -1 },
  { Track: Track8, Jump: -1, Entry: 0, Cell: -1 },
  { Track: Track9, Jump: -1, Entry: 0, Cell: -1 },
  { Track: Track10, Jump: -1, Entry: 0, Cell: -1 },
  { Track: Track11, Jump: -1, Entry: 0, Cell: -1 },
  { Track: Track12, Jump: -1, Entry: 0, Cell: -1 },
  { Track: Track13, Jump: -1, Entry: 0, Cell: -1 },
]

/***************************************************************************
**	Smooth turning control table. Given two directions in a path list, this
**	table determines which track to use and what modifying operations need
**	be performed on the track data.
*/
const TrackControl: readonly TurnTrackType[] = [
  { Track: 1, StartTrack: 0, Facing: DIR_N, Flag: F_ }, // 0-0
  { Track: 3, StartTrack: 7, Facing: DIR_NE, Flag: F_D }, // 0-1 (raw chart)
  { Track: 4, StartTrack: 9, Facing: DIR_E, Flag: F_D }, // 0-2 (raw chart)
  { Track: 0, StartTrack: 0, Facing: DIR_SE, Flag: F_ }, // 0-3 !
  { Track: 0, StartTrack: 0, Facing: DIR_S, Flag: F_ }, // 0-4 !
  { Track: 0, StartTrack: 0, Facing: DIR_SW, Flag: F_ }, // 0-5 !
  { Track: 4, StartTrack: 9, Facing: DIR_W, Flag: F_X | F_D }, // 0-6
  { Track: 3, StartTrack: 7, Facing: DIR_NW, Flag: F_X | F_D }, // 0-7
  { Track: 6, StartTrack: 8, Facing: DIR_N, Flag: F_T | F_X | F_Y | F_D }, // 1-0
  { Track: 2, StartTrack: 0, Facing: DIR_NE, Flag: F_ }, // 1-1 (raw chart)
  { Track: 6, StartTrack: 8, Facing: DIR_E, Flag: F_D }, // 1-2 (raw chart)
  { Track: 5, StartTrack: 10, Facing: DIR_SE, Flag: F_D }, // 1-3 (raw chart)
  { Track: 0, StartTrack: 0, Facing: DIR_S, Flag: F_ }, // 1-4 !
  { Track: 0, StartTrack: 0, Facing: DIR_SW, Flag: F_ }, // 1-5 !
  { Track: 0, StartTrack: 0, Facing: DIR_W, Flag: F_ }, // 1-6 !
  { Track: 5, StartTrack: 10, Facing: DIR_NW, Flag: F_T | F_X | F_Y | F_D }, // 1-7
  { Track: 4, StartTrack: 9, Facing: DIR_N, Flag: F_T | F_X | F_Y | F_D }, // 2-0
  { Track: 3, StartTrack: 7, Facing: DIR_NE, Flag: F_T | F_X | F_Y | F_D }, // 2-1
  { Track: 1, StartTrack: 0, Facing: DIR_E, Flag: F_T | F_X }, // 2-2
  { Track: 3, StartTrack: 7, Facing: DIR_SE, Flag: F_T | F_X | F_D }, // 2-3
  { Track: 4, StartTrack: 9, Facing: DIR_S, Flag: F_T | F_X | F_D }, // 2-4
  { Track: 0, StartTrack: 0, Facing: DIR_SW, Flag: F_ }, // 2-5 !
  { Track: 0, StartTrack: 0, Facing: DIR_W, Flag: F_ }, // 2-6 !
  { Track: 0, StartTrack: 0, Facing: DIR_NW, Flag: F_ }, // 2-7 !
  { Track: 0, StartTrack: 0, Facing: DIR_N, Flag: F_ }, // 3-0 !
  { Track: 5, StartTrack: 10, Facing: DIR_NE, Flag: F_Y | F_D }, // 3-1
  { Track: 6, StartTrack: 8, Facing: DIR_E, Flag: F_Y | F_D }, // 3-2
  { Track: 2, StartTrack: 0, Facing: DIR_SE, Flag: F_Y }, // 3-3
  { Track: 6, StartTrack: 8, Facing: DIR_S, Flag: F_T | F_X | F_D }, // 3-4
  { Track: 5, StartTrack: 10, Facing: DIR_SW, Flag: F_T | F_X | F_D }, // 3-5
  { Track: 0, StartTrack: 0, Facing: DIR_W, Flag: F_ }, // 3-6 !
  { Track: 0, StartTrack: 0, Facing: DIR_NW, Flag: F_ }, // 3-7 !
  { Track: 0, StartTrack: 0, Facing: DIR_N, Flag: F_ }, // 4-0 !
  { Track: 0, StartTrack: 0, Facing: DIR_NE, Flag: F_ }, // 4-1 !
  { Track: 4, StartTrack: 9, Facing: DIR_E, Flag: F_Y | F_D }, // 4-2
  { Track: 3, StartTrack: 7, Facing: DIR_SE, Flag: F_Y | F_D }, // 4-3
  { Track: 1, StartTrack: 0, Facing: DIR_S, Flag: F_Y }, // 4-4
  { Track: 3, StartTrack: 7, Facing: DIR_SW, Flag: F_X | F_Y | F_D }, // 4-5
  { Track: 4, StartTrack: 9, Facing: DIR_W, Flag: F_X | F_Y | F_D }, // 4-6
  { Track: 0, StartTrack: 0, Facing: DIR_NW, Flag: F_ }, // 4-7 !
  { Track: 0, StartTrack: 0, Facing: DIR_N, Flag: F_ }, // 5-0 !
  { Track: 0, StartTrack: 0, Facing: DIR_NE, Flag: F_ }, // 5-1 !
  { Track: 0, StartTrack: 0, Facing: DIR_E, Flag: F_ }, // 5-2 !
  { Track: 5, StartTrack: 10, Facing: DIR_SE, Flag: F_T | F_D }, // 5-3
  { Track: 6, StartTrack: 8, Facing: DIR_S, Flag: F_T | F_D }, // 5-4
  { Track: 2, StartTrack: 0, Facing: DIR_SW, Flag: F_T }, // 5-5
  { Track: 6, StartTrack: 8, Facing: DIR_W, Flag: F_X | F_Y | F_D }, // 5-6
  { Track: 5, StartTrack: 10, Facing: DIR_NW, Flag: F_X | F_Y | F_D }, // 5-7
  { Track: 4, StartTrack: 9, Facing: DIR_N, Flag: F_T | F_Y | F_D }, // 6-0
  { Track: 0, StartTrack: 0, Facing: DIR_NE, Flag: F_ }, // 6-1 !
  { Track: 0, StartTrack: 0, Facing: DIR_E, Flag: F_ }, // 6-2 !
  { Track: 0, StartTrack: 0, Facing: DIR_SE, Flag: F_ }, // 6-3 !
  { Track: 4, StartTrack: 9, Facing: DIR_S, Flag: F_T | F_D }, // 6-4
  { Track: 3, StartTrack: 7, Facing: DIR_SW, Flag: F_T | F_D }, // 6-5
  { Track: 1, StartTrack: 0, Facing: DIR_W, Flag: F_T }, // 6-6
  { Track: 3, StartTrack: 7, Facing: DIR_NW, Flag: F_T | F_Y | F_D }, // 6-7
  { Track: 6, StartTrack: 8, Facing: DIR_N, Flag: F_T | F_Y | F_D }, // 7-0
  { Track: 5, StartTrack: 10, Facing: DIR_NE, Flag: F_T | F_Y | F_D }, // 7-1
  { Track: 0, StartTrack: 0, Facing: DIR_E, Flag: F_ }, // 7-2 !
  { Track: 0, StartTrack: 0, Facing: DIR_SE, Flag: F_ }, // 7-3 !
  { Track: 0, StartTrack: 0, Facing: DIR_S, Flag: F_ }, // 7-4 !
  { Track: 5, StartTrack: 10, Facing: DIR_SW, Flag: F_X | F_D }, // 7-5
  { Track: 6, StartTrack: 8, Facing: DIR_W, Flag: F_X | F_D }, // 7-6
  { Track: 2, StartTrack: 0, Facing: DIR_NW, Flag: F_X }, // 7-7
  { Track: 11, StartTrack: 11, Facing: DIR_SW, Flag: F_ }, // Backup harvester into refinery.
  { Track: 12, StartTrack: 12, Facing: DIR_SW_X2, Flag: F_ }, // Drive back into refinery.
  { Track: 13, StartTrack: 13, Facing: DIR_SW, Flag: F_ }, // Drive out of weapons factory.
]

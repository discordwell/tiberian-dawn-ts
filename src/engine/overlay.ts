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

// Translated to TypeScript and changed: OVERLAY.CPP and its header.

import {
  FACING_E, FACING_N, FACING_S, FACING_W, GAME_NORMAL, HOUSE_NONE, LAND_TIBERIUM, MAP_CELL_TOTAL, MAP_CELL_W, MARK_DOWN, OVERLAY_CONCRETE, OVERLAY_FLAG_SPOT, OVERLAY_NONE, OVERLAY_ROAD, OVERLAY_SQUISH,
  RTTI_OVERLAY, SHAPE_BUFFER_SIZE, SMUDGE_NONE,
  Adjacent_Cell, Cell_Coord, Cell_X, Coord_Cell, G, Ground, Map, ObjectClass, Overlays, OverlayTypeClass, Special, Untranslated, WWGetPrivateProfileEntries, WWGetPrivateProfileString, atoi,
  type ObjectTypeClass,
} from './all.ts'

const _face: readonly number[] = [FACING_N, FACING_E, FACING_S, FACING_W]

/** An overlay object exists only until it is placed. Then it is a type and a number of the cell. */
export class OverlayClass extends ObjectClass {
  /**
   * This is used to control the marking process of the overlay. If this is
   * set to a valid house number, then the cell that the overlay is marked down
   * upon will be flagged as being owned by the specified house.
   */
  static ToOwn: number = HOUSE_NONE // HousesType, 1 byte
  Class: OverlayTypeClass = null!

  /**
   * C++ new: null when the heap is full. The C++ then does not evaluate the arguments: where one draws a random number, the caller asks Overlays.Avail() first.
   * An overlay that went onto the map has been deleted again, and is returned all the same.
   */
  static New(type: number, pos: number = -1, house: number = HOUSE_NONE): OverlayClass | null {
    const object = Overlays.Allocate()
    if (object === null) return null
    object.IsActive = true
    object.Construct_Overlay(type, pos, house)
    return object
  }

  Construct_Overlay(type: number, pos: number = -1, house: number = HOUSE_NONE): void {
    this.Construct_Object()
    this.Class = OverlayTypeClass.As_Reference(type)
    if (pos !== -1) {
      OverlayClass.ToOwn = house
      this.Unlimbo(Cell_Coord(pos))
      OverlayClass.ToOwn = HOUSE_NONE
    }
  }

  Destruct_Overlay(): void {
    if (G.GameActive) this.Limbo()
    this.Destruct_Object()
  }

  /** C++ delete. */
  override Delete(): void {
    this.Destruct_Overlay()
    this.IsActive = false
    Overlays.Free(this)
  }

  // Never: nobody asks the type of an overlay
  override What_Am_I(): number {
    return RTTI_OVERLAY
  }

  static override Init(): void {
    Overlays.Free_All()
    OverlayClass.ToOwn = HOUSE_NONE // The C++ makes an overlay without a type here, and its constructor does this.
  }

  static Read_INI(buffer: string): void {
    const len = buffer.length + 2
    let buf = ''

    for (const entry of WWGetPrivateProfileEntries(OverlayClass.INI_Name(), SHAPE_BUFFER_SIZE - len, buffer)) {
      const cell = (atoi(entry) << 16) >> 16
      buf = WWGetPrivateProfileString(OverlayClass.INI_Name(), entry, null, 127, buffer) ?? buf
      const classid = OverlayTypeClass.From_Name(/[^,\n\r]+/.exec(buf)?.[0] ?? null)

      /*
      **	Don't allow placement of crates in the multiplayer scenarios.
      */
      if (classid !== OVERLAY_NONE && (G.GameToPlay === GAME_NORMAL || !OverlayTypeClass.As_Reference(classid).IsCrate)) {
        /*
        **	Don't allow placement of overlays on the top or bottom rows of
        **	the map.
        */
        if (cell >= MAP_CELL_W && cell <= MAP_CELL_TOTAL - MAP_CELL_W) {
          OverlayClass.New(classid, cell)
        }
      }
    }
  }

  static INI_Name(): string {
    return 'OVERLAY'
  }

  override Mark(mark: number): boolean {
    if (super.Mark(mark)) {
      if (mark === MARK_DOWN) {
        const cell = Coord_Cell(this.Coord)
        const cellptr = Map.Cell(cell)

        /*
        **	Road placement occurs in two steps. First the foundation is placed, but only
        **	on buildable terrain. Second, the road is completed, but only if the foundation
        **	was previously placed.
        */
        if (this.Class.Type === OVERLAY_ROAD) {
          // Never: nothing lays concrete
          if ((cellptr.Overlay === OVERLAY_ROAD && cellptr.OverlayData === 0) || (cellptr.Overlay === OVERLAY_NONE && cellptr.Is_Generally_Clear())) {
            if (cellptr.Overlay === OVERLAY_ROAD) {
              cellptr.OverlayData = 1
            } else {
              cellptr.OverlayData = 0
            }
            cellptr.Overlay = this.Class.Type
            cellptr.Redraw_Objects()
          }
        } else {
          /*
          **	Walls have special logic when they are marked down.
          */
          if (this.Class.IsWall) {
            if (cellptr.Is_Generally_Clear() && cellptr.Overlay !== OVERLAY_FLAG_SPOT) {
              cellptr.Overlay = this.Class.Type
              cellptr.OverlayData = 0
              cellptr.Redraw_Objects()
              cellptr.Wall_Update()

              /*
              **	Flag ownership of the cell if the 'global' ownership flag indicates that this
              **	is necessary for the overlay.
              */
              if (OverlayClass.ToOwn !== HOUSE_NONE) {
                cellptr.Owner = OverlayClass.ToOwn
              }
            } else {
              this.Delete()
              return false
            }
          } else {
            if ((cellptr.Overlay === OVERLAY_NONE || cellptr.Overlay === OVERLAY_SQUISH) && cellptr.Cell_Terrain() === null && Ground[cellptr.Land_Type()]!.Build) {
              /*
              **	Increment the global crate counter. This is used to regulate
              **	the crate generation.
              */
              if (this.Class.IsCrate) G.CrateCount++

              /*
              **	Don't show the squish unless the gross flag is active.
              */
              // The C++ does something else, and that stays: a squish is never placed, and with the gross flag nothing is.
              if (!Special.IsGross && this.Class.Type !== OVERLAY_SQUISH) {
                cellptr.Overlay = this.Class.Type
                cellptr.OverlayData = 0
              }
              cellptr.Redraw_Objects()
              if (this.Class.Land === LAND_TIBERIUM) {
                cellptr.OverlayData = 1
                cellptr.Tiberium_Adjust()
              } else {
                if (this.Class.Type === OVERLAY_CONCRETE) {
                  let newcell: number

                  /*
                  **	Smudges go away when concrete is laid down.
                  */
                  // Never: nothing lays concrete
                  cellptr.Smudge = SMUDGE_NONE
                  cellptr.SmudgeData = 0
                  cellptr.Concrete_Calc()

                  /*
                  **	Possibly add concrete to adjacent cells depending on whether this
                  **	concrete is in an odd or even row.
                  */
                  if (Cell_X(cell) & 0x01) {
                    newcell = Adjacent_Cell(cellptr.Cell_Number(), FACING_W)
                  } else {
                    newcell = Adjacent_Cell(cellptr.Cell_Number(), FACING_E)
                  }
                  if (Map.Cell(newcell).Overlay !== OVERLAY_CONCRETE) {
                    this.Class.Create_And_Place(newcell)
                  }

                  /*
                  **	The display attributes must be recalculated for all adjacent
                  **	cells since their shape can be altered by the presence of
                  **	concrete at this location.
                  */
                  for (let index = 0; index < _face.length; index++) {
                    cellptr.Adjacent_Cell(_face[index]!).Concrete_Calc()
                  }
                }
              }
            }
          }

          /*
          **	*****  Is this really needed?
          */
          cellptr.Recalc_Attributes()
        }
        this.Delete()
        return true
      }
    }
    return false
  }

  override Class_Of(): ObjectTypeClass {
    return this.Class
  }

  override Draw_It(arg0: number, arg1: number, arg2: number): void {
    throw new Untranslated('OverlayClass::Draw_It') // drawing
  }
}

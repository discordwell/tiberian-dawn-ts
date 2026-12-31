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

// Translated to TypeScript and changed: SMUDGE.CPP and its header.

import {
  HOUSE_NONE, MAP_CELL_W, MARK_DOWN, OVERLAY_NONE, RTTI_SMUDGE, SHAPE_BUFFER_SIZE, SMUDGE_CRATER1, SMUDGE_NONE,
  CellClass, Cell_Coord, Coord_Cell, G, Map, ObjectClass, OverlayTypeClass, Smudges, SmudgeTypeClass, Untranslated, WWGetPrivateProfileEntries, WWGetPrivateProfileString, atoi,
  type ObjectTypeClass,
} from './all.ts'

/**
 * This is the transitory form for smudges. They exist as independent objects
 * only in the transition stage from creation to placement upon the map. Once
 * they are placed on the map, they merely become 'smudges' in the cell data. This
 * object is then destroyed.
 */
export class SmudgeClass extends ObjectClass {
  static ToOwn: number = HOUSE_NONE // HousesType, 1 byte
  Class: SmudgeTypeClass = null!

  /**
   * C++ new: null when the heap is full. The C++ then does not evaluate the arguments: where one draws a random number, the caller asks Smudges.Avail() first.
   * A smudge that went onto the map has been deleted again, and is returned all the same. `pos` is a COORDINATE, or -1 for a smudge that stays off the map.
   */
  static New(type: number, pos: number = -1, house: number = HOUSE_NONE): SmudgeClass | null {
    const object = Smudges.Allocate()
    if (object === null) return null
    object.IsActive = true
    object.Construct_Smudge(type, pos, house)
    return object
  }

  Construct_Smudge(type: number, pos: number = -1, house: number = HOUSE_NONE): void {
    this.Construct_Object()
    this.Class = SmudgeTypeClass.As_Reference(type)
    if (pos !== -1) {
      SmudgeClass.ToOwn = house
      if (!this.Unlimbo(pos)) {
        this.Delete()
      }
      SmudgeClass.ToOwn = HOUSE_NONE
    }
  }

  Destruct_Smudge(): void {
    if (G.GameActive) this.Limbo()
    this.Destruct_Object()
  }

  /** C++ delete. */
  override Delete(): void {
    this.Destruct_Smudge()
    this.IsActive = false
    Smudges.Free(this)
  }

  // Never: nobody asks the type of a scar in the ground
  override What_Am_I(): number {
    return RTTI_SMUDGE
  }

  static override Init(): void {
    Smudges.Free_All()
  }

  static Read_INI(buffer: string): void {
    const len = buffer.length + 2
    let buf = ''

    for (const entry of WWGetPrivateProfileEntries(SmudgeClass.INI_Name(), SHAPE_BUFFER_SIZE - len, buffer)) {
      buf = WWGetPrivateProfileString(SmudgeClass.INI_Name(), entry, null, 127, buffer) ?? buf
      const tokens = buf.split(',').filter((token) => token !== '') // strtok skips empty ones
      buf = tokens[0] ?? '' // and cuts the text off behind the first.
      const smudge = SmudgeTypeClass.From_Name(tokens[0] ?? null)
      if (smudge !== SMUDGE_NONE) {
        if (tokens[1] !== undefined) {
          let data = 0
          const cell = (atoi(tokens[1]) << 16) >> 16
          if (tokens[2] !== undefined) data = atoi(tokens[2])
          SmudgeClass.New(smudge, Cell_Coord(cell))
          if (Map.Cell(cell).Smudge === smudge && data !== 0) {
            Map.Cell(cell).SmudgeData = data & 0xFF
          }
        }
      }
    }
  }

  static INI_Name(): string {
    return 'SMUDGE'
  }

  override Class_Of(): ObjectTypeClass {
    return this.Class
  }

  override Mark(mark: number): boolean {
    if (super.Mark(mark)) {
      if (mark === MARK_DOWN) {
        const origin = Coord_Cell(this.Coord)

        for (let w = 0; w < this.Class.Width; w++) {
          for (let h = 0; h < this.Class.Height; h++) {
            const newcell = ((origin + w + h * MAP_CELL_W) << 16) >> 16
            if (Map.In_Radar(newcell)) {
              const cell = Map.Cell(newcell)

              if (this.Class.IsBib) {
                cell.Smudge = this.Class.Type
                cell.SmudgeData = (w + h * this.Class.Width) & 0xFF
                cell.Owner = SmudgeClass.ToOwn
              } else {
                if (cell.Is_Generally_Clear()) {
                  if (this.Class.IsCrater && cell.Smudge !== SMUDGE_NONE && SmudgeTypeClass.As_Reference(cell.Smudge).IsCrater) {
                    cell.SmudgeData = (cell.SmudgeData + 1) & 0xFF
                    cell.SmudgeData = Math.min(cell.SmudgeData, 4)
                  }

                  if (cell.Smudge === SMUDGE_NONE) {
                    /*
                    **	Special selection of a crater that starts as close to the
                    **	specified coordinate as possible.
                    */
                    if (this.Class.IsCrater) {
                      cell.Smudge = SMUDGE_CRATER1 + CellClass.Spot_Index(this.Coord)
                    } else {
                      cell.Smudge = this.Class.Type
                    }
                    cell.SmudgeData = 0
                  }
                }
              }

              /*
              **	Flag everything that might be overlapping this cell to redraw itself.
              */
              cell.Redraw_Objects()
            }
          }
        }

        /*
        **	Whether it was successful in placing, or not, delete the smudge object. It isn't
        **	needed once the map has been updated with the proper smudge data.
        */
        this.Delete()
        return true
      }
    }
    return false
  }

  override Draw_It(arg0: number, arg1: number, arg2: number): void {
    throw new Untranslated('SmudgeClass::Draw_It') // drawing
  }

  /**
   * Removes a building's bib from the map. This works on a temporary bib object, which is made for the sole purpose of calling
   * this and is deleted immediately afterward.
   */
  Disown(cell: number): void {
    if (this.Class.IsBib) {
      for (let w = 0; w < this.Class.Width; w++) {
        for (let h = 0; h < this.Class.Height; h++) {
          const cellptr = Map.Cell(cell + w + h * MAP_CELL_W)

          if (cellptr.Overlay === OVERLAY_NONE || !OverlayTypeClass.As_Reference(cellptr.Overlay).IsWall) {
            cellptr.Smudge = SMUDGE_NONE
            cellptr.SmudgeData = 0
            cellptr.Owner = HOUSE_NONE
            cellptr.Redraw_Objects()
          }
        }
      }
    }
  }
}

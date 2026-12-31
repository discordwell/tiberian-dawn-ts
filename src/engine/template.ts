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

// Translated to TypeScript and changed: TEMPLATE.CPP and its header.

import {
  KIND_TEMPLATE, MAP_CELL_W, MARK_DOWN, MARK_UP, RTTI_TEMPLATE, SHAPE_BUFFER_SIZE, TEMPLATE_CLEAR1, TEMPLATE_NONE,
  Build_Target, Cell_Coord, Coord_Cell, G, Map, ObjectClass, Templates, TemplateTypeClass, Untranslated, WWGetPrivateProfileEntries, WWGetPrivateProfileString, atoi,
  type ObjectTypeClass,
} from './all.ts'
import { Get_Icon_Set_Map } from '../formats/iconset.ts'

export const TemplateStatics = {
  /** Set while a template that went onto the map is deleted, so that this does not lift it from the map again. */
  noup: false,
}

/**
 * Template objects function congruously to carpet on a floor. They have no depth, but merely control the icon to be rendered
 * as the cell's bottom most layer.
 */
// Never: every map of the discs has its .BIN
export class TemplateClass extends ObjectClass {
  Class: TemplateTypeClass = null!

  /**
   * C++ new: null when the heap is full. The C++ then does not evaluate the arguments: where one draws a random number, the caller asks Templates.Avail() first.
   * A template that went onto the map has been deleted again, and is returned all the same.
   */
  static New(type: number, pos: number = -1): TemplateClass | null {
    const object = Templates.Allocate()
    if (object === null) return null
    object.IsActive = true
    object.Construct_Template(type, pos)
    return object
  }

  Construct_Template(type: number, pos: number = -1): void {
    this.Construct_Object()
    this.Class = TemplateTypeClass.As_Reference(type)
    if (pos !== -1) {
      this.Unlimbo(Cell_Coord(pos))
    }
  }

  Destruct_Template(): void {
    if (G.GameActive) this.Limbo()
    this.Destruct_Object()
  }

  /** C++ delete. */
  override Delete(): void {
    this.Destruct_Template()
    this.IsActive = false
    Templates.Free(this)
  }

  override What_Am_I(): number {
    return RTTI_TEMPLATE
  }

  static override Init(): void {
    Templates.Free_All()
  }

  override Class_Of(): ObjectTypeClass {
    return this.Class
  }

  override Draw_It(arg0: number, arg1: number, arg2: number): void {
    throw new Untranslated('TemplateClass::Draw_It') // drawing
  }

  override Mark(mark: number): boolean {
    const iset = this.Class.Get_Image_Data()
    if (iset !== null && super.Mark(mark)) {
      const map = Get_Icon_Set_Map(iset)

      for (let y = 0; y < this.Class.Height; y++) {
        for (let x = 0; x < this.Class.Width; x++) {
          const cell = ((Coord_Cell(this.Coord) + y * MAP_CELL_W + x) << 16) >> 16
          if (Map.In_Radar(cell)) {
            const cellptr = Map.Cell(cell)
            const number = y * this.Class.Width + x

            /*
            **	Determine if this logical icon actually maps to a real icon. If no real
            **	icon is associated with this logical position, then don't do any action
            **	since none is required.
            */
            const real = map[number] !== 0xFF

            if (real) {
              /*
              **	Lift the terrain object from the map.
              */
              if (mark === MARK_UP && !TemplateStatics.noup) {
                if (cellptr.TType === this.Class.Type && cellptr.TIcon === number) {
                  cellptr.TType = TEMPLATE_NONE
                  cellptr.TIcon = 0
                }
              }

              /*
              **	Place the terrain object down.
              */
              if (mark === MARK_DOWN) {
                if (this.Class.Type === TEMPLATE_CLEAR1) {
                  cellptr.TType = TEMPLATE_NONE
                  cellptr.TIcon = 0
                } else {
                  cellptr.TType = this.Class.Type
                  cellptr.TIcon = number & 0xFF
                }
              }

              cellptr.Redraw_Objects()
              cellptr.Recalc_Attributes()
            }
          }
        }
      }

      /*
      **	When marking this template down onto the map, the map template numbers are update
      **	but the template is removed from existence. Make sure that the deletion of the
      **	template object doesn't also lift the template numbers up from the map.
      */
      if (mark === MARK_DOWN) {
        TemplateStatics.noup = true
        this.Delete()
        TemplateStatics.noup = false
      }
      return true
    }
    return false
  }

  override As_Target(): number {
    return Build_Target(KIND_TEMPLATE, Templates.ID(this))
  }

  static Read_INI(buffer: string): void {
    const len = buffer.length + 2
    let buf = ''

    for (const entry of WWGetPrivateProfileEntries(TemplateClass.INI_Name(), SHAPE_BUFFER_SIZE - len, buffer)) {
      const cell = (atoi(entry) << 16) >> 16
      buf = WWGetPrivateProfileString(TemplateClass.INI_Name(), entry, null, 127, buffer) ?? buf
      const temp = TemplateTypeClass.From_Name(/[^,\r\n]+/.exec(buf)?.[0] ?? null)
      if (temp !== TEMPLATE_NONE) {
        TemplateClass.New(temp, cell)
      }
    }
  }

  static INI_Name(): string {
    return 'TEMPLATE'
  }
}

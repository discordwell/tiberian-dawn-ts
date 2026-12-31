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

// Translated to TypeScript and changed: SDATA.CPP and its header.

import {
  G, ObjectTypeClass, Untranslated, Theaters, Cell_Coord, SmudgeClass,
  ARMOR_NONE, HOUSE_NONE, MAP_CELL_W, REFRESH_EOL, RTTI_SMUDGETYPE, SMUDGE_BIB1, SMUDGE_BIB2, SMUDGE_BIB3, SMUDGE_COUNT, SMUDGE_CRATER1,
  SMUDGE_CRATER2, SMUDGE_CRATER3, SMUDGE_CRATER4, SMUDGE_CRATER5, SMUDGE_CRATER6, SMUDGE_FIRST, SMUDGE_NONE, SMUDGE_SCORCH1, SMUDGE_SCORCH2,
  SMUDGE_SCORCH3, SMUDGE_SCORCH4, SMUDGE_SCORCH5, SMUDGE_SCORCH6, TXT_BIB, TXT_CRATER, TXT_SCORCH,
  type HouseClass, type ObjectClass,
} from './all.ts'
import { MixFileClass } from '../formats/mixfile.ts'

/** One list for all types: the next call of Occupy_List writes over it. */
const _occupy: number[] = new Array(4 * 4).fill(0)

export class SmudgeTypeClass extends ObjectTypeClass {
  Type: number = 0 // SmudgeType, 1 byte
  FullName: number = 0
  /** In cells. */
  Width: number = 0
  Height: number = 0
  /** Whether a second crater can make it a bigger one. */
  IsCrater: boolean = false
  /** Whether it is the piece of road in front of a building. */
  IsBib: boolean = false
  static Pointers: readonly SmudgeTypeClass[] = []

  constructor(smudge: number, ininame: string, fullname: number, width: number, height: number, isbib: boolean, iscrater: boolean) {
    super(false, false, false, true, false, false, true, true, fullname, ininame, ARMOR_NONE, 0)
    this.IsBib = isbib
    this.Width = width
    this.Height = height
    this.IsCrater = iscrater
    this.Type = smudge
  }

  // Never: nobody asks the type of a scar in the ground
  override What_Am_I(): number {
    return RTTI_SMUDGETYPE
  }

  static From_Name(name: string | null): number {
    if (name !== null) {
      for (let index = SMUDGE_FIRST; index < SMUDGE_COUNT; index++) {
        if (SmudgeTypeClass.As_Reference(index).IniName.toLowerCase() === name.toLowerCase()) {
          return index
        }
      }
    }
    return SMUDGE_NONE // Never: no mission of the discs has an unknown name
  }

  static As_Reference(type: number): SmudgeTypeClass {
    return SmudgeTypeClass.Pointers[type]!
  }

  static Init(theater: number): void {
    if (theater !== G.LastTheater) {
      for (let index = SMUDGE_FIRST; index < SMUDGE_COUNT; index++) {
        const smudge = SmudgeTypeClass.As_Reference(index)

        smudge.ImageData = MixFileClass.Retrieve(`${smudge.IniName}.${Theaters[theater]!.Suffix}`)
      }
    }
  }

  static override One_Time(): void {}

  // Never: only the editor asked for this
  override Create_And_Place(cell: number, house: number = HOUSE_NONE): boolean {
    if (SmudgeClass.New(this.Type, Cell_Coord(cell)) !== null) {
      return true
    }
    return false
  }

  // Never: only the editor asked for this
  override Create_One_Of(arg0: HouseClass | null): ObjectClass | null {
    return SmudgeClass.New(this.Type, -1)
  }

  override Occupy_List(placement: boolean = false): readonly number[] | null {
    let ptr = 0

    for (let x = 0; x < this.Width; x++) {
      for (let y = 0; y < this.Height; y++) {
        _occupy[ptr++] = x + y * MAP_CELL_W
      }
    }
    _occupy[ptr] = REFRESH_EOL
    return _occupy
  }

  // Never: only the editor asked for this
  override Overlap_List(): readonly number[] | null {
    return this.Occupy_List()
  }

  // sdata.cpp:446
  Draw_It(x: number, y: number, data: number): void {
    throw new Untranslated('SmudgeTypeClass::Draw_It') // drawing
  }
}

// smudge, ininame, fullname, width, height, isbib, iscrater
const Crater1 = new SmudgeTypeClass(SMUDGE_CRATER1, 'CR1', TXT_CRATER, 1, 1, false, true)
const Crater2 = new SmudgeTypeClass(SMUDGE_CRATER2, 'CR2', TXT_CRATER, 1, 1, false, true)
const Crater3 = new SmudgeTypeClass(SMUDGE_CRATER3, 'CR3', TXT_CRATER, 1, 1, false, true)
const Crater4 = new SmudgeTypeClass(SMUDGE_CRATER4, 'CR4', TXT_CRATER, 1, 1, false, true)
const Crater5 = new SmudgeTypeClass(SMUDGE_CRATER5, 'CR5', TXT_CRATER, 1, 1, false, true)
const Crater6 = new SmudgeTypeClass(SMUDGE_CRATER6, 'CR6', TXT_CRATER, 1, 1, false, true)
const Scorch1 = new SmudgeTypeClass(SMUDGE_SCORCH1, 'SC1', TXT_SCORCH, 1, 1, false, false)
const Scorch2 = new SmudgeTypeClass(SMUDGE_SCORCH2, 'SC2', TXT_SCORCH, 1, 1, false, false)
const Scorch3 = new SmudgeTypeClass(SMUDGE_SCORCH3, 'SC3', TXT_SCORCH, 1, 1, false, false)
const Scorch4 = new SmudgeTypeClass(SMUDGE_SCORCH4, 'SC4', TXT_SCORCH, 1, 1, false, false)
const Scorch5 = new SmudgeTypeClass(SMUDGE_SCORCH5, 'SC5', TXT_SCORCH, 1, 1, false, false)
const Scorch6 = new SmudgeTypeClass(SMUDGE_SCORCH6, 'SC6', TXT_SCORCH, 1, 1, false, false)
const Bibx1 = new SmudgeTypeClass(SMUDGE_BIB1, 'BIB1', TXT_BIB, 4, 2, true, false)
const Bibx2 = new SmudgeTypeClass(SMUDGE_BIB2, 'BIB2', TXT_BIB, 3, 2, true, false)
const Bibx3 = new SmudgeTypeClass(SMUDGE_BIB3, 'BIB3', TXT_BIB, 2, 2, true, false)

/** By SmudgeType. */
SmudgeTypeClass.Pointers = [
  Crater1, Crater2, Crater3, Crater4, Crater5, Crater6, Scorch1, Scorch2, Scorch3, Scorch4, Scorch5, Scorch6, Bibx1, Bibx2, Bibx3,
]

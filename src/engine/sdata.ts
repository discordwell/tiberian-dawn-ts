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
  ARMOR_NONE, HOUSE_NONE, ObjectTypeClass, Untranslated, type HouseClass, type ObjectClass,
} from './all.ts'

export class SmudgeTypeClass extends ObjectTypeClass {
  Type: number = 0 // SmudgeType, 1 byte
  FullName: number = 0
  Width: number = 0
  Height: number = 0
  IsCrater: boolean = false
  IsBib: boolean = false
  static Pointers: (SmudgeTypeClass | null)[] = Array.from({ length: 15 }, () => null)

  constructor(smudge: number, ininame: string, fullname: number, width: number, height: number, isbib: boolean, iscrater: boolean) {
    super(false, false, false, true, false, false, true, true, fullname, ininame, ARMOR_NONE, 0)
    this.IsBib = isbib
    this.Width = width
    this.Height = height
    this.IsCrater = iscrater
    this.Type = smudge
  }

  // type.h:1949
  override What_Am_I(): number {
    throw new Untranslated('SmudgeTypeClass::What_Am_I')
  }

  // sdata.cpp:245
  static From_Name(name: string | null): number {
    throw new Untranslated('SmudgeTypeClass::From_Name')
  }

  // type.h:1952
  static As_Reference(type: number): SmudgeTypeClass {
    throw new Untranslated('SmudgeTypeClass::As_Reference')
  }

  // sdata.cpp:305
  static Init(theater: number): void {
    throw new Untranslated('SmudgeTypeClass::Init')
  }

  // sdata.cpp:470
  static override One_Time(): void {
    throw new Untranslated('SmudgeTypeClass::One_Time')
  }

  // type.h:1955
  static Prep_For_Add(): void {
    throw new Untranslated('SmudgeTypeClass::Prep_For_Add')
  }

  // sdata.cpp:398
  override Create_And_Place(cell: number, house: number = HOUSE_NONE): boolean {
    throw new Untranslated('SmudgeTypeClass::Create_And_Place')
  }

  // sdata.cpp:425
  override Create_One_Of(arg0: HouseClass | null): ObjectClass | null {
    throw new Untranslated('SmudgeTypeClass::Create_One_Of')
  }

  // sdata.cpp:275
  override Occupy_List(placement: boolean = false): readonly number[] | null {
    throw new Untranslated('SmudgeTypeClass::Occupy_List')
  }

  // type.h:1960
  override Overlap_List(): readonly number[] | null {
    throw new Untranslated('SmudgeTypeClass::Overlap_List')
  }

  // sdata.cpp:446
  Draw_It(x: number, y: number, data: number): void {
    throw new Untranslated('SmudgeTypeClass::Draw_It') // drawing
  }
}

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

// Translated to TypeScript and changed: CDATA.CPP and its header.

import {
  ARMOR_NONE, HOUSE_NONE, ObjectTypeClass, Untranslated, type HouseClass, type ObjectClass,
} from './all.ts'

export class TemplateTypeClass extends ObjectTypeClass {
  Type: number = 0 // TemplateType, 1 byte
  Theater: number = 0 // 8 bits, no sign
  Land: number = 0 // LandType, 1 byte
  FullName: number = 0
  Width: number = 0 // 8 bits, no sign
  Height: number = 0 // 8 bits, no sign
  AltLand: number = 0 // LandType, 1 byte
  AltIcons: readonly number[] | null = null
  static Pointers: (TemplateTypeClass | null)[] = Array.from({ length: 216 }, () => null)

  constructor(iconset: number, theater: number, ininame: string, fullname: number, land: number, width: number, height: number, altland: number, alticons: readonly number[] | null) {
    super(false, false, false, true, false, false, true, true, fullname, ininame, ARMOR_NONE, 0)
    this.Theater = theater
    this.AltIcons = alticons
    this.AltLand = altland
    this.Type = iconset
    this.Land = land
    this.Width = width
    this.Height = height
  }

  // type.h:1476
  override What_Am_I(): number {
    throw new Untranslated('TemplateTypeClass::What_Am_I')
  }

  // cdata.cpp:2528
  static From_Name(name: string | null): number {
    throw new Untranslated('TemplateTypeClass::From_Name')
  }

  // type.h:1479
  static As_Reference(type: number): TemplateTypeClass {
    throw new Untranslated('TemplateTypeClass::As_Reference')
  }

  // cdata.cpp:2598
  static Init(theater: number): void {
    throw new Untranslated('TemplateTypeClass::Init')
  }

  // cdata.cpp:2767
  static override One_Time(): void {
    throw new Untranslated('TemplateTypeClass::One_Time')
  }

  // type.h:1482
  static Prep_For_Add(): void {
    throw new Untranslated('TemplateTypeClass::Prep_For_Add')
  }

  // type.h:1484
  override Coord_Fixup(coord: number): number {
    throw new Untranslated('TemplateTypeClass::Coord_Fixup')
  }

  // cdata.cpp:2724
  override Create_And_Place(cell: number, house: number = HOUSE_NONE): boolean {
    throw new Untranslated('TemplateTypeClass::Create_And_Place')
  }

  // cdata.cpp:2749
  override Create_One_Of(arg0: HouseClass | null): ObjectClass | null {
    throw new Untranslated('TemplateTypeClass::Create_One_Of')
  }

  // cdata.cpp:2559
  override Occupy_List(placement: boolean = false): readonly number[] | null {
    throw new Untranslated('TemplateTypeClass::Occupy_List')
  }
}

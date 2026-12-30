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

// Translated to TypeScript and changed: TDATA.CPP and its header.

import {
  ObjectTypeClass, THEATER_TEMPERATE, Untranslated, type HouseClass, type ObjectClass,
} from './all.ts'

export class TerrainTypeClass extends ObjectTypeClass {
  Type: number = 0 // TerrainType, 1 byte
  IsDestroyable: boolean = false
  IsTransformable: boolean = false
  IsTiberiumSpawn: boolean = false
  FullName: number = 0 // 16 bits, with a sign
  CenterBase: number = 0 // COORDINATE
  Theater: number = 0 // 8 bits, no sign
  Occupy: readonly number[] | null = null // 16 bits, with a sign
  Overlap: readonly number[] | null = null // 16 bits, with a sign
  static Pointers: (TerrainTypeClass | null)[] = Array.from({ length: 32 }, () => null)

  constructor(terrain: number, theater: number, centerbase: number, is_spawn: boolean, is_destroyable: boolean, is_transformable: boolean, is_flammable: boolean, is_crushable: boolean, is_selectable: boolean, is_legal_target: boolean, is_insignificant: boolean, is_immune: boolean, ininame: string, fullname: number, strength: number, armor: number, occupy: readonly number[] | null, overlap: readonly number[] | null) {
    super(true, is_flammable, is_crushable, true, is_selectable, is_legal_target, is_insignificant, is_immune, fullname, ininame, armor, strength)
    this.CenterBase = centerbase
    this.IsTiberiumSpawn = is_spawn
    this.IsDestroyable = is_destroyable
    this.IsTransformable = is_transformable
    this.Theater = theater
    this.Type = terrain
    this.Occupy = occupy
    this.Overlap = overlap
  }

  // type.h:1399
  override What_Am_I(): number {
    throw new Untranslated('TerrainTypeClass::What_Am_I')
  }

  // tdata.cpp:898
  static From_Name(name: string | null): number {
    throw new Untranslated('TerrainTypeClass::From_Name')
  }

  // type.h:1402
  static As_Reference(type: number): TerrainTypeClass {
    throw new Untranslated('TerrainTypeClass::As_Reference')
  }

  // tdata.cpp:851
  static Init(theater: number = THEATER_TEMPERATE): void {
    throw new Untranslated('TerrainTypeClass::Init')
  }

  // type.h:1404
  static override One_Time(): void {
    throw new Untranslated('TerrainTypeClass::One_Time')
  }

  // type.h:1405
  static Prep_For_Add(): void {
    throw new Untranslated('TerrainTypeClass::Prep_For_Add')
  }

  // type.h:1407
  override Coord_Fixup(coord: number): number {
    throw new Untranslated('TerrainTypeClass::Coord_Fixup')
  }

  // tdata.cpp:978
  override Create_And_Place(cell: number, house: number): boolean {
    throw new Untranslated('TerrainTypeClass::Create_And_Place')
  }

  // tdata.cpp:1004
  override Create_One_Of(arg0: HouseClass | null): ObjectClass | null {
    throw new Untranslated('TerrainTypeClass::Create_One_Of')
  }

  // tdata.cpp:1010
  override Occupy_List(placement: boolean = false): readonly number[] | null {
    throw new Untranslated('TerrainTypeClass::Occupy_List')
  }

  // tdata.cpp:1021
  override Overlap_List(): readonly number[] | null {
    throw new Untranslated('TerrainTypeClass::Overlap_List')
  }
}

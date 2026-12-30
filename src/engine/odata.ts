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

// Translated to TypeScript and changed: ODATA.CPP and its header.

import {
  ARMOR_NONE, HOUSE_NONE, ObjectTypeClass, Untranslated, type HouseClass, type ObjectClass,
} from './all.ts'

export class OverlayTypeClass extends ObjectTypeClass {
  Type: number = 0 // OverlayType, 1 byte
  FullName: number = 0
  Land: number = 0 // LandType, 1 byte
  DamageLevels: number = 0
  DamagePoints: number = 0
  IsTheater: boolean = false
  IsWall: boolean = false
  IsHigh: boolean = false
  IsTiberium: boolean = false
  IsWooden: boolean = false
  IsCrate: boolean = false
  IsRadarVisible: boolean = false
  static Pointers: (OverlayTypeClass | null)[] = Array.from({ length: 30 }, () => null)

  constructor(iconset: number, ininame: string, fullname: number, ground: number, damagelevels: number, damagepoints: number, isradarvisible: boolean, iswooden: boolean, istarget: boolean, iscrushable: boolean, istiberium: boolean, high: boolean, theater: boolean, walltype: boolean, iscrate: boolean) {
    super(false, false, iscrushable, true, false, istarget, true, false, fullname, ininame, ARMOR_NONE, 0)
    this.IsRadarVisible = isradarvisible
    this.IsCrate = iscrate
    this.IsWooden = iswooden
    this.IsHigh = high
    this.IsTheater = theater
    this.IsTiberium = istiberium
    this.Type = iconset
    this.Land = ground
    this.IsWall = walltype
    this.DamageLevels = damagelevels
    this.DamagePoints = damagepoints
  }

  // type.h:1876
  override What_Am_I(): number {
    throw new Untranslated('OverlayTypeClass::What_Am_I')
  }

  // odata.cpp:695
  static From_Name(name: string | null): number {
    throw new Untranslated('OverlayTypeClass::From_Name')
  }

  // type.h:1879
  static As_Reference(type: number): OverlayTypeClass {
    throw new Untranslated('OverlayTypeClass::As_Reference')
  }

  // odata.cpp:905
  static Init(theater: number): void {
    throw new Untranslated('OverlayTypeClass::Init')
  }

  // odata.cpp:673
  static override One_Time(): void {
    throw new Untranslated('OverlayTypeClass::One_Time')
  }

  // type.h:1882
  static Prep_For_Add(): void {
    throw new Untranslated('OverlayTypeClass::Prep_For_Add')
  }

  // type.h:1884
  override Coord_Fixup(coord: number): number {
    throw new Untranslated('OverlayTypeClass::Coord_Fixup')
  }

  // odata.cpp:834
  override Create_And_Place(cell: number, house: number = HOUSE_NONE): boolean {
    throw new Untranslated('OverlayTypeClass::Create_And_Place')
  }

  // odata.cpp:859
  override Create_One_Of(arg0: HouseClass | null): ObjectClass | null {
    throw new Untranslated('OverlayTypeClass::Create_One_Of')
  }

  // odata.cpp:726
  override Occupy_List(placement: boolean = false): readonly number[] | null {
    throw new Untranslated('OverlayTypeClass::Occupy_List')
  }

  // odata.cpp:883
  Draw_It(x: number, y: number, data: number): void {
    throw new Untranslated('OverlayTypeClass::Draw_It') // drawing
  }

  // odata.cpp:747
  Radar_Icon(data: number): Uint8Array | null {
    throw new Untranslated('OverlayTypeClass::Radar_Icon')
  }
}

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

// Translated to TypeScript and changed: BBDATA.CPP and its header.

import {
  ARMOR_NONE, HOUSE_NONE, ObjectTypeClass, TXT_NONE, Untranslated, type HouseClass, type ObjectClass,
} from './all.ts'

export class BulletTypeClass extends ObjectTypeClass {
  IsHigh: boolean = false
  IsArcing: boolean = false
  IsHoming: boolean = false
  IsDropping: boolean = false
  IsInvisible: boolean = false
  IsProximityArmed: boolean = false
  IsFlameEquipped: boolean = false
  IsFueled: boolean = false
  IsFaceless: boolean = false
  IsInaccurate: boolean = false
  IsTranslucent: boolean = false
  IsAntiAircraft: boolean = false
  Type: number = 0 // BulletType, 1 byte
  MaxSpeed: number = 0 // MPHType, 1 byte
  Warhead: number = 0 // WarheadType, 1 byte
  Explosion: number = 0 // AnimType, 1 byte
  ROT: number = 0 // 8 bits, no sign
  Arming: number = 0
  Range: number = 0
  static Pointers: (BulletTypeClass | null)[] = Array.from({ length: 19 }, () => null)

  constructor(type: number, ininame: string, is_high: boolean, is_homing: boolean, is_arcing: boolean, is_dropping: boolean, is_invisible: boolean, is_proximity_armed: boolean, is_flame_equipped: boolean, is_fueled: boolean, is_faceless: boolean, is_inaccurate: boolean, is_translucent: boolean, is_antiaircraft: boolean, arming: number, range: number, maxspeed: number, rot: number, warhead: number, explosion: number) {
    super(true, false, false, true, false, false, true, true, TXT_NONE, ininame, ARMOR_NONE, 0)
    this.Explosion = explosion
    this.IsHigh = is_high
    this.IsAntiAircraft = is_antiaircraft
    this.IsTranslucent = is_translucent
    this.IsArcing = is_arcing
    this.IsHoming = is_homing
    this.IsDropping = is_dropping
    this.IsInvisible = is_invisible
    this.IsProximityArmed = is_proximity_armed
    this.IsFlameEquipped = is_flame_equipped
    this.IsFueled = is_fueled
    this.IsFaceless = is_faceless
    this.IsInaccurate = is_inaccurate
    this.Type = type
    this.Warhead = warhead
    this.MaxSpeed = maxspeed
    this.ROT = rot
    this.Arming = arming
    this.Range = range
  }

  // type.h:1316
  override What_Am_I(): number {
    throw new Untranslated('BulletTypeClass::What_Am_I')
  }

  // type.h:1318
  static As_Reference(type: number): BulletTypeClass {
    throw new Untranslated('BulletTypeClass::As_Reference')
  }

  // type.h:1319
  static Init(arg0: number): void {
    throw new Untranslated('BulletTypeClass::Init')
  }

  // bbdata.cpp:583
  static override One_Time(): void {
    throw new Untranslated('BulletTypeClass::One_Time')
  }

  // type.h:1322
  override Create_And_Place(arg0: number, arg1: number = HOUSE_NONE): boolean {
    throw new Untranslated('BulletTypeClass::Create_And_Place')
  }

  // type.h:1323
  override Create_One_Of(arg0: HouseClass | null): ObjectClass | null {
    throw new Untranslated('BulletTypeClass::Create_One_Of')
  }
}

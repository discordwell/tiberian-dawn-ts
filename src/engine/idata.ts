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

// Translated to TypeScript and changed: IDATA.CPP and its header.

import {
  DO_COUNT, DoInfoStruct, ARMOR_NONE, TechnoTypeClass, Untranslated, type BuildingClass, type HouseClass, type ObjectClass, type Ref,
} from './all.ts'

export class InfantryTypeClass extends TechnoTypeClass {
  static Pointers: (InfantryTypeClass | null)[] = Array.from({ length: 20 }, () => null)
  IsFemale: boolean = false
  IsCrawling: boolean = false
  IsCapture: boolean = false
  IsFraidyCat: boolean = false
  IsCivilian: boolean = false
  Type: number = 0 // InfantryType, 1 byte
  /** By DoType. */
  DoControls: DoInfoStruct[] = Array.from({ length: DO_COUNT }, () => new DoInfoStruct())
  FireLaunch: number = 0 // 8 bits, with a sign
  ProneLaunch: number = 0 // 8 bits, with a sign

  constructor(type: number, name: number, ininame: string, level: number, pre: number, is_female: boolean, is_leader: boolean, is_crawling: boolean, is_civilian: boolean, is_nominal: boolean, is_fraidycat: boolean, is_capture: boolean, is_theater: boolean, ammo: number, do_table: readonly number[] | null, firelaunch: number, pronelaunch: number, strength: number, sightrange: number, cost: number, scenario: number, risk: number, reward: number, ownable: number, primary: number, secondary: number, maxspeed: number) {
    super(name, ininame, level, pre, is_leader, true, is_nominal, false, false, true, true, true, true, false, false, is_theater, false, false, false, true, false, ammo, strength, maxspeed, sightrange, cost, scenario, risk, reward, ownable, primary, secondary, ARMOR_NONE)
    this.IsFemale = is_female
    this.IsCrawling = is_crawling
    this.IsCapture = is_capture
    this.IsFraidyCat = is_fraidycat
    this.IsCivilian = is_civilian
    this.Type = type
    this.FireLaunch = firelaunch
    this.ProneLaunch = pronelaunch
    for (let i = 0; i < DO_COUNT; i++) {
      const [Frame, Count, Jump] = do_table!.slice(i * 3, i * 3 + 3) as [number, number, number]
      Object.assign(this.DoControls[i]!, { Frame, Count: Count & 0xFF, Jump: Jump & 0xFF })
    }
  }

  // type.h:1144
  override What_Am_I(): number {
    throw new Untranslated('InfantryTypeClass::What_Am_I')
  }

  // idata.cpp:1967
  static From_Name(name: string | null): number {
    throw new Untranslated('InfantryTypeClass::From_Name')
  }

  // type.h:1147
  static As_Reference(type: number): InfantryTypeClass {
    throw new Untranslated('InfantryTypeClass::As_Reference')
  }

  // idata.cpp:2046
  static Init(theater: number): void {
    throw new Untranslated('InfantryTypeClass::Init')
  }

  // idata.cpp:1995
  static override One_Time(): void {
    throw new Untranslated('InfantryTypeClass::One_Time')
  }

  // type.h:1150
  static Prep_For_Add(): void {
    throw new Untranslated('InfantryTypeClass::Prep_For_Add')
  }

  // type.h:1152
  override Dimensions(width: Ref<number>, height: Ref<number>): void {
    throw new Untranslated('InfantryTypeClass::Dimensions')
  }

  // idata.cpp:1848
  override Create_And_Place(cell: number, house: number): boolean {
    throw new Untranslated('InfantryTypeClass::Create_And_Place')
  }

  // idata.cpp:1824
  override Create_One_Of(house: HouseClass | null): ObjectClass | null {
    throw new Untranslated('InfantryTypeClass::Create_One_Of')
  }

  // idata.cpp:1881
  override Occupy_List(placement: boolean = false): readonly number[] | null {
    throw new Untranslated('InfantryTypeClass::Occupy_List')
  }

  // idata.cpp:2108
  override Who_Can_Build_Me(intheory: boolean, legal: boolean, house: number): BuildingClass | null {
    throw new Untranslated('InfantryTypeClass::Who_Can_Build_Me')
  }

  // idata.cpp:2148
  override Full_Name(): number {
    throw new Untranslated('InfantryTypeClass::Full_Name')
  }
}

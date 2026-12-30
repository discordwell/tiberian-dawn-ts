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

// Translated to TypeScript and changed: AADATA.CPP and its header.

import {
  TechnoTypeClass, Untranslated, type BuildingClass, type HouseClass, type ObjectClass, type Ref,
} from './all.ts'

export class AircraftTypeClass extends TechnoTypeClass {
  IsFixedWing: boolean = false
  IsLandable: boolean = false
  IsRotorEquipped: boolean = false
  IsRotorCustom: boolean = false
  Type: number = 0 // AircraftType, 1 byte
  ROT: number = 0 // 8 bits, no sign
  Mission: number = 0 // MissionType, 1 byte
  static LRotorData: Uint8Array | null = null
  static RRotorData: Uint8Array | null = null
  static Pointers: (AircraftTypeClass | null)[] = Array.from({ length: 5 }, () => null)

  constructor(airtype: number, name: number, ininame: string, level: number, pre: number, is_leader: boolean, is_twoshooter: boolean, is_transporter: boolean, is_fixedwing: boolean, is_rotorequipped: boolean, is_rotorcustom: boolean, is_landable: boolean, is_crushable: boolean, is_stealthy: boolean, is_selectable: boolean, is_legal_target: boolean, is_insignificant: boolean, is_immune: boolean, is_theater: boolean, is_repairable: boolean, is_buildable: boolean, is_crew: boolean, ammo: number, strength: number, sightrange: number, cost: number, scenario: number, risk: number, reward: number, ownable: number, primary: number, secondary: number, armor: number, maxspeed: number, rot: number, deforder: number) {
    super(name, ininame, level, pre, is_leader, false, false, is_transporter, false, is_crushable, is_stealthy, is_selectable, is_legal_target, is_insignificant, is_immune, is_theater, is_twoshooter, false, is_repairable, is_buildable, is_crew, ammo, strength, maxspeed, sightrange, cost, scenario, risk, reward, ownable, primary, secondary, armor)
    this.IsRotorEquipped = is_rotorequipped
    this.IsRotorCustom = is_rotorcustom
    this.IsLandable = is_landable
    this.IsFixedWing = is_fixedwing
    this.Type = airtype
    this.ROT = rot
    this.Mission = deforder
  }

  // aadata.cpp:798
  override What_Am_I(): number {
    throw new Untranslated('AircraftTypeClass::What_Am_I')
  }

  // aadata.cpp:409
  static From_Name(name: string | null): number {
    throw new Untranslated('AircraftTypeClass::From_Name')
  }

  // type.h:1752
  static As_Reference(a: number): AircraftTypeClass {
    throw new Untranslated('AircraftTypeClass::As_Reference')
  }

  // aadata.cpp:744
  static Init(theater: number): void {
    throw new Untranslated('AircraftTypeClass::Init')
  }

  // aadata.cpp:437
  static override One_Time(): void {
    throw new Untranslated('AircraftTypeClass::One_Time')
  }

  // type.h:1755
  static Prep_For_Add(): void {
    throw new Untranslated('AircraftTypeClass::Prep_For_Add')
  }

  // aadata.cpp:651
  override Repair_Cost(): number {
    throw new Untranslated('AircraftTypeClass::Repair_Cost')
  }

  // aadata.cpp:671
  override Repair_Step(): number {
    throw new Untranslated('AircraftTypeClass::Repair_Step')
  }

  // aadata.cpp:791
  override Dimensions(width: Ref<number>, height: Ref<number>): void {
    throw new Untranslated('AircraftTypeClass::Dimensions')
  }

  // aadata.cpp:720
  override Create_And_Place(arg0: number, arg1: number): boolean {
    throw new Untranslated('AircraftTypeClass::Create_And_Place')
  }

  // aadata.cpp:485
  override Create_One_Of(house: HouseClass | null): ObjectClass | null {
    throw new Untranslated('AircraftTypeClass::Create_One_Of')
  }

  // aadata.cpp:564
  override Occupy_List(placement: boolean = false): readonly number[] | null {
    throw new Untranslated('AircraftTypeClass::Occupy_List')
  }

  // aadata.cpp:585
  override Overlap_List(): readonly number[] | null {
    throw new Untranslated('AircraftTypeClass::Overlap_List')
  }

  // aadata.cpp:615
  override Who_Can_Build_Me(intheory: boolean, legal: boolean, house: number): BuildingClass | null {
    throw new Untranslated('AircraftTypeClass::Who_Can_Build_Me')
  }

  // aadata.cpp:692
  override Max_Pips(): number {
    throw new Untranslated('AircraftTypeClass::Max_Pips')
  }
}

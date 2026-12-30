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

// Translated to TypeScript and changed: UDATA.CPP and its header.

import {
  TechnoTypeClass, Untranslated, type BuildingClass, type HouseClass, type ObjectClass, type Ref,
} from './all.ts'

export class UnitTypeClass extends TechnoTypeClass {
  IsCrateGoodie: boolean = false
  IsPieceOfEight: boolean = false
  IsCrusher: boolean = false
  IsToHarvest: boolean = false
  IsChunkyShape: boolean = false
  IsRadarEquipped: boolean = false
  IsFireAnim: boolean = false
  IsLockTurret: boolean = false
  IsTracked: boolean = false
  IsGigundo: boolean = false
  IsCloakable: boolean = false
  IsAnimating: boolean = false
  Type: number = 0 // UnitType, 1 byte
  Speed: number = 0 // SpeedType, 1 byte
  ROT: number = 0 // 8 bits, no sign
  TurretOffset: number = 0 // 8 bits, with a sign
  Mission: number = 0 // MissionType, 1 byte
  Explosion: number = 0 // AnimType, 1 byte
  MaxSize: number = 0
  static WakeShapes: Uint8Array | null = null
  static Pointers: (UnitTypeClass | null)[] = Array.from({ length: 22 }, () => null)

  constructor(type: number, name: number, ininame: string, exp: number, level: number, pre: number, is_goodie: boolean, is_leader: boolean, is_eight: boolean, is_nominal: boolean, is_transporter: boolean, is_crushable: boolean, is_crusher: boolean, is_harvest: boolean, is_stealthy: boolean, is_selectable: boolean, is_legal_target: boolean, is_insignificant: boolean, is_immune: boolean, is_turret_equipped: boolean, is_twoshooter: boolean, is_repairable: boolean, is_buildable: boolean, is_crew: boolean, is_radar_equipped: boolean, is_fire_anim: boolean, is_lock_turret: boolean, is_tracked: boolean, is_gigundo: boolean, is_chunky: boolean, is_cloakable: boolean, is_animating: boolean, ammo: number, strength: number, sightrange: number, cost: number, scenario: number, risk: number, reward: number, ownable: number, primary: number, secondary: number, armor: number, speed: number, maxSpeed: number, rot: number, toffset: number, order: number) {
    super(name, ininame, level, pre, is_leader, false, is_nominal, is_transporter, false, is_crushable, is_stealthy, is_selectable, is_legal_target, is_insignificant, is_immune, false, is_twoshooter, is_turret_equipped, is_repairable, is_buildable, is_crew, ammo, strength, maxSpeed, sightrange, cost, scenario, risk, reward, ownable, primary,secondary, armor)
    this.Explosion = exp
    this.IsCrateGoodie = is_goodie
    this.IsPieceOfEight = is_eight
    this.IsCloakable = is_cloakable
    this.IsChunkyShape = is_chunky
    this.IsCrusher = is_crusher
    this.IsFireAnim = is_fire_anim
    this.IsGigundo = is_gigundo
    this.IsLockTurret = is_lock_turret
    this.IsRadarEquipped = is_radar_equipped
    this.IsToHarvest = is_harvest
    this.IsTracked = is_tracked
    this.IsAnimating = is_animating
    this.Mission = order
    this.ROT = rot
    this.Speed = speed
    this.TurretOffset = toffset
    this.Type = type
  }

  // type.h:1017
  override What_Am_I(): number {
    throw new Untranslated('UnitTypeClass::What_Am_I')
  }

  // udata.cpp:1490
  static From_Name(name: string | null): number {
    throw new Untranslated('UnitTypeClass::From_Name')
  }

  // udata.cpp:1797
  static As_Reference(type: number): UnitTypeClass {
    throw new Untranslated('UnitTypeClass::As_Reference')
  }

  // udata.cpp:1653
  static Init(theater: number): void {
    throw new Untranslated('UnitTypeClass::Init')
  }

  // udata.cpp:1578
  static override One_Time(): void {
    throw new Untranslated('UnitTypeClass::One_Time')
  }

  // type.h:1023
  static Prep_For_Add(): void {
    throw new Untranslated('UnitTypeClass::Prep_For_Add')
  }

  // udata.cpp:1821
  override Dimensions(width: Ref<number>, height: Ref<number>): void {
    throw new Untranslated('UnitTypeClass::Dimensions')
  }

  // udata.cpp:1701
  override Create_And_Place(cell: number, house: number): boolean {
    throw new Untranslated('UnitTypeClass::Create_And_Place')
  }

  // udata.cpp:1728
  override Create_One_Of(house: HouseClass | null): ObjectClass | null {
    throw new Untranslated('UnitTypeClass::Create_One_Of')
  }

  // udata.cpp:1461
  override Occupy_List(placement: boolean = false): readonly number[] | null {
    throw new Untranslated('UnitTypeClass::Occupy_List')
  }

  // udata.cpp:1758
  override Who_Can_Build_Me(intheory: boolean, legal: boolean, house: number): BuildingClass | null {
    throw new Untranslated('UnitTypeClass::Who_Can_Build_Me')
  }

  // udata.cpp:1891
  override Max_Pips(): number {
    throw new Untranslated('UnitTypeClass::Max_Pips')
  }

  // udata.cpp:1848
  override Repair_Cost(): number {
    throw new Untranslated('UnitTypeClass::Repair_Cost')
  }

  // udata.cpp:1869
  override Repair_Step(): number {
    throw new Untranslated('UnitTypeClass::Repair_Step')
  }
}

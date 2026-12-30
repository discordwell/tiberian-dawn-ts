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

// Translated to TypeScript and changed: TYPE.CPP and its header.

import {
  G, GAME_NORMAL, HOUSEF_GOOD, HOUSE_NONE, RTTI_BUILDINGTYPE, RTTI_UNITTYPE, Special, Untranslated, WEAPON_NONE, Weapons, type BuildingClass, type HouseClass, type ObjectClass, type Ref,
} from './all.ts'

export class AbstractTypeClass {
  IniName: string = '' // char[9]
  Name: number = 0

  constructor(name: number = 0, ini: string = '') {
    this.Name = name
    this.IniName = ini.slice(0, 8)
  }

  // abstract.cpp:106
  What_Am_I(): number {
    throw new Untranslated('AbstractTypeClass::What_Am_I')
  }

  // abstract.cpp:107
  Coord_Fixup(coord: number): number {
    throw new Untranslated('AbstractTypeClass::Coord_Fixup')
  }

  // abstract.cpp:108
  Full_Name(): number {
    throw new Untranslated('AbstractTypeClass::Full_Name')
  }

  // type.h:250
  Set_Name(buf: string | null): void {
    throw new Untranslated('AbstractTypeClass::Set_Name')
  }

  // abstract.cpp:109
  Get_Ownable(): number {
    throw new Untranslated('AbstractTypeClass::Get_Ownable')
  }
}

export class ObjectTypeClass extends AbstractTypeClass {
  IsCrushable: boolean = false
  IsStealthy: boolean = false
  IsSelectable: boolean = false
  IsLegalTarget: boolean = false
  IsInsignificant: boolean = false
  IsImmune: boolean = false
  IsFlammable: boolean = false
  IsSentient: boolean = false
  Armor: number = 0 // ArmorType, 1 byte
  MaxStrength: number = 0 // 16 bits, no sign
  ImageData: Uint8Array | null = null
  RadarIcon: Uint8Array | null = null
  static SelectShapes: Uint8Array | null = null
  static PipShapes: Uint8Array | null = null

  constructor(is_sentient: boolean, is_flammable: boolean, is_crushable: boolean, is_stealthy: boolean, is_selectable: boolean, is_legal_target: boolean, is_insignificant: boolean, is_immune: boolean, name: number, ini: string, armor: number, strength: number) {
    super(name, ini)
    this.IsSentient = is_sentient
    this.IsFlammable = is_flammable
    this.IsCrushable = is_crushable
    this.IsStealthy = is_stealthy
    this.IsSelectable = is_selectable
    this.IsLegalTarget = is_legal_target
    this.IsInsignificant = is_insignificant
    this.IsImmune = is_immune
    this.Armor = armor
    this.MaxStrength = strength
    this.ImageData = null
  }

  // object.cpp:979
  static One_Time(): void {
    throw new Untranslated('ObjectTypeClass::One_Time')
  }

  // object.cpp:161
  Max_Pips(): number {
    throw new Untranslated('ObjectTypeClass::Max_Pips')
  }

  // object.cpp:185
  Dimensions(width: Ref<number>, height: Ref<number>): void {
    throw new Untranslated('ObjectTypeClass::Dimensions')
  }

  // type.h:362
  Create_And_Place(arg0: number, arg1: number = HOUSE_NONE): boolean {
    throw new Error('ObjectTypeClass::Create_And_Place is pure virtual')
  }

  // object.cpp:208
  Cost_Of(): number {
    throw new Untranslated('ObjectTypeClass::Cost_Of')
  }

  // object.cpp:229
  Time_To_Build(house: number): number {
    throw new Untranslated('ObjectTypeClass::Time_To_Build')
  }

  // type.h:365
  Create_One_Of(arg0: HouseClass | null): ObjectClass | null {
    throw new Error('ObjectTypeClass::Create_One_Of is pure virtual')
  }

  // object.cpp:933
  Occupy_List(placement: boolean = false): readonly number[] | null {
    throw new Untranslated('ObjectTypeClass::Occupy_List')
  }

  // object.cpp:957
  Overlap_List(): readonly number[] | null {
    throw new Untranslated('ObjectTypeClass::Overlap_List')
  }

  // object.cpp:249
  Who_Can_Build_Me(arg0: boolean, arg1: boolean, arg2: number): BuildingClass | null {
    throw new Untranslated('ObjectTypeClass::Who_Can_Build_Me')
  }

  // object.cpp:271
  Get_Cameo_Data(): Uint8Array | null {
    throw new Untranslated('ObjectTypeClass::Get_Cameo_Data')
  }

  // type.h:370
  Get_Image_Data(): Uint8Array | null {
    throw new Untranslated('ObjectTypeClass::Get_Image_Data')
  }

  // type.h:371
  Get_Radar_Data(): Uint8Array | null {
    throw new Untranslated('ObjectTypeClass::Get_Radar_Data')
  }
}

export class TechnoTypeClass extends ObjectTypeClass {
  IsLeader: boolean = false
  IsScanner: boolean = false
  IsNominal: boolean = false
  IsTheater: boolean = false
  IsTurretEquipped: boolean = false
  IsTwoShooter: boolean = false
  IsRepairable: boolean = false
  IsBuildable: boolean = false
  IsCrew: boolean = false
  IsTransporter: boolean = false
  SightRange: number = 0
  Cost: number = 0
  Scenario: number = 0 // 8 bits, no sign
  Level: number = 0 // 8 bits, no sign
  Pre: number = 0
  Risk: number = 0
  Reward: number = 0
  MaxSpeed: number = 0 // MPHType, 1 byte
  MaxAmmo: number = 0
  Ownable: number = 0 // 16 bits, no sign
  CameoData: Uint8Array | null = null
  Primary: number = 0 // WeaponType, 1 byte
  Secondary: number = 0 // WeaponType, 1 byte

  constructor(name: number, ininame: string, level: number, pre: number, is_leader: boolean, is_scanner: boolean, is_nominal: boolean, is_transporter: boolean, is_flammable: boolean, is_crushable: boolean, is_stealthy: boolean, is_selectable: boolean, is_legal_target: boolean, is_insignificant: boolean, is_immune: boolean, is_theater: boolean, is_twoshooter: boolean, is_turret_equipped: boolean, is_repairable: boolean, is_buildable: boolean, is_crew: boolean, ammo: number, strength: number, maxspeed: number, sightrange: number, cost: number, scenario: number, risk: number, reward: number, ownable: number, primary: number, secondary: number, armor: number) {
    super(true, is_flammable, is_crushable, is_stealthy, is_selectable, is_legal_target, is_insignificant, is_immune, name, ininame, armor, strength)
    this.Level = level & 0xFF
    this.Pre = pre
    this.MaxAmmo = ammo
    this.MaxSpeed = maxspeed
    this.CameoData = null
    this.Primary = primary
    this.Secondary = secondary
    this.Cost = cost
    this.IsLeader = is_leader
    this.IsScanner = is_scanner
    this.IsTransporter = is_transporter
    this.IsTwoShooter = is_twoshooter
    this.IsBuildable = is_buildable
    this.IsCrew = is_crew
    this.IsTheater = is_theater
    this.IsRepairable = is_repairable
    this.IsTurretEquipped = is_turret_equipped
    this.IsNominal = is_nominal
    this.Ownable = ownable & 0xFFFF
    this.Reward = reward
    this.Scenario = scenario & 0xFF
    this.SightRange = sightrange
    /*
    **	The table's risk is not used: it follows from the primary weapon.
    */
    this.Risk = 0
    if (primary !== WEAPON_NONE) {
      this.Risk = ((Weapons[primary]!.Attack * (Weapons[primary]!.Range >> 4)) / Weapons[primary]!.ROF) | 0
    }
  }

  /** What the object costs without what comes with it for free: a refinery without its harvester. */
  Raw_Cost(): number {
    return this.Cost
  }

  Max_Passengers(): number {
    if (this.IsTransporter) {
      return 5
    }
    return 0
  }

  /** What one step of a repair costs. */
  Repair_Cost(): number {
    return 0
  }

  /** The strength that one step of a repair gives back. */
  Repair_Step(): number {
    return 0
  }

  /** The picture of the sidebar, or null for what cannot be built. */
  override Get_Cameo_Data(): Uint8Array | null {
    return this.CameoData
  }

  override Cost_Of(): number {
    return this.Cost
  }

  /** In ticks. It follows from the cost. */
  override Time_To_Build(house: number): number {
    let cost = this.Raw_Cost()

    /*
    **	For computer controlled buildings, slow down production on
    **	cheaper buildings.
    */
    if (
      !Special.IsDifficult &&
      G.GameToPlay === GAME_NORMAL &&
      this.What_Am_I() === RTTI_BUILDINGTYPE &&
      G.PlayerPtr!.Class.House !== house
    ) {
      cost = ((cost + (Special.IsEasy ? 4000 : 2000)) / 2) | 0
    }

    /*
    **	Fudge factor, so that Nod builds a bit faster if the object must be delivered to
    **	an airfield.
    */
    if (this.What_Am_I() === RTTI_UNITTYPE && !(this.Ownable & HOUSEF_GOOD)) {
      return cost - ((cost / 4) | 0)
    }

    return cost
  }

  /** The houses that may own this type, one bit for each. */
  override Get_Ownable(): number {
    return this.Ownable
  }
}

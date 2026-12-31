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

import { MixFileClass } from '../formats/mixfile.ts'
import {
  G, GAME_NORMAL, HOUSEF_GOOD, HOUSE_NONE, REFRESH_EOL, RTTI_ABSTRACTTYPE, RTTI_BUILDINGTYPE, RTTI_UNITTYPE, Special, Untranslated, WEAPON_NONE, Weapons, type BuildingClass, type HouseClass, type ObjectClass, type Ref,
} from './all.ts'

/** What all types of objects have in common. */
export class AbstractTypeClass {
  /** The name in the INI files, at most 8 characters. */
  IniName: string = ''
  /** The number of the name's text. */
  Name: number = 0

  constructor(name: number = 0, ini: string = '') {
    this.Name = name
    this.IniName = ini.slice(0, 8)
  }

  // Never: every kind has its own
  What_Am_I(): number {
    return RTTI_ABSTRACTTYPE
  }

  Coord_Fixup(coord: number): number {
    return coord
  }

  Full_Name(): number {
    return this.Name
  }

  Set_Name(buf: string | null): void {
    this.IniName = buf!.slice(0, 8)
  }

  Get_Ownable(): number {
    return 0xFFFF
  }
}

/** ObjectTypeClass::Occupy_List: only its own cell. */
const Own_Cell: readonly number[] = [0, REFRESH_EOL]
/** ObjectTypeClass::Overlap_List. */
const No_Cell: readonly number[] = [REFRESH_EOL]

/** What all objects that can be on the map have in common, one for each kind. */
export class ObjectTypeClass extends AbstractTypeClass {
  /** A heavy vehicle can drive over it and destroys it. */
  IsCrushable: boolean = false
  /** Not on the radar. */
  IsStealthy: boolean = false
  IsSelectable: boolean = false
  /** An attack or a move can aim at it. */
  IsLegalTarget: boolean = false
  /** Nobody announces that it was destroyed. */
  IsInsignificant: boolean = false
  /** Not damaged by combat, such as rocks. */
  IsImmune: boolean = false
  /** Can catch fire from weapons with flames, such as trees. */
  IsFlammable: boolean = false
  /** Has an AI that runs in each tick. */
  IsSentient: boolean = false
  /** An ArmorType of 1 byte. */
  Armor: number = 0
  /** 16 bits, without a sign. */
  MaxStrength: number = 0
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

  static One_Time(): void {
    ObjectTypeClass.SelectShapes = MixFileClass.Retrieve('SELECT.SHP')
    ObjectTypeClass.PipShapes = MixFileClass.Retrieve(G.ScreenWidth !== 320 ? 'HPIPS.SHP' : 'PIPS.SHP')
  }

  Max_Pips(): number {
    return 0
  }

  Dimensions(width: Ref<number>, height: Ref<number>): void {
    width.Value = 10
    height.Value = 10
  }

  Create_And_Place(_cell: number, _house: number = HOUSE_NONE): boolean {
    throw new Error('ObjectTypeClass::Create_And_Place is pure virtual')
  }

  // Never: every kind that can be built has its own
  Cost_Of(): number {
    return 0
  }

  Time_To_Build(_house: number): number {
    return 0
  }

  Create_One_Of(_house: HouseClass | null): ObjectClass | null {
    throw new Error('ObjectTypeClass::Create_One_Of is pure virtual')
  }

  /** The cells that the object stands on, as offsets from its own. REFRESH_EOL ends the list. */
  // Never: every kind that is asked has its own
  Occupy_List(_placement: boolean = false): readonly number[] | null {
    return Own_Cell
  }

  /** The cells that its picture covers besides. */
  Overlap_List(): readonly number[] | null {
    return No_Cell
  }

  // Never: every kind that can be built has its own
  Who_Can_Build_Me(_intheory: boolean, _legal: boolean, _house: number): BuildingClass | null {
    return null
  }

  Get_Cameo_Data(): Uint8Array | null {
    return null
  }

  Get_Image_Data(): Uint8Array | null {
    return this.ImageData
  }

  Get_Radar_Data(): Uint8Array | null {
    return this.RadarIcon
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
  // Never: every kind that can be repaired has its own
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

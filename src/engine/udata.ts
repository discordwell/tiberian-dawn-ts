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
  ANIM_ART_EXP1, ANIM_FBALL1, ANIM_FRAG1, ANIM_FRAG2, ANIM_NAPALM2, ANIM_NAPALM3, ANIM_RAPT_DIE, ANIM_STEG_DIE, ANIM_TREX_DIE, ANIM_TRIC_DIE, ARMOR_ALUMINUM,
  ARMOR_STEEL, ARMOR_WOOD, DIR_MAX, DIR_N, HOUSEF_BAD, HOUSEF_GOOD, HOUSEF_JP, HOUSEF_MULTI1, HOUSEF_MULTI2, HOUSEF_MULTI3, HOUSEF_MULTI4, HOUSEF_MULTI5,
  HOUSEF_MULTI6, HOUSEF_NEUTRAL, HOUSE_NONE, MISSION_DECONSTRUCTION, MISSION_GUARD, MISSION_HARVEST, MISSION_HUNT, MPH_FAST, MPH_MEDIUM, MPH_MEDIUM_FAST,
  MPH_MEDIUM_FASTER, MPH_MEDIUM_SLOW, MPH_SLOW, REFRESH_EOL, RTTI_UNITTYPE, SPEED_FLOAT, SPEED_HOVER, SPEED_TRACK, SPEED_WHEEL, STRUCTF_ATOWER,
  STRUCTF_BARRACKS, STRUCTF_EYE, STRUCTF_NONE, STRUCTF_RADAR, STRUCTF_REFINERY, STRUCTF_REPAIR, TXT_APC, TXT_ARTY, TXT_BIKE, TXT_DUNE_BUGGY, TXT_FTANK,
  TXT_GUNBOAT, TXT_HARVESTER, TXT_HOVER, TXT_HTANK, TXT_JEEP, TXT_LTANK, TXT_MCV, TXT_MHQ, TXT_MLRS, TXT_MSAM, TXT_MTANK, TXT_RAPT, TXT_STANK, TXT_STEG,
  TXT_TREX, TXT_TRIC, TXT_VISCEROID, UNIT_APC, UNIT_ARTY, UNIT_BIKE, UNIT_BUGGY, UNIT_COUNT, UNIT_FIRST, UNIT_FTANK, UNIT_GUNBOAT, UNIT_HARVESTER, UNIT_HOVER,
  UNIT_HTANK, UNIT_JEEP, UNIT_LTANK, UNIT_MCV, UNIT_MHQ, UNIT_MLRS, UNIT_MSAM, UNIT_MTANK, UNIT_NONE, UNIT_RAPT, UNIT_STANK, UNIT_STEG, UNIT_TREX, UNIT_TRIC,
  UNIT_VICE, UnitTypeClass_FULL_LOAD_CREDITS, UnitTypeClass_REPAIR_PERCENT, UnitTypeClass_REPAIR_STEP, WEAPON_75MM, WEAPON_105MM, WEAPON_120MM, WEAPON_155MM,
  WEAPON_CHEMSPRAY, WEAPON_DRAGON, WEAPON_FLAME_TONGUE, WEAPON_HONEST_JOHN, WEAPON_M60MG, WEAPON_MAMMOTH_TUSK, WEAPON_MLRS, WEAPON_NONE, WEAPON_STEG,
  WEAPON_TOMAHAWK, WEAPON_TREX,
  Buildings, Cell_Coord, Fixed_To_Cardinal, G, Random_Pick, Special, TechnoTypeClass, Theaters, UnitClass,
  type BuildingClass, type HouseClass, type ObjectClass, type Ref,
} from './all.ts'
import { Get_Build_Frame_Height, Get_Build_Frame_Width } from '../formats/keyframe.ts'
import { MixFileClass } from '../formats/mixfile.ts'

const _simple: readonly number[] = [0, REFRESH_EOL]
const _gun: readonly number[] = [0, -1, 1, REFRESH_EOL]

export class UnitTypeClass extends TechnoTypeClass {
  /** If this unit can appear out of a crate, then this flag will be true. */
  IsCrateGoodie: boolean = false
  /** Does this unit have only 8 facings? */
  IsPieceOfEight: boolean = false
  /** Can this unit squash infantry? */
  IsCrusher: boolean = false
  /** Does this unit go into harvesting mode when it stops on a tiberium field? */
  IsToHarvest: boolean = false
  /** The art has the unit in only 4 facings, and in each of those the turret in 32. */
  IsChunkyShape: boolean = false
  /** A rotating radar dish is like a turret, but always rotates and does not affect combat. */
  IsRadarEquipped: boolean = false
  IsFireAnim: boolean = false
  /** Must the turret be locked down while travelling? */
  IsLockTurret: boolean = false
  /** Does this unit lay tracks when it travels? */
  IsTracked: boolean = false
  /** Greater than 24 x 24 but less than 48 x 48. */
  IsGigundo: boolean = false
  IsCloakable: boolean = false
  /** Does this unit have a constant animation, like the visceroid? */
  IsAnimating: boolean = false
  Type: number = 0 // UnitType, 1 byte
  Speed: number = 0 // SpeedType, 1 byte
  /** The turning speed of the unit and of its turret. */
  ROT: number = 0 // 8 bits, no sign
  /** From the center of the unit forward to the center of the turret, in leptons. */
  TurretOffset: number = 0 // 8 bits, with a sign
  /** The order that a new unit starts with. */
  Mission: number = 0 // MissionType, 1 byte
  Explosion: number = 0 // AnimType, 1 byte
  /** The larger of width and height, in pixels. */
  MaxSize: number = 0
  static WakeShapes: Uint8Array | null = null
  /** By UnitType. */
  static Pointers: readonly UnitTypeClass[] = []

  constructor(
    type: number, name: number, ininame: string, exp: number, level: number, pre: number,
    is_goodie: boolean, is_leader: boolean, is_eight: boolean, is_nominal: boolean, is_transporter: boolean, is_crushable: boolean, is_crusher: boolean, is_harvest: boolean,
    is_stealthy: boolean, is_selectable: boolean, is_legal_target: boolean, is_insignificant: boolean, is_immune: boolean,
    is_turret_equipped: boolean, is_twoshooter: boolean, is_repairable: boolean, is_buildable: boolean, is_crew: boolean,
    is_radar_equipped: boolean, is_fire_anim: boolean, is_lock_turret: boolean, is_tracked: boolean, is_gigundo: boolean, is_chunky: boolean, is_cloakable: boolean, is_animating: boolean,
    ammo: number, strength: number, sightrange: number, cost: number, scenario: number, risk: number, reward: number,
    ownable: number,
    primary: number, secondary: number, armor: number, speed: number, maxSpeed: number, rot: number, toffset: number, order: number,
  ) {
    super(
      name,
      ininame,
      level,
      pre,
      is_leader,
      false, // is_scanner
      is_nominal,
      is_transporter,
      false, // is_flammable
      is_crushable,
      is_stealthy,
      is_selectable,
      is_legal_target,
      is_insignificant,
      is_immune,
      false, // is_theater
      is_twoshooter,
      is_turret_equipped,
      is_repairable,
      is_buildable,
      is_crew,
      ammo,
      strength,
      maxSpeed,
      sightrange,
      cost,
      scenario,
      risk,
      reward,
      ownable,
      primary,
      secondary,
      armor,
    )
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

  override What_Am_I(): number {
    return RTTI_UNITTYPE
  }

  override Occupy_List(_placement: boolean = false): readonly number[] {
    if (this.Type === UNIT_GUNBOAT) {
      return _gun
    }
    return _simple
  }

  static From_Name(name: string | null): number {
    if (name !== null) {
      for (let classid = UNIT_FIRST; classid < UNIT_COUNT; classid++) {
        if (UnitTypeClass.Pointers[classid]!.IniName.toLowerCase() === name.toLowerCase()) {
          return classid
        }
      }
    }
    return UNIT_NONE
  }

  static override One_Time(): void {
    for (let index = UNIT_FIRST; index < UNIT_COUNT; index++) {
      const uclass = UnitTypeClass.As_Reference(index)
      let largest = 0 // Largest dimension of shape (so far).

      if (uclass.IsBuildable) {
        /*
        **	Fetch the supporting data files for the unit.
        */
        uclass.CameoData = MixFileClass.Retrieve(`${uclass.IniName}${G.ScreenWidth === 320 ? 'ICON' : 'ICNH'}.SHP`)
      }

      /*
      **	Fetch a pointer to the unit's shape data.
      */
      let ptr: Uint8Array | null
      if (!uclass.IsPieceOfEight || (Special.IsJurassic && G.AreThingiesEnabled)) {
        ptr = MixFileClass.Retrieve(`${uclass.IniName}.SHP`)
      } else {
        ptr = null
      }

      uclass.ImageData = ptr
      if (ptr !== null) {
        if (index === UNIT_MLRS || index === UNIT_MSAM) {
          largest = 26
        } else {
          largest = Math.max(largest, Get_Build_Frame_Width(ptr))
          largest = Math.max(largest, Get_Build_Frame_Height(ptr))
        }
      }

      uclass.MaxSize = Math.max(largest, 8)
    }

    /*
    **	Load the wake shapes in at this time.
    */
    UnitTypeClass.WakeShapes = MixFileClass.Retrieve('WAKE.SHP')
  }

  /** Fetches the sidebar icons of a theater. */
  static Init(theater: number): void {
    if (G.ScreenWidth !== 320) {
      if (theater !== G.LastTheater) {
        for (let index = UNIT_FIRST; index < UNIT_COUNT; index++) {
          const uclass = UnitTypeClass.As_Reference(index)

          uclass.CameoData = null

          if (uclass.IsBuildable) {
            uclass.CameoData = MixFileClass.Retrieve(`${uclass.IniName}ICNH.${Theaters[theater]!.Suffix}`)
          }
        }
      }
    }
  }

  // Never: only the editor asked for this
  override Create_And_Place(cell: number, house: number = HOUSE_NONE): boolean {
    const unit = UnitClass.New(this.Type, house)
    if (unit !== null) {
      return unit.Unlimbo(Cell_Coord(cell), Random_Pick(DIR_N, DIR_MAX))
    }
    return false
  }

  override Create_One_Of(house: HouseClass | null): ObjectClass | null {
    return UnitClass.New(this.Type, house!.Class.House)
  }

  /**
   * The building on the map that can build this unit, the primary one before all others.
   * With `intheory` it may be busy. With `legal` the house must meet the prerequisites too.
   */
  override Who_Can_Build_Me(intheory: boolean, legal: boolean, house: number): BuildingClass | null {
    let anybuilding: BuildingClass | null = null

    for (let index = 0; index < Buildings.Count(); index++) {
      const building = Buildings.Ptr(index)

      if (
        !building.IsInLimbo &&
        building.House.Class.House === house &&
        building.Class.ToBuild === RTTI_UNITTYPE &&
        building.Mission !== MISSION_DECONSTRUCTION &&
        ((1 << building.ActLike) & this.Ownable) !== 0 &&
        (!legal || building.House.Can_Build_Unittype_Housestype(this.Type, building.ActLike)) &&
        (intheory || !building.In_Radio_Contact())
      ) {
        if (building.IsLeader) return building
        anybuilding = building
      }
    }
    return anybuilding
  }

  static As_Reference(type: number): UnitTypeClass {
    return UnitTypeClass.Pointers[type]!
  }

  /** Of the selection rectangle and the health bar. */
  override Dimensions(width: Ref<number>, height: Ref<number>): void {
    if (this.Type === UNIT_GUNBOAT) {
      width.Value = 46
      height.Value = 18
    } else {
      width.Value = this.MaxSize - ((this.MaxSize / 4) | 0)
      height.Value = this.MaxSize - ((this.MaxSize / 4) | 0)
    }
  }

  /** The credits for one step of repair. */
  override Repair_Cost(): number {
    return Fixed_To_Cardinal((this.Cost / ((this.MaxStrength / UnitTypeClass_REPAIR_STEP) | 0)) | 0, UnitTypeClass_REPAIR_PERCENT)
  }

  /** The strength that one step of repair gives back. */
  override Repair_Step(): number {
    return UnitTypeClass_REPAIR_STEP
  }

  /** The passengers, or for the harvester the hundreds of credits it holds. */
  override Max_Pips(): number {
    if (this.Type === UNIT_HARVESTER) {
      return UnitTypeClass_FULL_LOAD_CREDITS / 100
    }

    if (this.IsTransporter) {
      return this.Max_Passengers()
    }
    return 0
  }
}

/*
**	The unit types. The rows of the parameters:
**	  type, name, ininame, explosion, build level, prerequisite;
**	  goodie, leader, eight facings, nominal, transporter, crushable, crusher, harvest;
**	  stealthy, selectable, legal target, insignificant, immune;
**	  turret, two shooter, repairable, buildable, crew;
**	  radar, fire anim, lock turret, tracked, gigundo, chunky, cloakable, animating;
**	  ammo, strength, sight range, cost, scenario, risk, reward;
**	  ownable;
**	  primary, secondary, armor, locomotion, speed, rate of turn, turret offset, order.
*/

// Visceroid
const UnitVisceroid = new UnitTypeClass(
  UNIT_VICE, TXT_VISCEROID, 'VICE', ANIM_NAPALM2, 99, STRUCTF_NONE,
  false, true, false, true, false, false, true, false,
  true, true, true, true, false,
  false, false, false, false, false,
  false, false, false, false, false, false, false, true,
  -1, 150, 4, 800, 1, 80, 20,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_GOOD | HOUSEF_BAD | HOUSEF_NEUTRAL | HOUSEF_JP,
  WEAPON_CHEMSPRAY, WEAPON_NONE, ARMOR_WOOD, SPEED_TRACK, MPH_MEDIUM, 5, 0, MISSION_HUNT,
)

// Flame tank
const UnitFTank = new UnitTypeClass(
  UNIT_FTANK, TXT_FTANK, 'FTNK', ANIM_NAPALM3, 4, STRUCTF_RADAR,
  true, true, false, false, false, false, true, false,
  false, true, true, false, false,
  false, true, true, true, true,
  false, false, false, true, false, false, false, false,
  -1, 300, 4, 800, 9, 80, 66,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_BAD,
  WEAPON_FLAME_TONGUE, WEAPON_NONE, ARMOR_STEEL, SPEED_TRACK, MPH_MEDIUM, 5, 0, MISSION_HUNT,
)

// Stealth tank
const UnitSTank = new UnitTypeClass(
  UNIT_STANK, TXT_STANK, 'STNK', ANIM_FRAG2, 5, STRUCTF_RADAR,
  true, true, false, false, false, false, true, false,
  true, true, true, false, false,
  false, true, true, true, true,
  false, false, false, true, false, false, true, false,
  -1, 110, 4, 900, 12, 80, 81,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_BAD,
  WEAPON_DRAGON, WEAPON_NONE, ARMOR_ALUMINUM, SPEED_TRACK, MPH_MEDIUM_FAST, 5, 0, MISSION_HUNT,
)

// Light tank
const UnitLTank = new UnitTypeClass(
  UNIT_LTANK, TXT_LTANK, 'LTNK', ANIM_FRAG1, 3, STRUCTF_NONE,
  true, true, false, false, false, false, true, false,
  false, true, true, false, false,
  true, false, true, true, true,
  false, false, false, true, false, false, false, false,
  -1, 300, 3, 600, 5, 80, 56,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_BAD,
  WEAPON_75MM, WEAPON_NONE, ARMOR_STEEL, SPEED_TRACK, MPH_MEDIUM, 5, 0, MISSION_HUNT,
)

// Medium tank
const UnitMTank = new UnitTypeClass(
  UNIT_MTANK, TXT_MTANK, 'MTNK', ANIM_FRAG2, 3, STRUCTF_NONE,
  true, true, false, false, false, false, true, false,
  false, true, true, false, false,
  true, false, true, true, true,
  false, false, false, true, true, false, false, false,
  -1, 400, 3, 800, 7, 80, 62,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_GOOD,
  WEAPON_105MM, WEAPON_NONE, ARMOR_STEEL, SPEED_TRACK, MPH_MEDIUM, 5, 0, MISSION_HUNT,
)

// Mastadon tank
const UnitHTank = new UnitTypeClass(
  UNIT_HTANK, TXT_HTANK, 'HTNK', ANIM_ART_EXP1, 5, STRUCTF_REPAIR,
  true, true, false, false, false, false, true, false,
  false, true, true, false, false,
  true, true, true, true, true,
  false, false, false, true, true, false, false, false,
  -1, 600, 4, 1500, 13, 80, 80,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_GOOD,
  WEAPON_120MM, WEAPON_MAMMOTH_TUSK, ARMOR_STEEL, SPEED_TRACK, MPH_MEDIUM_SLOW, 5, 0, MISSION_HUNT,
)

// Mobile HQ
const UnitMHQ = new UnitTypeClass(
  UNIT_MHQ, TXT_MHQ, 'MHQ', ANIM_FRAG2, 99, STRUCTF_NONE,
  false, false, false, false, false, false, true, false,
  false, true, true, false, false,
  false, false, true, true, true,
  true, false, false, true, false, false, false, false,
  -1, 110, 5, 600, 99, 80, 100,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_GOOD | HOUSEF_BAD,
  WEAPON_NONE, WEAPON_NONE, ARMOR_ALUMINUM, SPEED_TRACK, MPH_MEDIUM, 5, 0, MISSION_HUNT,
)

// Landing craft
const UnitHover = new UnitTypeClass(
  UNIT_HOVER, TXT_HOVER, 'LST', ANIM_FBALL1, 99, STRUCTF_NONE,
  false, false, false, true, true, false, false, false,
  false, false, false, true, true,
  false, false, false, false, false,
  false, false, false, false, true, true, false, false,
  -1, 400, 3, 300, 99, 80, 40,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_GOOD | HOUSEF_BAD,
  WEAPON_NONE, WEAPON_NONE, ARMOR_ALUMINUM, SPEED_HOVER, MPH_MEDIUM_FAST, 127, 0, MISSION_HUNT,
)

// Mobile sam launcher
const UnitSAM = new UnitTypeClass(
  UNIT_MSAM, TXT_MSAM, 'MLRS', ANIM_FRAG2, 7, STRUCTF_ATOWER,
  true, true, false, false, false, false, false, false,
  false, true, true, false, false,
  true, false, true, true, true,
  false, false, true, true, true, false, false, false,
  2, 120, 4, 750, 98, 80, 30,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_BAD,
  WEAPON_HONEST_JOHN, WEAPON_NONE, ARMOR_ALUMINUM, SPEED_TRACK, MPH_MEDIUM, 5, 0, MISSION_HUNT,
)

// Artillery
const UnitArty = new UnitTypeClass(
  UNIT_ARTY, TXT_ARTY, 'ARTY', ANIM_ART_EXP1, 6, STRUCTF_NONE,
  true, true, false, false, false, false, false, false,
  false, true, true, false, false,
  false, false, true, true, true,
  false, false, false, true, false, false, false, false,
  -1, 75, 4, 450, 9, 80, 73,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_BAD,
  WEAPON_155MM, WEAPON_NONE, ARMOR_ALUMINUM, SPEED_TRACK, MPH_MEDIUM_SLOW, 2, 0, MISSION_HUNT,
)

// Harvester
const UnitHarvester = new UnitTypeClass(
  UNIT_HARVESTER, TXT_HARVESTER, 'HARV', ANIM_FBALL1, 2, STRUCTF_REFINERY,
  true, false, false, true, false, false, true, true,
  false, true, true, false, false,
  false, false, true, true, true,
  false, false, false, true, true, false, false, false,
  -1, 600, 2, 1400, 7, 80, 85,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_GOOD | HOUSEF_BAD,
  WEAPON_NONE, WEAPON_NONE, ARMOR_ALUMINUM, SPEED_WHEEL, MPH_MEDIUM_SLOW, 5, 0, MISSION_HARVEST,
)

// Mobile construction vehicle
const UnitMCV = new UnitTypeClass(
  UNIT_MCV, TXT_MCV, 'MCV', ANIM_FBALL1, 7, STRUCTF_EYE,
  true, false, false, false, false, false, true, false,
  false, true, true, false, false,
  false, false, false, true, true,
  false, false, false, true, true, false, false, false,
  -1, 600, 2, 5000, 15, 80, 86,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_GOOD | HOUSEF_BAD,
  WEAPON_NONE, WEAPON_NONE, ARMOR_ALUMINUM, SPEED_WHEEL, MPH_MEDIUM_SLOW, 5, 0, MISSION_HUNT,
)

// Jeep (hummer)
const UnitJeep = new UnitTypeClass(
  UNIT_JEEP, TXT_JEEP, 'JEEP', ANIM_FRAG1, 2, STRUCTF_NONE,
  true, true, false, false, false, false, false, false,
  false, true, true, false, false,
  true, false, true, true, true,
  false, false, false, true, false, false, false, false,
  -1, 150, 2, 400, 5, 80, 41,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_GOOD,
  WEAPON_M60MG, WEAPON_NONE, ARMOR_ALUMINUM, SPEED_WHEEL, MPH_MEDIUM_FAST, 10, 0, MISSION_HUNT,
)

// Buggy
const UnitBuggy = new UnitTypeClass(
  UNIT_BUGGY, TXT_DUNE_BUGGY, 'BGGY', ANIM_FRAG1, 4, STRUCTF_NONE,
  true, true, false, false, false, false, false, false,
  false, true, true, false, false,
  true, false, true, true, true,
  false, false, false, false, false, false, false, false,
  -1, 140, 2, 300, 5, 80, 42,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_BAD,
  WEAPON_M60MG, WEAPON_NONE, ARMOR_ALUMINUM, SPEED_WHEEL, MPH_MEDIUM_FAST, 10, 0, MISSION_HUNT,
)

// Attack cycle
const UnitBike = new UnitTypeClass(
  UNIT_BIKE, TXT_BIKE, 'BIKE', ANIM_FRAG1, 2, STRUCTF_NONE,
  true, true, false, false, false, true, false, false,
  false, true, true, false, false,
  false, false, true, true, true,
  false, false, false, false, false, false, false, false,
  -1, 160, 2, 500, 5, 80, 45,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_BAD,
  WEAPON_DRAGON, WEAPON_NONE, ARMOR_WOOD, SPEED_WHEEL, MPH_FAST, 10, 0, MISSION_HUNT,
)

// Rocket launcher
const UnitMLRS = new UnitTypeClass(
  UNIT_MLRS, TXT_MLRS, 'MSAM', ANIM_ART_EXP1, 7, STRUCTF_EYE,
  true, true, false, false, false, false, false, false,
  false, true, true, false, false,
  true, true, true, true, true,
  false, false, true, true, false, false, false, false,
  -1, 100, 4, 800, 11, 80, 72,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_BAD | HOUSEF_GOOD,
  WEAPON_MLRS, WEAPON_NONE, ARMOR_ALUMINUM, SPEED_TRACK, MPH_MEDIUM, 5, 0, MISSION_GUARD,
)

// Armored personnel carrier
const UnitAPC = new UnitTypeClass(
  UNIT_APC, TXT_APC, 'APC', ANIM_FRAG2, 4, STRUCTF_BARRACKS,
  true, true, false, false, true, false, true, false,
  false, true, true, false, false,
  false, false, true, true, false,
  false, false, false, true, false, false, false, false,
  -1, 200, 4, 700, 5, 80, 15,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_BAD | HOUSEF_JP | HOUSEF_GOOD,
  WEAPON_M60MG, WEAPON_NONE, ARMOR_STEEL, SPEED_TRACK, MPH_MEDIUM_FASTER, 5, 0, MISSION_HUNT,
)

// Gunboat
const UnitGunBoat = new UnitTypeClass(
  UNIT_GUNBOAT, TXT_GUNBOAT, 'BOAT', ANIM_FBALL1, 99, STRUCTF_NONE,
  false, true, false, true, false, false, false, false,
  false, true, true, true, false,
  true, true, false, false, true,
  false, false, false, false, true, true, false, false,
  -1, 700, 5, 300, 99, 80, 40,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_GOOD | HOUSEF_BAD,
  WEAPON_TOMAHAWK, WEAPON_NONE, ARMOR_STEEL, SPEED_FLOAT, MPH_SLOW, 1, 14, MISSION_GUARD,
)

// Triceratops
const UnitTric = new UnitTypeClass(
  UNIT_TRIC, TXT_TRIC, 'TRIC', ANIM_TRIC_DIE, 99, STRUCTF_NONE,
  false, true, true, true, false, false, true, false,
  true, true, true, false, false,
  false, false, false, false, false,
  false, true, false, false, true, false, false, false,
  -1, 700, 5, 0, 99, 50, 50,
  HOUSEF_JP,
  WEAPON_STEG, WEAPON_NONE, ARMOR_STEEL, SPEED_TRACK, MPH_SLOW, 5, 0, MISSION_GUARD,
)

// Tyrannosaurus Rex
const UnitTrex = new UnitTypeClass(
  UNIT_TREX, TXT_TREX, 'TREX', ANIM_TREX_DIE, 99, STRUCTF_NONE,
  false, true, true, true, false, false, true, false,
  true, true, true, false, false,
  false, false, false, false, false,
  false, true, false, false, true, false, false, false,
  -1, 750, 5, 0, 99, 50, 50,
  HOUSEF_JP,
  WEAPON_TREX, WEAPON_NONE, ARMOR_STEEL, SPEED_TRACK, MPH_MEDIUM, 5, 0, MISSION_GUARD,
)

// Velociraptor
const UnitRapt = new UnitTypeClass(
  UNIT_RAPT, TXT_RAPT, 'RAPT', ANIM_RAPT_DIE, 99, STRUCTF_NONE,
  false, true, true, true, false, true, false, false,
  true, true, true, false, false,
  false, false, false, false, false,
  false, true, false, false, true, false, false, false,
  -1, 180, 5, 0, 99, 50, 50,
  HOUSEF_JP,
  WEAPON_TREX, WEAPON_NONE, ARMOR_STEEL, SPEED_TRACK, MPH_FAST, 5, 0, MISSION_GUARD,
)

// Stegosaurus
const UnitSteg = new UnitTypeClass(
  UNIT_STEG, TXT_STEG, 'STEG', ANIM_STEG_DIE, 99, STRUCTF_NONE,
  false, true, true, true, false, false, true, false,
  true, true, true, false, false,
  false, false, false, false, false,
  false, true, false, false, true, false, false, false,
  -1, 600, 5, 0, 99, 50, 50,
  HOUSEF_JP,
  WEAPON_STEG, WEAPON_NONE, ARMOR_STEEL, SPEED_TRACK, MPH_SLOW, 5, 0, MISSION_GUARD,
)

UnitTypeClass.Pointers = [
  UnitHTank,
  UnitMTank,
  UnitLTank,
  UnitSTank,
  UnitFTank,
  UnitVisceroid,
  UnitAPC,
  UnitMLRS,
  UnitJeep,
  UnitBuggy,
  UnitHarvester,
  UnitArty,
  UnitSAM,
  UnitHover,
  UnitMHQ,
  UnitGunBoat,
  UnitMCV,
  UnitBike,
  UnitTric,
  UnitTrex,
  UnitRapt,
  UnitSteg,
]

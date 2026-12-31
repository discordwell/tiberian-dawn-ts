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
  ARMOR_NONE, DIR_E, DO_COUNT, HOUSEF_BAD, HOUSEF_GOOD, HOUSEF_JP, HOUSEF_MULTI1, HOUSEF_MULTI2, HOUSEF_MULTI3, HOUSEF_MULTI4, HOUSEF_MULTI5, HOUSEF_MULTI6,
  HOUSEF_NEUTRAL, HOUSE_NONE, INFANTRY_C1, INFANTRY_C2, INFANTRY_C3, INFANTRY_C4, INFANTRY_C5, INFANTRY_C6, INFANTRY_C7, INFANTRY_C8, INFANTRY_C9, INFANTRY_C10,
  INFANTRY_CHAN, INFANTRY_COUNT, INFANTRY_DELPHI, INFANTRY_E1, INFANTRY_E2, INFANTRY_E3, INFANTRY_E4, INFANTRY_E5, INFANTRY_E7, INFANTRY_FIRST,
  INFANTRY_MOEBIUS, INFANTRY_NONE, INFANTRY_RAMBO, MISSION_DECONSTRUCTION, MPH_KINDA_SLOW, MPH_SLOW, MPH_SLOW_ISH, REFRESH_EOL, RTTI_INFANTRYTYPE, STRUCTF_EYE,
  STRUCTF_NONE, TXT_C1, TXT_C2, TXT_C3, TXT_C4, TXT_C5, TXT_C6, TXT_C7, TXT_C8, TXT_C9, TXT_C10, TXT_CHAN, TXT_CIVILIAN, TXT_DELPHI, TXT_E1, TXT_E2, TXT_E3,
  TXT_E4, TXT_E5, TXT_E7, TXT_MOEBIUS, TXT_RAMBO, WEAPON_CHEMSPRAY, WEAPON_DRAGON, WEAPON_FLAMETHROWER, WEAPON_GRENADE, WEAPON_M16, WEAPON_NONE, WEAPON_PISTOL,
  WEAPON_RIFLE,
  Buildings, Cell_Coord, G, InfantryClass, Map, Special, TechnoTypeClass, Theaters, stricmp,
  type BuildingClass, type HouseClass, type ObjectClass, type Ref,
} from './all.ts'
import { MixFileClass } from '../formats/mixfile.ts'

/** By DoType: the first frame of the action, the number of its frames, and the frames from one facing to the next. */
type DoTable = readonly (readonly [number, number, number])[]

const _list: readonly number[] = [0, REFRESH_EOL]

/** DoInfoStruct of DEFINES.H: where the frames of an infantry action lie. */
export class DoInfoStruct {
  Frame = 0
  Count = 0
  Jump = 0
}

export class InfantryTypeClass extends TechnoTypeClass {
  /** By InfantryType. */
  static Pointers: readonly InfantryTypeClass[] = []
  /** For the voice. */
  IsFemale: boolean = false
  /** If not, then the "crawling" frames are running frames. */
  IsCrawling: boolean = false
  IsCapture: boolean = false
  /** Runs away from anything that causes damage. */
  IsFraidyCat: boolean = false
  /** A civilian has other voices and less ammunition, and runs from danger more often. */
  IsCivilian: boolean = false
  Type: number = 0 // InfantryType, 1 byte
  /** By DoType. */
  DoControls: DoInfoStruct[] = Array.from({ length: DO_COUNT }, () => new DoInfoStruct())
  /** The frame of the firing animation in which the shot leaves, standing and prone. */
  FireLaunch: number = 0 // 8 bits, with a sign
  ProneLaunch: number = 0 // 8 bits, with a sign

  constructor(
    type: number, name: number, ininame: string, level: number, pre: number,
    is_female: boolean, is_leader: boolean, is_crawling: boolean, is_civilian: boolean, is_nominal: boolean, is_fraidycat: boolean, is_capture: boolean, is_theater: boolean,
    ammo: number, do_table: DoTable, firelaunch: number, pronelaunch: number,
    strength: number, sightrange: number, cost: number, scenario: number, risk: number, reward: number,
    ownable: number,
    primary: number, secondary: number, maxspeed: number,
  ) {
    super(
      name,
      ininame,
      level,
      pre,
      is_leader,
      true, // is_scanner
      is_nominal,
      false, // is_transporter
      false, // is_flammable
      true, // is_crushable
      true, // is_stealthy
      true, // is_selectable
      true, // is_legal_target
      false, // is_insignificant
      false, // is_immune
      is_theater,
      false, // is_twoshooter
      false, // is_turret_equipped
      false, // is_repairable
      true, // is_buildable
      false, // is_crew
      ammo,
      strength,
      maxspeed,
      sightrange,
      cost,
      scenario,
      risk,
      reward,
      ownable,
      primary,
      secondary,
      ARMOR_NONE,
    )
    this.IsFemale = is_female
    this.IsCrawling = is_crawling
    this.IsCapture = is_capture
    this.IsFraidyCat = is_fraidycat
    this.IsCivilian = is_civilian
    this.Type = type
    this.FireLaunch = firelaunch
    this.ProneLaunch = pronelaunch

    /*
    **	Set the animation sequence custom values.
    */
    do_table.forEach(([Frame, Count, Jump], i) => Object.assign(this.DoControls[i]!, { Frame, Count, Jump }))
  }

  override What_Am_I(): number {
    return RTTI_INFANTRYTYPE
  }

  static As_Reference(type: number): InfantryTypeClass {
    return InfantryTypeClass.Pointers[type]!
  }

  override Dimensions(width: Ref<number>, height: Ref<number>): void {
    width.Value = 12
    height.Value = 16
  }

  override Create_One_Of(house: HouseClass | null): ObjectClass | null {
    return InfantryClass.New(this.Type, house!.Class.House)
  }

  Create_And_Place(cell: number, house: number = HOUSE_NONE): boolean {
    const i = InfantryClass.New(this.Type, house)
    if (i !== null) {
      const coord = Map.Cell(cell).Closest_Free_Spot(Cell_Coord(cell))
      if (coord !== 0) {
        return i.Unlimbo(coord, DIR_E)
      } else {
        i.Delete()
      }
    }
    return false
  }

  override Occupy_List(_placement: boolean = false): readonly number[] {
    return _list
  }

  static From_Name(name: string | null): number {
    if (name !== null) {
      for (let classid = INFANTRY_FIRST; classid < INFANTRY_COUNT; classid++) {
        if (stricmp(InfantryTypeClass.Pointers[classid]!.IniName, name) === 0) {
          return classid
        }
      }
    }
    return INFANTRY_NONE
  }

  static override One_Time(): void {
    for (let index = INFANTRY_FIRST; index < INFANTRY_COUNT; index++) {
      const uclass = InfantryTypeClass.As_Reference(index)

      /*
      **	Generic shape for all houses load method.
      */
      uclass.ImageData = MixFileClass.Retrieve(`${uclass.IniName}.SHP`)

      /*
      **	The small build image icon sized shapes are always generic.
      */
      uclass.CameoData = MixFileClass.Retrieve(`${uclass.IniName.slice(0, 4)}${G.ScreenWidth === 320 ? 'ICON' : 'ICNH'}.SHP`) // Never: the screen has 640 pixels
    }
  }

  /** Fetches the sidebar icons of a theater. */
  static Init(theater: number): void {
    if (G.ScreenWidth !== 320) {
      if (theater !== G.LastTheater) {
        for (let index = INFANTRY_FIRST; index < INFANTRY_COUNT; index++) {
          const uclass = InfantryTypeClass.As_Reference(index)

          uclass.CameoData = MixFileClass.Retrieve(`${uclass.IniName.slice(0, 4)}ICNH.${Theaters[theater]!.Suffix}`)
        }
      }
    }
  }

  /**
   * The building on the map that can train this infantry, the primary one before all others.
   * With `intheory` it may be busy. With `legal` the house must meet the prerequisites too.
   */
  override Who_Can_Build_Me(intheory: boolean, legal: boolean, house: number): BuildingClass | null {
    let anybuilding: BuildingClass | null = null

    for (let index = 0; index < Buildings.Count(); index++) {
      const building = Buildings.Ptr(index)

      if (
        !building.IsInLimbo &&
        building.House.Class.House === house &&
        building.Mission !== MISSION_DECONSTRUCTION &&
        building.Class.ToBuild === RTTI_INFANTRYTYPE &&
        ((1 << building.ActLike) & this.Ownable) !== 0 &&
        (!legal || building.House.Can_Build_Infantrytype_Housestype(this.Type, building.ActLike)) &&
        (intheory || !building.In_Radio_Contact())
      ) {
        anybuilding = building
        if (building.IsLeader) return building
      }
    }
    return anybuilding
  }

  /** A civilian is called by his own name only if he is a special one, or if Special.IsNamed says so for all. */
  override Full_Name(): number {
    if (
      G.Debug_Map || !this.IsNominal || Special.IsNamed || this.Type === INFANTRY_C10 || this.Type === INFANTRY_DELPHI || this.Type === INFANTRY_MOEBIUS
    ) {
      return super.Full_Name()
    }
    return TXT_CIVILIAN
  }
}

/*
**	The infantry types, each kind behind its frames. The C++ writes the frames out for each type again, also where they are the same.
**	The rows of the parameters:
**	  type, name, ininame, build level, prerequisite;
**	  female, leader, crawling, civilian, nominal, fraidycat, capture, theater;
**	  ammo, frames, launch frame standing, launch frame prone;
**	  strength, sight range, cost, scenario, risk, reward;
**	  ownable;
**	  primary, secondary, speed.
*/

// Minigunners
const MiniGunnerDos: DoTable = [
  [0, 1, 1], // DO_STAND_READY
  [8, 1, 1], // DO_STAND_GUARD
  [192, 1, 8], // DO_PRONE
  [16, 6, 6], // DO_WALK
  [64, 8, 8], // DO_FIRE_WEAPON
  [128, 2, 2], // DO_LIE_DOWN
  [144, 4, 4], // DO_CRAWL
  [176, 2, 2], // DO_GET_UP
  [192, 6, 8], // DO_FIRE_PRONE
  [256, 16, 0], // DO_IDLE1
  [272, 16, 0], // DO_IDLE2
  [288, 13, 0], // DO_ON_GUARD
  [292, 10, 0], // DO_FIGHT_READY
  [301, 2, 0], // DO_PUNCH
  [303, 6, 0], // DO_KICK
  [309, 2, 0], // DO_PUNCH_HIT1
  [311, 4, 0], // DO_PUNCH_HIT2
  [315, 5, 0], // DO_PUNCH_DEATH
  [319, 2, 0], // DO_KICK_HIT1
  [321, 4, 0], // DO_KICK_HIT2
  [325, 5, 0], // DO_KICK_DEATH
  [330, 5, 0], // DO_READY_WEAPON
  [382, 8, 0], // DO_GUN_DEATH
  [398, 8, 0], // DO_EXPLOSION_DEATH
  [398, 8, 0], // DO_EXPLOSION2_DEATH
  [406, 12, 0], // DO_GRENADE_DEATH
  [418, 18, 0], // DO_FIRE_DEATH
  [436, 3, 3], // DO_GESTURE1
  [460, 3, 3], // DO_SALUTE1
  [484, 3, 3], // DO_GESTURE2
  [508, 3, 3], // DO_SALUTE2
  [0, 1, 1], // DO_PULL_GUN
  [0, 1, 1], // DO_PLEAD
  [0, 1, 1], // DO_PLEAD_DEATH
]

const E1 = new InfantryTypeClass(
  INFANTRY_E1, TXT_E1, 'E1', 1, STRUCTF_NONE,
  false, true, true, false, false, false, false, false,
  -1, MiniGunnerDos, 2, 2,
  50, 1, 100, 1, 80, 10,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_GOOD | HOUSEF_BAD,
  WEAPON_M16, WEAPON_NONE, MPH_SLOW,
)

// Grenadiers
const GrenadierDos: DoTable = [
  [0, 1, 1], // DO_STAND_READY
  [8, 1, 1], // DO_STAND_GUARD
  [288, 1, 12], // DO_PRONE
  [16, 6, 6], // DO_WALK
  [64, 20, 20], // DO_FIRE_WEAPON
  [224, 2, 2], // DO_LIE_DOWN
  [240, 4, 4], // DO_CRAWL
  [272, 2, 2], // DO_GET_UP
  [288, 8, 12], // DO_FIRE_PRONE
  [384, 16, 0], // DO_IDLE1
  [400, 16, 0], // DO_IDLE2
  [416, 13, 0], // DO_ON_GUARD
  [420, 10, 0], // DO_FIGHT_READY
  [429, 2, 0], // DO_PUNCH
  [431, 6, 0], // DO_KICK
  [437, 2, 0], // DO_PUNCH_HIT1
  [439, 4, 0], // DO_PUNCH_HIT2
  [443, 4, 0], // DO_PUNCH_DEATH
  [447, 2, 0], // DO_KICK_HIT1
  [449, 4, 0], // DO_KICK_HIT2
  [453, 5, 0], // DO_KICK_DEATH
  [458, 5, 0], // DO_READY_WEAPON
  [510, 8, 0], // DO_GUN_DEATH
  [526, 8, 0], // DO_EXPLOSION_DEATH
  [526, 8, 0], // DO_EXPLOSION2_DEATH
  [534, 12, 0], // DO_GRENADE_DEATH
  [546, 18, 0], // DO_FIRE_DEATH
  [564, 3, 3], // DO_GESTURE1
  [588, 3, 3], // DO_SALUTE1
  [612, 3, 3], // DO_GESTURE2
  [636, 3, 3], // DO_SALUTE2
  [0, 1, 1], // DO_PULL_GUN
  [0, 1, 1], // DO_PLEAD
  [0, 1, 1], // DO_PLEAD_DEATH
]

const E2 = new InfantryTypeClass(
  INFANTRY_E2, TXT_E2, 'E2', 1, STRUCTF_NONE,
  false, true, true, false, false, false, false, false,
  -1, GrenadierDos, 14, 6,
  50, 1, 160, 3, 80, 10,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_GOOD,
  WEAPON_GRENADE, WEAPON_NONE, MPH_SLOW_ISH,
)

// Bazooka
const BazookaDos: DoTable = [
  [0, 1, 1], // DO_STAND_READY
  [8, 1, 1], // DO_STAND_GUARD
  [192, 1, 10], // DO_PRONE
  [16, 6, 6], // DO_WALK
  [64, 8, 8], // DO_FIRE_WEAPON
  [128, 2, 2], // DO_LIE_DOWN
  [144, 4, 4], // DO_CRAWL
  [176, 2, 2], // DO_GET_UP
  [192, 10, 10], // DO_FIRE_PRONE
  [272, 16, 0], // DO_IDLE1
  [288, 16, 0], // DO_IDLE2
  [304, 13, 0], // DO_ON_GUARD
  [308, 10, 0], // DO_FIGHT_READY
  [307, 2, 0], // DO_PUNCH
  [319, 6, 0], // DO_KICK
  [325, 2, 0], // DO_PUNCH_HIT1
  [327, 4, 0], // DO_PUNCH_HIT2
  [331, 4, 0], // DO_PUNCH_DEATH
  [335, 2, 0], // DO_KICK_HIT1
  [337, 4, 0], // DO_KICK_HIT2
  [341, 5, 0], // DO_KICK_DEATH
  [346, 5, 0], // DO_READY_WEAPON
  [398, 8, 0], // DO_GUN_DEATH
  [414, 8, 0], // DO_EXPLOSION_DEATH
  [414, 8, 0], // DO_EXPLOSION2_DEATH
  [422, 12, 0], // DO_GRENADE_DEATH
  [434, 18, 0], // DO_FIRE_DEATH
  [452, 3, 3], // DO_GESTURE1
  [476, 3, 3], // DO_SALUTE1
  [500, 3, 3], // DO_GESTURE2
  [524, 3, 3], // DO_SALUTE2
  [0, 1, 1], // DO_PULL_GUN
  [0, 1, 1], // DO_PLEAD
  [0, 1, 1], // DO_PLEAD_DEATH
]

const E3 = new InfantryTypeClass(
  INFANTRY_E3, TXT_E3, 'E3', 2, STRUCTF_NONE,
  false, true, true, false, false, false, false, false,
  -1, BazookaDos, 3, 3,
  25, 2, 300, 3, 80, 10,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_GOOD | HOUSEF_BAD,
  WEAPON_DRAGON, WEAPON_NONE, MPH_KINDA_SLOW,
)

// Flamethrower
const FlamethrowerDos: DoTable = [
  [0, 1, 1], // DO_STAND_READY
  [8, 1, 1], // DO_STAND_GUARD
  [256, 1, 16], // DO_PRONE
  [16, 6, 6], // DO_WALK
  [64, 16, 16], // DO_FIRE_WEAPON
  [192, 2, 2], // DO_LIE_DOWN
  [208, 4, 4], // DO_CRAWL
  [240, 2, 2], // DO_GET_UP
  [256, 16, 16], // DO_FIRE_PRONE
  [384, 16, 0], // DO_IDLE1
  [400, 16, 0], // DO_IDLE2
  [416, 13, 0], // DO_ON_GUARD
  [420, 10, 0], // DO_FIGHT_READY
  [429, 2, 0], // DO_PUNCH
  [431, 6, 0], // DO_KICK
  [437, 2, 0], // DO_PUNCH_HIT1
  [439, 4, 0], // DO_PUNCH_HIT2
  [443, 4, 0], // DO_PUNCH_DEATH
  [447, 2, 0], // DO_KICK_HIT1
  [449, 4, 0], // DO_KICK_HIT2
  [453, 5, 0], // DO_KICK_DEATH
  [458, 5, 0], // DO_READY_WEAPON
  [510, 8, 0], // DO_GUN_DEATH
  [526, 8, 0], // DO_EXPLOSION_DEATH
  [526, 8, 0], // DO_EXPLOSION2_DEATH
  [534, 12, 0], // DO_GRENADE_DEATH
  [546, 18, 0], // DO_FIRE_DEATH
  [564, 3, 3], // DO_GESTURE1
  [588, 3, 3], // DO_SALUTE1
  [612, 3, 3], // DO_GESTURE2
  [636, 3, 3], // DO_SALUTE2
  [0, 1, 1], // DO_PULL_GUN
  [0, 1, 1], // DO_PLEAD
  [0, 1, 1], // DO_PLEAD_DEATH
]

const E4 = new InfantryTypeClass(
  INFANTRY_E4, TXT_E4, 'E4', 1, STRUCTF_NONE,
  false, true, true, false, false, false, false, false,
  -1, FlamethrowerDos, 2, 0,
  70, 1, 200, 5, 80, 10,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_BAD,
  WEAPON_FLAMETHROWER, WEAPON_NONE, MPH_SLOW_ISH,
)

const E5 = new InfantryTypeClass(
  INFANTRY_E5, TXT_E5, 'E5', 7, STRUCTF_EYE,
  false, true, true, false, false, true, false, false,
  -1, FlamethrowerDos, 2, 0,
  70, 1, 300, 99, 80, 10,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_BAD,
  WEAPON_CHEMSPRAY, WEAPON_NONE, MPH_SLOW,
)

// Engineer
const EngineerDos: DoTable = [
  [0, 1, 1], // DO_STAND_READY
  [8, 1, 1], // DO_STAND_GUARD
  [82, 1, 4], // DO_PRONE
  [16, 6, 6], // DO_WALK
  [0, 0, 0], // DO_FIRE_WEAPON
  [67, 2, 2], // DO_LIE_DOWN
  [82, 4, 4], // DO_CRAWL
  [114, 2, 2], // DO_GET_UP
  [0, 0, 0], // DO_FIRE_PRONE
  [130, 16, 0], // DO_IDLE1
  [0, 0, 0], // DO_IDLE2
  [0, 0, 0], // DO_ON_GUARD
  [0, 0, 0], // DO_FIGHT_READY
  [0, 0, 0], // DO_PUNCH
  [0, 0, 0], // DO_KICK
  [0, 0, 0], // DO_PUNCH_HIT1
  [0, 0, 0], // DO_PUNCH_HIT2
  [0, 0, 0], // DO_PUNCH_DEATH
  [0, 0, 0], // DO_KICK_HIT1
  [0, 0, 0], // DO_KICK_HIT2
  [0, 0, 0], // DO_KICK_DEATH
  [0, 0, 0], // DO_READY_WEAPON
  [146, 8, 0], // DO_GUN_DEATH
  [154, 8, 0], // DO_EXPLOSION_DEATH
  [162, 8, 0], // DO_EXPLOSION2_DEATH
  [162, 12, 0], // DO_GRENADE_DEATH
  [182, 18, 0], // DO_FIRE_DEATH
  [200, 3, 3], // DO_GESTURE1
  [224, 3, 3], // DO_SALUTE1
  [200, 3, 3], // DO_GESTURE2
  [224, 3, 3], // DO_SALUTE2
  [0, 1, 1], // DO_PULL_GUN
  [0, 1, 1], // DO_PLEAD
  [0, 1, 1], // DO_PLEAD_DEATH
]

const E7 = new InfantryTypeClass(
  INFANTRY_E7, TXT_E7, 'E6', 3, STRUCTF_NONE,
  false, false, false, false, false, false, true, false,
  -1, EngineerDos, 3, 3,
  25, 2, 500, 2, 80, 75,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_BAD | HOUSEF_GOOD,
  WEAPON_NONE, WEAPON_NONE, MPH_SLOW,
)

// Commandos
const CommandoDos: DoTable = [
  [0, 1, 1], // DO_STAND_READY
  [8, 1, 1], // DO_STAND_GUARD
  [160, 1, 4], // DO_PRONE
  [16, 6, 6], // DO_WALK
  [64, 4, 4], // DO_FIRE_WEAPON
  [96, 2, 2], // DO_LIE_DOWN
  [112, 4, 4], // DO_CRAWL
  [144, 2, 2], // DO_GET_UP
  [160, 4, 4], // DO_FIRE_PRONE
  [192, 16, 0], // DO_IDLE1
  [208, 16, 0], // DO_IDLE2
  [224, 13, 0], // DO_ON_GUARD
  [228, 9, 0], // DO_FIGHT_READY
  [237, 2, 0], // DO_PUNCH
  [239, 6, 0], // DO_KICK
  [245, 2, 0], // DO_PUNCH_HIT1
  [247, 4, 0], // DO_PUNCH_HIT2
  [251, 4, 0], // DO_PUNCH_DEATH
  [255, 2, 0], // DO_KICK_HIT1
  [257, 4, 0], // DO_KICK_HIT2
  [261, 5, 0], // DO_KICK_DEATH
  [266, 5, 0], // DO_READY_WEAPON
  [318, 8, 0], // DO_GUN_DEATH
  [334, 8, 0], // DO_EXPLOSION_DEATH
  [334, 8, 0], // DO_EXPLOSION2_DEATH
  [342, 12, 0], // DO_GRENADE_DEATH
  [354, 18, 0], // DO_FIRE_DEATH
  [372, 3, 3], // DO_GESTURE1
  [396, 3, 3], // DO_SALUTE1
  [420, 3, 3], // DO_GESTURE2
  [444, 3, 3], // DO_SALUTE2
  [0, 1, 1], // DO_PULL_GUN
  [0, 1, 1], // DO_PLEAD
  [0, 1, 1], // DO_PLEAD_DEATH
]

const Commando = new InfantryTypeClass(
  INFANTRY_RAMBO, TXT_RAMBO, 'RMBO', 7, STRUCTF_EYE,
  false, true, true, false, false, false, true, false,
  -1, CommandoDos, 2, 2,
  80, 5, 1000, 98, 80, 75,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_GOOD | HOUSEF_BAD,
  WEAPON_RIFLE, WEAPON_NONE, MPH_SLOW_ISH,
)

// Civilians
const CivilianDos: DoTable = [
  [0, 1, 1], // DO_STAND_READY
  [0, 1, 1], // DO_STAND_GUARD
  [0, 1, 1], // DO_PRONE
  [56, 6, 6], // DO_WALK
  [205, 4, 4], // DO_FIRE_WEAPON
  [0, 1, 1], // DO_LIE_DOWN
  [8, 6, 6], // DO_CRAWL
  [0, 1, 1], // DO_GET_UP
  [205, 4, 4], // DO_FIRE_PRONE
  [189, 10, 0], // DO_IDLE1
  [199, 6, 0], // DO_IDLE2
  [104, 3, 0], // DO_ON_GUARD
  [107, 7, 0], // DO_FIGHT_READY
  [114, 2, 0], // DO_PUNCH
  [116, 6, 0], // DO_KICK
  [122, 2, 0], // DO_PUNCH_HIT1
  [124, 4, 0], // DO_PUNCH_HIT2
  [128, 4, 0], // DO_PUNCH_DEATH
  [133, 2, 0], // DO_KICK_HIT1
  [135, 4, 0], // DO_KICK_HIT2
  [139, 5, 0], // DO_KICK_DEATH
  [144, 3, 0], // DO_READY_WEAPON
  [329, 8, 0], // DO_GUN_DEATH
  [337, 8, 0], // DO_EXPLOSION_DEATH
  [337, 8, 0], // DO_EXPLOSION2_DEATH
  [345, 12, 0], // DO_GRENADE_DEATH
  [357, 18, 0], // DO_FIRE_DEATH
  [0, 0, 0], // DO_GESTURE1
  [0, 0, 0], // DO_SALUTE1
  [0, 0, 0], // DO_GESTURE2
  [0, 0, 0], // DO_SALUTE2
  [199, 6, 0], // DO_PULL_GUN
  [237, 40, 0], // DO_PLEAD
  [277, 6, 0], // DO_PLEAD_DEATH
]

const C1 = new InfantryTypeClass(
  INFANTRY_C1, TXT_C1, 'C1', 99, STRUCTF_NONE,
  false, true, false, true, true, true, false, false,
  10, CivilianDos, 2, 0,
  25, 0, 10, 99, 0, 1,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_GOOD | HOUSEF_BAD | HOUSEF_NEUTRAL,
  WEAPON_PISTOL, WEAPON_NONE, MPH_SLOW_ISH,
)

const C2 = new InfantryTypeClass(
  INFANTRY_C2, TXT_C2, 'C2', 99, STRUCTF_NONE,
  false, false, false, true, true, true, false, false,
  0, CivilianDos, 2, 0,
  5, 0, 10, 99, 0, 1,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_GOOD | HOUSEF_BAD | HOUSEF_NEUTRAL,
  WEAPON_NONE, WEAPON_NONE, MPH_SLOW_ISH,
)

const C3 = new InfantryTypeClass(
  INFANTRY_C3, TXT_C3, 'C3', 99, STRUCTF_NONE,
  true, false, false, true, true, true, false, false,
  0, CivilianDos, 2, 0,
  5, 0, 10, 99, 0, 1,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_GOOD | HOUSEF_BAD | HOUSEF_NEUTRAL,
  WEAPON_NONE, WEAPON_NONE, MPH_SLOW_ISH,
)

const C4 = new InfantryTypeClass(
  INFANTRY_C4, TXT_C4, 'C4', 99, STRUCTF_NONE,
  true, false, false, true, true, true, false, false,
  0, CivilianDos, 2, 0,
  5, 0, 10, 99, 0, 1,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_GOOD | HOUSEF_BAD | HOUSEF_NEUTRAL,
  WEAPON_NONE, WEAPON_NONE, MPH_SLOW_ISH,
)

const C5 = new InfantryTypeClass(
  INFANTRY_C5, TXT_C5, 'C5', 99, STRUCTF_NONE,
  false, false, false, true, true, true, false, false,
  0, CivilianDos, 2, 0,
  5, 0, 10, 99, 0, 1,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_GOOD | HOUSEF_BAD | HOUSEF_NEUTRAL,
  WEAPON_NONE, WEAPON_NONE, MPH_SLOW_ISH,
)

const C6 = new InfantryTypeClass(
  INFANTRY_C6, TXT_C6, 'C6', 99, STRUCTF_NONE,
  false, false, false, true, true, true, false, false,
  0, CivilianDos, 2, 0,
  5, 0, 10, 99, 0, 1,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_GOOD | HOUSEF_BAD | HOUSEF_NEUTRAL,
  WEAPON_NONE, WEAPON_NONE, MPH_SLOW_ISH,
)

const C7 = new InfantryTypeClass(
  INFANTRY_C7, TXT_C7, 'C7', 99, STRUCTF_NONE,
  false, true, false, true, true, true, false, false,
  10, CivilianDos, 2, 0,
  5, 0, 10, 99, 0, 1,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_GOOD | HOUSEF_BAD | HOUSEF_NEUTRAL,
  WEAPON_PISTOL, WEAPON_NONE, MPH_SLOW_ISH,
)

const C8 = new InfantryTypeClass(
  INFANTRY_C8, TXT_C8, 'C8', 99, STRUCTF_NONE,
  false, false, false, true, true, true, false, false,
  0, CivilianDos, 2, 0,
  5, 0, 10, 99, 0, 1,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_GOOD | HOUSEF_BAD | HOUSEF_NEUTRAL,
  WEAPON_NONE, WEAPON_NONE, MPH_SLOW_ISH,
)

const C9 = new InfantryTypeClass(
  INFANTRY_C9, TXT_C9, 'C9', 99, STRUCTF_NONE,
  false, false, false, true, true, true, false, false,
  0, CivilianDos, 2, 0,
  5, 0, 10, 99, 0, 1,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_GOOD | HOUSEF_BAD | HOUSEF_NEUTRAL,
  WEAPON_NONE, WEAPON_NONE, MPH_SLOW_ISH,
)

// Nikoomba
const C10 = new InfantryTypeClass(
  INFANTRY_C10, TXT_C10, 'C10', 99, STRUCTF_NONE,
  false, false, false, true, true, true, false, false,
  0, CivilianDos, 2, 0,
  50, 0, 10, 99, 0, 1,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_GOOD | HOUSEF_BAD | HOUSEF_NEUTRAL,
  WEAPON_NONE, WEAPON_NONE, MPH_SLOW_ISH,
)

const MoebiusDos: DoTable = [
  [0, 1, 1], // DO_STAND_READY
  [0, 1, 1], // DO_STAND_GUARD
  [0, 1, 1], // DO_PRONE
  [56, 6, 6], // DO_WALK
  [205, 4, 4], // DO_FIRE_WEAPON
  [0, 1, 1], // DO_LIE_DOWN
  [8, 6, 6], // DO_CRAWL
  [0, 1, 1], // DO_GET_UP
  [0, 0, 0], // DO_FIRE_PRONE
  [104, 16, 0], // DO_IDLE1
  [120, 20, 0], // DO_IDLE2
  [0, 0, 0], // DO_ON_GUARD
  [0, 0, 0], // DO_FIGHT_READY
  [0, 0, 0], // DO_PUNCH
  [0, 0, 0], // DO_KICK
  [0, 0, 0], // DO_PUNCH_HIT1
  [0, 0, 0], // DO_PUNCH_HIT2
  [0, 0, 0], // DO_PUNCH_DEATH
  [0, 0, 0], // DO_KICK_HIT1
  [0, 0, 0], // DO_KICK_HIT2
  [0, 0, 0], // DO_KICK_DEATH
  [0, 0, 0], // DO_READY_WEAPON
  [212, 8, 0], // DO_GUN_DEATH
  [220, 8, 0], // DO_EXPLOSION_DEATH
  [228, 12, 0], // DO_EXPLOSION2_DEATH
  [228, 12, 0], // DO_GRENADE_DEATH
  [240, 18, 0], // DO_FIRE_DEATH
  [0, 0, 0], // DO_GESTURE1
  [0, 0, 0], // DO_SALUTE1
  [0, 0, 0], // DO_GESTURE2
  [0, 0, 0], // DO_SALUTE2
  [0, 0, 0], // DO_PULL_GUN
  [120, 31, 0], // DO_PLEAD
  [151, 14, 0], // DO_PLEAD_DEATH
]

const Moebius = new InfantryTypeClass(
  INFANTRY_MOEBIUS, TXT_MOEBIUS, 'MOEBIUS', 99, STRUCTF_NONE,
  false, false, false, true, true, true, false, false,
  0, MoebiusDos, 0, 0,
  50, 0, 10, 99, 0, 10,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_GOOD | HOUSEF_BAD | HOUSEF_NEUTRAL,
  WEAPON_NONE, WEAPON_NONE, MPH_SLOW_ISH,
)

const Delphi = new InfantryTypeClass(
  INFANTRY_DELPHI, TXT_DELPHI, 'DELPHI', 99, STRUCTF_NONE,
  false, false, false, true, true, true, false, false,
  10, CivilianDos, 2, 0,
  25, 0, 10, 99, 0, 0,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_GOOD | HOUSEF_NEUTRAL,
  WEAPON_PISTOL, WEAPON_NONE, MPH_SLOW_ISH,
)

const DrChan = new InfantryTypeClass(
  INFANTRY_CHAN, TXT_CHAN, 'CHAN', 99, STRUCTF_NONE,
  false, false, false, true, true, true, false, false,
  10, MoebiusDos, 2, 0,
  25, 0, 10, 99, 0, 1,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_GOOD | HOUSEF_NEUTRAL,
  WEAPON_NONE, WEAPON_NONE, MPH_SLOW_ISH,
)

InfantryTypeClass.Pointers = [
  E1,
  E2,
  E3,
  E4,
  E5,
  E7,
  Commando,
  C1,
  C2,
  C3,
  C4,
  C5,
  C6,
  C7,
  C8,
  C9,
  C10,
  Moebius,
  Delphi,
  DrChan,
]

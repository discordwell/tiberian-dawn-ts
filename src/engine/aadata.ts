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
  HOUSE_NONE, RTTI_AIRCRAFTTYPE, MISSION_HUNT, MISSION_DECONSTRUCTION, MPH_MEDIUM_FAST, MPH_FAST, AIRCRAFT_TRANSPORT, AIRCRAFT_A10, AIRCRAFT_HELICOPTER,
  AIRCRAFT_CARGO, AIRCRAFT_ORCA, AIRCRAFT_COUNT, AIRCRAFT_NONE, AIRCRAFT_FIRST, WEAPON_NONE, WEAPON_CHAIN_GUN, WEAPON_DRAGON, WEAPON_NAPALM,
  ARMOR_ALUMINUM, ARMOR_STEEL, AircraftTypeClass_REPAIR_PERCENT, AircraftTypeClass_REPAIR_STEP, TXT_TRANS, TXT_A10, TXT_C17, TXT_HELI, TXT_ORCA,
  MAP_CELL_W, REFRESH_EOL, HOUSEF_GOOD, HOUSEF_BAD, HOUSEF_JP, HOUSEF_MULTI1, HOUSEF_MULTI2, HOUSEF_MULTI3, HOUSEF_MULTI4, HOUSEF_MULTI5,
  HOUSEF_MULTI6, STRUCTF_NONE, STRUCTF_HELIPAD,
  AircraftClass, Buildings, Fixed_To_Cardinal, G, TechnoTypeClass, Theaters, type BuildingClass, type HouseClass, type ObjectClass, type Ref,
} from './all.ts'
import { MixFileClass } from '../formats/mixfile.ts'

const _occupy: readonly number[] = [0, REFRESH_EOL]
const _overlap: readonly number[] = [
  -(MAP_CELL_W - 1), -MAP_CELL_W, -(MAP_CELL_W + 1), -1, 1, MAP_CELL_W - 1, MAP_CELL_W, MAP_CELL_W + 1, REFRESH_EOL,
]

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
  /** By AircraftType. */
  static Pointers: readonly AircraftTypeClass[] = []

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

  override What_Am_I(): number {
    return RTTI_AIRCRAFTTYPE
  }

  static From_Name(name: string | null): number {
    if (name !== null) {
      for (let classid = AIRCRAFT_FIRST; classid < AIRCRAFT_COUNT; classid++) {
        if (AircraftTypeClass.Pointers[classid]!.IniName.toLowerCase() === name.toLowerCase()) {
          return classid
        }
      }
    }
    return AIRCRAFT_NONE
  }

  static As_Reference(a: number): AircraftTypeClass {
    return AircraftTypeClass.Pointers[a]!
  }

  static Init(theater: number): void {
    if (theater !== G.LastTheater) {
      if (G.ScreenWidth !== 320) {
        for (let index = AIRCRAFT_FIRST; index < AIRCRAFT_COUNT; index++) {
          const uclass = AircraftTypeClass.As_Reference(index)

          uclass.CameoData = null

          const cameo_ptr = MixFileClass.Retrieve(`${uclass.IniName.slice(0, 4)}ICNH.${Theaters[theater]!.Suffix}`)
          if (cameo_ptr !== null) {
            uclass.CameoData = cameo_ptr
          }
        }
      }
    }
  }

  static override One_Time(): void {
    for (let index = AIRCRAFT_FIRST; index < AIRCRAFT_COUNT; index++) {
      const uclass = AircraftTypeClass.As_Reference(index)

      /*
      **	Fetch the supporting data files for the unit.
      */
      uclass.CameoData = MixFileClass.Retrieve(`${uclass.IniName}${G.ScreenWidth !== 320 ? 'ICNH' : 'ICON'}.SHP`) // Never: the screen has 640 pixels

      /*
      **	Generic shape for all houses load method.
      */
      uclass.ImageData = MixFileClass.Retrieve(`${uclass.IniName}.SHP`)
    }

    AircraftTypeClass.LRotorData = MixFileClass.Retrieve('LROTOR.SHP')
    AircraftTypeClass.RRotorData = MixFileClass.Retrieve('RROTOR.SHP')
  }

  override Repair_Cost(): number {
    return Fixed_To_Cardinal((this.Cost / ((this.MaxStrength / AircraftTypeClass_REPAIR_STEP) | 0)) | 0, AircraftTypeClass_REPAIR_PERCENT)
  }

  override Repair_Step(): number {
    return AircraftTypeClass_REPAIR_STEP
  }

  override Dimensions(width: Ref<number>, height: Ref<number>): void {
    width.Value = 21
    height.Value = 20
  }

  // Never: only the editor asked for this
  override Create_And_Place(_cell: number, _house: number = HOUSE_NONE): boolean {
    return false
  }

  override Create_One_Of(house: HouseClass | null): ObjectClass | null {
    return AircraftClass.New(this.Type, house!.Class.House)
  }

  override Occupy_List(_placement: boolean = false): readonly number[] {
    return _occupy
  }

  override Overlap_List(): readonly number[] {
    return _overlap
  }

  override Who_Can_Build_Me(_intheory: boolean, legal: boolean, house: number): BuildingClass | null {
    let anybuilding: BuildingClass | null = null
    for (let index = 0; index < Buildings.Count(); index++) {
      const building = Buildings.Ptr(index)

      if (building !== null &&
          !building.IsInLimbo &&
          building.House.Class.House === house &&
          building.Mission !== MISSION_DECONSTRUCTION &&
          ((1 << building.ActLike) & this.Ownable) !== 0 &&
          (!legal || building.House.Can_Build_Aircrafttype_Housestype(this.Type, building.ActLike)) &&
          building.Class.ToBuild === RTTI_AIRCRAFTTYPE) {
        if (building.IsLeader) return building
        anybuilding = building
      }
    }
    return anybuilding
  }

  override Max_Pips(): number {
    if (this.IsTransporter) {
      return this.Max_Passengers()
    } else {
      if (this.Primary !== WEAPON_NONE) {
        return 5
      }
    }
    // Never: nobody can select a plane
    return 0
  }
}

/*
**	The rows:
**	  type, name, INI name, build level, building prerequisite;
**	  leader, two shots in quick succession, transporter, fixed wing, rotor, custom rotor for each facing, can land on clear terrain;
**	  crushable, invisible on radar, selectable, legal target, insignificant, immune, theater specific graphic;
**	  repairable, buildable, crew;
**	  ammo, strength, sight range, cost, scenario, risk, reward;
**	  who can own it;
**	  primary and secondary weapon, armor, maximum speed, rate of turn, default mission.
*/

// A-10 attack plane
const AttackPlane = new AircraftTypeClass(
  AIRCRAFT_A10, TXT_A10, 'A10', 99, STRUCTF_NONE,
  false, false, false, true, false, false, false,
  false, true, false, true, false, false, false,
  false, false, true,
  3, 60, 0, 800, 0, 10, 1,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_GOOD | HOUSEF_BAD,
  WEAPON_NAPALM, WEAPON_NONE, ARMOR_ALUMINUM, MPH_FAST, 5, MISSION_HUNT,
)

// Transport helicopter.
const TransportHeli = new AircraftTypeClass(
  AIRCRAFT_TRANSPORT, TXT_TRANS, 'TRAN', 6, STRUCTF_HELIPAD,
  false, false, true, false, true, true, true,
  false, true, true, true, false, false, false,
  false, true, true,
  0, 90, 0, 1500, 98, 10, 80,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_BAD | HOUSEF_GOOD,
  WEAPON_NONE, WEAPON_NONE, ARMOR_ALUMINUM, MPH_MEDIUM_FAST, 5, MISSION_HUNT,
)

// Apache attach helicopter.
const AttackHeli = new AircraftTypeClass(
  AIRCRAFT_HELICOPTER, TXT_HELI, 'HELI', 6, STRUCTF_HELIPAD,
  true, true, false, false, true, false, false,
  false, true, true, true, false, false, false,
  false, true, true,
  15, 125, 0, 1200, 10, 10, 80,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_BAD,
  WEAPON_CHAIN_GUN, WEAPON_NONE, ARMOR_STEEL, MPH_FAST, 4, MISSION_HUNT,
)

// Orca attack helicopter.
const OrcaHeli = new AircraftTypeClass(
  AIRCRAFT_ORCA, TXT_ORCA, 'ORCA', 6, STRUCTF_HELIPAD,
  true, true, false, false, false, false, false,
  false, true, true, true, false, false, false,
  false, true, true,
  6, 125, 0, 1200, 10, 10, 80,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_GOOD,
  WEAPON_DRAGON, WEAPON_NONE, ARMOR_STEEL, MPH_FAST, 4, MISSION_HUNT,
)

// C-17 transport plane.
const CargoPlane = new AircraftTypeClass(
  AIRCRAFT_CARGO, TXT_C17, 'C17', 99, STRUCTF_NONE,
  false, false, true, true, false, false, false,
  false, true, false, false, false, false, false,
  false, false, true,
  0, 25, 0, 800, 0, 10, 1,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_GOOD | HOUSEF_BAD,
  WEAPON_NONE, WEAPON_NONE, ARMOR_ALUMINUM, MPH_FAST, 5, MISSION_HUNT,
)

AircraftTypeClass.Pointers = [
  TransportHeli, AttackPlane, AttackHeli, CargoPlane, OrcaHeli,
]

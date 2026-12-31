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

// Translated to TypeScript and changed: BDATA.CPP and BuildingTypeClass of TYPE.H.

import {
  HOUSE_NONE, AIRCRAFT_ORCA, ARMOR_ALUMINUM, ARMOR_STEEL, ARMOR_WOOD, BSIZE_11, BSIZE_12, BSIZE_21, BSIZE_22, BSIZE_23, BSIZE_32, BSIZE_33, BSIZE_42, BSTATE_ACTIVE, BSTATE_AUX1, BSTATE_AUX2,
  BSTATE_CONSTRUCTION, BSTATE_COUNT, BSTATE_FULL, BSTATE_IDLE, BuildingTypeClass_REPAIR_PERCENT, BuildingTypeClass_REPAIR_STEP, CELL_PIXEL_H, CELL_PIXEL_W, DIR_N, HOUSEF_BAD,
  HOUSEF_GOOD, HOUSEF_JP, HOUSEF_MULTI1, HOUSEF_MULTI2, HOUSEF_MULTI3, HOUSEF_MULTI4, HOUSEF_MULTI5, HOUSEF_MULTI6, HOUSEF_NEUTRAL, HOUSE_NEUTRAL, ICON_PIXEL_H, ICON_PIXEL_W,
  MAP_CELL_W, MISSION_DECONSTRUCTION, MPH_IMMOBILE, OBELISK_ANIMATION_RATE, REFRESH_EOL, RTTI_AIRCRAFTTYPE, RTTI_BUILDINGTYPE, RTTI_INFANTRYTYPE, RTTI_NONE, RTTI_UNITTYPE,
  SMUDGE_BIB1, SMUDGE_BIB2, SMUDGE_BIB3, SMUDGE_NONE, STRUCTF_BARRACKS, STRUCTF_HOSPITAL, STRUCTF_NONE, STRUCTF_POWER, STRUCTF_RADAR, STRUCTF_REFINERY, STRUCT_ADVANCED_POWER,
  STRUCT_AIRSTRIP, STRUCT_ATOWER, STRUCT_BARBWIRE_WALL, STRUCT_BARRACKS, STRUCT_BIO_LAB, STRUCT_BRICK_WALL, STRUCT_CONST, STRUCT_COUNT, STRUCT_CYCLONE_WALL, STRUCT_EYE,
  STRUCT_FIRST, STRUCT_GTOWER, STRUCT_HAND, STRUCT_HELIPAD, STRUCT_HOSPITAL, STRUCT_MISSION, STRUCT_NONE, STRUCT_OBELISK, STRUCT_POWER, STRUCT_PUMP, STRUCT_RADAR,
  STRUCT_REFINERY, STRUCT_REPAIR, STRUCT_SAM, STRUCT_SANDBAG_WALL, STRUCT_STORAGE, STRUCT_TANKER, STRUCT_TEMPLE, STRUCT_TURRET, STRUCT_V01, STRUCT_V02, STRUCT_V03, STRUCT_V04,
  STRUCT_V05, STRUCT_V06, STRUCT_V07, STRUCT_V08, STRUCT_V09, STRUCT_V10, STRUCT_V11, STRUCT_V12, STRUCT_V13, STRUCT_V14, STRUCT_V15, STRUCT_V16, STRUCT_V17, STRUCT_V18,
  STRUCT_V20, STRUCT_V21, STRUCT_V22, STRUCT_V23, STRUCT_V24, STRUCT_V25, STRUCT_V26, STRUCT_V27, STRUCT_V28, STRUCT_V29, STRUCT_V30, STRUCT_V31, STRUCT_V32, STRUCT_V33,
  STRUCT_V34, STRUCT_V35, STRUCT_V36, STRUCT_V37, STRUCT_WEAP, STRUCT_WOOD_WALL, TICKS_PER_SECOND, TXT_ADVANCED_POWER, TXT_AGUARD_TOWER, TXT_AIRSTRIP, TXT_BARBWIRE_WALL,
  TXT_BARRACKS, TXT_BIO_LAB, TXT_BRICK_WALL, TXT_CIV1, TXT_CIV10, TXT_CIV11, TXT_CIV12, TXT_CIV13, TXT_CIV14, TXT_CIV15, TXT_CIV16, TXT_CIV17, TXT_CIV18, TXT_CIV2, TXT_CIV20,
  TXT_CIV21, TXT_CIV22, TXT_CIV23, TXT_CIV24, TXT_CIV25, TXT_CIV26, TXT_CIV27, TXT_CIV28, TXT_CIV29, TXT_CIV3, TXT_CIV30, TXT_CIV31, TXT_CIV32, TXT_CIV33, TXT_CIV34, TXT_CIV35,
  TXT_CIV36, TXT_CIV37, TXT_CIV4, TXT_CIV5, TXT_CIV6, TXT_CIV7, TXT_CIV8, TXT_CIV9, TXT_CIVILIAN_BUILDING, TXT_CIVMISS, TXT_COMMAND, TXT_CONST_YARD, TXT_CYCLONE_WALL, TXT_EYE,
  TXT_FIX_IT, TXT_GUARD_TOWER, TXT_HAND, TXT_HELIPAD, TXT_HOSPITAL, TXT_OBELISK, TXT_POWER, TXT_PRISON, TXT_PUMP, TXT_REFINERY, TXT_SAM, TXT_SANDBAG_WALL, TXT_STORAGE,
  TXT_TANKER, TXT_TEMPLE, TXT_TURRET, TXT_WEAPON_FACTORY, TXT_WOOD_WALL, UNIT_HARVESTER, WEAPON_CHAIN_GUN, WEAPON_NIKE, WEAPON_NONE, WEAPON_OBELISK_LASER, WEAPON_TOW_TWO,
  WEAPON_TURRET_GUN, XYP_COORD, AircraftTypeClass, AnimControlType, Bound, BuildingClass, Buildings, Cell_Coord, Fixed_To_Cardinal, G, Map, SmudgeTypeClass, Special,
  TechnoTypeClass, Theaters, UnitTypeClass, type HouseClass, type ObjectClass, type Ref,
} from './all.ts'
import { Get_Build_Frame_Count } from '../formats/keyframe.ts'
import { MixFileClass } from '../formats/mixfile.ts'

const XYCELL = (x: number, y: number): number => y * MAP_CELL_W + x

/*
**	Lists of cells, as offsets from the building's upper left one. The first four say where a unit heads to when it leaves, the best first. The others
**	are the cells that a building stands on, or those that only its picture covers. Names of ones and zeros show them row by row.
*/
const ExitPyle: readonly number[] = [XYCELL(1, 2), XYCELL(2, 2), XYCELL(0, 2), XYCELL(-1, 2), XYCELL(-1, -1), XYCELL(0, -1), XYCELL(1, -1), XYCELL(2, -1), XYCELL(2, -1), XYCELL(-1, 0), XYCELL(2, 0), XYCELL(2, 1), XYCELL(-1, 1), REFRESH_EOL]
const ExitHand: readonly number[] = [XYCELL(2, 3), XYCELL(1, 3), XYCELL(0, 3), XYCELL(2, 2), XYCELL(-1, 3), XYCELL(-1, 2), XYCELL(0, 0), XYCELL(1, 0), XYCELL(-1, 0), XYCELL(2, 0), XYCELL(2, 1), XYCELL(-1, 1), REFRESH_EOL]
const ExitWeap: readonly number[] = [XYCELL(-1, 3), XYCELL(0, 3), XYCELL(-1, 2), XYCELL(1, 3), XYCELL(-1, 1), XYCELL(3, 1), XYCELL(3, 2), XYCELL(3, 3), XYCELL(2, 3), REFRESH_EOL]
const ExitAirstrip: readonly number[] = [XYCELL(-1, -1), XYCELL(-1, 0), XYCELL(-1, 1), XYCELL(-1, 2), XYCELL(0, -1), XYCELL(0, 2), XYCELL(1, -1), XYCELL(1, 2), XYCELL(2, -1), XYCELL(2, 2), XYCELL(3, -1), XYCELL(3, 2), XYCELL(4, -1), XYCELL(4, 0), XYCELL(4, 1), XYCELL(4, 2), REFRESH_EOL]
const OListSAM: readonly number[] = [-MAP_CELL_W, -(MAP_CELL_W - 1), REFRESH_EOL]
const List32: readonly number[] = [0, 1, 2, MAP_CELL_W, MAP_CELL_W + 1, MAP_CELL_W + 2, REFRESH_EOL]
const List22_0011: readonly number[] = [MAP_CELL_W, MAP_CELL_W + 1, REFRESH_EOL]
const List22_1100: readonly number[] = [0, 1, REFRESH_EOL]
const ListFix: readonly number[] = [1, MAP_CELL_W, MAP_CELL_W + 1, MAP_CELL_W + 2, MAP_CELL_W + MAP_CELL_W + 1, REFRESH_EOL]
const StoreList: readonly number[] = [0, 1, REFRESH_EOL]
const List2: readonly number[] = [0, 1, MAP_CELL_W + 1, MAP_CELL_W, REFRESH_EOL]
const List42: readonly number[] = [0, 1, 2, 3, MAP_CELL_W, MAP_CELL_W + 1, MAP_CELL_W + 2, MAP_CELL_W + 3, REFRESH_EOL]
const ListWestwood: readonly number[] = [1, 2, 3, MAP_CELL_W + 1, MAP_CELL_W + 2, MAP_CELL_W + 3, REFRESH_EOL]
const OListWestwood: readonly number[] = [0, MAP_CELL_W, REFRESH_EOL]
const ComList: readonly number[] = [0, MAP_CELL_W, MAP_CELL_W + 1, REFRESH_EOL]
const List21: readonly number[] = [0, 1, REFRESH_EOL]
const ListWeap: readonly number[] = [MAP_CELL_W * 1, MAP_CELL_W * 1 + 1, MAP_CELL_W * 1 + 2, MAP_CELL_W * 2, MAP_CELL_W * 2 + 1, MAP_CELL_W * 2 + 2, REFRESH_EOL]
const List12: readonly number[] = [MAP_CELL_W, REFRESH_EOL]
const ListHand: readonly number[] = [MAP_CELL_W, MAP_CELL_W + 1, MAP_CELL_W * 2 + 1, REFRESH_EOL]
const ListTmpl: readonly number[] = [MAP_CELL_W, MAP_CELL_W + 1, MAP_CELL_W + 2, MAP_CELL_W * 2, MAP_CELL_W * 2 + 1, MAP_CELL_W * 2 + 2, REFRESH_EOL]
const List0011: readonly number[] = [MAP_CELL_W * 1, MAP_CELL_W * 1 + 1, REFRESH_EOL]
const List1101: readonly number[] = [0, 1, MAP_CELL_W * 1 + 1, REFRESH_EOL]
const List11: readonly number[] = [0, 1, REFRESH_EOL]
const List1: readonly number[] = [0, REFRESH_EOL]
const List1100: readonly number[] = [0, 1, REFRESH_EOL]
const List0010: readonly number[] = [MAP_CELL_W, REFRESH_EOL]
const List1000: readonly number[] = [0, REFRESH_EOL]
const List0100: readonly number[] = [1, REFRESH_EOL]
const List0111: readonly number[] = [1, MAP_CELL_W * 1, MAP_CELL_W * 1 + 1, REFRESH_EOL]
const List1011: readonly number[] = [0, MAP_CELL_W * 1, MAP_CELL_W * 1 + 1, REFRESH_EOL]
const List010111000: readonly number[] = [1, MAP_CELL_W * 1, MAP_CELL_W * 1 + 1, MAP_CELL_W * 1 + 2, REFRESH_EOL]
const List101000111: readonly number[] = [0, 2, MAP_CELL_W * 2, MAP_CELL_W * 2 + 1, MAP_CELL_W * 2 + 2, REFRESH_EOL]
const OListFix: readonly number[] = [0, 2, MAP_CELL_W + MAP_CELL_W, MAP_CELL_W + MAP_CELL_W + 2, REFRESH_EOL]
const OListWeap: readonly number[] = [0, 1, 2, REFRESH_EOL]
const OComList: readonly number[] = [1, REFRESH_EOL]
const OList12: readonly number[] = [0, REFRESH_EOL]
const OListHand: readonly number[] = [0, 1, MAP_CELL_W * 2, MAP_CELL_W * 1, REFRESH_EOL]
const OListTmpl: readonly number[] = [0, 1, 2, REFRESH_EOL]

/** The animations: building, state, first frame, number of frames, ticks for each frame. */
const _anims: readonly (readonly [type: number, stage: number, start: number, length: number, rate: number])[] = [
  [STRUCT_OBELISK, BSTATE_ACTIVE, 0, 4, OBELISK_ANIMATION_RATE],
  [STRUCT_ADVANCED_POWER, BSTATE_IDLE, 0, 4, 15],
  [STRUCT_AIRSTRIP, BSTATE_IDLE, 0, 16, 3],
  [STRUCT_BARRACKS, BSTATE_ACTIVE, 0, 10, 3],
  [STRUCT_BARRACKS, BSTATE_IDLE, 0, 10, 3],
  [STRUCT_CONST, BSTATE_ACTIVE, 4, 20, 3],
  [STRUCT_CONST, BSTATE_IDLE, 0, 4, 3],
  [STRUCT_EYE, BSTATE_IDLE, 0, 16, 4],
  [STRUCT_HELIPAD, BSTATE_ACTIVE, 0, 7, 4],
  [STRUCT_HELIPAD, BSTATE_IDLE, 0, 0, 0],
  [STRUCT_HOSPITAL, BSTATE_IDLE, 0, 4, 3],
  [STRUCT_POWER, BSTATE_IDLE, 0, 4, 15],
  [STRUCT_PUMP, BSTATE_IDLE, 0, 14, 4],
  [STRUCT_RADAR, BSTATE_IDLE, 0, 16, 4],
  [STRUCT_REFINERY, BSTATE_ACTIVE, 12, 7, 4], // docking
  [STRUCT_REFINERY, BSTATE_AUX1, 19, 5, 4], // siphoning
  [STRUCT_REFINERY, BSTATE_AUX2, 24, 6, 4], // undocking
  [STRUCT_REFINERY, BSTATE_IDLE, 0, 6, 4],
  [STRUCT_REFINERY, BSTATE_FULL, 6, 6, 4], // flashing lights
  [STRUCT_REPAIR, BSTATE_ACTIVE, 0, 7, 2],
  [STRUCT_REPAIR, BSTATE_IDLE, 0, 1, 0],
  [STRUCT_TEMPLE, BSTATE_IDLE, 0, 1, 0],
  [STRUCT_V20, BSTATE_IDLE, 0, 3, 3],
  [STRUCT_V21, BSTATE_IDLE, 0, 3, 3],
  [STRUCT_V22, BSTATE_IDLE, 0, 3, 3],
  [STRUCT_V23, BSTATE_IDLE, 0, 3, 3],
  [STRUCT_WEAP, BSTATE_ACTIVE, 0, 1, 0],
  [STRUCT_WEAP, BSTATE_IDLE, 0, 1, 0],
  [STRUCT_TEMPLE, BSTATE_ACTIVE, 0, 5, 1],
]

const _templap: readonly number[] = [REFRESH_EOL]

export class BuildingTypeClass extends TechnoTypeClass {
  /** Attaches a patch of dirt, the bib, to its lower side. */
  IsBibbed: boolean = false
  /** Turns into an overlay when it is placed. */
  IsWall: boolean = false
  IsFactory: boolean = false
  /** The last frame but one shows half the damage and the last one all of it. Otherwise each animation exists a second time, damaged. */
  IsSimpleDamage: boolean = false
  IsSturdy: boolean = false
  IsCaptureable: boolean = false
  /** The animation while idle runs at the same rate at every speed of the game. */
  IsRegulated: boolean = false
  /** What this factory makes, RTTI_NONE for other buildings. */
  ToBuild: number = 0 // RTTIType, 1 byte
  /** Where a new unit appears, from the building's upper left corner. */
  ExitPoint: number = 0 // COORDINATE
  /** The cells that a new unit may head to, the best first. */
  ExitList: readonly number[] | null = null // 16 bits, with a sign
  Type: number = 0 // StructType, 1 byte
  /** One bit for each UnitType that may enter. */
  CanEnter: number = 0 // 32 bits, no sign
  /** The facing that the last picture of the construction shows. */
  StartFace: number = 0 // DirType, 1 byte
  /** How much Tiberium it stores. */
  Capacity: number = 0 // 32 bits, no sign
  Power: number = 0
  Drain: number = 0
  Size: number = 0 // BSizeType, 1 byte
  /** By BStateType. */
  Anims: AnimControlType[] = Array.from({ length: BSTATE_COUNT }, () => new AnimControlType())
  /** The cells that the building stands on. */
  OccupyList: readonly number[] | null = null // 16 bits, with a sign
  /** The cells that only its picture covers. */
  OverlapList: readonly number[] | null = null // 16 bits, with a sign
  /** By StructType. */
  static Pointers: (BuildingTypeClass | null)[] = []
  /** The pictures of the construction. */
  BuildupData: Uint8Array | null = null

  /** The picture over the door of the weapons factory, a global of the C++. */
  static WarFactoryOverlay: Uint8Array | null = null
  /** Occupy_List puts a list together here. The next call overwrites it, as in the C++. */
  static readonly _list: number[] = Array.from({ length: 25 }, () => 0)

  constructor(type: number, name: number, ininame: string, exitpoint: number, level: number, pre: number, is_scanner: boolean, is_regulated: boolean, is_bibbed: boolean, is_nominal: boolean, is_wall: boolean, is_factory: boolean, is_captureable: boolean, is_flammable: boolean, is_simpledamage: boolean, is_stealthy: boolean, is_selectable: boolean, is_legal_target: boolean, is_insignificant: boolean, is_immune: boolean, is_theater: boolean, is_turret_equipped: boolean, is_twoshooter: boolean, is_repairable: boolean, is_buildable: boolean, is_crew: boolean, is_sturdy: boolean, tobuild: number, sframe: number, strength: number, sightrange: number, cost: number, scenario: number, risk: number, reward: number, ownable: number, primary: number, secondary: number, armor: number, canenter: number, capacity: number, power: number, drain: number, size: number, exitlist: readonly number[] | null, sizelist: readonly number[] | null, overlap: readonly number[] | null) {
    super(name, ininame, level, pre, false, is_scanner, is_nominal, false, is_flammable, false, is_stealthy, is_selectable, is_legal_target, is_insignificant, is_immune, is_theater, is_twoshooter, is_turret_equipped, is_repairable, is_buildable, is_crew, -1, strength*2, MPH_IMMOBILE, sightrange, cost, scenario, risk, reward, ownable, primary, secondary, armor)
    this.CanEnter = canenter
    this.Capacity = capacity
    this.Drain = drain
    this.ExitList = exitlist
    this.ExitPoint = exitpoint
    this.IsBibbed = is_bibbed
    this.IsCaptureable = is_captureable
    this.IsFactory = is_factory
    this.IsRegulated = is_regulated
    this.IsSimpleDamage = is_simpledamage
    this.IsSturdy = is_sturdy
    this.IsWall = is_wall
    this.OccupyList = sizelist
    this.OverlapList = overlap
    this.Power = power
    this.Size = size
    this.StartFace = sframe
    this.ToBuild = tobuild
    this.Type = type
    this.Anims[BSTATE_CONSTRUCTION]!.Start = 0
    this.Anims[BSTATE_CONSTRUCTION]!.Count = 1
    this.Anims[BSTATE_CONSTRUCTION]!.Rate = 0
    this.Anims[BSTATE_IDLE]!.Start = 0
    this.Anims[BSTATE_IDLE]!.Count = 1
    this.Anims[BSTATE_IDLE]!.Rate = 0
    this.Anims[BSTATE_ACTIVE]!.Start = 0
    this.Anims[BSTATE_ACTIVE]!.Count = 1
    this.Anims[BSTATE_ACTIVE]!.Rate = 0
    this.Anims[BSTATE_AUX1]!.Start = 0
    this.Anims[BSTATE_AUX1]!.Count = 1
    this.Anims[BSTATE_AUX1]!.Rate = 0
    this.Anims[BSTATE_AUX2]!.Start = 0
    this.Anims[BSTATE_AUX2]!.Count = 1
    this.Anims[BSTATE_AUX2]!.Rate = 0
  }

  override What_Am_I(): number {
    return RTTI_BUILDINGTYPE
  }

  /** Buildings lie in the upper left corner of a cell. */
  override Coord_Fixup(coord: number): number {
    return coord & 0xFF00FF00
  }

  Get_Buildup_Data(): Uint8Array | null {
    return this.BuildupData
  }

  /** Fetches the pictures and sets the animations. How long a construction takes follows from the number of its pictures. */
  static override One_Time(): void {
    for (let sindex: number = STRUCT_FIRST; sindex < STRUCT_COUNT; sindex++) {
      const building = BuildingTypeClass.As_Reference(sindex)

      /*
      **	Fetch the sidebar cameo image for this building. (The one for a screen 320 pixels wide is left out.)
      */
      if (building.IsBuildable) {
        building.CameoData = MixFileClass.Retrieve(`${building.IniName}ICNH.SHP`)
      }

      /*
      **	Fetch the construction animation for this building.
      */
      const dataptr = MixFileClass.Retrieve(`${building.IniName}MAKE.SHP`)
      building.BuildupData = dataptr
      if (dataptr !== null) {
        let timedelay = 1
        const count = Get_Build_Frame_Count(dataptr)
        if (count !== 0) {
          timedelay = ((5 * TICKS_PER_SECOND) / count) | 0
        }
        building.Init_Anim(BSTATE_CONSTRUCTION, 0, count, timedelay)
      }

      /*
      **	Fetch the normal game shape for this building.
      */
      building.ImageData = MixFileClass.Retrieve(`${building.IniName}.SHP`)
    }

    // Try to load weap2.shp
    BuildingTypeClass.WarFactoryOverlay = MixFileClass.Retrieve('WEAP2.SHP')

    /*
    **	Install all the special animation sequences for the different building types.
    */
    for (const [type, stage, start, length, rate] of _anims) {
      BuildingTypeClass.As_Reference(type).Init_Anim(stage, start, length, rate)
    }
  }

  static From_Name(name: string | null): number {
    if (name !== null) {
      for (let classid: number = STRUCT_FIRST; classid < STRUCT_COUNT; classid++) {
        if (BuildingTypeClass.As_Reference(classid).IniName.toLowerCase() === name.toLowerCase()) {
          return classid
        }
      }
    }
    return STRUCT_NONE // Never: no mission of the discs has an unknown name
  }

  // Never: only the editor asked for this
  override Create_And_Place(cell: number, house: number = HOUSE_NONE): boolean {
    const ptr = BuildingClass.New(this.Type, house)
    if (ptr !== null) {
      return ptr.Unlimbo(Cell_Coord(cell), DIR_N)
    }
    return false
  }

  /** The new building is in limbo. Null when there is no place for one more. */
  override Create_One_Of(house: HouseClass | null): ObjectClass | null {
    let htype: number = HOUSE_NEUTRAL
    if (house !== null) {
      htype = house.Class.House
    }
    return BuildingClass.New(this.Type, htype)
  }

  Init_Anim(state: number, start: number, count: number, rate: number): void {
    const anim = this.Anims[state]!
    anim.Start = start
    anim.Count = count
    anim.Rate = rate
  }

  /** 1 when the building may stand with its upper left corner at this cell, otherwise 0. */
  Legal_Placement(pos: number): number {
    if (pos === -1) return 0

    /*
    **	Normal buildings must check to see that every foundation square is free of
    **	obstacles. If this check passes for all foundation squares, only then does the
    **	routine return that it is legal to place.
    */
    const offset = this.Occupy_List(true)
    for (let index = 0; offset[index] !== REFRESH_EOL; index++) {
      const cell = ((pos + offset[index]!) << 16) >> 16
      if (!Map.In_Radar(cell)) return 0
      if (!Map.Cell(cell).Is_Generally_Clear()) {
        return 0
      }
    }
    return 1
  }

  /**
   * The construction yard that can make this building, or null. With `intheory` one that is busy will do too. With `legal` what must stand first is asked
   * for as well. The last one built comes first.
   */
  override Who_Can_Build_Me(intheory: boolean, legal: boolean, house: number): BuildingClass | null {
    for (let index = Buildings.Count() - 1; index >= 0; index--) {
      const building = Buildings.Ptr(index)

      if (building && !building.IsInLimbo &&
        building.House!.Class.House === house &&
        building.Class.ToBuild === RTTI_BUILDINGTYPE &&
        building.Mission !== MISSION_DECONSTRUCTION &&
        ((1 << building.ActLike) & this.Ownable) !== 0 &&
        (!legal || building.House!.Can_Build_Structtype_Housestype(this.Type, building.ActLike)) &&
        (intheory || !building.In_Radio_Contact())) {
        return building
      }
    }
    return null
  }

  /** Fetches the pictures that differ from theater to theater. */
  static Init(theater: number): void {
    if (theater !== G.LastTheater) {
      const suffix = Theaters[theater]!.Suffix
      for (let sindex: number = STRUCT_FIRST; sindex < STRUCT_COUNT; sindex++) {
        const classptr = BuildingTypeClass.As_Reference(sindex)

        if (classptr.IsTheater) {
          classptr.ImageData = MixFileClass.Retrieve(`${classptr.IniName}.${suffix}`)
        }

        classptr.CameoData = MixFileClass.Retrieve(`${classptr.IniName.slice(0, 4)}ICNH.${suffix}`)
      }
    }
  }

  /** In pixels, for the frame around a selected building and its health bar. */
  override Dimensions(width: Ref<number>, height: Ref<number>): void {
    width.Value = this.Width() * ICON_PIXEL_W
    width.Value -= (width.Value / 5) | 0
    height.Value = this.Height() * ICON_PIXEL_H
    height.Value -= (height.Value / 5) | 0
  }

  static As_Reference(type: number): BuildingTypeClass {
    return BuildingTypeClass.Pointers[type]!
  }

  /** The cells that the building occupies. With `placement` also those of its bib, for asking whether it may be placed. */
  override Occupy_List(placement: boolean = false): readonly number[] {
    const bib: Ref<number> = { Value: SMUDGE_NONE }
    const cell: Ref<number> = { Value: 0 }

    if ((placement && this.Bib_And_Offset(bib, cell)) || (Special.IsRoad && (this.Type === STRUCT_BARRACKS || (placement && this.Type === STRUCT_REFINERY)))) {
      /*
      **	The barracks is always considered to have a bib under it for placement reasons even
      **	if the bib logic is turned off.
      */
      if (Special.IsRoad && this.Type === STRUCT_BARRACKS) {
        bib.Value = SMUDGE_BIB3
        cell.Value = 0
      }

      /*
      **	If bibs are disabled, then always ensure that the refinery bib is marked
      **	as occupied.
      */
      if (Special.IsRoad && this.Type === STRUCT_REFINERY) {
        bib.Value = SMUDGE_BIB2
        cell.Value = MAP_CELL_W
      }

      const smudge = SmudgeTypeClass.As_Reference(bib.Value)
      const _list = BuildingTypeClass._list
      let dest = 0

      /*
      **	Copy the bib overlap list into the working buffer.
      */
      let src: readonly number[] | null = smudge.Occupy_List()!
      for (let index = 0; src[index] !== REFRESH_EOL; index++) {
        _list[dest++] = ((src[index]! + cell.Value) << 16) >> 16
      }

      /*
      **	Append the building occupy list to this working buffer.
      */
      src = this.OccupyList
      for (let index = 0; src !== null && src[index] !== REFRESH_EOL; index++) {
        _list[dest++] = src[index]!
      }
      _list[dest] = REFRESH_EOL

      return _list
    }

    if (this.OccupyList !== null) {
      return this.OccupyList
    }

    return _templap
  }

  /** The cells that the picture of the building covers without occupying them. */
  override Overlap_List(): readonly number[] {
    if (this.OverlapList !== null) {
      return this.OverlapList
    }

    return _templap
  }

  /** In cells. */
  Width(): number {
    return width[this.Size]!
  }

  /** In cells. */
  Height(): number {
    return height[this.Size]!
  }

  /** What one step of repair costs. */
  override Repair_Cost(): number {
    let cost = (Math.imul(this.Raw_Cost(), BuildingTypeClass_REPAIR_STEP) / this.MaxStrength) | 0
    cost = (cost / 2) | 0
    cost = Math.max(cost, 1)
    cost = Fixed_To_Cardinal(cost, BuildingTypeClass_REPAIR_PERCENT)
    return Math.max(cost, 1)
  }

  /** How many points of strength one step of repair gives back. */
  override Repair_Step(): number {
    return BuildingTypeClass_REPAIR_STEP
  }

  /** Which bib belongs to this building, if any. The place of the bib's upper left corner is added to `cell`. */
  Bib_And_Offset(bib: Ref<number>, cell: Ref<number>): boolean {
    bib.Value = SMUDGE_NONE

    if (this.IsBibbed && !Special.IsRoad) {
      switch (this.Width()) {
        case 2:
          bib.Value = SMUDGE_BIB3
          break

        case 3:
          bib.Value = SMUDGE_BIB2
          break

        case 4:
          bib.Value = SMUDGE_BIB1
          break
      }

      /*
      **	Adjust the bib position for special buildings that have the bib as part
      **	of the building art itself.
      */
      if (bib.Value !== SMUDGE_NONE) {
        cell.Value = ((cell.Value + (this.Height() - 1) * MAP_CELL_W) << 16) >> 16
      }
    }
    return bib.Value !== SMUDGE_NONE
  }

  /** One pip for each 100 credits that the building can store. */
  override Max_Pips(): number {
    return Bound((this.Capacity / 100) | 0, 0, 10)
  }

  /** The number of the name's text. Most civilian buildings do not tell their true name. */
  override Full_Name(): number {
    if (G.Scenario === 3 && this.Type === STRUCT_MISSION) {
      return TXT_PRISON
    }
    if (!this.IsNominal || Special.IsNamed || this.IsWall || G.Debug_Map || this.Type === STRUCT_V23 || this.Type === STRUCT_V30 || this.Type === STRUCT_MISSION || this.Type === STRUCT_BIO_LAB) {
      return super.Full_Name()
    }
    return TXT_CIVILIAN_BUILDING
  }

  /**
   * The cost without the aircraft or the harvester that comes with the building. The old price of a turret, for playing with version 1.07 over a network,
   * is left out here and in Cost_Of.
   */
  override Raw_Cost(): number {
    let cost = super.Raw_Cost()

    if (this.Type === STRUCT_HELIPAD) {
      cost -= AircraftTypeClass.As_Reference(AIRCRAFT_ORCA).Cost
    }
    if (this.Type === STRUCT_REFINERY) {
      cost -= UnitTypeClass.As_Reference(UNIT_HARVESTER).Cost
    }
    return cost
  }

  override Cost_Of(): number {
    if (Special.IsSeparate && this.Type === STRUCT_HELIPAD) {
      return this.Raw_Cost()
    }
    return super.Cost_Of()
  }
}

/** By BSizeType, in cells. */
const width: readonly number[] = [1, 2, 1, 2, 2, 3, 3, 4, 5]
const height: readonly number[] = [1, 1, 2, 2, 3, 2, 3, 2, 5]

/*
**	The buildings. The lines of each are:
**	Type, Name, IniName, ExitPoint, Level, Pre,
**	IsScanner, IsRegulated, IsBibbed, IsNominal, IsWall, IsFactory, IsCaptureable, IsFlammable, IsSimpleDamage, IsStealthy, IsSelectable, IsLegalTarget, IsInsignificant, IsImmune, IsTheater,
**		IsTurretEquipped, IsTwoShooter, IsRepairable, IsBuildable, IsCrew, IsSturdy,
**	ToBuild, StartFace, half of MaxStrength, SightRange, Cost, Scenario, Risk (not used), Reward,
**	Ownable,
**	Primary, Secondary, Armor, CanEnter, Capacity, Power, Drain, Size, ExitList, OccupyList, OverlapList
*/
const ClassTemple = new BuildingTypeClass(STRUCT_TEMPLE, TXT_TEMPLE, 'TMPL', XYP_COORD(0, 0), 7, STRUCTF_RADAR,
  false, false, true, false, false, false, false, false, true, false, true, true, false, false, false, false, false, true, true, true, false,
  RTTI_NONE, DIR_N, 1000, 4, 3000, 13, 0, 20,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_BAD,
  WEAPON_NONE, WEAPON_NONE, ARMOR_ALUMINUM, 0, 0, 0, 150, BSIZE_33, null, ListTmpl, OListTmpl)
const ClassEye = new BuildingTypeClass(STRUCT_EYE, TXT_EYE, 'EYE', XYP_COORD(0, 0), 7, STRUCTF_RADAR,
  false, true, true, false, false, false, true, false, false, false, true, true, false, false, false, false, false, true, true, true, false,
  RTTI_NONE, 160, 500, 10, 2800, 13, 0, 100,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_GOOD,
  WEAPON_NONE, WEAPON_NONE, ARMOR_WOOD, 0, 0, 0, 200, BSIZE_22, null, ComList, OComList)
const ClassWeapon = new BuildingTypeClass(STRUCT_WEAP, TXT_WEAPON_FACTORY, 'WEAP', XYP_COORD(10 + (CELL_PIXEL_W / 2), ((CELL_PIXEL_H * 3) - (CELL_PIXEL_H / 2)) - 21), 2, STRUCTF_REFINERY,
  false, false, true, false, false, true, true, false, false, false, true, true, false, false, false, false, false, true, true, true, false,
  RTTI_UNITTYPE, DIR_N, 200, 3, 2000, 5, 0, 86,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_GOOD,
  WEAPON_NONE, WEAPON_NONE, ARMOR_ALUMINUM, 0, 0, 0, 30, BSIZE_33, ExitWeap, ListWeap, OListWeap)
const ClassGTower = new BuildingTypeClass(STRUCT_GTOWER, TXT_GUARD_TOWER, 'GTWR', XYP_COORD(0, 0), 2, STRUCTF_BARRACKS,
  true, false, false, false, false, false, false, false, true, false, true, true, false, false, false, false, false, true, true, true, false,
  RTTI_NONE, DIR_N, 200, 3, 500, 7, 100, 25,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_GOOD,
  WEAPON_CHAIN_GUN, WEAPON_NONE, ARMOR_WOOD, 0, 0, 0, 10, BSIZE_11, null, List1, null)
const ClassATower = new BuildingTypeClass(STRUCT_ATOWER, TXT_AGUARD_TOWER, 'ATWR', XYP_COORD(0, 0), 4, STRUCTF_RADAR,
  true, false, false, false, false, false, false, false, true, false, true, true, false, false, false, false, true, true, true, true, false,
  RTTI_NONE, DIR_N, 300, 4, 1000, 13, 100, 30,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_GOOD,
  WEAPON_TOW_TWO, WEAPON_NONE, ARMOR_ALUMINUM, 0, 0, 0, 20, BSIZE_12, null, List12, OList12)
const ClassObelisk = new BuildingTypeClass(STRUCT_OBELISK, TXT_OBELISK, 'OBLI', XYP_COORD(0, 0), 4, STRUCTF_RADAR,
  true, false, false, false, false, false, false, false, false, false, true, true, false, false, false, false, false, true, true, true, false,
  RTTI_NONE, DIR_N, 200, 5, 1500, 11, 100, 35,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_BAD,
  WEAPON_OBELISK_LASER, WEAPON_NONE, ARMOR_ALUMINUM, 0, 0, 0, 150, BSIZE_12, null, List12, OList12)
const ClassTurret = new BuildingTypeClass(STRUCT_TURRET, TXT_TURRET, 'GUN', XYP_COORD(0, 0), 2, STRUCTF_BARRACKS,
  true, false, false, false, false, false, false, false, false, false, true, true, false, false, false, true, false, true, true, true, false,
  RTTI_NONE, 208, 200, 5, 600, 8, 300, 26,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_BAD,
  WEAPON_TURRET_GUN, WEAPON_NONE, ARMOR_STEEL, 0, 0, 0, 20, BSIZE_11, null, List1, null)
const ClassConst = new BuildingTypeClass(STRUCT_CONST, TXT_CONST_YARD, 'FACT', XYP_COORD(0, 0), 99, STRUCTF_NONE,
  false, false, true, false, false, true, true, false, false, false, true, true, false, false, false, false, false, true, false, true, false,
  RTTI_BUILDINGTYPE, DIR_N, 400, 3, 5000, 1, 0, 70,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_GOOD | HOUSEF_BAD,
  WEAPON_NONE, WEAPON_NONE, ARMOR_WOOD, 0, 0, 30, 15, BSIZE_32, null, List32, null)
const ClassRefinery = new BuildingTypeClass(STRUCT_REFINERY, TXT_REFINERY, 'PROC', XYP_COORD(0, 0), 1, STRUCTF_POWER,
  false, false, true, false, false, false, true, false, false, false, true, true, false, false, false, false, false, true, true, true, false,
  RTTI_NONE, DIR_N, 450, 4, 2000, 2, 0, 55,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_GOOD | HOUSEF_BAD,
  WEAPON_NONE, WEAPON_NONE, ARMOR_WOOD, 0, 1000, 10, 40, BSIZE_33, null, List010111000, List101000111)
const ClassStorage = new BuildingTypeClass(STRUCT_STORAGE, TXT_STORAGE, 'SILO', XYP_COORD(0, 0), 1, STRUCTF_REFINERY,
  false, false, true, false, false, false, true, false, true, false, true, true, false, false, false, false, false, true, true, false, false,
  RTTI_NONE, DIR_N, 150, 2, 150, 2, 0, 16,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_GOOD | HOUSEF_BAD,
  WEAPON_NONE, WEAPON_NONE, ARMOR_WOOD, 0, 1500, 0, 10, BSIZE_21, null, StoreList, null)
const ClassHelipad = new BuildingTypeClass(STRUCT_HELIPAD, TXT_HELIPAD, 'HPAD', XYP_COORD(0, 0), 6, STRUCTF_BARRACKS,
  false, false, true, false, false, false, true, false, false, false, true, true, false, false, false, false, false, true, true, false, false,
  RTTI_AIRCRAFTTYPE, DIR_N, 400, 3, 1500, 10, 0, 65,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_BAD | HOUSEF_GOOD,
  WEAPON_NONE, WEAPON_NONE, ARMOR_WOOD, 0, 0, 0, 10, BSIZE_22, null, List2, null)
const ClassCommand = new BuildingTypeClass(STRUCT_RADAR, TXT_COMMAND, 'HQ', XYP_COORD(0, 0), 2, STRUCTF_REFINERY,
  true, true, true, false, false, false, true, false, false, false, true, true, false, false, false, false, false, true, true, true, false,
  RTTI_NONE, 160, 500, 10, 1000, 3, 0, 20,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_GOOD | HOUSEF_BAD,
  WEAPON_NONE, WEAPON_NONE, ARMOR_WOOD, 0, 0, 0, 40, BSIZE_22, null, ComList, OComList)
const ClassSAM = new BuildingTypeClass(STRUCT_SAM, TXT_SAM, 'SAM', XYP_COORD(0, 0), 6, STRUCTF_BARRACKS,
  false, false, false, false, false, false, false, false, false, false, true, true, false, false, false, true, true, true, true, false, false,
  RTTI_NONE, DIR_N, 200, 3, 750, 5, 300, 40,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_BAD,
  WEAPON_NIKE, WEAPON_NONE, ARMOR_STEEL, 0, 0, 0, 20, BSIZE_21, null, List21, OListSAM)
const ClassAirStrip = new BuildingTypeClass(STRUCT_AIRSTRIP, TXT_AIRSTRIP, 'AFLD', XYP_COORD(0, 0), 2, STRUCTF_REFINERY,
  false, true, true, false, false, true, true, false, false, false, true, true, false, false, false, false, false, true, true, true, false,
  RTTI_UNITTYPE, DIR_N, 500, 5, 2000, 5, 300, 86,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_BAD,
  WEAPON_NONE, WEAPON_NONE, ARMOR_STEEL, 0, 0, 0, 30, BSIZE_42, ExitAirstrip, List42, null)
const ClassPower = new BuildingTypeClass(STRUCT_POWER, TXT_POWER, 'NUKE', XYP_COORD(0, 0), 0, STRUCTF_NONE,
  false, true, true, false, false, false, true, false, true, false, true, true, false, false, false, false, false, true, true, true, false,
  RTTI_NONE, DIR_N, 200, 2, 300, 1, 0, 50,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_BAD | HOUSEF_GOOD,
  WEAPON_NONE, WEAPON_NONE, ARMOR_WOOD, 0, 0, 100, 0, BSIZE_22, null, List1011, List0100)
const ClassAdvancedPower = new BuildingTypeClass(STRUCT_ADVANCED_POWER, TXT_ADVANCED_POWER, 'NUK2', XYP_COORD(0, 0), 5, STRUCTF_POWER,
  false, true, true, false, false, false, true, false, true, false, true, true, false, false, false, false, false, true, true, true, false,
  RTTI_NONE, DIR_N, 300, 2, 700, 13, 0, 75,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_BAD | HOUSEF_GOOD,
  WEAPON_NONE, WEAPON_NONE, ARMOR_WOOD, 0, 0, 200, 0, BSIZE_22, null, List1011, List0100)
const ClassHospital = new BuildingTypeClass(STRUCT_HOSPITAL, TXT_HOSPITAL, 'HOSP', XYP_COORD(0, 0), 99, STRUCTF_BARRACKS,
  false, true, true, false, false, false, true, false, false, false, true, true, false, false, false, false, false, true, true, true, false,
  RTTI_NONE, DIR_N, 200, 2, 500, 99, 0, 20,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_BAD | HOUSEF_GOOD,
  WEAPON_NONE, WEAPON_NONE, ARMOR_WOOD, 0, 100, 0, 20, BSIZE_22, null, List2, null)
const ClassBioLab = new BuildingTypeClass(STRUCT_BIO_LAB, TXT_BIO_LAB, 'BIO', XYP_COORD(0, 0), 99, STRUCTF_HOSPITAL,
  false, true, true, true, false, false, false, false, false, false, true, true, false, false, false, false, false, true, true, true, false,
  RTTI_NONE, DIR_N, 300, 2, 500, 99, 0, 1,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_BAD,
  WEAPON_NONE, WEAPON_NONE, ARMOR_WOOD, 0, 100, 0, 40, BSIZE_22, null, List2, null)
const ClassBarracks = new BuildingTypeClass(STRUCT_BARRACKS, TXT_BARRACKS, 'PYLE', XYP_COORD(30, 33), 0, STRUCTF_POWER,
  false, true, true, false, false, true, true, false, false, false, true, true, false, false, false, false, false, true, true, true, false,
  RTTI_INFANTRYTYPE, DIR_N, 400, 3, 300, 1, 0, 60,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_GOOD,
  WEAPON_NONE, WEAPON_NONE, ARMOR_WOOD, 0, 0, 0, 20, BSIZE_22, ExitPyle, List22_1100, List22_0011)
const ClassHand = new BuildingTypeClass(STRUCT_HAND, TXT_HAND, 'HAND', XYP_COORD(36, 63), 0, STRUCTF_POWER,
  false, true, true, false, false, true, true, false, true, false, true, true, false, false, false, false, false, true, true, true, false,
  RTTI_INFANTRYTYPE, DIR_N, 400, 3, 300, 2, 0, 61,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_BAD,
  WEAPON_NONE, WEAPON_NONE, ARMOR_WOOD, 0, 0, 0, 20, BSIZE_23, ExitHand, ListHand, OListHand)
const ClassTanker = new BuildingTypeClass(STRUCT_TANKER, TXT_TANKER, 'ARCO', XYP_COORD(0, 0), 99, STRUCTF_POWER,
  false, true, false, true, false, false, false, true, true, false, true, true, false, false, false, false, false, false, false, true, true,
  RTTI_NONE, DIR_N, 100, 2, 0, 0, 0, 1,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_NEUTRAL,
  WEAPON_NONE, WEAPON_NONE, ARMOR_WOOD, 0, 0, 0, 0, BSIZE_21, null, List21, null)
const ClassRepair = new BuildingTypeClass(STRUCT_REPAIR, TXT_FIX_IT, 'FIX', XYP_COORD(0, 0), 5, STRUCTF_POWER,
  false, true, true, false, false, false, true, false, false, false, true, true, false, false, false, false, false, true, true, true, false,
  RTTI_NONE, DIR_N, 400, 3, 1200, 8, 0, 46,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_GOOD | HOUSEF_BAD,
  WEAPON_NONE, WEAPON_NONE, ARMOR_WOOD, 0, 0, 0, 30, BSIZE_33, null, ListFix, OListFix)
const ClassV01 = new BuildingTypeClass(STRUCT_V01, TXT_CIV1, 'V01', XYP_COORD(0, 0), 99, STRUCTF_NONE,
  false, true, false, true, false, false, false, true, true, true, true, true, true, false, true, false, false, false, false, true, false,
  RTTI_NONE, DIR_N, 200, 1, 0, 0, 0, 2,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_NEUTRAL,
  WEAPON_NONE, WEAPON_NONE, ARMOR_WOOD, 0, 0, 0, 0, BSIZE_22, null, List0011, List1100)
const ClassV02 = new BuildingTypeClass(STRUCT_V02, TXT_CIV2, 'V02', XYP_COORD(0, 0), 99, STRUCTF_NONE,
  false, true, false, true, false, false, false, true, true, true, true, true, true, false, true, false, false, false, false, true, false,
  RTTI_NONE, DIR_N, 200, 1, 0, 0, 0, 2,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_NEUTRAL,
  WEAPON_NONE, WEAPON_NONE, ARMOR_WOOD, 0, 0, 0, 0, BSIZE_22, null, List0011, List1100)
const ClassV03 = new BuildingTypeClass(STRUCT_V03, TXT_CIV3, 'V03', XYP_COORD(0, 0), 99, STRUCTF_NONE,
  false, true, false, true, false, false, false, true, true, true, true, true, true, false, true, false, false, false, false, true, false,
  RTTI_NONE, DIR_N, 200, 1, 0, 0, 0, 2,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_NEUTRAL,
  WEAPON_NONE, WEAPON_NONE, ARMOR_WOOD, 0, 0, 0, 0, BSIZE_22, null, List0111, List1000)
const ClassV04 = new BuildingTypeClass(STRUCT_V04, TXT_CIV4, 'V04', XYP_COORD(0, 0), 99, STRUCTF_NONE,
  false, true, false, true, false, false, false, true, true, true, true, true, true, false, true, false, false, false, false, true, false,
  RTTI_NONE, DIR_N, 200, 1, 0, 0, 0, 2,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_NEUTRAL,
  WEAPON_NONE, WEAPON_NONE, ARMOR_WOOD, 0, 0, 0, 0, BSIZE_22, null, List0011, List1100)
const ClassV05 = new BuildingTypeClass(STRUCT_V05, TXT_CIV5, 'V05', XYP_COORD(0, 0), 99, STRUCTF_NONE,
  false, true, false, true, false, false, false, true, true, true, true, true, true, false, true, false, false, false, false, true, false,
  RTTI_NONE, DIR_N, 200, 1, 0, 0, 0, 2,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_NEUTRAL,
  WEAPON_NONE, WEAPON_NONE, ARMOR_WOOD, 0, 0, 0, 0, BSIZE_21, null, List11, null)
const ClassV06 = new BuildingTypeClass(STRUCT_V06, TXT_CIV6, 'V06', XYP_COORD(0, 0), 99, STRUCTF_NONE,
  false, true, false, true, false, false, false, true, true, true, true, true, true, false, true, false, false, false, false, true, false,
  RTTI_NONE, DIR_N, 200, 1, 0, 0, 0, 2,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_NEUTRAL,
  WEAPON_NONE, WEAPON_NONE, ARMOR_WOOD, 0, 0, 0, 0, BSIZE_21, null, List11, null)
const ClassV07 = new BuildingTypeClass(STRUCT_V07, TXT_CIV7, 'V07', XYP_COORD(0, 0), 99, STRUCTF_NONE,
  false, true, false, true, false, false, false, true, true, true, true, true, true, false, true, false, false, false, false, true, false,
  RTTI_NONE, DIR_N, 200, 1, 0, 0, 0, 2,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_NEUTRAL,
  WEAPON_NONE, WEAPON_NONE, ARMOR_WOOD, 0, 0, 0, 0, BSIZE_21, null, List11, null)
const ClassV08 = new BuildingTypeClass(STRUCT_V08, TXT_CIV8, 'V08', XYP_COORD(0, 0), 99, STRUCTF_NONE,
  false, true, false, true, false, false, false, true, true, true, true, true, true, false, true, false, false, false, false, true, false,
  RTTI_NONE, DIR_N, 200, 1, 0, 0, 0, 2,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_NEUTRAL,
  WEAPON_NONE, WEAPON_NONE, ARMOR_WOOD, 0, 0, 0, 0, BSIZE_11, null, List1, null)
const ClassV09 = new BuildingTypeClass(STRUCT_V09, TXT_CIV9, 'V09', XYP_COORD(0, 0), 99, STRUCTF_NONE,
  false, true, false, true, false, false, false, true, true, true, true, true, true, false, true, false, false, false, false, true, false,
  RTTI_NONE, DIR_N, 200, 1, 0, 0, 0, 2,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_NEUTRAL,
  WEAPON_NONE, WEAPON_NONE, ARMOR_WOOD, 0, 0, 0, 0, BSIZE_11, null, List1, null)
const ClassV10 = new BuildingTypeClass(STRUCT_V10, TXT_CIV10, 'V10', XYP_COORD(0, 0), 99, STRUCTF_NONE,
  false, true, false, true, false, false, false, true, true, true, true, true, true, false, true, false, false, false, false, true, false,
  RTTI_NONE, DIR_N, 200, 1, 0, 0, 0, 2,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_NEUTRAL,
  WEAPON_NONE, WEAPON_NONE, ARMOR_WOOD, 0, 0, 0, 0, BSIZE_11, null, List1, null)
const ClassV11 = new BuildingTypeClass(STRUCT_V11, TXT_CIV11, 'V11', XYP_COORD(0, 0), 99, STRUCTF_NONE,
  false, true, false, true, false, false, false, true, true, true, true, true, true, false, true, false, false, false, false, true, false,
  RTTI_NONE, DIR_N, 200, 1, 0, 0, 0, 2,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_NEUTRAL,
  WEAPON_NONE, WEAPON_NONE, ARMOR_WOOD, 0, 0, 0, 0, BSIZE_11, null, List1, null)
const ClassV12 = new BuildingTypeClass(STRUCT_V12, TXT_CIV12, 'V12', XYP_COORD(0, 0), 99, STRUCTF_NONE,
  false, true, false, true, false, false, false, true, true, true, true, true, true, false, true, false, false, false, false, true, false,
  RTTI_NONE, DIR_N, 200, 1, 0, 0, 0, 2,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_NEUTRAL,
  WEAPON_NONE, WEAPON_NONE, ARMOR_WOOD, 0, 0, 0, 0, BSIZE_11, null, List1, null)
const ClassV13 = new BuildingTypeClass(STRUCT_V13, TXT_CIV13, 'V13', XYP_COORD(0, 0), 99, STRUCTF_NONE,
  false, true, false, true, false, false, false, true, true, true, true, true, true, false, true, false, false, false, false, true, false,
  RTTI_NONE, DIR_N, 200, 1, 0, 0, 0, 2,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_NEUTRAL,
  WEAPON_NONE, WEAPON_NONE, ARMOR_WOOD, 0, 0, 0, 0, BSIZE_11, null, List1, null)
const ClassV14 = new BuildingTypeClass(STRUCT_V14, TXT_CIV14, 'V14', XYP_COORD(0, 0), 99, STRUCTF_NONE,
  false, true, false, true, false, false, false, true, true, true, true, true, true, false, true, false, false, false, false, true, false,
  RTTI_NONE, DIR_N, 200, 1, 0, 0, 0, 2,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_NEUTRAL,
  WEAPON_NONE, WEAPON_NONE, ARMOR_WOOD, 0, 0, 0, 0, BSIZE_11, null, List1, null)
const ClassV15 = new BuildingTypeClass(STRUCT_V15, TXT_CIV15, 'V15', XYP_COORD(0, 0), 99, STRUCTF_NONE,
  false, true, false, true, false, false, false, true, true, true, true, true, true, false, true, false, false, false, false, true, false,
  RTTI_NONE, DIR_N, 200, 1, 0, 0, 0, 2,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_NEUTRAL,
  WEAPON_NONE, WEAPON_NONE, ARMOR_WOOD, 0, 0, 0, 0, BSIZE_11, null, List1, null)
const ClassV16 = new BuildingTypeClass(STRUCT_V16, TXT_CIV16, 'V16', XYP_COORD(0, 0), 99, STRUCTF_NONE,
  false, true, false, true, false, false, false, true, true, true, true, true, true, false, true, false, false, false, false, true, false,
  RTTI_NONE, DIR_N, 200, 1, 0, 0, 0, 2,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_NEUTRAL,
  WEAPON_NONE, WEAPON_NONE, ARMOR_WOOD, 0, 0, 0, 0, BSIZE_11, null, List1, null)
const ClassV17 = new BuildingTypeClass(STRUCT_V17, TXT_CIV17, 'V17', XYP_COORD(0, 0), 99, STRUCTF_NONE,
  false, true, false, true, false, false, false, true, true, true, true, true, true, false, true, false, false, false, false, true, false,
  RTTI_NONE, DIR_N, 200, 1, 0, 0, 0, 2,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_NEUTRAL,
  WEAPON_NONE, WEAPON_NONE, ARMOR_WOOD, 0, 0, 0, 0, BSIZE_11, null, List1, null)
const ClassV18 = new BuildingTypeClass(STRUCT_V18, TXT_CIV18, 'V18', XYP_COORD(0, 0), 99, STRUCTF_NONE,
  false, true, false, true, false, false, false, true, true, true, true, true, true, false, true, false, false, false, false, true, false,
  RTTI_NONE, DIR_N, 200, 1, 0, 0, 0, 2,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_NEUTRAL,
  WEAPON_NONE, WEAPON_NONE, ARMOR_WOOD, 0, 0, 0, 0, BSIZE_11, null, List1, null)
const ClassV19 = new BuildingTypeClass(STRUCT_PUMP, TXT_PUMP, 'V19', XYP_COORD(0, 0), 99, STRUCTF_NONE,
  false, true, false, true, false, false, false, true, false, false, true, true, false, false, false, false, false, false, false, true, false,
  RTTI_NONE, DIR_N, 200, 2, 0, 0, 0, 2,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_NEUTRAL | HOUSEF_GOOD,
  WEAPON_NONE, WEAPON_NONE, ARMOR_WOOD, 0, 0, 0, 0, BSIZE_11, null, List1, null)
const ClassV20 = new BuildingTypeClass(STRUCT_V20, TXT_CIV20, 'V20', XYP_COORD(0, 0), 99, STRUCTF_NONE,
  false, true, false, true, false, false, false, true, false, false, true, true, false, false, true, false, false, false, false, true, false,
  RTTI_NONE, DIR_N, 200, 2, 0, 0, 0, 2,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_NEUTRAL | HOUSEF_GOOD,
  WEAPON_NONE, WEAPON_NONE, ARMOR_WOOD, 0, 0, 0, 0, BSIZE_22, null, List0011, List1100)
const ClassV21 = new BuildingTypeClass(STRUCT_V21, TXT_CIV21, 'V21', XYP_COORD(0, 0), 99, STRUCTF_NONE,
  false, true, false, true, false, false, false, true, false, false, true, true, false, false, true, false, false, false, false, true, false,
  RTTI_NONE, DIR_N, 200, 2, 0, 0, 0, 2,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_NEUTRAL | HOUSEF_GOOD,
  WEAPON_NONE, WEAPON_NONE, ARMOR_WOOD, 0, 0, 0, 0, BSIZE_22, null, List1101, List0010)
const ClassV22 = new BuildingTypeClass(STRUCT_V22, TXT_CIV22, 'V22', XYP_COORD(0, 0), 99, STRUCTF_NONE,
  false, true, false, true, false, false, false, true, false, false, true, true, false, false, true, false, false, false, false, true, false,
  RTTI_NONE, DIR_N, 200, 2, 0, 0, 0, 2,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_NEUTRAL | HOUSEF_GOOD,
  WEAPON_NONE, WEAPON_NONE, ARMOR_WOOD, 0, 0, 0, 0, BSIZE_21, null, List11, null)
const ClassV23 = new BuildingTypeClass(STRUCT_V23, TXT_CIV23, 'V23', XYP_COORD(0, 0), 99, STRUCTF_NONE,
  false, true, false, true, false, false, false, true, false, false, true, true, false, false, true, false, false, false, false, true, false,
  RTTI_NONE, DIR_N, 200, 2, 0, 0, 0, 2,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_NEUTRAL | HOUSEF_GOOD,
  WEAPON_NONE, WEAPON_NONE, ARMOR_WOOD, 0, 0, 0, 0, BSIZE_11, null, List1, null)
const ClassV24 = new BuildingTypeClass(STRUCT_V24, TXT_CIV24, 'V24', XYP_COORD(0, 0), 99, STRUCTF_NONE,
  false, true, false, true, false, false, false, true, true, false, true, true, false, false, true, false, false, false, false, true, false,
  RTTI_NONE, DIR_N, 200, 2, 0, 0, 0, 2,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_NEUTRAL | HOUSEF_GOOD,
  WEAPON_NONE, WEAPON_NONE, ARMOR_WOOD, 0, 0, 0, 0, BSIZE_22, null, List0011, List1100)
const ClassV25 = new BuildingTypeClass(STRUCT_V25, TXT_CIV25, 'V25', XYP_COORD(0, 0), 99, STRUCTF_NONE,
  false, true, false, true, false, false, false, true, true, false, true, true, false, false, true, false, false, false, false, true, false,
  RTTI_NONE, DIR_N, 200, 2, 0, 0, 0, 2,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_NEUTRAL | HOUSEF_GOOD,
  WEAPON_NONE, WEAPON_NONE, ARMOR_WOOD, 0, 0, 0, 0, BSIZE_22, null, List0111, List1000)
const ClassV26 = new BuildingTypeClass(STRUCT_V26, TXT_CIV26, 'V26', XYP_COORD(0, 0), 99, STRUCTF_NONE,
  false, true, false, true, false, false, false, true, true, false, true, true, false, false, true, false, false, false, false, true, false,
  RTTI_NONE, DIR_N, 200, 2, 0, 0, 0, 2,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_NEUTRAL | HOUSEF_GOOD,
  WEAPON_NONE, WEAPON_NONE, ARMOR_WOOD, 0, 0, 0, 0, BSIZE_21, null, List11, null)
const ClassV27 = new BuildingTypeClass(STRUCT_V27, TXT_CIV27, 'V27', XYP_COORD(0, 0), 99, STRUCTF_NONE,
  false, true, false, true, false, false, false, true, true, false, true, true, false, false, true, false, false, false, false, true, false,
  RTTI_NONE, DIR_N, 200, 2, 0, 0, 0, 2,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_NEUTRAL | HOUSEF_GOOD,
  WEAPON_NONE, WEAPON_NONE, ARMOR_WOOD, 0, 0, 0, 0, BSIZE_11, null, List1, null)
const ClassV28 = new BuildingTypeClass(STRUCT_V28, TXT_CIV28, 'V28', XYP_COORD(0, 0), 99, STRUCTF_NONE,
  false, true, false, true, false, false, false, true, true, false, true, true, false, false, true, false, false, false, false, true, false,
  RTTI_NONE, DIR_N, 200, 2, 0, 0, 0, 2,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_NEUTRAL | HOUSEF_GOOD,
  WEAPON_NONE, WEAPON_NONE, ARMOR_WOOD, 0, 0, 0, 0, BSIZE_11, null, List1, null)
const ClassV29 = new BuildingTypeClass(STRUCT_V29, TXT_CIV29, 'V29', XYP_COORD(0, 0), 99, STRUCTF_NONE,
  false, true, false, true, false, false, false, true, true, false, true, true, false, false, true, false, false, false, false, true, false,
  RTTI_NONE, DIR_N, 200, 2, 0, 0, 0, 2,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_NEUTRAL | HOUSEF_GOOD,
  WEAPON_NONE, WEAPON_NONE, ARMOR_WOOD, 0, 0, 0, 0, BSIZE_11, null, List1, null)
const ClassV30 = new BuildingTypeClass(STRUCT_V30, TXT_CIV30, 'V30', XYP_COORD(0, 0), 99, STRUCTF_NONE,
  false, true, false, true, false, false, false, true, true, false, true, true, false, false, true, false, false, false, false, true, false,
  RTTI_NONE, DIR_N, 200, 2, 0, 0, 0, 2,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_NEUTRAL | HOUSEF_GOOD,
  WEAPON_NONE, WEAPON_NONE, ARMOR_WOOD, 0, 0, 0, 0, BSIZE_21, null, List11, null)
const ClassV31 = new BuildingTypeClass(STRUCT_V31, TXT_CIV31, 'V31', XYP_COORD(0, 0), 99, STRUCTF_NONE,
  false, true, false, true, false, false, false, true, true, false, true, true, false, false, true, false, false, false, false, true, false,
  RTTI_NONE, DIR_N, 200, 2, 0, 0, 0, 2,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_NEUTRAL | HOUSEF_GOOD,
  WEAPON_NONE, WEAPON_NONE, ARMOR_WOOD, 0, 0, 0, 0, BSIZE_21, null, List11, null)
const ClassV32 = new BuildingTypeClass(STRUCT_V32, TXT_CIV32, 'V32', XYP_COORD(0, 0), 99, STRUCTF_NONE,
  false, true, false, true, false, false, false, true, true, false, true, true, false, false, true, false, false, false, false, true, false,
  RTTI_NONE, DIR_N, 200, 2, 0, 0, 0, 2,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_NEUTRAL | HOUSEF_GOOD,
  WEAPON_NONE, WEAPON_NONE, ARMOR_WOOD, 0, 0, 0, 0, BSIZE_21, null, List11, null)
const ClassV33 = new BuildingTypeClass(STRUCT_V33, TXT_CIV33, 'V33', XYP_COORD(0, 0), 99, STRUCTF_NONE,
  false, true, false, true, false, false, false, true, true, false, true, true, false, false, true, false, false, false, false, true, false,
  RTTI_NONE, DIR_N, 200, 2, 0, 0, 0, 2,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_NEUTRAL | HOUSEF_GOOD,
  WEAPON_NONE, WEAPON_NONE, ARMOR_WOOD, 0, 0, 0, 0, BSIZE_21, null, List11, null)
const ClassV34 = new BuildingTypeClass(STRUCT_V34, TXT_CIV34, 'V34', XYP_COORD(0, 0), 99, STRUCTF_NONE,
  false, true, false, true, false, false, false, true, true, false, true, true, false, false, true, false, false, false, false, true, false,
  RTTI_NONE, DIR_N, 200, 2, 0, 0, 0, 2,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_NEUTRAL | HOUSEF_GOOD,
  WEAPON_NONE, WEAPON_NONE, ARMOR_WOOD, 0, 0, 0, 0, BSIZE_11, null, List1, null)
const ClassV35 = new BuildingTypeClass(STRUCT_V35, TXT_CIV35, 'V35', XYP_COORD(0, 0), 99, STRUCTF_NONE,
  false, true, false, true, false, false, false, true, true, false, true, true, false, false, true, false, false, false, false, true, false,
  RTTI_NONE, DIR_N, 200, 2, 0, 0, 0, 2,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_NEUTRAL | HOUSEF_GOOD,
  WEAPON_NONE, WEAPON_NONE, ARMOR_WOOD, 0, 0, 0, 0, BSIZE_11, null, List1, null)
const ClassV36 = new BuildingTypeClass(STRUCT_V36, TXT_CIV36, 'V36', XYP_COORD(0, 0), 99, STRUCTF_NONE,
  false, true, false, true, false, false, false, true, true, false, true, true, false, false, true, false, false, false, false, true, false,
  RTTI_NONE, DIR_N, 200, 2, 0, 0, 0, 2,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_NEUTRAL | HOUSEF_GOOD,
  WEAPON_NONE, WEAPON_NONE, ARMOR_WOOD, 0, 0, 0, 0, BSIZE_11, null, List1, null)
const ClassV37 = new BuildingTypeClass(STRUCT_V37, TXT_CIV37, 'V37', XYP_COORD(0, 0), 99, STRUCTF_NONE,
  false, true, false, true, false, false, false, true, true, false, true, true, false, false, true, false, false, false, false, true, false,
  RTTI_NONE, DIR_N, 300, 2, 0, 0, 0, 2,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_NEUTRAL | HOUSEF_GOOD,
  WEAPON_NONE, WEAPON_NONE, ARMOR_WOOD, 0, 0, 0, 0, BSIZE_42, null, ListWestwood, OListWestwood)
const ClassMission = new BuildingTypeClass(STRUCT_MISSION, TXT_CIVMISS, 'MISS', XYP_COORD(0, 0), 99, STRUCTF_NONE,
  true, true, true, true, false, false, true, true, true, false, true, true, false, false, false, false, false, true, false, true, false,
  RTTI_NONE, DIR_N, 200, 2, 1000, 0, 0, 2,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_BAD | HOUSEF_NEUTRAL | HOUSEF_GOOD,
  WEAPON_NONE, WEAPON_NONE, ARMOR_WOOD, 0, 0, 0, 0, BSIZE_32, null, List32, null)
const Sandbag = new BuildingTypeClass(STRUCT_SANDBAG_WALL, TXT_SANDBAG_WALL, 'SBAG', XYP_COORD(0, 0), 2, STRUCTF_NONE,
  false, false, false, true, true, false, false, false, false, false, false, true, true, false, false, false, false, false, true, false, true,
  RTTI_NONE, DIR_N, 1, 0, 50, 5, 0, 0,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_GOOD | HOUSEF_BAD,
  WEAPON_NONE, WEAPON_NONE, ARMOR_ALUMINUM, 0, 0, 0, 0, BSIZE_11, null, List1, null)
const Cyclone = new BuildingTypeClass(STRUCT_CYCLONE_WALL, TXT_CYCLONE_WALL, 'CYCL', XYP_COORD(0, 0), 5, STRUCTF_NONE,
  false, false, false, true, true, false, false, false, false, false, false, true, true, false, false, false, false, false, true, false, true,
  RTTI_NONE, DIR_N, 1, 0, 75, 9, 0, 0,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_GOOD | HOUSEF_BAD,
  WEAPON_NONE, WEAPON_NONE, ARMOR_ALUMINUM, 0, 0, 0, 0, BSIZE_11, null, List1, null)
const Brick = new BuildingTypeClass(STRUCT_BRICK_WALL, TXT_BRICK_WALL, 'BRIK', XYP_COORD(0, 0), 7, STRUCTF_NONE,
  false, false, false, true, true, false, false, false, false, false, false, true, true, false, false, false, false, false, true, false, true,
  RTTI_NONE, DIR_N, 1, 0, 100, 13, 0, 0,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_BAD | HOUSEF_GOOD,
  WEAPON_NONE, WEAPON_NONE, ARMOR_ALUMINUM, 0, 0, 0, 0, BSIZE_11, null, List1, null)
const Barbwire = new BuildingTypeClass(STRUCT_BARBWIRE_WALL, TXT_BARBWIRE_WALL, 'BARB', XYP_COORD(0, 0), 98, STRUCTF_NONE,
  false, false, false, true, true, false, false, false, false, false, false, true, true, false, false, false, false, false, true, false, true,
  RTTI_NONE, DIR_N, 1, 0, 25, 98, 0, 0,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_BAD | HOUSEF_JP | HOUSEF_NEUTRAL | HOUSEF_GOOD,
  WEAPON_NONE, WEAPON_NONE, ARMOR_ALUMINUM, 0, 0, 0, 0, BSIZE_11, null, List1, null)
const Wood = new BuildingTypeClass(STRUCT_WOOD_WALL, TXT_WOOD_WALL, 'WOOD', XYP_COORD(0, 0), 99, STRUCTF_NONE,
  false, false, false, true, true, false, false, false, false, false, false, true, true, false, false, false, false, false, true, false, true,
  RTTI_NONE, DIR_N, 1, 0, 25, 98, 0, 0,
  HOUSEF_MULTI1 | HOUSEF_MULTI2 | HOUSEF_MULTI3 | HOUSEF_MULTI4 | HOUSEF_MULTI5 | HOUSEF_MULTI6 | HOUSEF_JP | HOUSEF_NEUTRAL | HOUSEF_GOOD,
  WEAPON_NONE, WEAPON_NONE, ARMOR_ALUMINUM, 0, 0, 0, 0, BSIZE_11, null, List1, null)

BuildingTypeClass.Pointers = [
  ClassWeapon, ClassGTower, ClassATower, ClassObelisk, ClassCommand, ClassTurret, ClassConst, ClassRefinery, ClassStorage, ClassHelipad, ClassSAM, ClassAirStrip, ClassPower,
  ClassAdvancedPower, ClassHospital, ClassBarracks, ClassTanker, ClassRepair, ClassBioLab, ClassHand, ClassTemple, ClassEye, ClassMission, ClassV01, ClassV02, ClassV03,
  ClassV04, ClassV05, ClassV06, ClassV07, ClassV08, ClassV09, ClassV10, ClassV11, ClassV12, ClassV13, ClassV14, ClassV15, ClassV16, ClassV17, ClassV18, ClassV19, ClassV20,
  ClassV21, ClassV22, ClassV23, ClassV24, ClassV25, ClassV26, ClassV27, ClassV28, ClassV29, ClassV30, ClassV31, ClassV32, ClassV33, ClassV34, ClassV35, ClassV36, ClassV37,
  Sandbag, Cyclone, Brick, Barbwire, Wood,
]

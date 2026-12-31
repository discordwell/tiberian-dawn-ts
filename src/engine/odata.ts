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

// Translated to TypeScript and changed: ODATA.CPP and its header.

import {
  G, ObjectTypeClass, Untranslated, Theaters, Get_Radar_Icon, OverlayClass,
  ARMOR_NONE, HOUSE_NONE, LAND_CLEAR, LAND_ROAD, LAND_ROCK, LAND_TIBERIUM, LAND_WALL, OVERLAY_BARBWIRE_WALL, OVERLAY_BRICK_WALL, OVERLAY_CONCRETE,
  OVERLAY_COUNT, OVERLAY_CYCLONE_WALL, OVERLAY_FIRST, OVERLAY_FLAG_SPOT, OVERLAY_NONE, OVERLAY_ROAD, OVERLAY_SANDBAG_WALL, OVERLAY_SQUISH,
  OVERLAY_STEEL_CRATE, OVERLAY_TIBERIUM1, OVERLAY_TIBERIUM2, OVERLAY_TIBERIUM3, OVERLAY_TIBERIUM4, OVERLAY_TIBERIUM5, OVERLAY_TIBERIUM6,
  OVERLAY_TIBERIUM7, OVERLAY_TIBERIUM8, OVERLAY_TIBERIUM9, OVERLAY_TIBERIUM10, OVERLAY_TIBERIUM11, OVERLAY_TIBERIUM12, OVERLAY_V12, OVERLAY_V13,
  OVERLAY_V14, OVERLAY_V15, OVERLAY_V16, OVERLAY_V17, OVERLAY_V18, OVERLAY_WOOD_CRATE, OVERLAY_WOOD_WALL, REFRESH_EOL, RTTI_OVERLAYTYPE,
  TXT_BARBWIRE_WALL, TXT_BRICK_WALL, TXT_CIV12, TXT_CIV13, TXT_CIV14, TXT_CIV15, TXT_CIV16, TXT_CIV17, TXT_CIV18, TXT_CONCRETE, TXT_CYCLONE_WALL,
  TXT_FLAG_SPOT, TXT_SANDBAG_WALL, TXT_SQUISH, TXT_STEEL_CRATE, TXT_TIBERIUM, TXT_WOOD_CRATE, TXT_WOOD_WALL,
  type HouseClass, type ObjectClass,
} from './all.ts'
import { MixFileClass } from '../formats/mixfile.ts'

const _simple = [0, REFRESH_EOL]

export class OverlayTypeClass extends ObjectTypeClass {
  Type: number = 0 // OverlayType, 1 byte
  FullName: number = 0
  /** The ground that it makes of its cell. */
  Land: number = 0 // LandType, 1 byte
  /** For a wall: its stages of destruction. */
  DamageLevels: number = 0
  /** For a wall: this much damage takes a stage away for certain, less does so by chance. */
  DamagePoints: number = 0
  IsTheater: boolean = false
  IsWall: boolean = false
  /** Whether it stops shots that fly straight. */
  IsHigh: boolean = false
  IsTiberium: boolean = false
  IsWooden: boolean = false
  IsCrate: boolean = false
  IsRadarVisible: boolean = false
  static Pointers: readonly OverlayTypeClass[] = []

  constructor(iconset: number, ininame: string, fullname: number, ground: number, damagelevels: number, damagepoints: number, isradarvisible: boolean, iswooden: boolean, istarget: boolean, iscrushable: boolean, istiberium: boolean, high: boolean, theater: boolean, walltype: boolean, iscrate: boolean) {
    super(false, false, iscrushable, true, false, istarget, true, false, fullname, ininame, ARMOR_NONE, 0)
    this.IsRadarVisible = isradarvisible
    this.IsCrate = iscrate
    this.IsWooden = iswooden
    this.IsHigh = high
    this.IsTheater = theater
    this.IsTiberium = istiberium
    this.Type = iconset
    this.Land = ground
    this.IsWall = walltype
    this.DamageLevels = damagelevels
    this.DamagePoints = damagepoints
  }

  // Never: nobody asks the type of an overlay
  override What_Am_I(): number {
    return RTTI_OVERLAYTYPE
  }

  static From_Name(name: string | null): number {
    if (name !== null) {
      for (let index = OVERLAY_FIRST; index < OVERLAY_COUNT; index++) {
        if (OverlayTypeClass.As_Reference(index).IniName.toLowerCase() === name.toLowerCase()) {
          return index
        }
      }
    }
    return OVERLAY_NONE // Never: no mission of the discs has an unknown name
  }

  static As_Reference(type: number): OverlayTypeClass {
    return OverlayTypeClass.Pointers[type]!
  }

  static Init(theater: number): void {
    if (theater !== G.LastTheater) {
      for (let index = OVERLAY_FIRST; index < OVERLAY_COUNT; index++) {
        const overlay = OverlayTypeClass.As_Reference(index)

        if (overlay.IsTheater) {
          overlay.ImageData = MixFileClass.Retrieve(`${overlay.IniName}.${Theaters[theater]!.Suffix}`)
        } else {
          overlay.ImageData = MixFileClass.Retrieve(`${overlay.IniName}.SHP`)
        }

        overlay.RadarIcon = Get_Radar_Icon(overlay.Get_Image_Data(), 0, -1, 3)
      }
    }
  }

  static override One_Time(): void {}

  override Coord_Fixup(coord: number): number {
    return coord & 0xFF00FF00
  }

  // Never: nothing lays concrete
  override Create_And_Place(cell: number, house: number = HOUSE_NONE): boolean {
    if (OverlayClass.New(this.Type, cell) !== null) {
      return true
    }
    return false
  }

  override Create_One_Of(arg0: HouseClass | null): ObjectClass | null {
    return OverlayClass.New(this.Type, -1)
  }

  // Never: only the editor asked for this
  override Occupy_List(placement: boolean = false): readonly number[] | null {
    return _simple
  }

  // odata.cpp:883
  Draw_It(x: number, y: number, data: number): void {
    throw new Untranslated('OverlayTypeClass::Draw_It') // drawing
  }

  /** The nine pixels of picture `data`, or null when there is no picture (the C++ then returned a bad address). */
  Radar_Icon(data: number): Uint8Array | null {
    const icon = this.Get_Radar_Data()
    if (icon === null) return null
    return icon.subarray(data * 9 + 2)
  }
}

// iconset, ininame, fullname, ground, damagelevels, damagepoints, isradarvisible, iswooden, istarget, iscrushable, istiberium, high, theater, walltype, iscrate
const Concrete = new OverlayTypeClass(OVERLAY_CONCRETE, 'CONC', TXT_CONCRETE, LAND_ROAD, 0, 0, true, false, false, false, false, false, false, false, false)
const Sandbag = new OverlayTypeClass(OVERLAY_SANDBAG_WALL, 'SBAG', TXT_SANDBAG_WALL, LAND_WALL, 1, 20, true, false, true, false, false, false, false, true, false)
const Cyclone = new OverlayTypeClass(OVERLAY_CYCLONE_WALL, 'CYCL', TXT_CYCLONE_WALL, LAND_WALL, 2, 10, true, false, true, true, false, false, false, true, false)
const Brick = new OverlayTypeClass(OVERLAY_BRICK_WALL, 'BRIK', TXT_BRICK_WALL, LAND_WALL, 3, 70, true, false, true, false, false, true, false, true, false)
const Barbwire = new OverlayTypeClass(OVERLAY_BARBWIRE_WALL, 'BARB', TXT_BARBWIRE_WALL, LAND_WALL, 1, 2, true, false, true, true, false, false, false, true, false)
const Wood = new OverlayTypeClass(OVERLAY_WOOD_WALL, 'WOOD', TXT_WOOD_WALL, LAND_WALL, 1, 2, true, true, true, true, false, false, false, true, false)
const Tiberium1 = new OverlayTypeClass(OVERLAY_TIBERIUM1, 'TI1', TXT_TIBERIUM, LAND_TIBERIUM, 0, 0, true, false, false, false, true, false, true, false, false)
const Tiberium2 = new OverlayTypeClass(OVERLAY_TIBERIUM2, 'TI2', TXT_TIBERIUM, LAND_TIBERIUM, 0, 0, true, false, false, false, true, false, true, false, false)
const Tiberium3 = new OverlayTypeClass(OVERLAY_TIBERIUM3, 'TI3', TXT_TIBERIUM, LAND_TIBERIUM, 0, 0, true, false, false, false, true, false, true, false, false)
const Tiberium4 = new OverlayTypeClass(OVERLAY_TIBERIUM4, 'TI4', TXT_TIBERIUM, LAND_TIBERIUM, 0, 0, true, false, false, false, true, false, true, false, false)
const Tiberium5 = new OverlayTypeClass(OVERLAY_TIBERIUM5, 'TI5', TXT_TIBERIUM, LAND_TIBERIUM, 0, 0, true, false, false, false, true, false, true, false, false)
const Tiberium6 = new OverlayTypeClass(OVERLAY_TIBERIUM6, 'TI6', TXT_TIBERIUM, LAND_TIBERIUM, 0, 0, true, false, false, false, true, false, true, false, false)
const Tiberium7 = new OverlayTypeClass(OVERLAY_TIBERIUM7, 'TI7', TXT_TIBERIUM, LAND_TIBERIUM, 0, 0, true, false, false, false, true, false, true, false, false)
const Tiberium8 = new OverlayTypeClass(OVERLAY_TIBERIUM8, 'TI8', TXT_TIBERIUM, LAND_TIBERIUM, 0, 0, true, false, false, false, true, false, true, false, false)
const Tiberium9 = new OverlayTypeClass(OVERLAY_TIBERIUM9, 'TI9', TXT_TIBERIUM, LAND_TIBERIUM, 0, 0, true, false, false, false, true, false, true, false, false)
const Tiberium10 = new OverlayTypeClass(OVERLAY_TIBERIUM10, 'TI10', TXT_TIBERIUM, LAND_TIBERIUM, 0, 0, true, false, false, false, true, false, true, false, false)
const Tiberium11 = new OverlayTypeClass(OVERLAY_TIBERIUM11, 'TI11', TXT_TIBERIUM, LAND_TIBERIUM, 0, 0, true, false, false, false, true, false, true, false, false)
const Tiberium12 = new OverlayTypeClass(OVERLAY_TIBERIUM12, 'TI12', TXT_TIBERIUM, LAND_TIBERIUM, 0, 0, true, false, false, false, true, false, true, false, false)
const Road = new OverlayTypeClass(OVERLAY_ROAD, 'ROAD', TXT_CONCRETE, LAND_ROAD, 0, 0, true, false, false, false, false, false, false, false, false)
const Squish = new OverlayTypeClass(OVERLAY_SQUISH, 'SQUISH', TXT_SQUISH, LAND_CLEAR, 0, 0, false, false, false, false, false, false, false, false, false)
const V12 = new OverlayTypeClass(OVERLAY_V12, 'V12', TXT_CIV12, LAND_ROCK, 0, 0, false, false, false, true, false, false, true, false, false)
const V13 = new OverlayTypeClass(OVERLAY_V13, 'V13', TXT_CIV13, LAND_ROCK, 0, 0, false, false, false, true, false, false, true, false, false)
const V14 = new OverlayTypeClass(OVERLAY_V14, 'V14', TXT_CIV14, LAND_ROCK, 0, 0, false, false, false, true, false, false, true, false, false)
const V15 = new OverlayTypeClass(OVERLAY_V15, 'V15', TXT_CIV15, LAND_ROCK, 0, 0, false, false, false, true, false, false, true, false, false)
const V16 = new OverlayTypeClass(OVERLAY_V16, 'V16', TXT_CIV16, LAND_ROCK, 0, 0, false, false, false, true, false, false, true, false, false)
const V17 = new OverlayTypeClass(OVERLAY_V17, 'V17', TXT_CIV17, LAND_ROCK, 0, 0, false, false, false, true, false, false, true, false, false)
const V18 = new OverlayTypeClass(OVERLAY_V18, 'V18', TXT_CIV18, LAND_ROCK, 0, 0, false, false, false, true, false, false, true, false, false)
const FlagSpot = new OverlayTypeClass(OVERLAY_FLAG_SPOT, 'FPLS', TXT_FLAG_SPOT, LAND_CLEAR, 0, 0, true, false, false, false, false, false, false, false, false)
const WoodCrate = new OverlayTypeClass(OVERLAY_WOOD_CRATE, 'WCRATE', TXT_WOOD_CRATE, LAND_CLEAR, 0, 0, false, false, false, false, false, false, false, false, true)
const SteelCrate = new OverlayTypeClass(OVERLAY_STEEL_CRATE, 'SCRATE', TXT_STEEL_CRATE, LAND_CLEAR, 0, 0, false, false, false, false, false, false, false, false, true)

/** By OverlayType. */
OverlayTypeClass.Pointers = [
  Concrete, Sandbag, Cyclone, Brick, Barbwire, Wood, Tiberium1, Tiberium2, Tiberium3, Tiberium4, Tiberium5, Tiberium6, Tiberium7, Tiberium8,
  Tiberium9, Tiberium10, Tiberium11, Tiberium12, Road, Squish, V12, V13, V14, V15, V16, V17, V18, FlagSpot, WoodCrate, SteelCrate,
]

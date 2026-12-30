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

// Translated to TypeScript and changed: HDATA.CPP and its header.

import {
  HOUSE_NONE, HOUSE_GOOD, HOUSE_BAD, HOUSE_NEUTRAL, HOUSE_JP, HOUSE_MULTI1, HOUSE_MULTI2, HOUSE_MULTI3, HOUSE_MULTI4, HOUSE_MULTI5, HOUSE_MULTI6,
  HOUSE_COUNT, HOUSE_FIRST, REMAP_YELLOW, REMAP_RED, REMAP_AQUA, REMAP_ORANGE, REMAP_GREEN, REMAP_BLUE, TXT_GDI, TXT_NOD, TXT_CIVILIAN, TXT_JP,
  G, RemapBlue, RemapBlueGreen, RemapGreen, RemapNone, RemapOrange, RemapRed, RemapYellow, Special,
} from './all.ts'

/*
**	These are the colors used to identify the various owners.
*/
const COLOR_GOOD = 180 // GOLD
const COLOR_BRIGHT_GOOD = 176 // GOLD
const COLOR_BAD = 123 // RED
const COLOR_BRIGHT_BAD = 127 // RED
const COLOR_NEUTRAL = 205 // WHITE
const COLOR_BRIGHT_NEUTRAL = 202 // WHITE

export class HouseTypeClass {
  House: number = 0 // HousesType, 1 byte
  IniName: string = ''
  FullName: number = 0
  Suffix: string = '' // char[4]
  Lemon: number = 0 // 32 bits, no sign
  Color: number = 0 // 8 bits, no sign
  BrightColor: number = 0 // 8 bits, no sign
  RemapTable: Uint8Array | null = null // 8 bits, no sign
  RemapColor: number = 0 // PlayerColorType, 1 byte
  Prefix: number = 0 // 8 bits, with a sign
  /** By HousesType. */
  static Pointers: readonly HouseTypeClass[] = []

  constructor(house: number, ini: string, fullname: number, ext: string, lemon: number, color: number, bright_color: number, remapcolor: number, remap: Uint8Array | null, prefix: number) {
    this.RemapTable = remap
    this.RemapColor = remapcolor
    this.House = house
    this.IniName = ini
    this.FullName = fullname
    this.Suffix = ext.slice(0, 3)
    this.Lemon = lemon
    this.Color = color
    this.BrightColor = bright_color
    this.Prefix = prefix
  }

  static From_Name(name: string | null): number {
    if (name !== null) {
      for (let house = HOUSE_FIRST; house < HOUSE_COUNT; house++) {
        if (HouseTypeClass.Pointers[house]!.IniName.toLowerCase() === name.toLowerCase()) {
          return house
        }
      }
    }
    return HOUSE_NONE
  }

  static As_Reference(house: number): HouseTypeClass {
    return HouseTypeClass.Pointers[house]!
  }

  static One_Time(): void {
    /*
    **	Change the radar color for special units; otherwise, they'll be the same
    **	color as the player!
    */
    if (Special.IsJurassic && G.AreThingiesEnabled) {
      HouseJP.Color = COLOR_BAD
      HouseJP.BrightColor = COLOR_BRIGHT_BAD
    }
  }
}

//                                       house          ini        fullname      ext    lemon color          bright_color          remapcolor    remap           prefix
const HouseGood     = new HouseTypeClass(HOUSE_GOOD,    'GoodGuy', TXT_GDI,      'GDI', 0,    COLOR_GOOD,    COLOR_BRIGHT_GOOD,    REMAP_YELLOW, RemapYellow,    'G'.charCodeAt(0))
const HouseBad      = new HouseTypeClass(HOUSE_BAD,     'BadGuy',  TXT_NOD,      'NOD', 0,    COLOR_BAD,     COLOR_BRIGHT_BAD,     REMAP_BLUE,   RemapBlue,      'B'.charCodeAt(0))
const HouseCivilian = new HouseTypeClass(HOUSE_NEUTRAL, 'Neutral', TXT_CIVILIAN, 'CIV', 0,    COLOR_NEUTRAL, COLOR_BRIGHT_NEUTRAL, REMAP_YELLOW, RemapNone,      'C'.charCodeAt(0))
const HouseJP       = new HouseTypeClass(HOUSE_JP,      'Special', TXT_JP,       'JP',  0,    COLOR_NEUTRAL, COLOR_BRIGHT_NEUTRAL, REMAP_YELLOW, RemapNone,      'J'.charCodeAt(0))
const HouseMulti1   = new HouseTypeClass(HOUSE_MULTI1,  'Multi1',  TXT_CIVILIAN, 'MP1', 0,    COLOR_NEUTRAL, COLOR_BRIGHT_NEUTRAL, REMAP_AQUA,   RemapBlueGreen, 'M'.charCodeAt(0))
const HouseMulti2   = new HouseTypeClass(HOUSE_MULTI2,  'Multi2',  TXT_CIVILIAN, 'MP2', 0,    COLOR_NEUTRAL, COLOR_BRIGHT_NEUTRAL, REMAP_ORANGE, RemapOrange,    'M'.charCodeAt(0))
const HouseMulti3   = new HouseTypeClass(HOUSE_MULTI3,  'Multi3',  TXT_CIVILIAN, 'MP3', 0,    COLOR_NEUTRAL, COLOR_BRIGHT_NEUTRAL, REMAP_GREEN,  RemapGreen,     'M'.charCodeAt(0))
const HouseMulti4   = new HouseTypeClass(HOUSE_MULTI4,  'Multi4',  TXT_CIVILIAN, 'MP4', 0,    COLOR_NEUTRAL, COLOR_BRIGHT_NEUTRAL, REMAP_BLUE,   RemapBlue,      'M'.charCodeAt(0))
const HouseMulti5   = new HouseTypeClass(HOUSE_MULTI5,  'Multi5',  TXT_CIVILIAN, 'MP5', 0,    COLOR_NEUTRAL, COLOR_BRIGHT_NEUTRAL, REMAP_YELLOW, RemapYellow,    'M'.charCodeAt(0))
const HouseMulti6   = new HouseTypeClass(HOUSE_MULTI6,  'Multi6',  TXT_CIVILIAN, 'MP6', 0,    COLOR_NEUTRAL, COLOR_BRIGHT_NEUTRAL, REMAP_RED,    RemapRed,       'M'.charCodeAt(0))

HouseTypeClass.Pointers = [
  HouseGood, HouseBad, HouseCivilian, HouseJP, HouseMulti1, HouseMulti2, HouseMulti3, HouseMulti4, HouseMulti5, HouseMulti6,
]

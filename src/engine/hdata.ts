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
  Untranslated,
} from './all.ts'

export class HouseTypeClass {
  House: number = 0 // HousesType, 1 byte
  IniName: string | null = null // 8 bits, with a sign
  FullName: number = 0
  Suffix: string = '' // char[4]
  Lemon: number = 0 // 32 bits, no sign
  Color: number = 0 // 8 bits, no sign
  BrightColor: number = 0 // 8 bits, no sign
  RemapTable: Uint8Array | null = null // 8 bits, no sign
  RemapColor: number = 0 // PlayerColorType, 1 byte
  Prefix: number = 0 // 8 bits, with a sign
  static Pointers: (HouseTypeClass | null)[] = Array.from({ length: 10 }, () => null)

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

  // hdata.cpp:262
  static From_Name(name: string | null): number {
    throw new Untranslated('HouseTypeClass::From_Name')
  }

  // hdata.cpp:315
  static As_Reference(house: number): HouseTypeClass {
    throw new Untranslated('HouseTypeClass::As_Reference')
  }

  // hdata.cpp:287
  static One_Time(): void {
    throw new Untranslated('HouseTypeClass::One_Time')
  }
}

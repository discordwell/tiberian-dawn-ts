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

// Translated to TypeScript and changed: TILE.H, ICONCACH.CPP and Small_Icon of JSHELL.CPP.

/*
**	A set of icons, 24 by 24 pixels each: a terrain template (.TEM, .WIN, .DES).
**
**	IControl_Type, 32 bytes:  Width, Height, Count, Allocated (16 bits each), then Size and the offsets Icons, Palettes, Remaps, TransFlag, Map (32 bits each).
**
**	The map has a byte for each cell of the template: the number of the icon there, 255 for none. TransFlag has a byte for each icon that tells whether
**	color 0 is transparent in it. Which size the template has, and which land types, the file does not say. That stands in the tables of CDATA.CPP.
*/

function Short(data: Uint8Array, at: number): number {
  return ((data[at]! | (data[at + 1]! << 8)) << 16) >> 16
}

function Long(data: Uint8Array, at: number): number {
  return data[at]! | (data[at + 1]! << 8) | (data[at + 2]! << 16) | (data[at + 3]! << 24)
}

export function Get_Icon_Set_Map(iconset: Uint8Array): Uint8Array {
  return iconset.subarray(Long(iconset, 28))
}

export interface StampType {
  Width: number
  Height: number
  /** Width * Height colors, a view into the file. */
  Pixels: Uint8Array
  /** Whether color 0 lets the page show through. */
  IsTrans: boolean
}

/** What Buffer_Draw_Stamp draws for a cell of the template, or null if it draws nothing. */
export function Get_Stamp(icondata: Uint8Array, icon: number): StampType | null {
  const stamp = Get_Icon_Set_Map(icondata)[icon]!
  if (!(stamp < Short(icondata, 4))) return null

  const Width = Short(icondata, 0)
  const Height = Short(icondata, 2)
  const at = Long(icondata, 12) + stamp * Width * Height
  return {
    Width,
    Height,
    Pixels: icondata.subarray(at, at + Width * Height),
    IsTrans: icondata[Long(icondata, 24) + stamp] !== 0,
  }
}

/** Where Small_Icon takes its nine pixels from. */
const _offsets = [
  4 + 4 * 24, 12 + 4 * 24, 20 + 4 * 24,
  4 + 12 * 24, 12 + 12 * 24, 20 + 12 * 24,
  4 + 20 * 24, 12 + 20 * 24, 20 + 20 * 24,
]

/** The 3 by 3 picture of a cell that the radar shows. icon must have a stamp. */
export function Small_Icon(iconptr: Uint8Array, iconnum: number): Uint8Array {
  const at = Long(iconptr, 12) + Get_Icon_Set_Map(iconptr)[iconnum]! * (24 * 24)
  return Uint8Array.from(_offsets, (offset) => iconptr[at + offset]!)
}

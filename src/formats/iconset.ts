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

// Translated to TypeScript and changed: TILE.H and ICONCACH.CPP.

import { Long, Word } from './bytes.ts'

/*
**	A set of icons, 24 by 24 pixels each: a terrain template (.TEM, .WIN, .DES).
**
**	IControl_Type, 32 bytes:  Width, Height, Count, Allocated (16 bits each), then Size and the offsets Icons, Palettes, Remaps, TransFlag, Map (32 bits each).
**
**	The map has a byte for each cell of the template: the number of the icon there, 255 for none. TransFlag has a byte for each icon that tells whether
**	color 0 is transparent in it. Which size the template has, and which land types, the file does not say. That stands in the tables of CDATA.CPP.
*/

export function Get_Icon_Set_Map(iconset: Uint8Array): Uint8Array {
  return iconset.subarray(Long(iconset, 28))
}

/** The 24 by 24 colors that Buffer_Draw_Stamp draws for a cell of the template, or null if it draws nothing. */
export function Get_Stamp(icondata: Uint8Array, icon: number): Uint8Array | null {
  const stamp = Get_Icon_Set_Map(icondata)[icon]!
  if (!(stamp < Word(icondata, 4))) return null
  const at = Long(icondata, 12) + stamp * (24 * 24)
  return icondata.subarray(at, at + 24 * 24)
}

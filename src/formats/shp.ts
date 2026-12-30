/*
**	Command & Conquer Red Alert(tm)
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

// Translated to TypeScript and changed: SHAPE.CPP, SHAPE.H and the uncompressing in MOUSE.CPP.

import { LCW_Uncompress } from './lcw.ts'

/*
**	The older shape file, which only the mouse pointers (MOUSE.SHP) use: shapes that each have a size of
**	their own. All other shapes are key frame files, see keyframe.ts.
**
**	ShapeBlock_Type:  the number of shapes (16 bits), then a 32-bit offset for each, counted from there.
**	Shape_Type, 10 bytes:  type (16), height (8), width (16), original height (8), size (16),
**	length when uncompressed (16).
*/
const SHAPE_HEADER_SIZE = 10

export interface ShapeType {
  Width: number
  Height: number
  Pixels: Uint8Array
}

export function Extract_Shape_Count(buffer: Uint8Array): number {
  return Word(buffer, 0)
}

/** The shape within the file, still compressed, or null if there is none of this number. */
export function Extract_Shape(buffer: Uint8Array, shape: number): Uint8Array | null {
  if (shape < 0 || shape >= Extract_Shape_Count(buffer)) return null
  const at = 2 + shape * 4
  return buffer.subarray(2 + (Word(buffer, at) | (Word(buffer, at + 2) << 16)))
}

/**
 * Uncompresses a shape as WWMouseClass::Set_Cursor does: LCW, and in that a 0 followed by how many
 * transparent pixels to make. Shapes of 16 colors and uncompressed ones do not occur and give null.
 */
export function Uncompress_Shape(shape: Uint8Array): ShapeType | null {
  if (Word(shape, 0) !== 0) return null
  const Width = Word(shape, 3)
  const Height = shape[5]!
  const data = new Uint8Array(Word(shape, 8))
  LCW_Uncompress(shape.subarray(SHAPE_HEADER_SIZE), data, data.length)

  const Pixels = new Uint8Array(Width * Height)
  for (let from = 0, to = 0; to < Pixels.length; from++) {
    if (data[from]) Pixels[to++] = data[from]!
    else to += data[++from]!
  }
  return { Width, Height, Pixels }
}

function Word(data: Uint8Array, at: number): number {
  return data[at]! | (data[at + 1]! << 8)
}

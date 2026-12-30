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

// Translated to TypeScript and changed: Load_Uncompress of JSHELL.CPP, IFF.CPP and Read_PCX_File of NONDOSSTUB.CPP.

import { LCW_Uncompress } from './lcw.ts'

/*
**	Whole pictures of 8 bits a pixel. The game has them as .CPS in 320 by 200 and as .PCX in 640 by 400.
**
**	A .CPS begins with the size of the file less 2 (16 bits). Then CompHeaderType, 8 bytes: method, pad
**	(8 bits each), uncompressed size (32 bits), number of bytes to skip (16 bits). The bytes to skip, if
**	any, are a palette.
*/
const NOCOMPRESS = 0
const LCW = 4

/** Uncompresses a .CPS. Its palette, if it has one, goes to palette. */
export function Load_Uncompress(file: Uint8Array, palette?: Uint8Array): Uint8Array {
  const view = new DataView(file.buffer, file.byteOffset, file.byteLength)
  const method = view.getUint8(2)
  const size = view.getUint32(4, true)
  const skip = view.getUint16(8, true)
  palette?.set(file.subarray(10, 10 + skip))

  const data = file.subarray(10 + skip)
  const dest = new Uint8Array(size)
  if (method === LCW) LCW_Uncompress(data, dest, size)
  else if (method === NOCOMPRESS) dest.set(data.subarray(0, size))
  return dest
}

export interface PcxType {
  Width: number
  Height: number
  Pixels: Uint8Array
}

/**
 * Reads a .PCX of 256 colors whose lines have no padding, as all of the game's are. Its palette goes to
 * palette. Returns null for any other file.
 */
export function Read_PCX_File(file: Uint8Array, palette?: Uint8Array): PcxType | null {
  const view = new DataView(file.buffer, file.byteOffset, file.byteLength)
  const Width = view.getInt16(8, true) - view.getInt16(4, true) + 1
  const Height = view.getInt16(10, true) - view.getInt16(6, true) + 1
  if (file[0] !== 10 || file[1] !== 5 || file[3] !== 8 || view.getInt16(66, true) !== Width) return null

  const Pixels = new Uint8Array(Width * Height)
  for (let from = 128, to = 0; to < Pixels.length; ) {
    const rle = file[from++]!
    // 192 itself is a color here, and not a run of none.
    if (rle > 192) {
      Pixels.fill(file[from++]!, to, to + rle - 192)
      to += rle - 192
    } else Pixels[to++] = rle
  }

  if (palette) {
    const at = file.length - 768
    // The C++ shifts signed bytes, so colors from 128 on keep their upper bits.
    for (let i = 0; i < 768; i++) palette[i] = view.getInt8(at + i) >> 2
  }
  return { Width, Height, Pixels }
}

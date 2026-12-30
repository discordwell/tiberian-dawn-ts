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

// Translated to TypeScript and changed: LCWUNCMP.CPP.

/*
**	The codes of the compressed data (b = byte, w = word):
**	  0xxxyyyy,yyyyyyyy     copy x+3 bytes from y bytes back
**	  10xxxxxx,b1,...,bx    the next x bytes as they are
**	  11xxxxxx,w1           copy x+3 bytes from offset w1
**	  11111111,w1,w2        copy w1 bytes from offset w2
**	  11111110,w1,b1        byte b1, w1 times
**	  10000000              end of the data
*/

/** Decompresses until `length` bytes are written or the data ends. Returns the number of bytes written. */
export function LCW_Uncompress(source: Uint8Array, dest: Uint8Array, length: number): number {
  const word = (at: number) => source[at]! | (source[at + 1]! << 8)
  let from = 0
  let to = 0
  while (to < length && from < source.length) {
    const op_code = source[from++]!
    let count: number
    let copy: number
    if (op_code < 0x80) {
      count = Math.min((op_code >> 4) + 3, length - to)
      copy = to - (((op_code & 0x0f) << 8) | source[from++]!)
    } else if (op_code === 0x80) {
      break
    } else if (op_code < 0xc0) {
      for (count = op_code & 0x3f; count > 0; count--) dest[to++] = source[from++]!
      continue
    } else if (op_code === 0xfe) {
      count = Math.min(word(from), length - to)
      dest.fill(source[from + 2]!, to, to + count)
      from += 3
      to += count
      continue
    } else if (op_code === 0xff) {
      count = word(from)
      copy = word(from + 2)
      from += 4
    } else {
      count = (op_code & 0x3f) + 3
      copy = word(from)
      from += 2
    }
    while (count-- > 0) dest[to++] = dest[copy++]!
  }
  return to
}

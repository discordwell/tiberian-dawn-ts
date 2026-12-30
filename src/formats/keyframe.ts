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

// Translated to TypeScript and changed: KEYFRAME.CPP.

import { LCW_Uncompress } from './lcw.ts'
import { Apply_XOR_Delta } from './wsa.ts'

/*
**	A shape file (.SHP, .TEM, .WIN, .DES): frames of one size, 8 bits a pixel, 0 transparent.
**
**	KeyFrameHeaderType, 14 bytes:  frames, x, y, width, height, largest_frame_size, flags (16 bits each).
**	Then for each frame, 8 bytes:  offset (24 bits) and KF_ flags (8 bits), then the offset or number of
**	the frame it builds on. Bit 0 of flags: a palette of 768 bytes lies before the frames, and the
**	offsets do not count it.
*/
const HEADER_SIZE = 14

const KF_DELTA = 0x20 // XOR onto the frame before it; the second long is the number of the key delta.
const KF_KEYFRAME = 0x80 // Complete. Anything else is a key delta: XOR onto the key frame at the second long.

function Word(data: Uint8Array, at: number): number {
  return data[at]! | (data[at + 1]! << 8)
}

/** Where a frame's data lies, without the flags in the upper 8 bits. */
function Offset(data: Uint8Array, at: number): number {
  return Word(data, at) | (data[at + 2]! << 16)
}

/**
 * Builds one frame into buffptr, which holds at least width * height bytes, and returns buffptr.
 * Returns null for a frame that does not exist.
 */
export function Build_Frame(dataptr: Uint8Array, framenumber: number, buffptr: Uint8Array): Uint8Array | null {
  if (framenumber >= Get_Build_Frame_Count(dataptr)) return null

  const buffsize = (Get_Build_Frame_Width(dataptr) * Get_Build_Frame_Height(dataptr)) & 0xffff
  const skip = Word(dataptr, 12) & 1 ? 768 : 0
  const entry = HEADER_SIZE + framenumber * 8
  const frameflags = dataptr[entry + 3]!

  if (frameflags & KF_KEYFRAME) {
    LCW_Uncompress(dataptr.subarray(Offset(dataptr, entry) + skip), buffptr, buffsize)
    return buffptr
  }

  let currframe = frameflags & KF_DELTA ? Word(dataptr, entry + 4) : framenumber
  const key = Offset(dataptr, HEADER_SIZE + currframe * 8 + 4)
  LCW_Uncompress(dataptr.subarray(key + skip), buffptr, buffsize)

  // The key delta, and then every delta up to the frame.
  do {
    Apply_XOR_Delta(buffptr, dataptr.subarray(Offset(dataptr, HEADER_SIZE + currframe * 8) + skip))
    currframe++
  } while (currframe <= framenumber)
  return buffptr
}

export function Get_Build_Frame_Count(dataptr: Uint8Array): number {
  return Word(dataptr, 0)
}

export function Get_Build_Frame_Width(dataptr: Uint8Array): number {
  return Word(dataptr, 6)
}

export function Get_Build_Frame_Height(dataptr: Uint8Array): number {
  return Word(dataptr, 8)
}

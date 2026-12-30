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

// Translated to TypeScript and changed: FACING8.ASM and FACINGFF.ASM of the library.

// A DirType is a direction from 0 to 255, clockwise from north. The C++ type is 8 bits wide and its `+` and `-` wrap, so a
// sum of directions is written `(dir + DIR_S) & 0xFF`.

/** The direction from the first point to the second as one of eight. Faster and coarser than `Desired_Facing256`. */
export function Desired_Facing8(x1: number, y1: number, x2: number, y2: number): number {
  let index = 0 // Facing composite value.

  /*
  **	Figure the absolute X difference. This determines
  **	if the facing is leftward or not.
  */
  let xdiff = x2 - x1
  if (xdiff < 0) {
    index |= 0x00C0
    xdiff = -xdiff
  }

  /*
  **	Figure the absolute Y difference. This determines
  **	if the facing is downward or not. This also clarifies
  **	exactly which quadrant the facing lies.
  */
  let ydiff = y1 - y2
  if (ydiff < 0) {
    index ^= 0x0040
    ydiff = -ydiff
  }

  const bigger = xdiff < ydiff ? ydiff : xdiff
  const smaller = xdiff < ydiff ? xdiff : ydiff

  /*
  **	If on the diagonal, then incorporate this into the facing
  **	and then bail. The facing is known.
  */
  if ((bigger + 1) >>> 1 <= smaller) return index + 0x0020

  /*
  **	Determine if the facing is closer to the Y axis or
  **	the X axis.
  */
  let adder = index & 0x0040
  if (xdiff === bigger) {
    adder ^= 0x0040
  }
  return (index + adder) & 0xFF
}

/** The direction from the first point to the second. It is 0xFF when they are the same. */
export function Desired_Facing256(srcx: number, srcy: number, dstx: number, dsty: number): number {
  let composite = 0 // Facing built from intermediate calculations.

  let xdiff = dstx - srcx
  if (xdiff < 0) {
    composite = 0x00C0
    xdiff = -xdiff
  }

  let ydiff = srcy - dsty
  if (ydiff < 0) {
    composite ^= 0x0040
    ydiff = -ydiff
  }

  /*
  **	Given the quadrant and knowing whether the facing is closer
  **	to the X or Y axis, we must make an adjustment toward the
  **	subsequent quadrant if necessary.
  */
  let adder = (composite & 0x0040) ^ 0x0040
  let smaller = ydiff
  let bigger = xdiff
  if (smaller >= bigger) {
    smaller = xdiff
    bigger = ydiff
    adder ^= 0x0040
  }
  if (bigger === 0) return 0xFF

  // The assembly divides by a byte: it gives up precision until the bigger one fits, unless the smaller one does not.
  while (smaller < 256 && bigger >= 256) {
    bigger >>= 1
    smaller >>= 1
  }

  /*
  **	How far from the orthogonal direction the facing lies: a
  **	ratio from 0 (matches orthogonal) to 32 (matches diagonal).
  */
  let frac = ((smaller << 8) / bigger) >>> 3
  if (adder) frac = adder - 1 - frac
  return (composite + frac) & 0xFF
}

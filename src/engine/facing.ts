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

// Translated to TypeScript and changed: FACING.CPP and its header, with the facing tables of CONST.CPP and their functions of FUNCTION.H.

import type { FacingType } from './defines.ts'

/** 0 to 255, clockwise from north. */
type DirType = number

/*
**	This table incorporates a compensating factor for the distortion caused
**	by 3D-Studio when it tries to render 45% angles.
*/
const Facing32 = Uint8Array.of(
  0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3,
  3, 4, 4, 4, 4, 4, 4, 5, 5, 5, 5, 5, 5, 5, 6, 6, 6, 6, 6, 6, 6, 7, 7, 7, 7, 7, 7, 7, 8, 8, 8, 8,
  8, 8, 8, 9, 9, 9, 9, 9, 9, 9, 10, 10, 10, 10, 10, 10, 10, 11, 11, 11, 11, 11, 11, 11, 12, 12, 12, 12, 12, 12, 12, 12,
  13, 13, 13, 13, 13, 13, 13, 13, 14, 14, 14, 14, 14, 14, 14, 14, 14, 15, 15, 15, 15, 15, 15, 15, 15, 15, 16, 16, 16, 16, 16, 16,
  16, 16, 16, 16, 16, 17, 17, 17, 17, 17, 17, 17, 17, 17, 18, 18, 18, 18, 18, 18, 18, 18, 18, 19, 19, 19, 19, 19, 19, 19, 19, 19,
  19, 20, 20, 20, 20, 20, 20, 21, 21, 21, 21, 21, 21, 21, 22, 22, 22, 22, 22, 22, 22, 23, 23, 23, 23, 23, 23, 23, 24, 24, 24, 24,
  24, 24, 24, 25, 25, 25, 25, 25, 25, 25, 26, 26, 26, 26, 26, 26, 26, 27, 27, 27, 27, 27, 27, 27, 28, 28, 28, 28, 28, 28, 28, 28,
  29, 29, 29, 29, 29, 29, 29, 29, 30, 30, 30, 30, 30, 30, 30, 30, 30, 31, 31, 31, 31, 31, 31, 31, 31, 31, 0, 0, 0, 0, 0, 0,
)

/** The nearest of the 32 facings that a unit is drawn in. */
export const Facing_To_32 = (facing: DirType): number => Facing32[facing & 0xFF]!

/** The nearest of 8 facings. Also the C++ table Facing8. */
export const Dir_Facing = (facing: DirType): FacingType => ((facing + 0x10) & 0xFF) >> 5

export const Facing_Dir = (facing: FacingType): DirType => (facing << 5) & 0xFF

/** The way from the first direction to the second as if they were numbers with a sign: -255 to 255. */
export const Dir_Diff = (dir1: DirType, dir2: DirType): number => ((dir2 << 24) >> 24) - ((dir1 << 24) >> 24)

/**
 * A facing that turns toward a desired facing over time.
 */
export class FacingClass {
  CurrentFacing: DirType
  DesiredFacing: DirType

  constructor(dir: DirType = 0) {
    this.CurrentFacing = dir & 0xFF
    this.DesiredFacing = dir & 0xFF
  }

  /** Also the C++ `operator DirType` and `Get`. */
  Current(): DirType {
    return this.CurrentFacing
  }

  Desired(): DirType {
    return this.DesiredFacing
  }

  /** Returns whether the desired facing changed. */
  Set_Desired(facing: DirType): boolean {
    facing &= 0xFF
    if (this.DesiredFacing !== facing) {
      this.DesiredFacing = facing
      return true
    }
    return false
  }

  /** Returns whether the current facing changed. */
  Set_Current(facing: DirType): boolean {
    facing &= 0xFF
    if (this.CurrentFacing !== facing) {
      this.CurrentFacing = facing
      return true
    }
    return false
  }

  Set(facing: DirType): void {
    this.Set_Current(facing)
    this.Set_Desired(facing)
  }

  Is_Rotating(): boolean {
    return this.DesiredFacing !== this.CurrentFacing
  }

  /** The way from the current facing to the desired or the given one: -128 to 127, negative is counterclockwise. */
  Difference(facing: DirType = this.DesiredFacing): number {
    return ((facing - this.CurrentFacing) << 24) >> 24
  }

  /** Turns by `rate` toward the desired facing. Returns whether another of the 32 drawn facings is reached. */
  Rotation_Adjust(rate: number): boolean {
    if (!this.Is_Rotating()) return false
    if (rate > 127) rate = 127

    const oldfacing = this.CurrentFacing
    const diff = this.Difference()

    /*
    **	If the allowed facing change is greater than the difference between
    **	the current facing and the desired facing, then just snap the
    **	facing to the new value.
    */
    if (Math.abs(diff) < rate) {
      this.CurrentFacing = this.DesiredFacing
    } else if (diff < 0) {
      this.CurrentFacing = (this.CurrentFacing - rate) & 0xFF
    } else {
      this.CurrentFacing = (this.CurrentFacing + rate) & 0xFF
    }
    return Facing_To_32(this.CurrentFacing) !== Facing_To_32(oldfacing)
  }
}

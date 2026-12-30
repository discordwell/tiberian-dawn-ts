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

// Translated to TypeScript and changed: STAGE.H.

/**
 * The animation stage of an object, such as smoke, walking, flapping, and rocket flames. In C++ it is a base class beside
 * others. Here an object holds one.
 */
export class StageClass {
  /** 16 bits wide, without a sign. */
  Stage = 0
  /** When this counts down to zero, the stage increments by one and the time cycle starts over again. 8 bits wide, without a sign. */
  StageTimer = 0
  /** How many ticks a stage lasts. The stage stands still at zero. 8 bits wide, without a sign. */
  Rate = 0

  Fetch_Stage(): number {
    return this.Stage
  }

  Fetch_Rate(): number {
    return this.Rate
  }

  Set_Stage(stage: number): void {
    this.Stage = stage & 0xFFFF
  }

  Set_Rate(rate: number): void {
    this.Rate = this.StageTimer = rate & 0xFF
  }

  /** Returns whether the stage changed. */
  Graphic_Logic(): boolean {
    if (this.Rate !== 0) {
      this.StageTimer = (this.StageTimer - 1) & 0xFF
      if (this.StageTimer === 0) {
        this.Stage = (this.Stage + 1) & 0xFFFF
        this.StageTimer = this.Rate
        return true
      }
    }
    return false
  }
}

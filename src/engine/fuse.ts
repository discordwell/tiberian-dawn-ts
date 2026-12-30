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

// Translated to TypeScript and changed: FUSE.CPP and its header.

import { Distance, ICON_LEPTON_W } from './all.ts'

/**
 * The fuse is used by projectiles to determine whether detonation should occur. This is usually determined by tracking the
 * distance to the designated target reaches zero or when the timer expires.
 */
export class FuseClass {
  /** The fuse detonates when this has counted down to zero. It is 8 bits wide, without a sign. */
  Timer: number = 0

  /** The fuse cannot detonate before this has counted down to zero. It is 8 bits wide, without a sign. */
  Arming: number = 0

  /** The impact point, a COORDINATE. */
  HeadTo: number = 0

  /** The distance to the impact point when it was last looked at. It is 16 bits wide, with a sign. */
  Proximity: number = 0

  Fuse_Target(): number {
    return this.HeadTo
  }

  Arm_Fuse(location: number, target: number, timeto = 0xFF, arming = 0): void {
    timeto = Math.max(timeto, arming)
    this.Timer = Math.min(timeto, 0xFF) & 0xFF
    this.Arming = Math.min(arming, 0xFF) & 0xFF
    this.HeadTo = target
    this.Proximity = (Distance(location, target) << 16) >> 16
  }

  /** Called once for each tick. Returns whether the fuse explodes now. */
  Fuse_Checkup(newlocation: number): boolean {
    /*
    **	Always decrement the fuse timer.
    */
    if (this.Timer !== 0) this.Timer--

    /*
    **	If the arming countdown has not expired, then do nothing.
    */
    if (this.Arming !== 0) {
      this.Arming--
    } else {
      /*
      **	If the timer has run out, then the warhead explodes.
      */
      if (this.Timer === 0) return true

      const proximity = Distance(newlocation, this.HeadTo)
      if (proximity < 0x0010) return true
      if (proximity < ICON_LEPTON_W && proximity > this.Proximity) {
        return true
      }
      this.Proximity = (proximity << 16) >> 16
    }
    return false
  }
}

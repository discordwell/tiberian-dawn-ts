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

// Translated to TypeScript and changed: FLY.CPP and its header.

import {
  Coord_Move, Fixed_To_Cardinal,
  IMPACT_EDGE, IMPACT_NONE, IMPACT_NORMAL, MPH_IMMOBILE, PIXEL_LEPTON_W,
  type Ref,
} from './all.ts'

export class FlyClass {
  /** Leptons that were too few for a pixel, and wait for the next tick. */
  SpeedAccum: number = 0

  /** Leptons for each tick. */
  SpeedAdd: number = MPH_IMMOBILE

  Get_Speed(): number {
    return this.SpeedAdd
  }

  /** Moves the coordinate by one tick, in whole pixels, and returns an ImpactType. */
  Physics(coord: Ref<number>, facing: number): number {
    if (this.SpeedAdd !== MPH_IMMOBILE) {
      let actual = (this.SpeedAdd + this.SpeedAccum) | 0
      const quot = (actual / PIXEL_LEPTON_W) | 0
      const rem = actual % PIXEL_LEPTON_W
      this.SpeedAccum = rem >>> 0
      actual -= rem
      const old = coord.Value

      /*
      **	If movement occurred that is at least one
      **	pixel, then check update the coordinate and
      **	check for edge of world collision.
      */
      if (quot !== 0) {
        const newcoord = Coord_Move(coord.Value, facing, actual)

        /*
        **	If no movement occurred, then presume it hasn't moved at all
        **	and return immediately with this indication.
        */
        if (newcoord === coord.Value) {
          return IMPACT_NONE
        }

        /*
        **	Remember the new position.
        */
        coord.Value = newcoord

        /*
        **	If the new coordinate is off the edge of the world, then report
        **	this.
        */
        if (newcoord & 0xC000C000) {
          coord.Value = old
          return IMPACT_EDGE
        }

        return IMPACT_NORMAL
      }
    }
    return IMPACT_NONE
  }

  /** Sets the speed to `speed` 256ths of the maximum. */
  Fly_Speed(speed: number, maximum: number): void {
    this.SpeedAdd = Fixed_To_Cardinal(maximum, speed)
  }
}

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

// Translated to TypeScript and changed: CREDITS.CPP and its header.

import {
  Bound, G, Map, Sound_Effect_Voctype_Voltype_Int_Short, VOC_DOWN, VOC_UP, VOL_1,
} from './all.ts'

/** The number of credits on the screen, which runs after the player's money. */
export class CreditClass {
  Credits: number = 0
  Current: number = 0
  IsToRedraw: boolean = false
  IsUp: boolean = false
  IsAudible: boolean = false
  Countdown: number = 0

  Construct_Credit(): void {
    this.IsToRedraw = false
    this.IsUp = false
    this.IsAudible = false
    this.Credits = 0
    this.Current = 0
    this.Countdown = 0
  }

  /** What the original does besides drawing when it draws the number: it makes the sounds, and clears the flags. The tab and the number itself belong to the drawing. */
  Graphic_Logic(forced: boolean = false): void {
    if (forced || this.IsToRedraw) {
      /*
      **	Play a sound effect when the money display changes, but only if a sound
      **	effect was requested.
      */
      if (this.IsAudible) {
        if (this.IsUp) {
          Sound_Effect_Voctype_Voltype_Int_Short(VOC_UP, VOL_1)
        } else {
          Sound_Effect_Voctype_Voltype_Int_Short(VOC_DOWN, VOL_1)
        }
      }

      this.IsToRedraw = false
      this.IsAudible = false
    }
  }

  /** With `forced` the number jumps to the player's money at once, as at the start of a mission. */
  AI(forced: boolean = false): void {
    this.Credits = G.PlayerPtr!.Available_Money()

    /*
    **	Make sure that the credit counter doesn't drop below zero.
    */
    this.Credits = Math.max(this.Credits, 0)

    if (this.Current === this.Credits) return

    if (forced) {
      this.IsAudible = false
      this.Current = this.Credits
    } else {
      if (this.Countdown) this.Countdown--
      if (this.Countdown) return

      /*
      **	Determine the amount to change the display toward the
      **	desired value.
      */
      let adder = (this.Credits - this.Current) | 0
      adder = Math.abs(adder)
      adder >>= 5
      adder = Bound(adder, 1, 71 + 72)
      if (this.Current > this.Credits) adder = -adder
      this.Current = (this.Current + adder) | 0
      this.Countdown = 1

      if (this.Current - adder !== this.Current) {
        this.IsAudible = true
        this.IsUp = adder > 0
      }
    }
    this.IsToRedraw = true
    Map.Flag_To_Redraw(false)
  }
}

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

// Translated to TypeScript and changed: POWER.CPP, the picture of the power bar.

import { G, Map, PowerClass, RadarClass, WINDOW_CUSTOM, WINDOW_MAIN } from '../../engine/all.ts'
import { CC_Draw_Shape, SHAPE_NORMAL, SHAPE_WIN_REL, WindowList } from './shared.ts'

/** How the ends of the bar and of the mark swing when they have arrived. */
const _modtable = [0, -1, 0, 1, 0, -1, -2, -1, 0, 1, 2, 1, 0]

const Bound = (value: number, low: number, high: number): number => Math.min(Math.max(value, low), high)

PowerClass.prototype.Draw_It = function (this: PowerClass, complete = false): void {
  if ((complete || this.IsToRedraw_Power) && Map.IsSidebarActive) {
    const { PowX, PowY, PowHeight } = this
    const { PowerShape, PowerBarShape } = PowerClass
    const player = G.PlayerPtr!

    this.IsToRedraw_Power = false

    /*
    ** 1st get the height of the filled section of the power bar
    */
    const bottom = PowY + PowHeight - 1
    let power_height = this.PowerHeight === this.DesiredPowerHeight ? this.PowerHeight + _modtable[this.PowerBounce]! * this.PowerDir : this.PowerHeight
    let drain_height = this.DrainHeight === this.DesiredDrainHeight ? this.DrainHeight + _modtable[this.DrainBounce]! * this.DrainDir : this.DrainHeight
    power_height = Bound(power_height, 0, PowHeight - 2)
    drain_height = Bound(drain_height, 0, PowHeight - 2)

    /*
    ** Draw the unfilled section, cut off where the filled one begins
    */
    const top = bottom - power_height
    WindowList[WINDOW_CUSTOM] = [0, 0, G.ScreenWidth, top]
    CC_Draw_Shape(PowerBarShape, 0, PowX, PowY, WINDOW_CUSTOM, SHAPE_WIN_REL)
    CC_Draw_Shape(PowerBarShape, 1, PowX, PowY + 100, WINDOW_CUSTOM, SHAPE_WIN_REL)

    /*
    ** Set up the clip region for the filled section
    */
    WindowList[WINDOW_CUSTOM] = [0, top, G.ScreenWidth, G.ScreenHeight - top]

    if (power_height) {
      /*
      ** What color is the filled section?
      */
      let power_color = 0 // green
      if (player.Drain > player.Power) {
        power_color = 2
      }
      if (player.Drain > player.Power * 2) {
        power_color = 4
      }

      /*
      ** Draw the filled section
      */
      CC_Draw_Shape(PowerBarShape, 2 + power_color, PowX, PowY - top, WINDOW_CUSTOM, SHAPE_WIN_REL)
      CC_Draw_Shape(PowerBarShape, 3 + power_color, PowX, PowY - top + 100, WINDOW_CUSTOM, SHAPE_WIN_REL)
    }

    /*
    **	Draw the power drain threshold marker.
    */
    CC_Draw_Shape(PowerShape, 0, PowX, bottom - drain_height + 1, WINDOW_MAIN, SHAPE_NORMAL)
  }
  RadarClass.prototype.Draw_It.call(this, complete)
}

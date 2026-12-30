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

// Translated to TypeScript and changed: CREDITS.CPP, the money in the bar at the top.

import { CreditClass, G, TBLACK, TPF_CENTER, TPF_GREEN12_GRAD, TPF_USE_GRAD_PAL, TabClass } from '../../engine/all.ts'
import { Fancy_Text_Print } from './shared.ts'

/** The sound of the money that counts, and the flags. */
const Graphic_Logic = CreditClass.prototype.Graphic_Logic

CreditClass.prototype.Graphic_Logic = function (this: CreditClass, forced = false): void {
  if (forced || this.IsToRedraw) {
    /*
    **	Display the new current value.
    */
    TabClass.Draw_Credits_Tab()
    Fancy_Text_Print('%ld', G.ScreenWidth - 240, 0, 11, TBLACK, TPF_GREEN12_GRAD | TPF_CENTER | TPF_USE_GRAD_PAL, this.Current)
  }
  Graphic_Logic.call(this, forced)
}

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

// Translated to TypeScript and changed: Render and Blit_Display of GSCREEN.CPP. gadget.ts sets the page on which Input draws. The pointer is not
// part of the page here: Draw_Mouse of mouse.ts puts it on top of what the player sees.

import { GScreenClass } from '../../engine/all.ts'
import { Draw_Messages } from './msglist.ts'
import { HidPage, HiddenPage, SeenBuff, Set_Logic_Page } from './shared.ts'

const Init_Clear = GScreenClass.prototype.Init_Clear
GScreenClass.prototype.Init_Clear = function (this: GScreenClass): void {
  HiddenPage.Clear()
  Init_Clear.call(this)
}

GScreenClass.prototype.Render = function (this: GScreenClass): void {
  if (this.IsToUpdate || this.IsToRedraw) {
    const oldpage = Set_Logic_Page(HidPage)

    this.Draw_It(this.IsToRedraw)

    GScreenClass.Buttons?.Draw_All(false)

    Draw_Messages()

    GScreenClass.Blit_Display()
    this.IsToUpdate = false
    this.IsToRedraw = false

    Set_Logic_Page(oldpage)
  }
}

GScreenClass.prototype.Draw_It = function (): void {}

GScreenClass.Blit_Display = function (): void {
  HidPage.Blit(SeenBuff)
}

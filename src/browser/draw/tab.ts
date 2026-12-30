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

// Translated to TypeScript and changed: TAB.CPP, the picture of the bar at the top.

import {
  BLACK, G, SidebarClass, TBLACK, TPF_CENTER, TPF_GREEN12, TPF_GREEN12_GRAD, TPF_USE_GRAD_PAL, TXT_TAB_BUTTON_CONTROLS, TXT_TAB_SIDEBAR, TabClass, WINDOW_MAIN,
} from '../../engine/all.ts'
import { CC_Draw_Shape, Fancy_Text_Print, LogicPage, SHAPE_NORMAL } from './shared.ts'

TabClass.prototype.Draw_It = function (this: TabClass, complete = false): void {
  SidebarClass.prototype.Draw_It.call(this, complete)

  /*
  **	Redraw the top bar imagery if flagged to do so or if the entire display needs
  **	to be redrawn.
  */
  if (complete || this.IsToRedraw_Tab) {
    const { Eva_Width, Tab_Height } = this
    const width = G.ScreenWidth
    const rightx = width - 1
    const flags = TPF_GREEN12_GRAD | TPF_CENTER | TPF_USE_GRAD_PAL

    LogicPage.Fill_Rect(0, 0, rightx, Tab_Height - 2, BLACK)
    CC_Draw_Shape(TabClass.TabShape, 0, 0, 0, WINDOW_MAIN, SHAPE_NORMAL)
    CC_Draw_Shape(TabClass.TabShape, 0, width - Eva_Width, 0, WINDOW_MAIN, SHAPE_NORMAL)
    TabClass.Draw_Credits_Tab()
    LogicPage.Draw_Line(0, Tab_Height - 1, rightx, Tab_Height - 1, BLACK)

    Fancy_Text_Print(TXT_TAB_BUTTON_CONTROLS, Eva_Width >> 1, 0, 11, TBLACK, flags)
    Fancy_Text_Print(TXT_TAB_SIDEBAR, width - (Eva_Width >> 1), 0, 11, TBLACK, flags)
  }

  this.Credits.Graphic_Logic(complete || this.IsToRedraw_Tab)
  this.IsToRedraw_Tab = false
}

TabClass.Draw_Credits_Tab = function (): void {
  CC_Draw_Shape(TabClass.TabShape, 0, 320, 0, WINDOW_MAIN, SHAPE_NORMAL)
}

/** The left tab, pressed, while the menu behind it is open. The original also takes the number of a tab, and always shows this one. */
TabClass.Hilite_Tab = function (): void {
  CC_Draw_Shape(TabClass.TabShape, 1, 0, 0, WINDOW_MAIN, SHAPE_NORMAL)
  Fancy_Text_Print(TXT_TAB_BUTTON_CONTROLS, 80, 0, 11, TBLACK, TPF_GREEN12 | TPF_CENTER | TPF_USE_GRAD_PAL)
}

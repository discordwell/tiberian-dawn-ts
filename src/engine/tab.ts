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

// Translated to TypeScript and changed: TAB.CPP and its header.
// Draw_It only clears the flags that ask for drawing. src/browser/draw/tab.ts draws the bar at the top.

import {
  CreditClass, G, Hires_Retrieve, KN_LMOUSE, KN_NONE, MOUSE_NORMAL, Map, Queue_Options, SidebarClass, Special, Untranslated, type Ref,
} from './all.ts'

export class TabClass extends SidebarClass {
  Credits = new CreditClass()
  IsToRedraw_Tab: boolean = false
  Eva_Width: number = 0
  Tab_Height: number = 0
  static TabShape: Uint8Array | null = null

  Construct_Tab(): void {
    this.Construct_Sidebar()
    this.Credits.Construct_Credit()
    this.IsToRedraw_Tab = false
  }

  override Draw_It(complete: boolean = false): void {
    super.Draw_It(complete)

    this.Credits.Graphic_Logic(complete || this.IsToRedraw_Tab)
    this.IsToRedraw_Tab = false
  }

  static Draw_Credits_Tab(): void {
    throw new Untranslated('TabClass::Draw_Credits_Tab') // drawing
  }

  static Hilite_Tab(tab: number): void {
    throw new Untranslated('TabClass::Hilite_Tab') // drawing
  }

  override AI(input: Ref<number>, x: number, y: number): void {
    if (y >= 0 && y < this.Tab_Height && x < G.ScreenWidth - 1 && x > 0) {
      let ok = false
      const width = G.ScreenWidth

      /*
      **	If the mouse is at the top of the screen, then the tab bars only work
      **	in certain areas. If the special scroll modification is not active, then
      **	the tabs never work when the mouse is at the top of the screen.
      */
      if (y > 0 || (Special.IsScrollMod && ((x > 3 && x < this.Eva_Width) || (x < width - 3 && x > width - this.Eva_Width)))) {
        ok = true
      }

      if (ok) {
        if (input.Value === KN_LMOUSE) {
          let sel = -1
          if (x < this.Eva_Width) sel = 0
          if (x > width - this.Eva_Width) sel = 1
          if (sel >= 0) {
            this.Set_Active(sel)
            input.Value = KN_NONE
          }
        }

        this.Override_Mouse_Shape(MOUSE_NORMAL, false)
      }
    }

    this.Credits.AI()

    super.AI(input, x, y)
  }

  /** 0 opens the options, 1 shows or hides the sidebar. */
  Set_Active(select: number): void {
    switch (select) {
      case 0:
        Queue_Options()
        break

      case 1:
        Map.Activate(-1)
        break

      default:
        break
    }
  }

  override One_Time(): void {
    const factor = G.ScreenWidth === 320 ? 1 : 2 // Never: the screen has 640 pixels
    this.Eva_Width = 80 * factor
    this.Tab_Height = 8 * factor

    super.One_Time()
    TabClass.TabShape = Hires_Retrieve('TABS.SHP')
  }

  Redraw_Tab(): void {
    this.IsToRedraw_Tab = true
    this.Flag_To_Redraw(false)
  }

  Get_Tab_Height(): number {
    return this.Tab_Height
  }
}

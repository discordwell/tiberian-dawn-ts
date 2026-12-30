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

// Translated to TypeScript and changed: HELP.CPP, the text beside the pointer.

import { BLACK, HelpClass, Lepton_To_Pixel, TPF_MAP, TPF_NOSHADOW, TXT_NONE, TabClass, Text_String } from '../../engine/all.ts'
import { Fancy_Text_Print, Font, LogicPage, String_Pixel_Width } from './shared.ts'

/** Where the text goes from the pointer. */
const X_OFFSET = 10
const Y_OFFSET = 0

const STYLE = TPF_MAP | TPF_NOSHADOW

HelpClass.prototype.Draw_It = function (this: HelpClass, forced = false): void {
  TabClass.prototype.Draw_It.call(this, forced)

  if (this.Text !== TXT_NONE && (forced || !HelpClass.CountDownTimer.Time())) {
    const { DrawX, DrawY, Width, Color, Cost } = this

    Fancy_Text_Print(this.Text, DrawX, DrawY, Color, BLACK, STYLE)
    const { FontHeight } = Font
    LogicPage.Draw_Rect(DrawX - 1, DrawY - 1, DrawX + Width + 1, DrawY + FontHeight, Color)

    if (Cost) {
      const buffer = `$${Cost}`
      const width = String_Pixel_Width(buffer)

      Fancy_Text_Print(buffer, DrawX, DrawY + FontHeight, Color, BLACK, STYLE)
      LogicPage.Draw_Rect(DrawX - 1, DrawY + FontHeight, DrawX + width + 1, DrawY + FontHeight + FontHeight - 1, Color)
      LogicPage.Draw_Line(DrawX, DrawY + FontHeight, DrawX + Math.min(width + 1, Width) - 1, DrawY + FontHeight, BLACK)
    }
  }
}

const Set_Text = HelpClass.prototype.Set_Text

/** Finds the place of the text on the screen, and the cells under it. */
HelpClass.prototype.Set_Text = function (this: HelpClass, text: number): void {
  Set_Text.call(this, text)
  if (text === TXT_NONE) return

  Fancy_Text_Print(TXT_NONE, 0, 0, 0, 0, STYLE)
  this.Width = String_Pixel_Width(Text_String(this.Text))
  if (this.IsRight) {
    this.DrawX = this.X - this.Width
    this.DrawY = this.Y
  } else {
    const right = this.TacPixelX + Lepton_To_Pixel(this.TacLeptonWidth) - 3
    const bottom = this.TacPixelY + Lepton_To_Pixel(this.TacLeptonHeight) - 1

    this.DrawX = this.X + X_OFFSET
    this.DrawY = this.Y + Y_OFFSET
    if (this.DrawX + this.Width > right) {
      this.DrawX -= this.DrawX + this.Width - right
    }
    if (this.DrawY + Font.FontHeight > bottom) {
      this.DrawY -= this.DrawY + Font.FontHeight - bottom
    }
    if (this.DrawX < this.TacPixelX + 1) this.DrawX = this.TacPixelX + 1
    if (this.DrawY < this.TacPixelY + 1) this.DrawY = this.TacPixelY + 1
  }
  HelpClass.OverlapList = [...this.Text_Overlap_List(Text_String(this.Text), this.DrawX - 1, this.DrawY, this.Cost ? 2 : 1)!]
}

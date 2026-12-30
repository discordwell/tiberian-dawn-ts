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

// Translated to TypeScript and changed: what GADGET.CPP, SHAPEBTN.CPP and TEXTBTN.CPP draw.

import {
  BLACK, BOXSTYLE_DIS_RAISED, BOXSTYLE_DOWN, BOXSTYLE_GREEN_DIS_RAISED, BOXSTYLE_GREEN_DOWN, BOXSTYLE_GREEN_RAISED, BOXSTYLE_RAISED, CC_GREEN, ControlClass, DKGREY, GScreenClass,
  GadgetClass, LTGREY, RED, ShapeButtonClass, TBLACK, TPF_6PT_GRAD, TPF_BRIGHT_COLOR, TPF_CENTER, TPF_MEDIUM_COLOR, TPF_NOSHADOW, TPF_USE_GRAD_PAL, TXT_NONE, TextButtonClass, WHITE,
  WINDOW_MAIN,
} from '../../engine/all.ts'
import { CC_Draw_Shape, Draw_Box, Fancy_Text_Print, Font, HidPage, LogicPage, SHAPE_NORMAL, Set_Logic_Page, String_Pixel_Width } from './shared.ts'

const UP_SHAPE = 0
const DOWN_SHAPE = 1
const DISABLED_SHAPE = 2

const Input = GadgetClass.prototype.Input

/** Buttons that change are drawn at once: those of the map to HidPage, as GScreenClass::Input asks for, those of a dialog to the page that is set. */
GadgetClass.prototype.Input = function (this: GadgetClass): number {
  if (this !== GScreenClass.Buttons) return Input.call(this)
  const oldpage = Set_Logic_Page(HidPage)
  const key = Input.call(this)
  Set_Logic_Page(oldpage)
  return key
}

ShapeButtonClass.prototype.Draw_Me = function (this: ShapeButtonClass, forced = false): boolean {
  if (!ControlClass.prototype.Draw_Me.call(this, forced) || !this.ShapeData) return false

  let shapenum: number
  if (this.IsDisabled) {
    shapenum = DISABLED_SHAPE
  } else if (!this.ReflectButtonState) {
    shapenum = this.IsPressed ? DOWN_SHAPE : UP_SHAPE
  } else {
    shapenum = Number(this.IsOn)
  }
  CC_Draw_Shape(this.ShapeData, shapenum, this.X, this.Y, WINDOW_MAIN, SHAPE_NORMAL)
  return true
}

TextButtonClass.prototype.Fit_Text = function (this: TextButtonClass, width: boolean, height: boolean): void {
  Fancy_Text_Print(TXT_NONE, 0, 0, TBLACK, TBLACK, this.PrintFlags)
  if (width) this.Width = String_Pixel_Width(this.String) + 8
  if (height) this.Height = Font.FontHeight + Font.FontYSpacing + 2
}

TextButtonClass.prototype.Draw_Me = function (this: TextButtonClass, forced = false): boolean {
  if (!ControlClass.prototype.Draw_Me.call(this, forced)) return false
  this.Draw_Background()
  this.Draw_Text(this.String)
  return true
}

TextButtonClass.prototype.Draw_Background = function (this: TextButtonClass): void {
  const { X, Y, Width, Height } = this

  /*
  **	Draw a border if selected style.
  */
  if (this.IsBlackBorder) {
    LogicPage.Draw_Rect(X - 1, Y - 1, X + Width + 2, Y + Height + 2, BLACK)
  }

  /*
  **	Draw the body. The numbers of the fonts are no bits, so TPF_8POINT and others look green too.
  */
  let style: number
  if (this.PrintFlags & TPF_6PT_GRAD) {
    style = this.IsDisabled ? BOXSTYLE_GREEN_DIS_RAISED : this.IsPressed ? BOXSTYLE_GREEN_DOWN : BOXSTYLE_GREEN_RAISED
  } else {
    style = this.IsDisabled ? BOXSTYLE_DIS_RAISED : this.IsPressed ? BOXSTYLE_DOWN : BOXSTYLE_RAISED
  }
  Draw_Box(X, Y, Width, Height, style, true)
}

TextButtonClass.prototype.Draw_Text = function (this: TextButtonClass, text: string | null): void {
  if (this.String === null) return

  let color: number
  let flags = this.PrintFlags | TPF_CENTER
  if (this.PrintFlags & TPF_6PT_GRAD) {
    color = CC_GREEN
    if (!this.IsDisabled) {
      flags |= TPF_USE_GRAD_PAL | (this.IsPressed || this.IsOn ? TPF_BRIGHT_COLOR : TPF_MEDIUM_COLOR)
    }
  } else if (this.IsOn) {
    color = RED
  } else if (this.IsDisabled) {
    color = LTGREY
  } else if (this.IsPressed) {
    color = this.PrintFlags & TPF_NOSHADOW ? DKGREY : LTGREY
  } else {
    color = WHITE
  }
  Fancy_Text_Print(text, this.X + (this.Width >> 1) - 1, this.Y + 1, color, TBLACK, flags)
}

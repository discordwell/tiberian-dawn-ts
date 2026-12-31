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

// Translated to TypeScript and changed: CCMessageBox of MSGBOX.CPP, ConfirmationClass of CONFDLG.CPP and Surrender_Dialog of MPLAYER.CPP.

import {
  CC_GREEN, ControlClass, GadgetClass, GadgetClass_LEFTPRESS, GadgetClass_RIGHTPRESS, KN_BUTTON, KN_ESC, KN_LEFT, KN_RETURN, KN_RIGHT, Keyboard, Map, TBLACK,
  TICKS_PER_SECOND, TPF_CENTER, TXT_CANCEL, TXT_CONFIRMATION, TXT_NO, TXT_NONE, TXT_OK, TXT_SURRENDER, TXT_YES, TextButtonClass, Text_String,
} from '../../engine/all.ts'
import './gadget.ts' // It draws the buttons.
import { ButtonsClass, Draw_Caption, GRAD, PLAIN, Said } from './dialog.ts'
import type { Screen } from './score.ts'
import { Dialog_Box, Fancy_Text_Print, Font, Format_Window_String, HiddenPage, SeenBuff, Set_Logic_Page, String_Pixel_Width } from './shared.ts'

const WIDTH = 640
const HEIGHT = 400

/** Prints a text of several lines, and says it. */
function Print_Message(text: string, x: number, y: number, flags = GRAD): void {
  Fancy_Text_Print(text, x, y, CC_GREEN, TBLACK, flags)
  Said.Text = text.replaceAll('\r', ' ')
}

/** So long a text may be. */
const BUFFSIZE = 511

/**
 * A box with a text and up to three buttons, which are given from left to right. Returns the number of the button that was pressed, from 0. Without a button the box
 * goes away by itself after a second.
 *
 * The Escape key stands for the last button. In the original it does so only where there are three. With less it takes a number that was never set.
 */
export function* Message_Box(msg: number | string, texts: readonly (number | string)[] = [TXT_OK], caption: number | string = TXT_NONE): Screen<number> {
  const labels = texts.map((text) => (typeof text === 'number' ? Text_String(text) : text))

  /*
  ** Examine the optional button parameters. Fetch the width and starting
  ** characters for each.
  */
  Fancy_Text_Print(TXT_NONE, 0, 0, TBLACK, TBLACK, PLAIN)
  const bheight = Font.FontHeight + Font.FontYSpacing + 4
  const outer = labels.length > 2 ? [labels[0], labels[2]] : labels
  const bwidth = Math.max(...outer.map((label) => String_Pixel_Width(label) + 16), 60)

  /*
  **	Determine the dimensions of the text to be used for the dialog box.
  **	These dimensions will control how the dialog box looks.
  */
  const message = (typeof msg === 'number' ? Text_String(msg) : msg).slice(0, BUFFSIZE - 2)
  const { Text, Width, Height } = Format_Window_String(message, 510)
  const width = Math.max(Width, 100) + 80
  const height = Height + (labels.length === 0 ? 60 : 120)
  const x = (WIDTH - width) >> 1
  const y = (HEIGHT - height) >> 1
  Set_Logic_Page(SeenBuff)

  /*
  **	Create the buttons. Only the one in the middle is as wide as its text.
  */
  const by = y + height - (bheight + 10)
  const buttons = labels.map((label, index) => {
    if (index === 1 && labels.length > 2) {
      const middle = new TextButtonClass(index + 1, label, GRAD, 0, by)
      middle.X = x + ((width - middle.Width) >> 1)
      return middle
    }
    const bx = labels.length === 1 ? x + ((width - bwidth) >> 1) : index === 0 ? x + 20 : x + width - (bwidth + 20)
    return new TextButtonClass(index + 1, label, GRAD, bx, by, bwidth)
  })

  /*
  ** Draw the dialog.
  */
  Dialog_Box(x, y, width, height)
  Draw_Caption(caption, x, y, width)
  Print_Message(Text, x + 40, y + 50)

  const [commands] = buttons
  if (commands === undefined) {
    const { LastList } = GadgetClass
    GadgetClass.LastList = null // Nothing can be pressed.
    for (let left = TICKS_PER_SECOND * 4; left > 0; left--) yield true
    GadgetClass.LastList = LastList
    Keyboard.Clear()
    return 0
  }

  for (const button of buttons.slice(1)) button.Add_Tail(commands)
  const row = new ButtonsClass(buttons, 0)
  if (buttons.length === 1) commands.Turn_Off() // Alone it is not bright.
  commands.Draw_All()

  for (;;) {
    yield true
    const input = commands.Input()
    if (input & KN_BUTTON) return (input & ~KN_BUTTON) - 1
    switch (input) {
      case KN_ESC:
        return buttons.length - 1

      case KN_LEFT:
        if (buttons.length > 1) row.Step(-1)
        break

      case KN_RIGHT:
        if (buttons.length > 1) row.Step(1)
        break

      case KN_RETURN:
        return row.Current
    }
  }
}

/** Asks for a yes or a no. Whoever clicks beside the box says no. */
export function* Confirmation(text: number | string): Screen<boolean> {
  const BUTTON_YES = 1
  const BUTTON_NO = 2

  /*
  **	Set up the window. Window x-coords are in bytes not pixels.
  */
  Fancy_Text_Print(TXT_NONE, 0, 0, TBLACK, TBLACK, PLAIN)
  const { Text, Width, Height } = Format_Window_String(typeof text === 'number' ? Text_String(text) : text, 400)
  const width = Width + 120
  const height = Height + 120
  const x = Math.trunc((WIDTH - width) / 2)
  const y = Math.trunc((HEIGHT - height) / 2)
  Set_Logic_Page(SeenBuff)

  /*
  **	Create "YES" and "NO" buttons
  */
  const bheight = Font.FontHeight + Font.FontYSpacing + 2
  const bwidth = Math.max(String_Pixel_Width(Text_String(TXT_YES)) + 8, 30)
  const by = y + height - (bheight + 10)
  const yesbtn = new TextButtonClass(BUTTON_YES, TXT_YES, GRAD, x + 20, by, bwidth)
  const nobtn = new TextButtonClass(BUTTON_NO, TXT_NO, GRAD, x + width - (bwidth + 20), by, bwidth)
  nobtn.Add_Tail(yesbtn)
  const row = new ButtonsClass([yesbtn, nobtn], 1)
  Add_Background(yesbtn, BUTTON_NO, x, y, width, height)

  let display = true
  for (;;) {
    yield true
    if (display) {
      Dialog_Box(x, y, width, height)
      Draw_Caption(TXT_CONFIRMATION, x, y, width)
      Print_Message(Text, x + 40, y + 60)
      yesbtn.Draw_All()
      display = false
    }

    switch (yesbtn.Input()) {
      case BUTTON_YES | KN_BUTTON:
        return true

      case KN_ESC:
      case BUTTON_NO | KN_BUTTON:
        return false

      case KN_LEFT:
        row.Step(-1)
        break

      case KN_RIGHT:
        row.Step(1)
        break

      case KN_RETURN:
        return row.Current === 0
    }
  }
}

/** Behind the buttons of a dialog a click on the dialog does nothing, and one beside it is the button `id`. */
export function Add_Background(commands: GadgetClass, id: number, x: number, y: number, w: number, h: number): void {
  new GadgetClass(x, y, w, h, GadgetClass_LEFTPRESS).Add_Tail(commands)
  new ControlClass(id, 0, 0, WIDTH, HEIGHT, GadgetClass_LEFTPRESS | GadgetClass_RIGHTPRESS).Add_Tail(commands)
}

/** Asks whether the player gives up a battle against others. */
export function* Surrender_Dialog(): Screen<boolean> {
  const BUTTON_OK = 100
  const BUTTON_CANCEL = 101
  const [w, h] = [340, 106]
  const [x, y] = [(WIDTH - w) / 2, (HEIGHT - h) / 2]
  const cx = x + w / 2
  const okbtn = new TextButtonClass(BUTTON_OK, TXT_OK, TPF_CENTER | GRAD, cx - 100, y + h - 28, 90, 18)
  const cancelbtn = new TextButtonClass(BUTTON_CANCEL, TXT_CANCEL, TPF_CENTER | GRAD, cx + 10, y + h - 28, 90, 18)
  cancelbtn.Add_Tail(okbtn)
  Set_Logic_Page(SeenBuff)

  let display = true
  let retcode: boolean | null = null
  while (retcode === null) {
    yield true
    if (display) {
      Dialog_Box(x, y, w, h)
      Draw_Caption(TXT_NONE, x, y, w)
      Print_Message(Text_String(TXT_SURRENDER), cx, y + 40, TPF_CENTER | GRAD)
      okbtn.Flag_List_To_Redraw()
      display = false
    }

    switch (okbtn.Input()) {
      case KN_RETURN:
      case BUTTON_OK | KN_BUTTON:
        retcode = true
        break

      case KN_ESC:
      case BUTTON_CANCEL | KN_BUTTON:
        retcode = false
        break
    }
  }
  Show_Map()
  return retcode
}

/** The whole map again, without the dialog that was on it. */
export function Show_Map(): void {
  HiddenPage.Clear()
  Map.Flag_To_Redraw(true)
  Map.Render()
}

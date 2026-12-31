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

// Translated to TypeScript and changed: the main menu of MENUS.CPP, and the list of the additional missions from EXPAND.CPP. The title picture behind them is from
// INIT.CPP.

import {
  DKGREY, FADE_PALETTE_MEDIUM, FADE_PALETTE_SLOW, KN_BUTTON, KN_DOWN, KN_ESC, KN_RETURN, KN_UP, Keyboard, Load_Alloc_Data, MOUSE_NORMAL, Map, TBLACK,
  TPF_6POINT, TPF_CENTER, TPF_FULLSHADOW, TPF_RIGHT, TXT_CANCEL, TXT_MISSION_DESCRIPTION, TXT_NONE, TXT_OK, TextButtonClass,
} from '../../engine/all.ts'
import { Read_PCX_File } from '../../formats/cps.ts'
import { ButtonsClass, Draw_Caption, GRAD, ListClass, List_Arrows, Named, PLAIN } from './dialog.ts'
import { Show_Map } from './msgbox.ts'
import { Fade_To, type Screen } from './score.ts'
import { BlackPalette, Dialog_Box, Fancy_Text_Print, GamePalette, HidPage, HiddenPage, Palette, SeenBuff, Set_Logic_Page, VisiblePage } from './shared.ts'

/** The picture behind the menu, and its colours in Palette. */
export function Load_Title_Screen(): void {
  const title = Load_Alloc_Data('HTITLE.PCX')
  const picture = title && Read_PCX_File(title, Palette)
  if (picture) HiddenPage.Buffer.set(picture.Pixels)
  for (let gun = 0; gun < Palette.length; gun++) Palette[gun] &= 63 // Its reader leaves the sign of a byte in there, and the colours would flicker while they come.
  HidPage.Blit(SeenBuff)
}

/** What Select_Game shows before each menu: the title picture, out of the dark when a game was there before, and then the version in its corner. */
export function* Show_Title(version: string, is_dark: boolean): Screen {
  Map.Set_Default_Mouse(MOUSE_NORMAL, false)
  Load_Title_Screen()
  if (is_dark) yield* Fade_To(Palette, FADE_PALETTE_SLOW)
  Set_Logic_Page(SeenBuff)
  Fancy_Text_Print('V.%s', 639, 390, DKGREY, TBLACK, TPF_6POINT | TPF_FULLSHADOW | TPF_RIGHT, version)
}

/** The map comes out of the dark behind the menu. */
export function* Appear(): Screen {
  yield* Fade_To(BlackPalette, FADE_PALETTE_MEDIUM)
  VisiblePage.Clear()
  Show_Map()
  yield* Fade_To(GamePalette, FADE_PALETTE_MEDIUM)
}

export interface MenuEntry {
  readonly Text: number | string
  /** The last one of the original, which ends the game, is half as wide. */
  readonly IsShort?: boolean
}

/** The main menu. Returns the number of the entry that the player chose. `current` is the one that is bright at first, and `version` stands behind the `V.` */
export function* Main_Menu(entries: readonly MenuEntry[], current: number, version: string): Screen<number> {
  const [x, y, w, h] = [170, 0, 304, 272]
  // Every entry above six makes less room for each.
  const step = 30 - 4 * Math.max(0, entries.length - 6)
  const BUTTON_FIRST = 200

  const buttons = entries.map(({ Text, IsShort }, index) => {
    const [bx, bw] = IsShort ? [256, 126] : [196, 250]
    return new TextButtonClass(BUTTON_FIRST + index, Text, TPF_CENTER | GRAD, bx, 50 + step * index, bw, 18)
  })
  const commands = buttons[0]
  for (const button of buttons.slice(1)) button.Add_Tail(commands)
  const row = new ButtonsClass(buttons, current)

  Set_Logic_Page(SeenBuff)
  Keyboard.Clear()

  let display = true
  for (;;) {
    yield true
    if (display) {
      Load_Title_Screen()
      Set_Logic_Page(HidPage)
      Dialog_Box(x, y, w, h)
      Draw_Caption(TXT_NONE, x, y, w)
      Fancy_Text_Print('V.%s', x + w - 10, y + h - 20, DKGREY, TBLACK, TPF_6POINT | TPF_FULLSHADOW | TPF_RIGHT, version)
      HidPage.Blit(SeenBuff)
      Set_Logic_Page(SeenBuff)
      commands.Draw_All()
      display = false
    }

    const input = commands.Input()
    switch (input) {
      case KN_UP:
        row.Step(-1)
        break

      case KN_DOWN:
        row.Step(1)
        break

      case KN_RETURN: {
        const button = buttons[row.Current]
        button.IsPressed = true
        button.Draw_Me(true)
        return row.Current
      }

      default:
        if (input & KN_BUTTON) return (input & ~KN_BUTTON) - BUTTON_FIRST
    }
  }
}

/** Below the list of missions, between the two buttons, there is room for more. `Add` puts them there, and `Act` hears of a click on one of them. */
export interface MissionExtras {
  Add(commands: TextButtonClass, x: number, y: number, w: number): void
  Act(id: number): void
}

/** A list of missions. Returns the number of the one that the player chose, or null when he goes back. */
export function* Mission_Dialog(names: readonly string[], caption: number | string = TXT_MISSION_DESCRIPTION, extras?: MissionExtras): Screen<number | null> {
  const [BUTTON_OK, BUTTON_CANCEL, BUTTON_LIST] = [200, 201, 202]
  const [w, h] = [472, 324]
  const [x, y] = [(640 - w) / 2, (400 - h) / 2]
  const ok = new TextButtonClass(BUTTON_OK, TXT_OK, PLAIN, x + 50, y + h - 30)
  const cancel = new TextButtonClass(BUTTON_CANCEL, TXT_CANCEL, PLAIN, x + w - 100, y + h - 30)
  const list = Named(new ListClass(BUTTON_LIST, x + 20, y + 40, w - 40, h - 80, PLAIN, ...List_Arrows()), caption)
  cancel.Add(ok)
  list.Add(ok)
  extras?.Add(ok, x + 50 + ok.Width, y + h - 30, w - 150 - ok.Width)
  for (const name of names) list.Add_Item(name)
  Set_Logic_Page(SeenBuff)

  let display = true
  for (;;) {
    yield true
    if (display) {
      display = false
      Load_Title_Screen()
      Dialog_Box(x, y, w, h)
      Draw_Caption(caption, x, y, w)
      ok.Draw_All()
    }

    const input = ok.Input()
    switch (input) {
      case KN_RETURN:
      case BUTTON_OK | KN_BUTTON:
        return list.Current_Index()

      case KN_ESC:
      case BUTTON_CANCEL | KN_BUTTON:
        return null

      default:
        if (input & KN_BUTTON) extras?.Act(input & ~KN_BUTTON)
    }
  }
}

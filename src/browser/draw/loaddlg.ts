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

// Translated to TypeScript and changed: LOADDLG.CPP, in which the player loads, saves and deletes his games. Where they are kept knows only the page.

import {
  CC_GREEN, GadgetClass, KN_BUTTON, KN_ESC, KN_RETURN, TBLACK, TPF_CENTER, TXT_CANCEL, TXT_DELETE_BUTTON, TXT_DELETE_FILE_QUERY, TXT_DELETE_MISSION, TXT_EMPTY_SLOT, TXT_ERROR_LOADING_GAME,
  TXT_ERROR_SAVING_GAME, TXT_GAME_WAS_SAVED, TXT_LOADING, TXT_LOAD_BUTTON, TXT_LOAD_MISSION, TXT_MISSION_DESCRIPTION, TXT_MUSTENTER_DESCRIPTION, TXT_NO, TXT_NO_SAVES, TXT_OK, TXT_SAVE_BUTTON,
  TXT_SAVE_MISSION, TXT_YES, TextButtonClass, Text_String,
} from '../../engine/all.ts'
import { Draw_Caption, EditClass, GRAD, List_Arrows, ListClass, Named, PLAIN } from './dialog.ts'
import { Load_Title_Screen } from './menus.ts'
import { Message_Box, Show_Map } from './msgbox.ts'
import type { Screen } from './score.ts'
import { Dialog_Box, Draw, Fancy_Text_Print, GamePalette, HiddenPage, SeenBuff, Set_Logic_Page, Set_Palette, VisiblePage } from './shared.ts'

export interface GameEntry {
  /** What the player has written when he saved it. */
  readonly Descr: string
  /** What stands behind it in the list. */
  readonly Note?: string
}

/** The saved games. Each of these lets time go by while the browser works. */
export interface GameStore<T extends GameEntry> {
  /** The newest first. */
  List(style: LoadStyleType): Screen<readonly T[]>
  /** Returns whether there was room for it. */
  Save(descr: string, replaced: T | null): Screen<boolean>
  /** What the player is told when there was none, if the page knows more than the original. */
  readonly Trouble?: string
  /** Returns whether it runs now. */
  Load(game: T): Screen<boolean>
  Delete(game: T): Screen
  /** Buttons that the original has not, at the left and at the right below the list. */
  readonly More?: Readonly<Record<LoadStyleType, readonly MoreButton<T>[]>>
}

export interface MoreButton<T extends GameEntry> {
  readonly Text: string
  /** Returns whether the dialog is over. */
  Act(game: T | null, descr: string): Screen<boolean>
}

export type LoadStyleType = 'load' | 'save' | 'delete'

const Styles = {
  load: [TXT_LOAD_MISSION, TXT_LOAD_BUTTON],
  save: [TXT_SAVE_MISSION, TXT_SAVE_BUTTON],
  delete: [TXT_DELETE_MISSION, TXT_DELETE_BUTTON],
} as const

/** Where the note of a game begins in the list. */
const NOTE = 340
const DESCRIP_MAX = 40

/** Returns whether a game was loaded. */
export function* Load_Dialog<T extends GameEntry>(store: GameStore<T>, style: LoadStyleType): Screen<boolean> {
  const [BUTTON_ACT, BUTTON_CANCEL, BUTTON_LIST, BUTTON_EDIT, BUTTON_MORE] = [100, 103, 104, 105, 106]
  const [w, h, margin] = [500, 312, 14]
  const [x, y] = [(640 - w) / 2, (400 - h) / 2]
  const cx = x + w / 2
  const [list_x, list_y, list_w, list_h] = [x + margin, y + margin + 22 + margin, w - margin * 2, 208]
  const edit_y = list_y + list_h - 60 + margin + 22
  const button_y = y + h - 26 - margin
  const [caption, btn_txt] = Styles[style]
  const more = store.More?.[style] ?? []

  /*
  **	Init the button & list
  */
  const Button = (id: number, text: number | string, bx: number, bw?: number): TextButtonClass => new TextButtonClass(id, text, PLAIN | TPF_CENTER, bx, button_y, bw)
  const button = Button(BUTTON_ACT, btn_txt, cx - 80 - margin, 80)
  const cancelbtn = Button(BUTTON_CANCEL, TXT_CANCEL, cx + margin, 80)
  const listbtn = Named(new ListClass(BUTTON_LIST, list_x, list_y, list_w, style === 'save' ? list_h - 30 : list_h, PLAIN, ...List_Arrows()), caption)
  const editbtn = Named(new EditClass(BUTTON_EDIT, '', DESCRIP_MAX, GRAD, list_x, edit_y, list_w), TXT_MISSION_DESCRIPTION)
  listbtn.Set_Tabs([NOTE, list_w])
  Set_Logic_Page(SeenBuff)

  let games: readonly (T | null)[] = []
  function* Fill_List(): Screen {
    for (const item of [...listbtn.List]) listbtn.Remove_Item(item)
    games = [...(style === 'save' ? [null] : []), ...(yield* store.List(style))]
    for (const game of games) listbtn.Add_Item(game === null ? TXT_EMPTY_SLOT : game.Note === undefined ? game.Descr : `${game.Descr}\t${game.Note}`)
  }

  yield* Fill_List()
  if (games.length === 0) {
    const answer = yield* Message_Box(TXT_NO_SAVES, [TXT_OK, ...more.filter((_, index) => style === 'load' && index === 0).map(({ Text }) => Text)])
    return answer === 1 ? yield* more[0]!.Act(null, '') : false
  }

  const commands = button
  cancelbtn.Add_Tail(commands)
  listbtn.Add_Tail(commands)
  if (style === 'save') {
    editbtn.Add_Tail(commands)
    editbtn.Set_Focus()
  }
  more.forEach(({ Text }, index) => {
    const extra = Button(BUTTON_MORE + index, Text, list_x)
    if (index === 1) extra.X = list_x + list_w - extra.Width
    extra.Add_Tail(commands)
  })

  /** The line that was selected last. */
  let game_idx = 0
  let firsttime = true
  let display = true
  for (;;) {
    yield true
    if (display) {
      if (Draw.InMainLoop) Show_Map()
      else {
        HiddenPage.Clear()
        Load_Title_Screen()
      }
      Dialog_Box(x, y, w, h)
      Draw_Caption(caption, x, y, w)
      if (style === 'save') Fancy_Text_Print(TXT_MISSION_DESCRIPTION, cx, edit_y - 22, CC_GREEN, TBLACK, GRAD | TPF_CENTER)
      commands.Flag_List_To_Redraw()
      display = false
    }

    /*
    **	Get user input. The first look at a new list takes the focus away.
    */
    let input = commands.Input()
    if (firsttime && style === 'save') {
      firsttime = false
      editbtn.Set_Focus()
      editbtn.Flag_To_Redraw()
    }
    if (input === KN_RETURN) input = BUTTON_ACT | KN_BUTTON
    const game = games[listbtn.Current_Index()] ?? null

    switch (input) {
      case BUTTON_ACT | KN_BUTTON:
        if (style === 'load') {
          yield* Message_Box(TXT_LOADING, [])
          if (yield* store.Load(game!)) {
            VisiblePage.Clear()
            Set_Palette(GamePalette)
            return true
          }
          yield* Message_Box(TXT_ERROR_LOADING_GAME)
          display = true
        } else if (style === 'save') {
          if (editbtn.String === '') {
            yield* Message_Box(TXT_MUSTENTER_DESCRIPTION)
            firsttime = true
            display = true
            break
          }
          if (yield* store.Save(editbtn.String, game)) yield* Message_Box(TXT_GAME_WAS_SAVED, [])
          else yield* Message_Box(store.Trouble ?? TXT_ERROR_SAVING_GAME)
          return false
        } else {
          if ((yield* Message_Box(TXT_DELETE_FILE_QUERY, [TXT_YES, TXT_NO])) === 0) {
            yield* store.Delete(game!)
            yield* Fill_List()
            if (games.length === 0) return false
          }
          display = true
        }
        break

      /*
      **	Whoever saves takes over the description of the game that is to go.
      */
      case BUTTON_LIST | KN_BUTTON:
        if (style === 'save' && listbtn.Current_Index() !== game_idx) {
          game_idx = listbtn.Current_Index()
          editbtn.Set_Text(game?.Descr ?? '', DESCRIP_MAX)
        }
        break

      case KN_ESC:
      case BUTTON_CANCEL | KN_BUTTON:
        return false

      default: {
        const extra = input & KN_BUTTON ? more[(input & ~KN_BUTTON) - BUTTON_MORE] : undefined
        if (extra !== undefined) {
          if (yield* extra.Act(game, editbtn.String)) return true
          firsttime = true
          display = true
        }
      }
    }
  }
}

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

// Translated to TypeScript and changed: MSGLIST.CPP and TXTLABEL.CPP, the lines of text at the top of the map. The line in which a player
// writes to the others is left out with the games against them.

import { ICON_PIXEL_W, Lepton_To_Cell, Map, Messages, TBLACK, type MessageType } from '../../engine/all.ts'
import { Conquer_Clip_Text_Print, HiddenPage } from './shared.ts'

/** From one line to the next. */
const HEIGHT = 6 * 2 + 1

/** When each message goes away. */
const Ends = new WeakMap<MessageType, number>()

/**
 * MessageListClass::Manage, and what Main_Loop does with its answer: takes off the messages whose time is up. To be called once for each tick,
 * with a clock that counts sixtieths of a second.
 */
export function Manage_Messages(tickcount: number): void {
  const { List } = Messages
  let changed = false
  for (let index = 0; index < List.length; ) {
    const message = List[index]!
    if (!Ends.has(message)) Ends.set(message, message.Timeout === -1 ? Infinity : tickcount + message.Timeout)
    if (tickcount > Ends.get(message)!) {
      List.splice(index, 1)
      changed = true
    } else {
      index++
    }
  }
  if (changed) {
    HiddenPage.Clear()
    Map.Flag_To_Redraw(true)
  }
}

/** MessageListClass::Set_Width and Draw, as GScreenClass::Render calls them. */
export function Draw_Messages(): void {
  const width = Lepton_To_Cell(Map.TacLeptonWidth) * ICON_PIXEL_W
  Messages.List.forEach((message, index) => {
    Conquer_Clip_Text_Print(message.Text, Map.TacPixelX, Map.TacPixelY + index * HEIGHT, message.Color, TBLACK, message.Style, width)
  })
}

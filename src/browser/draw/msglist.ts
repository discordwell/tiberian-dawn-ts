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

import { ICON_PIXEL_W, Lepton_To_Cell, Map, MessageListClass, Messages, TBLACK } from '../../engine/all.ts'
import { Conquer_Clip_Text_Print, HiddenPage } from './shared.ts'

/** From one line to the next. */
const HEIGHT = 6 * 2 + 1

// Main_Loop clears the page when a message goes away.
const Manage = MessageListClass.prototype.Manage
MessageListClass.prototype.Manage = function (this: MessageListClass): boolean {
  const changed = Manage.call(this)
  if (changed) HiddenPage.Clear()
  return changed
}

/** MessageListClass::Set_Width and Draw, as GScreenClass::Render calls them. */
export function Draw_Messages(): void {
  const width = Lepton_To_Cell(Map.TacLeptonWidth) * ICON_PIXEL_W
  Messages.List.forEach((message, index) => {
    Conquer_Clip_Text_Print(message.Text, Map.TacPixelX, Map.TacPixelY + index * HEIGHT, message.Color, TBLACK, message.Style, width)
  })
}

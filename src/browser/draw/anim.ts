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

// Translated to TypeScript and changed: what TD/anim.cpp draws.

import { ANIM_ATOM_BLAST, ANIM_ION_CANNON, ANIM_RAPT_DIE, ANIM_STEG_DIE, ANIM_TREX_DIE, ANIM_TRIC_DIE, AnimClass, G, GAME_NORMAL } from '../../engine/all.ts'
import { Get_Build_Frame_Height } from '../../formats/keyframe.ts'
import { CC_Draw_Shape, GamePalette, SHAPE_CENTER, SHAPE_GHOST, SHAPE_WIN_REL, TranslucentTable, UnitShadow, WhitePalette, WhiteTranslucentTable } from './shared.ts'

AnimClass.prototype.Draw_It = function (this: AnimClass, x, y, window) {
  if (this.IsInvisible) return

  const shapefile = this.Class.Get_Image_Data()
  if (shapefile === null) return

  let transtable: Uint8Array | null = null

  /*
  **	Some animations require special fixups.
  */
  switch (this.Class.Type) {
    case ANIM_ION_CANNON:
      y -= Get_Build_Frame_Height(shapefile) >> 1
      y += 12
      break

    case ANIM_RAPT_DIE:
    case ANIM_STEG_DIE:
    case ANIM_TREX_DIE:
    case ANIM_TRIC_DIE:
    case ANIM_ATOM_BLAST:
      transtable = UnitShadow
      break
  }

  /*
  **	If the translucent table hasn't been determined yet, then check to see if it
  **	should use the white or normal translucent tables.
  */
  if (transtable === null && this.Class.IsWhiteTrans) transtable = WhiteTranslucentTable
  if (transtable === null && this.Class.IsTranslucent) transtable = TranslucentTable

  /*
  **	Draw the animation shape. The C++ gives an alternate animation (IsAlternate) the colors of
  **	RemapTables[HOUSE_GOOD][0], which are those that it has anyway.
  */
  const flags = SHAPE_CENTER | SHAPE_WIN_REL | (transtable !== null ? SHAPE_GHOST : 0)
  CC_Draw_Shape(shapefile, this.Class.Start + this.Stage.Fetch_Stage(), x, y, window, flags, null, transtable)
}

/** Fades of the palette for which the original stands still in the middle of a tick. The page plays them behind the tick, before the next one, and empties the list. */
export const Fades: { Palette: Uint8Array; Delay: number }[] = []

// The nuclear blast turns the screen of a mission white, does its damage, and gives the colors back.
const Middle = AnimClass.prototype.Middle
AnimClass.prototype.Middle = function (this: AnimClass) {
  if (this.Class.Type === ANIM_ATOM_BLAST && G.GameToPlay === GAME_NORMAL) {
    Fades.push({ Palette: WhitePalette, Delay: 30 }, { Palette: GamePalette, Delay: 15 })
  }
  Middle.call(this)
}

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

// Translated to TypeScript and changed: the colors of a house, and the page when the player is defeated, from TD/house.cpp.

import { G, GAME_NORMAL, HOUSE_BAD, HouseClass, RemapRed } from '../../engine/all.ts'
import { FadingLight, HiddenPage } from './shared.ts'

/** The colors to draw something of this house in. unit is false for buildings. */
HouseClass.prototype.Remap_Table = function (this: HouseClass, blushing = false, unit = false) {
  if (blushing) return FadingLight

  /*
  ** For normal game play, return the TypeClass's remap table for this
  ** house type
  */
  if (G.GameToPlay === GAME_NORMAL) {
    /*
    **	Special case exception for Nod and single player only. Remap
    **	buildings to red as opposed to the default color of bluegrey.
    */
    if (!unit && this.Class.House === HOUSE_BAD) {
      return RemapRed
    }

    return this.Class.RemapTable
  }

  /*
  ** For multiplayer games, return the remap table for this exact house instance.
  */
  return this.RemapTable
}

const MPlayer_Defeated = HouseClass.prototype.MPlayer_Defeated
HouseClass.prototype.MPlayer_Defeated = function (this: HouseClass): void {
  if (G.PlayerPtr === this) HiddenPage.Clear() // the engine has the map drawn again, without the shroud
  MPlayer_Defeated.call(this)
}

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

// Translated to TypeScript and changed: what TD/terrain.cpp draws.

import { TerrainClass } from '../../engine/all.ts'
import { CC_Draw_Shape, FadingLight, SHAPE_GHOST, SHAPE_WIN_REL, UnitShadow } from './shared.ts'

TerrainClass.prototype.Draw_It = function (this: TerrainClass, x, y, window) {
  let shapenum = 0

  /*
  **	Determine the animation stage to render the terrain object. If it is crumbling, then
  **	it will display the crumbling animation.
  */
  if (this.IsCrumbling || this.Class.IsTransformable) {
    shapenum = this.Stage.Fetch_Stage() + (this.IsCrumbling ? 1 : 0)
  } else if (this.Strength < 2) {
    shapenum++
  }

  CC_Draw_Shape(this.Class.Get_Image_Data(), shapenum, x, y, window, SHAPE_WIN_REL | SHAPE_GHOST, FadingLight, UnitShadow)
}

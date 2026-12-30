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

// Translated to TypeScript and changed: what TD/odata.cpp and TD/overlay.h draw.

import { CELL_PIXEL_H, CELL_PIXEL_W, Map, OverlayClass, OverlayTypeClass, WINDOW_MAIN } from '../../engine/all.ts'
import { CC_Draw_Shape, SHAPE_CENTER, SHAPE_GHOST, SHAPE_WIN_REL, UnitShadow } from './shared.ts'

OverlayTypeClass.prototype.Draw_It = function (this: OverlayTypeClass, x, y, data) {
  CC_Draw_Shape(
    this.Get_Image_Data(), data, Map.TacPixelX + x + (CELL_PIXEL_W >> 1), Map.TacPixelY + y + (CELL_PIXEL_H >> 1), WINDOW_MAIN,
    SHAPE_CENTER | SHAPE_WIN_REL | SHAPE_GHOST, null, UnitShadow,
  )
}

/** The cell draws its overlay. The object is gone as soon as it lies on the map. */
OverlayClass.prototype.Draw_It = function () {}

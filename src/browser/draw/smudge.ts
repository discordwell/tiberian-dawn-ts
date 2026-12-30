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

// Translated to TypeScript and changed: what TD/sdata.cpp and TD/smudge.h draw.

import { SmudgeClass, SmudgeTypeClass, WINDOW_TACTICAL } from '../../engine/all.ts'
import { CC_Draw_Shape, SHAPE_WIN_REL } from './shared.ts'

SmudgeTypeClass.prototype.Draw_It = function (this: SmudgeTypeClass, x, y, data) {
  CC_Draw_Shape(this.Get_Image_Data(), data, x, y, WINDOW_TACTICAL, SHAPE_WIN_REL)
}

/** The cell draws its smudge. The object is gone as soon as it lies on the map. */
SmudgeClass.prototype.Draw_It = function () {}

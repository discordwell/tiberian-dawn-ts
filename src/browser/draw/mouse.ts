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

// Translated to TypeScript and changed: the pointer. MouseClass of the engine (MOUSE.CPP) chooses it and moves its pictures. This draws it as the
// library's mouse driver does: ASM_Set_Mouse_Cursor and Draw_Mouse of WIN32LIB/KEYBOARD/WWMOUSE.ASM.

import { Get_Mouse_X, Get_Mouse_Y, MouseCursor } from '../../engine/all.ts'
import { Uncompress_Shape, type ShapeType } from '../../formats/shp.ts'
import type { GraphicViewPortClass } from './shared.ts'

/** The pointer that was drawn last, as it is in the file and unpacked. */
let Packed: Uint8Array | null = null
let Shape: ShapeType | null = null

/**
 * Puts the pointer on a page, cut to it, with the point that clicks at x and y. The original does so behind each drawing and whenever the mouse has moved, and
 * takes it off again. Here it belongs on a copy of what SeenBuff shows.
 */
export function Draw_Mouse(page: GraphicViewPortClass, x = Get_Mouse_X(), y = Get_Mouse_Y()): void {
  if (MouseCursor.Shape !== Packed) {
    Packed = MouseCursor.Shape
    Shape = Packed && Uncompress_Shape(Packed)
  }
  if (Shape === null) return
  for (let at = 0; at < Shape.Pixels.length; at++) {
    const pixel = Shape.Pixels[at]!
    if (pixel) page.Put_Pixel(x - MouseCursor.HotX + (at % Shape.Width), y - MouseCursor.HotY + Math.trunc(at / Shape.Width), pixel)
  }
}

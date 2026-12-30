/*
**	Command & Conquer Red Alert(tm)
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

// Translated to TypeScript and changed: the palette of DRAWBUFF_SDL.CPP.

/*
**	A palette (.PAL, and what lies in pictures and animations) is 256 colors of red, green and blue, one byte
**	each, from 0 to 63.
*/
export const COLOR_COUNT = 256

/**
 * The palette for the screen: 256 times red, green, blue and an alpha of 255, as
 * GraphicBufferClass::Update_Palette spreads 6 bits to 8. Upper bits that the C++'s signed shift leaves in
 * a PCX palette do not count.
 */
export function Palette_To_RGBA(palette: Uint8Array): Uint8ClampedArray {
  const rgba = new Uint8ClampedArray(COLOR_COUNT * 4).fill(255)
  for (let index = 0; index < COLOR_COUNT; index++) {
    for (let gun = 0; gun < 3; gun++) {
      const value = palette[index * 3 + gun]! & 0x3f
      rgba[index * 4 + gun] = (value << 2) | (value >> 4)
    }
  }
  return rgba
}

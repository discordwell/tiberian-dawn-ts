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

// Translated to TypeScript and changed: the icons of the terrain, from WIN32LIB/DRAWBUFF/STAMP.ASM.

import type { GraphicViewPortClass } from './screen.ts'

/**
 * Draws one icon of an icon set (a template file, or TRANS.ICN), cut to a window that is given by its corner and
 * its size. The remap table comes first: a color that it turns into 0 is not drawn. The header is 32 bytes long here.
 * Red Alert's has 40, with the size of the map and a table more.
 */
export function Buffer_Draw_Stamp_Clip(
  vp: GraphicViewPortClass, icondata: Uint8Array, icon: number, x: number, y: number, remap: Uint8Array | null,
  min_x: number, min_y: number, width: number, height: number,
): void {
  const Word = (at: number) => icondata[at] | (icondata[at + 1] << 8)
  const Long = (at: number) => Word(at) | (Word(at + 2) << 16)
  const IconWidth = Word(0)
  const IconHeight = Word(2)
  const IconCount = Word(4)
  const Icons = Long(12)
  const TransFlag = Long(24)
  const MapPtr = Long(28)

  icon = (icon & ~0xff) | icondata[MapPtr + icon]
  if (icon < 0 || icon >= IconCount) return

  const left = Math.max(x, 0)
  const top = Math.max(y, 0)
  const right = Math.min(x + IconWidth, width)
  const bottom = Math.min(y + IconHeight, height)
  if (left >= right || top >= bottom) return

  const page = vp.Buffer
  const bpr = vp.Width + vp.XAdd
  const opaque = !remap && icondata[TransFlag + icon] === 0
  for (let row = top; row < bottom; row++) {
    let from = Icons + (icon * IconHeight + row - y) * IconWidth + left - x
    let to = vp.Offset + (min_y + row) * bpr + min_x + left
    const end = to + right - left
    if (opaque) {
      page.set(icondata.subarray(from, from + right - left), to)
      continue
    }
    for (; to < end; from++, to++) {
      const pixel = remap ? remap[icondata[from]] : icondata[from]
      if (pixel) page[to] = pixel
    }
  }
}

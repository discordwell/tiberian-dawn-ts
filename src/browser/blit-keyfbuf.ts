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

// Translated to TypeScript and changed: one frame of a shape onto a page, from KEYFBUFF.ASM.
//
// The original draws in two ways. The new one notes for each line of a frame, at the first drawing, whether anything is in it
// and whether any color in it is translucent, and later trusts the notes. The old one looks at each pixel. It is
// used when the frame is cut off, or is drawn with other effects than the first time. Both give the same picture, except when a
// frame is drawn with a second translucency table: a line without a color that the first one had is drawn plain.

import type { GraphicViewPortClass } from './screen.ts'

export const SHAPE_NORMAL = 0x0000
/** Says nothing here: positions always count from the window. */
export const SHAPE_WIN_REL = 0x0010
/** The position is that of the middle of the frame. */
export const SHAPE_CENTER = 0x0020
/** Color 0 is not drawn. */
export const SHAPE_TRANS = 0x0040
/** Every color goes through a fading table: house colors, light and shade. */
export const SHAPE_FADING = 0x0100
/** The page behind, shifted: a cloaked unit. */
export const SHAPE_PREDATOR = 0x0200
/** Some colors are translucent: shadows, smoke. */
export const SHAPE_GHOST = 0x1000

const SHAPE_EFFECTS = SHAPE_TRANS | SHAPE_FADING | SHAPE_PREDATOR | SHAPE_GHOST

const BFPredTable = [1, 3, 2, 5, 2, 3, 4, 1]
/** For a negative offset: from the pixel below, to the left. */
const BFPredNegTable = [-1, -3, -2, -5, -2, -4, -3, -1]

const BLIT_GHOST = 2
const BLIT_SKIP = 16

export const Shapes = {
  /** The original turned this off on machines with 16 MB or less, and on the score screen. */
  UseBigShapeBuffer: true,
}

interface ShapeHeaderType {
  draw_flags: number
  lines: Uint8Array
}

/** The notes on each frame. The same array of pixels must always be the same frame. */
const Headers = new WeakMap<Uint8Array, ShapeHeaderType>()

function Setup_Shape_Header(width: number, height: number, src: Uint8Array, draw_flags: number, IsTranslucent: Uint8Array | null): ShapeHeaderType {
  const lines = new Uint8Array(height)
  for (let line = 0, at = 0; line < height; line++) {
    let flags = draw_flags & SHAPE_TRANS ? BLIT_SKIP : 0
    for (let end = at + width; at < end; at++) {
      const pixel = src[at]
      if (pixel === 0 && draw_flags & SHAPE_TRANS) continue
      flags &= ~BLIT_SKIP
      if (draw_flags & SHAPE_GHOST && IsTranslucent![pixel] !== 0xff) flags |= BLIT_GHOST
    }
    lines[line] = flags
  }
  return { draw_flags, lines }
}

/**
 * Draws a frame of w by h pixels, cut to the view port.
 *
 * @param ghost For SHAPE_GHOST: for each color 0xff or the number of its table, then those tables: [256 + number * 256 + color behind].
 * @param fading For SHAPE_FADING: the table that each color goes through fadingnum times.
 * @param predoffset For SHAPE_PREDATOR: where in the row of shifts to begin. The game's frame counter makes it shimmer. A negative one takes the
 * other row, whose colors come from the line below.
 */
export function Buffer_Frame_To_Page(
  x: number, y: number, w: number, h: number, src: Uint8Array, dest: GraphicViewPortClass, flags: number,
  ghost: Uint8Array | null = null, fading: Uint8Array | null = null, fadingnum = 1, predoffset = 0,
): void {
  if (flags & SHAPE_CENTER) {
    x -= w >> 1
    y -= h >> 1
  }

  let lines: Uint8Array | null = null
  if (Shapes.UseBigShapeBuffer) {
    let header = Headers.get(src)
    if (!header) Headers.set(src, (header = Setup_Shape_Header(w, h, src, flags & SHAPE_EFFECTS, ghost)))
    if (header.draw_flags === (flags & SHAPE_EFFECTS)) lines = header.lines
  }

  const left = Math.max(x, 0)
  const top = Math.max(y, 0)
  const right = Math.min(x + w, dest.Width)
  const bottom = Math.min(y + h, dest.Height)
  const width = right - left
  if (width <= 0 || bottom <= top) return
  if (width < w || bottom - top < h) lines = null

  const page = dest.Buffer
  const bpr = dest.Width + dest.XAdd
  const trans = (flags & SHAPE_TRANS) !== 0
  const predator = (flags & SHAPE_PREDATOR) !== 0
  if (!(flags & SHAPE_FADING)) fadingnum = 0
  const shifts = predoffset < 0 ? BFPredNegTable.map((shift) => shift + bpr) : BFPredTable
  let pred = Math.abs(predoffset) & 7

  for (let row = top; row < bottom; row++) {
    const line = lines ? lines[row - y] : BLIT_GHOST
    if (line & BLIT_SKIP) continue
    const translucent = flags & SHAPE_GHOST && line & BLIT_GHOST ? ghost : null
    let from = (row - y) * w + left - x
    let to = dest.Offset + row * bpr + left
    for (const end = to + width; to < end; from++, to++) {
      let pixel = src[from]
      if (pixel === 0 && trans) continue
      if (predator) {
        pixel = page[to + shifts[pred]]
        pred = (pred + 1) & 7
      }
      if (translucent) {
        const table = translucent[pixel]
        if (table !== 0xff) pixel = translucent[256 + (table << 8) + page[to]]
      }
      for (let count = fadingnum; count > 0; count--) pixel = fading![pixel]
      page[to] = pixel
    }
  }
}

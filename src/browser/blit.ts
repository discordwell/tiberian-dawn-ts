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

// Translated to TypeScript and changed: copies from page to page, from WIN32LIB/DRAWBUFF/BITBLIT.ASM and SCALE.ASM,
// and the doubling of 320 by 200 pictures, from TD/interpal.cpp and WINASM.ASM.

import { Copy } from './drawbuff.ts'
import type { GraphicViewPortClass } from './screen.ts'

/** Copies a rectangle. With trans, color 0 is left out. Both view ports may lie on one page and overlap. */
export function Linear_Blit_To_Linear(
  src: GraphicViewPortClass, dest: GraphicViewPortClass, x: number, y: number, dest_x: number, dest_y: number,
  pixel_width: number, pixel_height: number, trans: boolean,
): void {
  // Cut to the source. What is cut off at the left or the top moves the picture there: dest_x and dest_y stay.
  let x1 = Math.min(x + pixel_width, src.Width)
  let y1 = Math.min(y + pixel_height, src.Height)
  x = Math.max(x, 0)
  y = Math.max(y, 0)

  // Cut to the destination.
  x1 = Math.min(x1, x + dest.Width - dest_x)
  y1 = Math.min(y1, y + dest.Height - dest_y)
  if (dest_x < 0) {
    x -= dest_x
    dest_x = 0
  }
  if (dest_y < 0) {
    y -= dest_y
    dest_y = 0
  }
  const width = x1 - x
  const height = y1 - y
  if (width <= 0 || height <= 0) return

  let fromstep = src.Width + src.XAdd
  let tostep = dest.Width + dest.XAdd
  let from = src.Offset + y * fromstep + x
  let to = dest.Offset + dest_y * tostep + dest_x
  const backward = src.Buffer === dest.Buffer && from < to
  if (backward) {
    from += (height - 1) * fromstep
    to += (height - 1) * tostep
    fromstep = -fromstep
    tostep = -tostep
  }

  if (!trans) {
    Copy(src.Buffer, from, fromstep, dest.Buffer, to, tostep, width, height)
    return
  }
  const step = backward ? -1 : 1
  for (let row = 0; row < height; row++, from += fromstep, to += tostep) {
    let column = backward ? width - 1 : 0
    for (let count = width; count > 0; count--, column += step) {
      const pixel = src.Buffer[from + column]
      if (pixel) dest.Buffer[to + column] = pixel
    }
  }
}

/** Copies a rectangle to one of another size. With trans, color 0 of the source is left out. */
export function Linear_Scale_To_Linear(
  src: GraphicViewPortClass, dest: GraphicViewPortClass, src_x: number, src_y: number, dst_x: number, dst_y: number,
  src_width: number, src_height: number, dst_width: number, dst_height: number, trans: boolean, remap: Uint8Array | null,
): void {
  if (dst_width === 0 || dst_height === 0 || src_width === 0 || src_height === 0) return
  let src_x0 = src_x, src_y0 = src_y
  let dst_x0 = dst_x, dst_y0 = dst_y
  let dst_x1 = dst_x + dst_width, dst_y1 = dst_y + dst_height

  const Outside = (from: number, to: number, limit: number) => (from < 0 && to < 0) || (from > limit && to > limit)
  if (Outside(src_x, src_x + src_width, src.Width) || Outside(src_y, src_y + src_height, src.Height)) return
  if (src_x < 0) {
    src_x0 = 0
    dst_x0 = dst_x + Math.trunc((-src_x * dst_width) / src_width)
  }
  if (src_y < 0) {
    src_y0 = 0
    dst_y0 = dst_y + Math.trunc((-src_y * dst_height) / src_height)
  }
  if (src_x + src_width > src.Width) dst_x1 = dst_x + Math.trunc(((src.Width - src_x) * dst_width) / src_width)
  if (src_y + src_height > src.Height) dst_y1 = dst_y + Math.trunc(((src.Height - src_y) * dst_height) / src_height)

  if (Outside(dst_x0, dst_x1, dest.Width) || Outside(dst_y0, dst_y1, dest.Height)) return
  if (dst_x0 < 0) {
    dst_x0 = 0
    src_x0 = src_x + Math.trunc((-dst_x * src_width) / dst_width)
  }
  if (dst_y0 < 0) {
    dst_y0 = 0
    src_y0 = src_y + Math.trunc((-dst_y * src_height) / dst_height)
  }
  const width = Math.min(dst_x1, dest.Width) - dst_x0
  const height = Math.min(dst_y1, dest.Height) - dst_y0
  if (width <= 0) return

  // Across in steps of 1/65536 pixel, down with a remainder that is carried from line to line.
  const src_win_width = src.Width + src.XAdd
  const dst_win_width = dest.Width + dest.XAdd
  const dx = Math.trunc((src_width << 16) / dst_width)
  const dy_intr = Math.trunc(src_height / dst_height) * src_win_width
  const dy_frac = src_height % dst_height
  let dy_acc = -dst_height
  let from = src.Offset + src_y0 * src_win_width + src_x0
  let line = dest.Offset + dst_y0 * dst_win_width + dst_x0
  const source = src.Buffer
  const page = dest.Buffer
  for (let row = 0; row < height; row++, line += dst_win_width) {
    for (let to = line, x = 0; to < line + width; to++, x += dx) {
      const pixel = source[from + (x >> 16)]
      if (pixel || !trans) page[to] = remap ? remap[pixel] : pixel
    }
    from += dy_intr
    dy_acc += dy_frac
    if (dy_acc > 0) {
      from += src_win_width
      dy_acc -= dst_height
    }
  }
}

const SIZE_OF_PALETTE = 256

/** For two colors, the one in the palette that lies halfway: [second * 256 + first]. The game also has some of these tables as files. */
export function Create_Palette_Interpolation_Table(InterpolationPalette: Uint8Array): Uint8Array {
  const table = new Uint8Array(SIZE_OF_PALETTE * SIZE_OF_PALETTE)
  const palette = InterpolationPalette
  for (let i = 0; i < SIZE_OF_PALETTE; i++) {
    for (let j = 0; j <= i; j++) {
      const dest_r = (palette[i * 3] + palette[j * 3]) >> 1
      const dest_g = (palette[i * 3 + 1] + palette[j * 3 + 1]) >> 1
      const dest_b = (palette[i * 3 + 2] + palette[j * 3 + 2]) >> 1
      let index_of_closest_color = 0
      let closest_distance = 500000
      for (let p = 0; p < SIZE_OF_PALETTE; p++) {
        const diff_r = palette[p * 3] - dest_r
        const diff_g = palette[p * 3 + 1] - dest_g
        const diff_b = palette[p * 3 + 2] - dest_b
        const distance = diff_r * diff_r + diff_g * diff_g + diff_b * diff_b
        if (distance < closest_distance) {
          closest_distance = distance
          index_of_closest_color = p
        }
      }
      table[i * SIZE_OF_PALETTE + j] = table[j * SIZE_OF_PALETTE + i] = index_of_closest_color
    }
  }
  return table
}

/** The tables of a .VQP file, one for each palette of its film. It holds them up to the diagonal, since both colors count the same. */
export function Load_Interpolated_Palettes(data: Uint8Array): Uint8Array[] {
  const count = new DataView(data.buffer, data.byteOffset).getInt32(0, true)
  return Array.from({ length: count }, (_, index) => {
    const table = new Uint8Array(SIZE_OF_PALETTE * SIZE_OF_PALETTE)
    let from = 4 + index * ((SIZE_OF_PALETTE * (SIZE_OF_PALETTE + 1)) / 2)
    for (let y = 0; y < SIZE_OF_PALETTE; y++) {
      for (let x = 0; x <= y; x++, from++) table[y * SIZE_OF_PALETTE + x] = table[x * SIZE_OF_PALETTE + y] = data[from]
    }
    return table
  })
}

/**
 * Doubles a picture. Between two pixels of a line comes the color halfway between them, and the last pixel of
 * each line is black. The lines between are left alone, so films and maps have dark lines here.
 */
export function Interpolate_2X_Scale(source: GraphicViewPortClass, dest: GraphicViewPortClass, table: Uint8Array): void {
  const src = source.Buffer
  const page = dest.Buffer
  const width = source.Width * 2
  let from = source.Offset
  let line = dest.Offset
  for (let row = 0; row < source.Height; row++, line += (dest.Width + dest.XAdd) * 2) {
    for (let to = line; to < line + width; to += 2, from++) {
      page[to] = src[from]
      page[to + 1] = table[src[from] | (src[from + 1] << 8)]
    }
    page[line + width - 1] = 0
  }
}

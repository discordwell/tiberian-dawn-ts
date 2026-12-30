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

// Translated to TypeScript and changed: pixels, lines, fills and copies, from the assembly in WIN32LIB/DRAWBUFF
// (PUTPIX, GETPIX, CLEAR, DRAWLINE, FILLRECT, REMAP, TOBUFF, TOPAGE), WIN32LIB/MISC/CLIPRECT.ASM and SUPPORT.ASM.

import type { GraphicViewPortClass } from './screen.ts'

export function Buffer_Put_Pixel(vp: GraphicViewPortClass, x: number, y: number, color: number): void {
  if (x < 0 || x >= vp.Width || y < 0 || y >= vp.Height) return
  vp.Buffer[vp.Offset + y * (vp.Width + vp.XAdd) + x] = color
}

/** Outside of the view port it is no color that comes back but the x or the y that lies outside. */
export function Buffer_Get_Pixel(vp: GraphicViewPortClass, x: number, y: number): number {
  if (x < 0 || x >= vp.Width) return x
  if (y < 0 || y >= vp.Height) return y
  return vp.Buffer[vp.Offset + y * (vp.Width + vp.XAdd) + x]
}

export function Buffer_Clear(vp: GraphicViewPortClass, color: number): void {
  Fill(vp, 0, 0, vp.Width, vp.Height, color)
}

function Fill(vp: GraphicViewPortClass, x: number, y: number, width: number, height: number, color: number): void {
  const bpr = vp.Width + vp.XAdd
  for (let to = vp.Offset + y * bpr + x; height > 0; height--, to += bpr) vp.Buffer.fill(color, to, to + width)
}

/** A square of size by size pixels, from SUPPORT.ASM. Only its first pixel has to lie in the view port, and nothing is cut off. */
export function Fat_Put_Pixel(x: number, y: number, color: number, size: number, vp: GraphicViewPortClass): void {
  if (x < 0 || x >= vp.Width || y < 0 || y >= vp.Height) return
  Fill(vp, x, y, size, size, color)
}

/** Both corners belong to the rectangle. They come as 16-bit numbers. */
export function Buffer_Fill_Rect(vp: GraphicViewPortClass, x1: number, y1: number, x2: number, y2: number, color: number): void {
  x1 = (x1 << 16) >> 16
  y1 = (y1 << 16) >> 16
  x2 = (x2 << 16) >> 16
  y2 = (y2 << 16) >> 16
  const left = Math.max(Math.min(x1, x2), 0)
  const top = Math.max(Math.min(y1, y2), 0)
  const right = Math.min(Math.max(x1, x2) + 1, vp.Width)
  const bottom = Math.min(Math.max(y1, y2) + 1, vp.Height)
  if (right > left) Fill(vp, left, top, right - left, bottom - top, color)
}

/** Both ends belong to the line. */
export function Buffer_Draw_Line(vp: GraphicViewPortClass, x1: number, y1: number, x2: number, y2: number, color: number): void {
  const right = vp.Width - 1
  const bottom = vp.Height - 1

  // On which sides an end lies outside: 1 above, 2 below, 4 left, 8 right.
  const Set_Bits = (x: number, y: number) => (y < 0 ? 1 : 0) | (y > bottom ? 2 : 0) | (x < 0 ? 4 : 0) | (x > right ? 8 : 0)

  // Moves the first end onto one edge. Beyond a corner the original takes one of the two edges first.
  const Clip = (bits: number) => {
    if (bits === 1 || bits === 9) {
      x1 += Math.trunc((-y1 * (x2 - x1)) / (y2 - y1))
      y1 = 0
    } else if (bits === 2 || bits === 6) {
      x1 += Math.trunc(((y1 - bottom) * (x2 - x1)) / (y1 - y2))
      y1 = bottom
    } else if (bits & 4) {
      y1 += Math.trunc((-x1 * (y2 - y1)) / (x2 - x1))
      x1 = 0
    } else if (bits) {
      y1 += Math.trunc(((x1 - right) * (y2 - y1)) / (x1 - x2))
      x1 = right
    }
  }

  // The ends change places as they do in the original: how the numbers are rounded depends on it.
  for (;;) {
    const bits1 = Set_Bits(x1, y1)
    const bits2 = Set_Bits(x2, y2)
    if ((bits1 | bits2) === 0) break
    if (bits1 & bits2) return
    if (bits2) {
      [x1, y1, x2, y2] = [x2, y2, x1, y1]
      Clip(bits2)
    } else {
      Clip(bits1)
    }
  }

  const bpr = vp.Width + vp.XAdd
  const page = vp.Buffer
  if (y1 === y2) {
    const to = vp.Offset + y1 * bpr
    page.fill(color, to + Math.min(x1, x2), to + Math.max(x1, x2) + 1)
    return
  }

  // Always drawn downward.
  if (y2 < y1) [x1, y1, x2, y2] = [x2, y2, x1, y1]
  const down = y2 - y1
  const across = Math.abs(x2 - x1)
  const step = x2 < x1 ? -1 : 1
  const [greater, lesser, always, sometimes] = across >= down ? [across, down, step, bpr] : [down, across, bpr, step]
  let accum = greater >> 1
  let at = vp.Offset + y1 * bpr + x1
  for (let count = greater; ; count--) {
    page[at] = color
    if (count === 0) break
    at += always
    accum -= lesser
    if (accum < 0) {
      accum += greater
      at += sometimes
    }
  }
}

export function Buffer_Remap(vp: GraphicViewPortClass, x: number, y: number, width: number, height: number, remap: Uint8Array | null): void {
  if (!remap) return
  const right = Math.min(x + width, vp.Width)
  const bottom = Math.min(y + height, vp.Height)
  x = Math.max(x, 0)
  const bpr = vp.Width + vp.XAdd
  const page = vp.Buffer
  for (y = Math.max(y, 0); y < bottom; y++) {
    const line = vp.Offset + y * bpr
    for (let at = line + x; at < line + right; at++) page[at] = remap[page[at]]
  }
}

/** Copies a part of the page to buff, whose lines are pixel_width long. Copies nothing if buff is too small. */
export function Buffer_To_Buffer(vp: GraphicViewPortClass, x: number, y: number, pixel_width: number, pixel_height: number, buff: Uint8Array, size: number): void {
  const left = Math.max(x, 0)
  const top = Math.max(y, 0)
  const width = Math.min(x + pixel_width, vp.Width) - left
  const height = Math.min(y + pixel_height, vp.Height) - top
  if (width <= 0 || height <= 0 || pixel_width * height > size) return
  Copy(vp.Buffer, vp.Offset + top * (vp.Width + vp.XAdd) + left, vp.Width + vp.XAdd, buff, (top - y) * pixel_width + left - x, pixel_width, width, height)
}

/** Copies buff, whose lines are pixel_width long, to a place on the page. */
export function Buffer_To_Page(x: number, y: number, pixel_width: number, pixel_height: number, buff: Uint8Array, vp: GraphicViewPortClass): void {
  const left = Math.max(x, 0)
  const top = Math.max(y, 0)
  const width = Math.min(x + pixel_width, vp.Width) - left
  const height = Math.min(y + pixel_height, vp.Height) - top
  if (width <= 0 || height <= 0) return
  Copy(buff, (top - y) * pixel_width + left - x, pixel_width, vp.Buffer, vp.Offset + top * (vp.Width + vp.XAdd) + left, vp.Width + vp.XAdd, width, height)
}

/** Lines from one buffer to another, first line first. The steps may be negative. */
export function Copy(source: Uint8Array, from: number, fromstep: number, dest: Uint8Array, to: number, tostep: number, width: number, height: number): void {
  for (; height > 0; height--, from += fromstep, to += tostep) dest.set(source.subarray(from, from + width), to)
}

export interface RectType {
  x: number
  y: number
  w: number
  h: number
}

/** Cuts a rectangle to a window at 0, 0. Returns 0 if it lies inside, 1 if it was cut, -1 if nothing of it is inside. */
export function Clip_Rect(rect: RectType, width: number, height: number): number {
  const x1 = rect.x + rect.w
  const y1 = rect.y + rect.h
  if ((rect.x < 0 && x1 < 0) || (rect.x > width && x1 > width) || (rect.y < 0 && y1 < 0) || (rect.y > height && y1 > height)) return -1
  if (rect.x >= 0 && rect.x <= width && x1 >= 0 && x1 <= width && rect.y >= 0 && rect.y <= height && y1 >= 0 && y1 <= height) return 0
  if (rect.x < 0) {
    rect.w += rect.x
    rect.x = 0
  }
  if (rect.y < 0) {
    rect.h += rect.y
    rect.y = 0
  }
  if (x1 > width) {
    rect.w = width - rect.x
    if (rect.w <= 0) return -1
  }
  if (y1 > height) {
    rect.h = height - rect.y
    if (rect.h <= 0) return -1
  }
  return 1
}

/**
 * Moves a rectangle into a window at 0, 0. Returns 1 if it had to, and also if the rectangle only touches the
 * left or the upper edge.
 */
export function Confine_Rect(rect: RectType, width: number, height: number): number {
  let moved = 0
  const Confine = (at: number, size: number, limit: number) => {
    if (at > 0 && at + size <= limit) return at
    moved = 1
    return at <= 0 ? 0 : limit - size
  }
  rect.x = Confine(rect.x, rect.w, width)
  rect.y = Confine(rect.y, rect.h, height)
  return moved
}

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

// Translated to TypeScript and changed: view ports and pages, from WIN32LIB/DRAWBUFF/GBUFFER.CPP and .H, and CC_Draw_Shape from
// TD/conquer.cpp. A page is bytes in memory, so there is nothing to lock and no pitch. Nothing here needs a browser.

import { WINDOW_MAIN } from '../engine/all.ts'
import { Linear_Blit_To_Linear, Linear_Scale_To_Linear } from './blit.ts'
import { Buffer_Frame_To_Page, SHAPE_FADING, SHAPE_GHOST, SHAPE_PREDATOR, SHAPE_TRANS } from './blit-keyfbuf.ts'
import { Buffer_Clear, Buffer_Draw_Line, Buffer_Fill_Rect, Buffer_Get_Pixel, Buffer_Put_Pixel, Buffer_Remap, Buffer_To_Buffer } from './drawbuff.ts'
import { Buffer_Print } from './drawbuff-font.ts'
import { Buffer_Draw_Stamp_Clip } from './drawbuff-stamp.ts'
import { SpecialGhost } from './remap.ts'

/** A rectangle of a page. All drawing goes through one, and is cut to it. */
export class GraphicViewPortClass {
  /** The bytes of the whole page. */
  Buffer!: Uint8Array
  /** Where in Buffer the upper left corner lies. */
  Offset = 0
  Width = 0
  Height = 0
  /** From the end of a line to the start of the next. */
  XAdd = 0
  XPos = 0
  YPos = 0
  GraphicBuff!: GraphicBufferClass

  constructor(graphic_buff?: GraphicBufferClass, x = 0, y = 0, w = 0, h = 0) {
    if (graphic_buff) this.Attach(graphic_buff, x, y, w, h)
  }

  Get_Offset(): number {
    return this.Offset
  }

  Get_Height(): number {
    return this.Height
  }

  Get_Width(): number {
    return this.Width
  }

  Get_XAdd(): number {
    return this.XAdd
  }

  Get_XPos(): number {
    return this.XPos
  }

  Get_YPos(): number {
    return this.YPos
  }

  Get_Graphic_Buffer(): GraphicBufferClass {
    return this.GraphicBuff
  }

  /** Puts the view port on a page, cut to it. A page is a view port on itself, and stays that. */
  Attach(gbuffer: GraphicBufferClass, x: number, y: number, w: number, h: number): void {
    if ((this as GraphicViewPortClass) === this.GraphicBuff) return
    x = Math.min(Math.max(x, 0), gbuffer.Width - 1)
    y = Math.min(Math.max(y, 0), gbuffer.Height - 1)
    w = Math.min(w, gbuffer.Width - x)
    h = Math.min(h, gbuffer.Height - y)
    this.Buffer = gbuffer.Buffer
    this.Offset = gbuffer.Offset + gbuffer.Width * y + x
    this.XPos = x
    this.YPos = y
    this.XAdd = gbuffer.Width - w
    this.Width = w
    this.Height = h
    this.GraphicBuff = gbuffer
  }

  Change(x: number, y: number, w: number, h: number): boolean {
    if ((this as GraphicViewPortClass) === this.GraphicBuff) return false
    this.Attach(this.GraphicBuff, x, y, w, h)
    return true
  }

  Put_Pixel(x: number, y: number, color: number): void {
    Buffer_Put_Pixel(this, x, y, color)
  }

  Get_Pixel(x: number, y: number): number {
    return Buffer_Get_Pixel(this, x, y)
  }

  Clear(color = 0): void {
    Buffer_Clear(this, color)
  }

  To_Buffer(x: number, y: number, w: number, h: number, buff: Uint8Array, size = buff.length): void {
    Buffer_To_Buffer(this, x, y, w, h, buff, size)
  }

  Blit(dest: GraphicViewPortClass, x_pixel = 0, y_pixel = 0, dx_pixel = 0, dy_pixel = 0, pixel_width = this.Width, pixel_height = this.Height, trans = false): void {
    Linear_Blit_To_Linear(this, dest, x_pixel, y_pixel, dx_pixel, dy_pixel, pixel_width, pixel_height, trans)
  }

  Scale(
    dest: GraphicViewPortClass, src_x = 0, src_y = 0, dst_x = 0, dst_y = 0, src_w = this.Width, src_h = this.Height,
    dst_w = dest.Width, dst_h = dest.Height, trans = false, remap: Uint8Array | null = null,
  ): void {
    Linear_Scale_To_Linear(this, dest, src_x, src_y, dst_x, dst_y, src_w, src_h, dst_w, dst_h, trans, remap)
  }

  Print(string: string, x_pixel: number, y_pixel: number, fcolor: number, bcolor: number): number {
    return Buffer_Print(this, string, x_pixel, y_pixel, fcolor, bcolor)
  }

  Draw_Line(sx: number, sy: number, dx: number, dy: number, color: number): void {
    Buffer_Draw_Line(this, sx, sy, dx, dy, color)
  }

  Draw_Rect(sx: number, sy: number, dx: number, dy: number, color: number): void {
    this.Draw_Line(sx, sy, dx, sy, color)
    this.Draw_Line(sx, dy, dx, dy, color)
    this.Draw_Line(sx, sy, sx, dy, color)
    this.Draw_Line(dx, sy, dx, dy, color)
  }

  Fill_Rect(sx: number, sy: number, dx: number, dy: number, color: number): void {
    Buffer_Fill_Rect(this, sx, sy, dx, dy, color)
  }

  Remap(sx: number, sy: number, width: number, height: number, remap: Uint8Array | null): void {
    Buffer_Remap(this, sx, sy, width, height, remap)
  }

  Draw_Stamp(icondata: Uint8Array, icon: number, x_pixel: number, y_pixel: number, remap: Uint8Array | null, clip_window: number): void {
    const [x, y, w, h] = WindowList[clip_window]
    Buffer_Draw_Stamp_Clip(this, icondata, icon, x_pixel, y_pixel, remap, x * 8, y, w * 8, h)
  }
}

/** A page. */
export class GraphicBufferClass extends GraphicViewPortClass {
  constructor(w: number, h: number, buffer = new Uint8Array(w * h)) {
    super()
    this.Buffer = buffer
    this.Width = w
    this.Height = h
    this.GraphicBuff = this
  }

  Get_Buffer(): Uint8Array {
    return this.Buffer
  }

  Get_Size(): number {
    return this.Buffer.length
  }
}

/** What the drawing keeps beside the pages. */
export const Draw = {
  /** The engine's Frame, for the shimmer of cloaked units. */
  Frame: 0,
  /** Whether a mission is played. Boxes have another texture in the menus. */
  InMainLoop: true,
}

/** Where most of the game draws to. Set_Logic_Page has to be called before the first drawing. */
export let LogicPage!: GraphicViewPortClass

/** Returns the page before. */
export function Set_Logic_Page(page: GraphicViewPortClass): GraphicViewPortClass {
  const old = LogicPage
  LogicPage = page
  return old
}

// The places in a window. x and width count in steps of 8 pixels, y and height in pixels.
export const WINDOWX = 0
export const WINDOWY = 1
export const WINDOWWIDTH = 2
export const WINDOWHEIGHT = 3

/** The windows WINDOW_MAIN to WINDOW_CUSTOM, from TD/globals.cpp. The first has the size that TD/startup.cpp gives it. */
export const WindowList: [x: number, y: number, w: number, h: number][] = [
  [0, 0, 80, 400],
  [1, 75, 38, 100],
  [0, 0, 40, 200],
  [12, 157, 16, 42],
  [0, 0, 0, 0],
  [5, 30, 30, 140],
  [0, 0, 0, 0],
]

/** Takes all four in pixels. */
export function Set_Window(window: number, x: number, y: number, w: number, h: number): void {
  WindowList[window] = [x >> 3, y, w >> 3, h]
}

/** The frames of a shape file, unpacked. Build_Frame gives the same array for the same frame every time. */
export interface ShapeFileType {
  readonly Width: number
  readonly Height: number
  Build_Frame(shapenum: number): Uint8Array | null
}

/** Draws a frame onto the logic page. All the game's shapes come through here. */
export function CC_Draw_Shape(
  shapefile: ShapeFileType | null, shapenum: number, x: number, y: number, window = WINDOW_MAIN, flags = 0,
  fadingdata: Uint8Array | null = null, ghostdata: Uint8Array | null = null,
): void {
  if (!shapefile || shapenum === -1) return
  const buffer = shapefile.Build_Frame(shapenum)
  if (!buffer) return
  const [wx, wy, ww, wh] = WindowList[window]
  const draw_window = new GraphicViewPortClass(LogicPage.GraphicBuff, wx << (3 + LogicPage.XPos), wy + LogicPage.YPos, ww << 3, wh)

  // The shadows of aircraft and bullets.
  if ((flags & (SHAPE_FADING | SHAPE_PREDATOR)) === (SHAPE_FADING | SHAPE_PREDATOR)) {
    flags = (flags & ~(SHAPE_FADING | SHAPE_PREDATOR)) | SHAPE_GHOST
    ghostdata = SpecialGhost
  }

  // In the right half of the window what lies behind a cloaked unit is shifted another way.
  const predoffset = x > ww << 2 ? -Draw.Frame : Draw.Frame
  Buffer_Frame_To_Page(x, y, shapefile.Width, shapefile.Height, buffer, draw_window, flags | SHAPE_TRANS, ghostdata, fadingdata, 1, predoffset)
}

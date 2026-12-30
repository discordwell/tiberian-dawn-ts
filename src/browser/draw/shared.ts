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

// Translated to TypeScript and changed: what several files here draw with, under its C++ names. The pages, fonts and palettes of GLOBALS.CPP, the
// text and boxes of DIALOG.CPP, the loading of the fonts from INIT.CPP, and CC_Draw_Shape and CC_Texture_Fill of CONQUER.CPP.
//
// The fonts are null until Map.One_Time has run, which Init_Game calls.

import {
  BLACK, BLUE, BOXSTYLE_GREEN_BORDER, BOXSTYLE_GREEN_BOX, CC_GREEN_BKGD, DKGREY, Frame, GScreenClass, LTBLUE, LTCYAN, LTGREY, TBLACK, TPF_3POINT, TPF_6POINT, TPF_6PT_GRAD, TPF_8POINT,
  TPF_BRIGHT_COLOR, TPF_CENTER, TPF_DROPSHADOW, TPF_FULLSHADOW, TPF_GREEN12, TPF_GREEN12_GRAD, TPF_LED, TPF_LIGHTSHADOW, TPF_MAP, TPF_MEDIUM_COLOR, TPF_NOSHADOW, TPF_RIGHT,
  TPF_USE_GRAD_PAL, TPF_VCR, TXT_NONE, WHITE, WINDOW_MAIN, Load_Alloc_Data, Text_String,
} from '../../engine/all.ts'
import { Build_Frame, Get_Build_Frame_Height, Get_Build_Frame_Width } from '../../formats/keyframe.ts'
import { MixFileClass } from '../../formats/mixfile.ts'
import { Char_Pixel_Width, Font, Set_Font, Set_Font_Palette_Range, String_Pixel_Width } from '../drawbuff-font.ts'
import { PALETTE_BYTES } from '../remap-palette.ts'
import {
  CC_Draw_Shape as Draw_Frame, Draw, GraphicBufferClass, GraphicViewPortClass, LogicPage, Set_Logic_Page, WINDOWHEIGHT, WINDOWWIDTH, WINDOWX, WINDOWY, WindowList, type ShapeFileType,
} from '../screen.ts'

export { SHAPE_CENTER, SHAPE_FADING, SHAPE_GHOST, SHAPE_NORMAL, SHAPE_PREDATOR, SHAPE_TRANS, SHAPE_WIN_REL } from '../blit-keyfbuf.ts'
export { Interpolate_2X_Scale, Create_Palette_Interpolation_Table } from '../blit.ts'
export { Clip_Rect, Confine_Rect, Fat_Put_Pixel, type RectType } from '../drawbuff.ts'
export { Char_Pixel_Width, Font, Get_Font_Palette_Ptr, Set_Font, Set_Font_Palette_Range, String_Pixel_Width } from '../drawbuff-font.ts'
export * from '../remap-palette.ts'
export * from '../remap.ts'
export {
  Draw, GraphicBufferClass, GraphicViewPortClass, LogicPage, Set_Logic_Page, Set_Window, WINDOWHEIGHT, WINDOWWIDTH, WINDOWX, WINDOWY, WindowList,
} from '../screen.ts'

export const HiddenPage = new GraphicBufferClass(640, 400)
export const VisiblePage = new GraphicBufferClass(640, 400)
/** Everything is drawn here. */
export const HidPage = new GraphicViewPortClass(HiddenPage, 0, 0, 640, 400)
/** What the player sees: a copy of HidPage, made when a drawing is complete. */
export const SeenBuff = new GraphicViewPortClass(VisiblePage, 0, 0, 640, 400)
/** For pictures of 320 by 200, which are shown twice as large. */
export const SysMemPage = new GraphicBufferClass(320, 200)
Set_Logic_Page(SeenBuff)

/** The colors of the theater, with the player's settings for brightness and the like. */
export const GamePalette = new Uint8Array(PALETTE_BYTES)
/** The colors of the theater as they are in the file. */
export const OriginalPalette = new Uint8Array(PALETTE_BYTES)
/** The colors of a picture outside the game. */
export const Palette = new Uint8Array(PALETTE_BYTES)
export const BlackPalette = new Uint8Array(PALETTE_BYTES)
export const WhitePalette = new Uint8Array(PALETTE_BYTES).fill(63)

export let Green12FontPtr: Uint8Array | null = null
export let Green12GradFontPtr: Uint8Array | null = null
export let MapFontPtr: Uint8Array | null = null
export let Font3Ptr: Uint8Array | null = null
export let Font6Ptr: Uint8Array | null = null
export let Font8Ptr: Uint8Array | null = null
export let FontLEDPtr: Uint8Array | null = null
export let VCRFontPtr: Uint8Array | null = null
export let ScoreFontPtr: Uint8Array | null = null
export let GradFont6Ptr: Uint8Array | null = null

/** A file of the game by its name, or null: MixFileClass::Retrieve. */
export const Retrieve = (name: string): Uint8Array | null => MixFileClass.Retrieve(name)

/** The large drawing of what the game also has for 320 by 200 pixels. Its name begins with an H. */
export const Hires_Retrieve = (name: string): Uint8Array | null => Retrieve(`H${name}`)

function Init_Fonts(): void {
  // Some of them lie in UPDATE.MIX, which is not cached, so Retrieve does not find them
  Green12FontPtr = Load_Alloc_Data('12GREEN.FNT')
  Green12GradFontPtr = Load_Alloc_Data('12GRNGRD.FNT')
  MapFontPtr = Load_Alloc_Data('8FAT.FNT')
  Font8Ptr = Retrieve('8POINT.FNT')
  Set_Font(Font8Ptr)
  Font3Ptr = Retrieve('3POINT.FNT')
  Font6Ptr = Load_Alloc_Data('6POINT.FNT')
  ScoreFontPtr = Load_Alloc_Data('12GRNGRD.FNT')
  FontLEDPtr = Retrieve('LED.FNT')
  VCRFontPtr = Retrieve('VCR.FNT')
  GradFont6Ptr = Load_Alloc_Data('GRAD6FNT.FNT')
}

// Init_Game does this before Map.One_Time. The classes of the map come behind this one, and may use the fonts.
const One_Time = GScreenClass.prototype.One_Time
GScreenClass.prototype.One_Time = function (this: GScreenClass): void {
  Init_Fonts()
  One_Time.call(this)
}

/** The unpacked frames of a shape file. */
class ShapeFile implements ShapeFileType {
  readonly Width: number
  readonly Height: number
  private readonly Data: Uint8Array
  private readonly Frames: (Uint8Array | null)[] = []

  constructor(data: Uint8Array) {
    this.Data = data
    this.Width = Get_Build_Frame_Width(data)
    this.Height = Get_Build_Frame_Height(data)
  }

  Build_Frame(shapenum: number): Uint8Array | null {
    const frame = this.Frames[shapenum]
    if (frame !== undefined) return frame
    return (this.Frames[shapenum] = Build_Frame(this.Data, shapenum, new Uint8Array(this.Width * this.Height)))
  }
}

/** By the MIX file and the place in it, since Retrieve gives another array each time. */
const ShapeFiles = new WeakMap<ArrayBufferLike, Map<number, ShapeFile>>()

function Shape_File(data: Uint8Array): ShapeFile {
  let files = ShapeFiles.get(data.buffer)
  if (!files) ShapeFiles.set(data.buffer, (files = new Map()))
  let file = files.get(data.byteOffset)
  if (!file) files.set(data.byteOffset, (file = new ShapeFile(data)))
  return file
}

/**
 * Draws a frame of a shape file onto the logic page, cut to a window. x and y count from the window's corner.
 *
 * @param shapefile The file as it is in the MIX file: what Get_Image_Data and Retrieve give.
 */
export function CC_Draw_Shape(
  shapefile: Uint8Array | null, shapenum: number, x: number, y: number, window = WINDOW_MAIN, flags = 0, fadingdata: Uint8Array | null = null, ghostdata: Uint8Array | null = null,
): void {
  if (!shapefile || shapenum === -1) return
  Draw.Frame = Frame
  Draw_Frame(Shape_File(shapefile), shapenum, x, y, window, flags, fadingdata, ghostdata)
}

/** Fills a rectangle of the logic page with a frame, over and over. */
export function CC_Texture_Fill(shapefile: Uint8Array | null, shapenum: number, xpos: number, ypos: number, width: number, height: number): void {
  if (!shapefile || shapenum === -1) return
  const file = Shape_File(shapefile)
  const shape = file.Build_Frame(shapenum)
  if (!shape) return
  for (let y = 0; y < height; y++) {
    const line = (y % file.Height) * file.Width
    for (let x = 0; x < width; x++) LogicPage.Put_Pixel(xpos + x, ypos + y, shape[line + (x % file.Width)]!)
  }
}

/** Filler, Shadow, Highlight and Corner colors, by BoxStyleEnum. */
const ButtonColors = [
  [LTGREY, WHITE, DKGREY, LTGREY], // Button is down.
  [LTGREY, DKGREY, WHITE, LTGREY], // Button is up w/border.
  [LTBLUE, BLUE, LTCYAN, LTBLUE], // Raised blue.
  [DKGREY, WHITE, BLACK, DKGREY], // Button is disabled down.
  [DKGREY, BLACK, WHITE, LTGREY], // Button is disabled up.
  [LTGREY, DKGREY, WHITE, LTGREY], // Button is up w/arrows.
  [CC_GREEN_BKGD, 14, 12, 13], // Button is down.
  [CC_GREEN_BKGD, 12, 14, 13], // Button is up w/border.
  [DKGREY, WHITE, BLACK, DKGREY], // Button is disabled down.
  [DKGREY, BLACK, LTGREY, DKGREY], // Button is disabled up.
  [BLACK, 14, 14, BLACK], // List box.
  [BLACK, 14, 14, BLACK], // Menu box.
] as const

export function Dialog_Box(x: number, y: number, w: number, h: number): void {
  Draw_Box(x, y, w, h, BOXSTYLE_GREEN_BORDER, true)
}

export function Draw_Box(x: number, y: number, w: number, h: number, up: number, filled: boolean): void {
  const [Filler, Shadow, Highlight, Corner] = ButtonColors[up]!

  w--
  h--

  if (filled) {
    if (Filler === CC_GREEN_BKGD) {
      CC_Texture_Fill(Retrieve('BTEXTURE.SHP'), Draw.InMainLoop ? 1 : 0, x, y, w, h)
    } else {
      LogicPage.Fill_Rect(x, y, x + w, y + h, Filler)
    }
  }

  switch (up) {
    case BOXSTYLE_GREEN_BOX:
      LogicPage.Draw_Rect(x, y, x + w, y + h, Highlight)
      break

    case BOXSTYLE_GREEN_BORDER:
      LogicPage.Draw_Rect(x + 1, y + 1, x + w - 1, y + h - 1, Highlight)
      break

    default:
      LogicPage.Draw_Line(x, y + h, x + w, y + h, Shadow)
      LogicPage.Draw_Line(x + w, y, x + w, y + h, Shadow)

      LogicPage.Draw_Line(x, y, x + w, y, Highlight)
      LogicPage.Draw_Line(x, y, x, y + h, Highlight)

      LogicPage.Put_Pixel(x, y + h, Corner)
      LogicPage.Put_Pixel(x + w, y, Corner)
      break
  }
}

/** How far the second border of a window lies inside the first, by BoxStyleEnum. */
const _border = [0, 4, 1, 1, 0, 0, 0, 4, 0, 0, 1, 0]

/** Draws a box as large as a window. */
export function Window_Box(window: number, style: number): void {
  const place = WindowList[window]!
  const x = place[WINDOWX] << 3
  const y = place[WINDOWY]
  const w = place[WINDOWWIDTH] << 3
  const h = place[WINDOWHEIGHT]

  Draw_Box(x, y, w, h, style, true)
  const border = _border[style]!
  if (border) {
    Draw_Box(x + border, y + border, w - (border << 1), h - (border << 1), style, false)
  }
}

export interface FormattedType {
  /** The text with a carriage return at the end of each line. */
  Text: string
  Lines: number
  Width: number
  Height: number
}

/** Breaks a text into lines of less than maxlinelen pixels, in the font that is set. */
export function Format_Window_String(string: string, maxlinelen: number): FormattedType {
  const text = [...string]
  let Lines = 0
  let Width = 0
  let Height = 0
  let at = 0

  // While there are more letters left divide the line up.
  while (text[at]) {
    let linelen = 0
    Height += Font.FontHeight + Font.FontYSpacing
    Lines++

    // While the current line is less then the max length...
    while (linelen < maxlinelen && text[at] !== '\r' && text[at]) {
      linelen += Char_Pixel_Width(text[at++]!.charCodeAt(0))
    }

    // if the line is to long...
    if (linelen >= maxlinelen) {
      /*
      **	Back up to an appropriate location to break.
      */
      while (text[at] !== ' ' && text[at] !== '\r' && text[at]) {
        linelen -= Char_Pixel_Width(text[at--]!.charCodeAt(0))
      }
    }

    /*
    **	Record the largest width of the worst case string.
    */
    if (linelen > Width) {
      Width = linelen
    }

    /*
    **	Force a break at the end of the line.
    */
    if (text[at]) {
      text[at++] = '\r'
    }
  }
  return { Text: text.join(''), Lines, Width, Height }
}

const _textfontpal: readonly (readonly number[])[] = [
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0, 26, 0, 0, 0, 0, 0, 0, 0, 0, 0, 27, 27, 26, 25, 24],
  [0, 135, 0, 0, 0, 0, 0, 0, 0, 0, 0, 136, 136, 135, 119, 2],
  [0, 159, 0, 0, 0, 0, 0, 0, 0, 0, 0, 142, 143, 159, 41, 167],
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0, 157, 0, 0, 0, 0, 0, 0, 0, 0, 0, 180, 180, 157, 158, 5],
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0, 179, 0, 0, 0, 0, 0, 0, 0, 0, 0, 180, 180, 179, 178, 176],
  [0, 123, 0, 0, 0, 0, 0, 0, 0, 0, 0, 122, 122, 123, 125, 127],
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0, 203, 0, 0, 0, 0, 0, 0, 0, 0, 0, 204, 204, 203, 202, 201],
  [0, 1, 4, 166, 41, 3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0, 203, 0, 0, 0, 0, 0, 0, 0, 0, 0, 204, 204, 203, 202, 201],
  [0, 203, 0, 0, 0, 0, 0, 0, 0, 0, 0, 204, 204, 203, 202, 201],
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
]
const _textpalmedium = [0, 25, 119, 41, 0, 158, 0, 178, 125, 0, 202, 0, 0, 0, 0, 0]
const _textpalbright = [0, 24, 2, 4, 0, 5, 0, 176, 127, 0, 201, 0, 0, 0, 0, 0]

/** Prints a text, or only sets the font for it when there is none. back is the color behind the letters, TBLACK for none. */
export function Simple_Text_Print(text: string | null, x: number, y: number, fore: number, back: number, flag: number): void {
  let yspace = 0 // Y spacing adjustment for font.
  let xspace = 1 // Spacing adjustment for font.
  let font: Uint8Array | null // Font to use.

  const point = flag & 0x000f // Requested font size.
  const fontpalette = new Uint8Array(16).fill(back) // Working font palette array.

  if (point === TPF_VCR) {
    fontpalette[3] = 12
    fontpalette.set([15, 200, 201, 202, 203, 204, 205], 9)
  }

  /*
  **	A gradient font always requires special fixups for the palette.
  */
  if (point === TPF_6PT_GRAD || point === TPF_GREEN12_GRAD || point === TPF_GREEN12) {
    /*
    **	If a gradient palette was requested, then fill in the font palette array
    **	according to the color index specified.
    */
    if (flag & TPF_USE_GRAD_PAL) {
      fontpalette.set(_textfontpal[fore & 0x0f]!)
    } else {
      /*
      **	Special adjustment for fonts that have gradient artwork. When there is
      **	no special gradient effect desired, then set the font color based on the
      **	forground color specified.
      */
      fontpalette.fill(fore, 4)
    }

    if (flag & TPF_MEDIUM_COLOR) {
      fore = _textpalmedium[fore & 0x0f]!
      fontpalette.fill(fore, 4)
    } else if (flag & TPF_BRIGHT_COLOR) {
      fore = _textpalbright[fore & 0x0f]!
      fontpalette.fill(fore, 4)
    } else {
      fore = fontpalette[1]!
    }
  }

  /*
  **	Change the current font if it differs from the font desired.
  */
  switch (point) {
    case TPF_GREEN12:
      font = Green12FontPtr
      break

    case TPF_GREEN12_GRAD:
      font = Green12GradFontPtr
      break

    case TPF_MAP:
      font = MapFontPtr
      xspace -= 1
      break

    case TPF_VCR:
      font = VCRFontPtr
      break

    case TPF_6PT_GRAD:
      font = GradFont6Ptr
      xspace -= 1
      break

    case TPF_3POINT:
      xspace += 1
      font = Font3Ptr
      flag &= ~(TPF_DROPSHADOW | TPF_FULLSHADOW | TPF_NOSHADOW)
      break

    case TPF_6POINT:
      font = Font6Ptr
      xspace -= 1
      break

    case TPF_8POINT:
      font = Font8Ptr
      xspace -= 2
      yspace -= 4
      break

    case TPF_LED:
      xspace -= 4
      font = FontLEDPtr
      break

    default:
      font = Font.FontPtr
      break
  }

  /*
  **	Change the current font palette according to the dropshadow flags.
  */
  switch (flag & (TPF_NOSHADOW | TPF_DROPSHADOW | TPF_FULLSHADOW | TPF_LIGHTSHADOW)) {
    /*
    **	The text is rendered plain.
    */
    case TPF_NOSHADOW:
      fontpalette[2] = back
      fontpalette[3] = back
      xspace -= 1
      yspace -= 2
      break

    /*
    **	The text is rendered with a simple
    **	drop shadow.
    */
    case TPF_DROPSHADOW:
      fontpalette[2] = BLACK
      fontpalette[3] = back
      xspace -= 1
      break

    /*
    **	Special engraved text look for the options
    **	dialog system.
    */
    case TPF_LIGHTSHADOW:
      fontpalette[2] = 14 * 16 + 7 + 1
      fontpalette[3] = back
      xspace -= 1
      break

    /*
    **	Each letter is surrounded by black. This is used
    **	when the text will be over a non-plain background.
    */
    case TPF_FULLSHADOW:
      fontpalette[2] = BLACK
      fontpalette[3] = BLACK
      xspace -= 1
      break
  }
  fontpalette[0] = back
  fontpalette[1] = fore

  /*
  **	Set the font and spacing according to the values they should be.
  */
  Font.FontXSpacing = xspace
  Font.FontYSpacing = yspace
  Set_Font(font)
  Set_Font_Palette_Range(fontpalette, 0, 15)

  /*
  **	Display the (centered) message if there is one.
  */
  if (text) {
    text = text.replaceAll('\xff', '')
    switch (flag & (TPF_CENTER | TPF_RIGHT)) {
      case TPF_CENTER:
        x -= String_Pixel_Width(text) >> 1
        break

      case TPF_RIGHT:
        x -= String_Pixel_Width(text)
        break
    }

    if (x >= 0 && x < SeenBuff.Width && y >= 0 && y < SeenBuff.Height) {
      LogicPage.Print(text, x, y, fore, back)
    }
  }
}

/** What the game uses of the C library's sprintf: %d, %i, %u, %ld, %02d, %s, %c and %%. */
export function sprintf(format: string, ...args: readonly (string | number)[]): string {
  let index = 0
  return format.replace(/%(0?)(\d*)l?([diucsxX%])/g, (_, zero: string, width: string, kind: string) => {
    if (kind === '%') return '%'
    const arg = args[index++] ?? ''
    const text = kind === 'c' ? String.fromCharCode(Number(arg)) : kind === 'x' ? Number(arg).toString(16) : kind === 'X' ? Number(arg).toString(16).toUpperCase() : String(arg)
    return text.padStart(Number(width), zero || ' ')
  })
}

/** Prints a text of the game by its number, or a string, with values put in as sprintf does. */
export function Fancy_Text_Print(text: number | string | null, x: number, y: number, fore: number, back: number, flag: number, ...args: readonly (string | number)[]): void {
  if (typeof text === 'number') text = text === TXT_NONE ? null : Text_String(text)
  Simple_Text_Print(text === null ? null : sprintf(text, ...args), x, y, fore, back, flag)
}

/** Prints a text that is no wider than width, with stops for its tabs. */
export function Conquer_Clip_Text_Print(
  text: string | null, x: number, y: number, fore: number, back = TBLACK, flag = TPF_8POINT | TPF_DROPSHADOW, width = -1, tabs: readonly number[] | null = null,
): void {
  if (text === null) return

  // width and offset have no sign, so -1 is the greatest. That also ends a text whose first letters are narrower than the space that the font takes back.
  width >>>= 0

  /*
  **	Set the font and spacing characteristics according to the flag
  **	value passed in.
  */
  Simple_Text_Print(null, 0, 0, TBLACK, TBLACK, flag)

  let offset = 0
  let tab = 0
  const blocks = text.split('\t')
  for (const [index, block] of blocks.entries()) {
    if (offset >= width) break
    let processing = true
    if (block) {
      /*
      **	Scan forward until the end of the string is reached or the
      **	maximum width, whichever comes first.
      */
      let w = 0
      let end = 0
      do {
        w += Char_Pixel_Width(block.charCodeAt(end++))
      } while (end < block.length && (offset + w) >>> 0 < width)

      /*
      **	If the maximum width has been exceeded, then remove the last
      **	character and signal that further processing is not necessary.
      */
      if ((offset + w) >>> 0 >= width) {
        end--
        w -= Char_Pixel_Width(block.charCodeAt(end))
        processing = false
      }

      /*
      **	Print this text block and advance the offset accordingly.
      */
      Simple_Text_Print(block.slice(0, end), x + offset, y, fore, back, flag)
      offset += w
    }
    if (!processing || index === blocks.length - 1) break

    /*
    **	If a <TAB> was the terminator for this text block, then advance
    **	to the next tabstop.
    */
    if (tabs) {
      while (offset > tabs[tab]!) {
        tab++
      }
      offset = tabs[tab]!
    } else {
      // The original means the next multiple of 50, and writes (offset + 1 / 50 + 1) * 50.
      offset = (offset + 1) * 50
    }
  }
}

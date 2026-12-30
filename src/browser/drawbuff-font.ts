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

// Translated to TypeScript and changed: text, from SDLLIB/font.cpp, WIN32LIB/FONT/SETFPAL.ASM and TXTPRNT.ASM.

import type { GraphicViewPortClass } from './screen.ts'

// Where a font file keeps the offsets of its blocks.
const FONTINFOBLOCK = 4
const FONTOFFSETBLOCK = 6
const FONTWIDTHBLOCK = 8
const FONTHEIGHTBLOCK = 12

const FONTINFOMAXHEIGHT = 4
const FONTINFOMAXWIDTH = 5

/** The font that is set, and what the callers set beside it. */
export const Font = {
  FontPtr: null as Uint8Array | null,
  FontXSpacing: 0,
  FontYSpacing: 0,
  FontWidth: 0,
  FontHeight: 0,
}

/** The colors of a font's 16 pixel values: 0 to 15 for the lower half of a byte, 0x00 to 0xF0 for the upper half. */
const ColorXlat = new Uint8Array(256)
for (let index = 0; index < 16; index++) ColorXlat[index] = ColorXlat[index * 16] = index

/** The colors themselves, 256 bytes: the game keeps a copy and puts it back. */
export function Get_Font_Palette_Ptr(): Uint8Array {
  return ColorXlat
}

const Word = (data: Uint8Array, at: number) => data[at] | (data[at + 1] << 8)

/** Sets a font and returns the one before. With null it only returns it. */
export function Set_Font(fontptr: Uint8Array | null): Uint8Array | null {
  const oldfont = Font.FontPtr
  if (fontptr) {
    Font.FontPtr = fontptr
    Font.FontHeight = fontptr[Word(fontptr, FONTINFOBLOCK) + FONTINFOMAXHEIGHT]
    Font.FontWidth = fontptr[Word(fontptr, FONTINFOBLOCK) + FONTINFOMAXWIDTH]
  }
  return oldfont
}

export function Char_Pixel_Width(chr: number): number {
  const font = Font.FontPtr!
  return font[Word(font, FONTWIDTHBLOCK) + (chr & 0xff)] + Font.FontXSpacing
}

/** The width of the longest line. Only a carriage return ends a line here. */
export function String_Pixel_Width(string: string | null): number {
  let largest = 0
  for (const line of (string ?? '').split('\r')) {
    let width = 0
    for (let index = 0; index < line.length; index++) width += Char_Pixel_Width(line.charCodeAt(index))
    largest = Math.max(largest, width)
  }
  return largest
}

/** Colors for the pixel values from start_idx to end_idx. */
export function Set_Font_Palette_Range(palette: ArrayLike<number>, start_idx: number, end_idx: number): void {
  start_idx &= 0xf
  end_idx &= 0xf
  for (let index = start_idx; index <= end_idx; index++) {
    ColorXlat[index] = palette[index - start_idx]
    ColorXlat[index * 16] = palette[index - start_idx]
  }
}

/**
 * Prints a string whose characters are bytes of the game's code page. Returns where in the buffer the next
 * character would go, or 0 if the text ran out of the view port at the bottom.
 */
export function Buffer_Print(vp: GraphicViewPortClass, string: string, x: number, y: number, fcolor: number, bcolor: number): number {
  const font = Font.FontPtr
  if (!font) return 0
  const page = vp.Buffer
  const bufferwidth = vp.Width + vp.XAdd
  const original_x = x
  const widthblock = Word(font, FONTWIDTHBLOCK)
  const offsetblock = Word(font, FONTOFFSETBLOCK)
  const heightblock = Word(font, FONTHEIGHTBLOCK)
  const maxheight = font[Word(font, FONTINFOBLOCK) + FONTINFOMAXHEIGHT]

  let curline = vp.Offset + bufferwidth * y
  let startdraw = curline + x
  y += maxheight
  if (y > vp.Height) return 0

  ColorXlat[1] = fcolor
  ColorXlat[16] = fcolor
  ColorXlat[0] = bcolor

  for (let index = 0; index < string.length; ) {
    const char = string.charCodeAt(index) & 0xff
    if (char === 0) break
    const width = font[widthblock + char]
    const feed = char === 10 || char === 13

    if (feed || x + width + Font.FontXSpacing > vp.Width) {
      // The next line starts where the text did, or after a line feed at the left edge. A character that did not fit comes again there.
      const height = maxheight + Font.FontYSpacing
      if (y + height > vp.Height) return 0
      y += height
      curline += bufferwidth * height
      x = char === 10 ? 0 : original_x
      startdraw = curline + x
      if (feed) index++
      continue
    }

    let from = Word(font, offsetblock + char * 2)
    const topblank = font[heightblock + char * 2]
    const charheight = font[heightblock + char * 2 + 1]
    const rows = charheight ? maxheight : topblank
    for (let row = 0, line = startdraw; row < rows; row++, line += bufferwidth) {
      if (row < topblank || row >= topblank + charheight) {
        // Above the page there is nothing, and fill would count a negative place from the end.
        if (ColorXlat[0]) page.fill(ColorXlat[0], Math.max(line, 0), Math.max(line + width, 0))
        continue
      }
      for (let column = 0; column < width; column++) {
        const color = column & 1 ? ColorXlat[font[from++] & 0xf0] : ColorXlat[font[from] & 0x0f]
        if (color) page[line + column] = color
      }
      if (width & 1) from++
    }

    x += width + Font.FontXSpacing
    startdraw += width + Font.FontXSpacing
    index++
  }
  return startdraw
}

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

// Translated to TypeScript and changed: FONT.CPP, FONT.H and the reading of characters in TXTPRNT.ASM.

/*
**	A font (.FNT), 4 bits a pixel, a color of 0 to 15 that the text printing looks up in ColorXlat.
**
**	The header has 16-bit offsets to its blocks:
**	at 4   info: at 4 of it the height, at 5 the greatest width
**	at 6   for each character the 16-bit offset of its pixels
**	at 8   for each character its width
**	at 12  for each character how many empty lines lie above it, and how many lines have pixels
*/
const FONTINFOBLOCK = 4
const FONTOFFSETBLOCK = 6
const FONTWIDTHBLOCK = 8
const FONTHEIGHTBLOCK = 12

const FONTINFOMAXHEIGHT = 4
const FONTINFOMAXWIDTH = 5

function Word(data: Uint8Array, at: number): number {
  return data[at]! | (data[at + 1]! << 8)
}

export function Get_Font_Height(fontptr: Uint8Array): number {
  return fontptr[Word(fontptr, FONTINFOBLOCK) + FONTINFOMAXHEIGHT]!
}

export function Get_Font_Width(fontptr: Uint8Array): number {
  return fontptr[Word(fontptr, FONTINFOBLOCK) + FONTINFOMAXWIDTH]!
}

/** The width of a character (0 to 255), without the spacing (FontXSpacing) that the text printing adds. */
export function Get_Char_Width(fontptr: Uint8Array, chr: number): number {
  return fontptr[Word(fontptr, FONTWIDTHBLOCK) + chr]!
}

export interface CharType {
  Width: number
  /** Empty lines above the pixels. */
  TopBlank: number
  /** Lines of pixels. */
  Height: number
  /** Width * Height colors of 0 to 15. */
  Pixels: Uint8Array
}

export function Get_Char(fontptr: Uint8Array, chr: number): CharType {
  const heights = Word(fontptr, FONTHEIGHTBLOCK) + chr * 2
  const Width = Get_Char_Width(fontptr, chr)
  const TopBlank = fontptr[heights]!
  const Height = fontptr[heights + 1]!
  const Pixels = new Uint8Array(Width * Height)

  let from = Word(fontptr, Word(fontptr, FONTOFFSETBLOCK) + chr * 2)
  for (let to = 0; to < Pixels.length; ) {
    for (let x = 0; x < Width; x += 2, from++) {
      Pixels[to++] = fontptr[from]! & 0x0f
      if (x + 1 < Width) Pixels[to++] = fontptr[from]! >> 4
    }
  }
  return { Width, TopBlank, Height, Pixels }
}

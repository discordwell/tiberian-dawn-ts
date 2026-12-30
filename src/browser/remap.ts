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

// Translated to TypeScript and changed: the tables that turn colors into others, from WIN32LIB/MISC/FADING.ASM and SUPPORT.ASM, and those of a
// theater, from DisplayClass::Init_Theater in TD/display.cpp and SidebarClass::StripClass::Init_Theater in TD/sidebar.cpp.

import { COLOR_COUNT } from './remap-palette.ts'

const BLACK = 12
const WHITE = 15

/** How many colors at the end of the palette the shadows take. */
const ALLOWED_COUNT = 16

/** What a color becomes on its way to another one: frac 0 is not at all, 255 all the way. */
function Ideal(palette: Uint8Array, index: number, color: number, frac: number): [red: number, green: number, blue: number] {
  const fraction = Math.min(frac, 255) >> 1
  const Gun = (gun: number) => {
    const orig = palette[index * 3 + gun]
    return orig - (((orig - palette[color * 3 + gun]) * fraction) >> 7)
  }
  return [Gun(0), Gun(1), Gun(2)]
}

/**
 * Moves each color toward another one. No color becomes itself, so that the table can be used twice. Of two colors
 * that are as near, the later one is taken, but the first that is just right.
 */
export function Build_Fading_Table(palette: Uint8Array, dest: Uint8Array, color: number, frac: number): void {
  dest[0] = 0
  for (let index = 1; index < COLOR_COUNT; index++) {
    const [red, green, blue] = Ideal(palette, index, color, frac)
    let matchcolor = color
    let matchvalue = Infinity
    for (let other = 1; other < COLOR_COUNT && matchvalue > 0; other++) {
      if (other === index) continue
      const value = (palette[other * 3] - red) ** 2 + (palette[other * 3 + 1] - green) ** 2 + (palette[other * 3 + 2] - blue) ** 2
      if (value <= matchvalue) {
        matchvalue = value
        matchcolor = other
      }
    }
    dest[index] = matchcolor
  }
}

/** Shadows and light on the map take only the last 16 colors. These are not changed again where two shadows meet. */
export function Conquer_Build_Fading_Table(palette: Uint8Array, dest: Uint8Array, color: number, frac: number): void {
  const start = COLOR_COUNT - ALLOWED_COUNT
  for (let index = 0; index < COLOR_COUNT; index++) {
    dest[index] = index
    if (index === 0 || index >= start) continue
    const [red, green, blue] = Ideal(palette, index, color, frac)
    let matchvalue = Infinity
    for (let other = start; other < COLOR_COUNT; other++) {
      const value = (palette[other * 3] - red) ** 2 + (palette[other * 3 + 1] - green) ** 2 + (palette[other * 3 + 2] - blue) ** 2
      if (value < matchvalue) {
        matchvalue = value
        dest[index] = other
      }
    }
  }
}

/** A table for some colors that are translucent: first, for each color, 0xff or the number of its own table, then those tables. */
const Translucent_Table_Size = (count: number) => COLOR_COUNT + COLOR_COUNT * count

// The static tables of DisplayClass, and the one for the clock on the sidebar.
export const FadingBrighten = new Uint8Array(COLOR_COUNT)
export const FadingShade = new Uint8Array(COLOR_COUNT)
export const FadingLight = new Uint8Array(COLOR_COUNT)
export const FadingGreen = new Uint8Array(COLOR_COUNT)
export const FadingYellow = new Uint8Array(COLOR_COUNT)
export const FadingRed = new Uint8Array(COLOR_COUNT)
export const TranslucentTable = new Uint8Array(Translucent_Table_Size(12))
export const WhiteTranslucentTable = new Uint8Array(Translucent_Table_Size(1))
export const MouseTranslucentTable = new Uint8Array(Translucent_Table_Size(4))
export const ShadowTrans = new Uint8Array(Translucent_Table_Size(4))
export const UnitShadow = new Uint8Array(Translucent_Table_Size(1))
export const SpecialGhost = new Uint8Array(Translucent_Table_Size(1))
export const ClockTranslucentTable = new Uint8Array(Translucent_Table_Size(1))

const Files: [base: string, table: Uint8Array][] = [
  ['GREEN', FadingGreen], ['YELLOW', FadingYellow], ['RED', FadingRed], ['MOUSE', MouseTranslucentTable], ['TRANS', TranslucentTable],
  ['WHITE', WhiteTranslucentTable], ['SHADOW', ShadowTrans], ['UNITS', UnitShadow], ['SHADE', FadingShade], ['LIGHT', FadingLight],
  ['CLOCK', ClockTranslucentTable],
]

/**
 * The tables of a theater. Most of them are files, such as TGREEN.MRF. GamePalette is the theater's, before the player's settings change it.
 *
 * @param root The theater's name, as its files have it: TEMPERAT, DESERT, WINTER.
 * @param read Gives the bytes of a file.
 */
export function Init_Theater_Tables(GamePalette: Uint8Array, root: string, read: (name: string) => Uint8Array): void {
  for (const [base, table] of Files) table.set(read(`${root[0]}${base}.MRF`).subarray(0, table.length))
  if (root === 'DESERT') FadingGreen[196] = 160

  // The shadow of aircraft. Every color of the frame makes one.
  Conquer_Build_Fading_Table(GamePalette, SpecialGhost.subarray(COLOR_COUNT), BLACK, 100)
  SpecialGhost.fill(0, 0, COLOR_COUNT)

  Build_Fading_Table(GamePalette, FadingBrighten, WHITE, 25)
}

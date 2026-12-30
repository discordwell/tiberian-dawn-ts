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

// Translated to TypeScript and changed: INTERPAL.CPP, which shows pictures of 320 by 200 on the screen of 640 by 400. Between two pixels comes the color that
// lies halfway between theirs, and a table has it for each pair of colors. The doubling itself is in ../blit.ts, and Increase_Palette_Luminance in
// ../remap-palette.ts.
//
// The original writes a table that it had to compute to the disk. The discs have the tables of all the game's pictures, so here nothing is written.

import { Load_Alloc_Data } from '../../engine/all.ts'
import { LCW_Uncompress } from '../../formats/lcw.ts'
import { Create_Palette_Interpolation_Table as Create_Table, Interpolate_2X_Scale as Interpolate } from '../blit.ts'
import { Palette, type GraphicBufferClass, type GraphicViewPortClass } from './shared.ts'

/** The colors that the next table is made for. */
let InterpolationPalette: Uint8Array = Palette
/** The table does not belong to these colors yet. */
let InterpolationPaletteChanged = false
let PaletteInterpolationTable: Uint8Array = new Uint8Array(256 * 256)

/** The next picture has other colors. The palette may still change until the table is read or made. */
export function Set_Interpolation_Palette(palette: Uint8Array): void {
  InterpolationPalette = palette
  InterpolationPaletteChanged = true
}

/** Takes the table from a file of the game. Without the file it stays as it was, and is made when a picture needs it. */
export function Read_Interpolation_Palette(palette_file_name: string): void {
  const table = Load_Alloc_Data(palette_file_name)
  if (table === null) return
  PaletteInterpolationTable = table
  InterpolationPaletteChanged = false
}

/** Doubles a picture, with the table of that name where the colors have changed. */
export function Interpolate_2X_Scale(source: GraphicViewPortClass, dest: GraphicViewPortClass, palette_file_name: string | null = null): void {
  if (InterpolationPaletteChanged && palette_file_name) Read_Interpolation_Palette(palette_file_name)
  if (InterpolationPaletteChanged) {
    PaletteInterpolationTable = Create_Table(InterpolationPalette)
    InterpolationPaletteChanged = false
  }
  Interpolate(source, dest, PaletteInterpolationTable)
}

/**
 * Load_Uncompress of JSHELL.CPP for a .CPS of the game. Its palette goes to palette. The picture is unpacked in the page itself, where the packed bytes lie at the
 * end. They are written over just when the last of them is needed, so that one stays, 0x80: a dot in the lower right corner of the page.
 */
export function Load_Picture(name: string, page: GraphicBufferClass, palette?: Uint8Array): void {
  const file = Load_Alloc_Data(name)!
  const data = 10 + (file[8] | (file[9] << 8))
  palette?.set(file.subarray(10, data))
  const { Buffer } = page
  const packed = Buffer.subarray(Buffer.length - (file.length - data))
  packed.set(file.subarray(data))
  LCW_Uncompress(packed, Buffer, Buffer.length)
}

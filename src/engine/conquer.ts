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

// Translated to TypeScript and changed: CONQUER.CPP and its header.

import {
  THEME_NONE, TXT_READING_IMAGE_DATA, Untranslated, type Ref, type TechnoTypeClass,
} from './all.ts'

// conquer.cpp:139
export function Main_Game(argc: number, argv: unknown): void {
  throw new Untranslated('Main_Game')
}

// conquer.cpp:435
export function Keyboard_Process(input: Ref<number>): void {
  throw new Untranslated('Keyboard_Process')
}

// conquer.cpp:1124
export function Call_Back(): void {
  throw new Untranslated('Call_Back')
}

// conquer.cpp:1290
export function Source_From_Name(name: string | null): number {
  throw new Untranslated('Source_From_Name')
}

// conquer.cpp:1318
export function Name_From_Source(source: number): string | null {
  throw new Untranslated('Name_From_Source')
}

// conquer.cpp:1342
export function Theater_From_Name(name: string | null): number {
  throw new Untranslated('Theater_From_Name')
}

// conquer.cpp:1374
export function KN_To_Facing(input: number): number {
  throw new Untranslated('KN_To_Facing')
}

// conquer.cpp:1469
export function Main_Loop(): boolean {
  throw new Untranslated('Main_Loop')
}

// conquer.cpp:2319
export function Play_Movie(name: string | null, theme: number = THEME_NONE, clrscrn: boolean = true): void {
  throw new Untranslated('Play_Movie')
}

// conquer.cpp:2485
export function Unselect_All(): void {
  throw new Untranslated('Unselect_All')
}

// conquer.cpp:2535
export function Get_Radar_Icon(shapefile: Uint8Array | null, shapenum: number, frames: number, zoomfactor: number): Uint8Array | null {
  throw new Untranslated('Get_Radar_Icon')
}

// conquer.cpp:2816
export function Fetch_Techno_Type(type: number, id: number): TechnoTypeClass | null {
  throw new Untranslated('Fetch_Techno_Type')
}

// conquer.cpp:3054
export function Handle_Team(team: number, action: number = 0): void {
  throw new Untranslated('Handle_Team')
}

// conquer.cpp:3202
export function Handle_View(view: number, action: number = 0): void {
  throw new Untranslated('Handle_View')
}

// conquer.cpp:3647
export function Force_CD_Available(cd: number): boolean {
  throw new Untranslated('Force_CD_Available')
}

/** CONQUER.ENG, the texts of the game. Init_Game loads it. */
export const Language = { SystemStrings: null as Uint8Array | null }

/** The texts that the release for Windows 95 had not got in its file. */
const NewStrings = [
  'READING IMAGE DATA', 'ANALYZING', 'ENHANCING IMAGE DATA', 'ISOLATING OPERATIONAL THEATER', 'ESTABLISHING TRADITIONAL BOUNDARIES', 'FOR VISUAL REFERENCE', 'ENHANCING IMAGE',
  'Bonus Missions', 'Bonus Mission 1', 'Bonus Mission 2', 'Bonus Mission 3', 'Bonus Mission 4', 'Bonus Mission 5',
]

/** The text with this number, one of the TXT_ constants. */
export function Text_String(string: number): string {
  return NewStrings[string - TXT_READING_IMAGE_DATA] ?? Extract_String(Language.SystemStrings, string)
}

function Extract_String(data: Uint8Array | null, string: number): string {
  if (!data || string < 0) return ''
  const Offset = (index: number) => data[index * 2]! | (data[index * 2 + 1]! << 8)
  // The first text begins where the table of the offsets ends
  if (string >= Offset(0) >> 1) return ''
  const start = Offset(string)
  return String.fromCharCode(...data.subarray(start, data.indexOf(0, start)))
}

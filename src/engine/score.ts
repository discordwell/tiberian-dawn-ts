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

// Translated to TypeScript and changed: SCORE.CPP and its header.

import {
  Untranslated, type Score,
} from './all.ts'

export class ScoreClass {
  Score: number = 0
  NKilled: number = 0
  GKilled: number = 0
  CKilled: number = 0
  NBKilled: number = 0
  GBKilled: number = 0
  CBKilled: number = 0
  NHarvested: number = 0
  GHarvested: number = 0
  CHarvested: number = 0
  ElapsedTime: number = 0 // 32 bits, no sign
  ChangingGun: Uint8Array | null = null // 8 bits, no sign

  // score.h:58
  Init(): void {
    throw new Untranslated('ScoreClass::Init')
  }

  // score.cpp:579
  Presentation(): void {
    throw new Untranslated('ScoreClass::Presentation')
  }

  // score.h:74
  ScoreDelay(ticks: number): void {
    throw new Untranslated('ScoreClass::ScoreDelay')
  }

  // score.h:75
  Pulse_Bar_Graph(): void {
    throw new Untranslated('ScoreClass::Pulse_Bar_Graph')
  }

  // score.h:76
  Print_Graph_Title(arg0: number, arg1: number): void {
    throw new Untranslated('ScoreClass::Print_Graph_Title')
  }

  // score.cpp:1513
  Print_Minutes(minutes: number): void {
    throw new Untranslated('ScoreClass::Print_Minutes')
  }

  // score.cpp:1546
  Count_Up_Print(str: string | null, percent: number, max: number, xpos: number, ypos: number): void {
    throw new Untranslated('ScoreClass::Count_Up_Print')
  }

  // score.cpp:1439
  Show_Credits(house: number, pal: number): void {
    throw new Untranslated('ScoreClass::Show_Credits')
  }

  // score.cpp:1231
  Do_GDI_Graph(yellowptr: Uint8Array | null, redptr: Uint8Array | null, gkilled: number, nkilled: number, ypos: number): void {
    throw new Untranslated('ScoreClass::Do_GDI_Graph')
  }

  // score.cpp:1312
  Do_Nod_Casualties_Graph(): void {
    throw new Untranslated('ScoreClass::Do_Nod_Casualties_Graph')
  }

  // score.cpp:1101
  Do_Nod_Buildings_Graph(): void {
    throw new Untranslated('ScoreClass::Do_Nod_Buildings_Graph')
  }

  // score.cpp:1593
  Input_Name(str: number, xpos: number, ypos: number, pal: number): void {
    throw new Untranslated('ScoreClass::Input_Name')
  }
}

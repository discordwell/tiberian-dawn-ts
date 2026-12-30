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

// Translated to TypeScript and changed: HELP.CPP and its header.

import {
  CountDownTimerClass, LTGREY, TabClass, Untranslated, type Ref,
} from './all.ts'

export class HelpClass extends TabClass {
  static HelpText: string | null = null // 8 bits, with a sign
  HelpX: number = 0
  HelpY: number = 0
  HelpWidth: number = 0
  IsRight: boolean = false
  Cost: number = 0
  X: number = 0
  Y: number = 0
  DrawX: number = 0
  DrawY: number = 0
  Width: number = 0
  Text: number = 0
  Color: number = 0
  static CountDownTimer = new CountDownTimerClass()
  static OverlapList = new Int16Array(30)

  // help.cpp:81
  Construct_Help(): void {
    throw new Untranslated('HelpClass::HelpClass')
  }

  // help.cpp:106
  override Init_Clear(): void {
    throw new Untranslated('HelpClass::Init_Clear')
  }

  // help.cpp:270
  override Draw_It(forced: boolean = false): void {
    throw new Untranslated('HelpClass::Draw_It') // drawing
  }

  // help.cpp:160
  override AI(key: Ref<number>, x: number, y: number): void {
    throw new Untranslated('HelpClass::AI')
  }

  // help.cpp:374
  override Scroll_Map(facing: number, distance: Ref<number>, really: boolean): boolean {
    throw new Untranslated('HelpClass::Scroll_Map')
  }

  // help.cpp:406
  override Set_Tactical_Position(coord: number): void {
    throw new Untranslated('HelpClass::Set_Tactical_Position')
  }

  // help.cpp:219
  override Help_Text(text: number, x: number = -1, y: number = -1, color: number = LTGREY, quick: boolean = false, cost: number = 0): void {
    throw new Untranslated('HelpClass::Help_Text')
  }

  // help.cpp:400
  Set_Cost(cost: number): void {
    throw new Untranslated('HelpClass::Set_Cost')
  }

  // help.cpp:130
  Overlap_List(): readonly number[] | null {
    throw new Untranslated('HelpClass::Overlap_List')
  }

  // help.cpp:320
  Set_Text(text: number): void {
    throw new Untranslated('HelpClass::Set_Text')
  }
}

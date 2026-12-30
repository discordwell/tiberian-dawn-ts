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

// Translated to TypeScript and changed: MOUSE.CPP and its header.

import {
  CountDownTimerClass, ScrollClass, Untranslated, type Frame, type Ref,
} from './all.ts'

export class MouseClass extends ScrollClass {
  IsSmall: boolean = false
  static MouseShapes: Uint8Array | null = null
  CurrentMouseShape: number = 0 // MouseType, 1 byte
  NormalMouseShape: number = 0 // MouseType, 1 byte
  static Timer = new CountDownTimerClass()
  Frame: number = 0

  // mouse.cpp:254
  Construct_Mouse(): void {
    throw new Untranslated('MouseClass::MouseClass')
  }

  // mouse.cpp:277
  override One_Time(): void {
    throw new Untranslated('MouseClass::One_Time')
  }

  // mouse.cpp:311
  override Init_Clear(): void {
    throw new Untranslated('MouseClass::Init_Clear')
  }

  // mouse.cpp:210
  override AI(input: Ref<number>, x: number, y: number): void {
    throw new Untranslated('MouseClass::AI')
  }

  // mouse.cpp:149
  override Override_Mouse_Shape(mouse: number, wwsmall: boolean = false): boolean {
    throw new Untranslated('MouseClass::Override_Mouse_Shape')
  }

  // mouse.cpp:101
  override Revert_Mouse_Shape(): void {
    throw new Untranslated('MouseClass::Revert_Mouse_Shape')
  }

  // mouse.h:59
  override Get_Mouse_Shape(): number {
    throw new Untranslated('MouseClass::Get_Mouse_Shape')
  }

  // mouse.cpp:107
  override Mouse_Small(wwsmall: boolean): void {
    throw new Untranslated('MouseClass::Mouse_Small')
  }

  // mouse.cpp:79
  override Set_Default_Mouse(mouse: number, size: boolean = false): void {
    throw new Untranslated('MouseClass::Set_Default_Mouse')
  }
}

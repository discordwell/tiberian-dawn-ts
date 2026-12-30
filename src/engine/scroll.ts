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

// Translated to TypeScript and changed: SCROLL.CPP and its header.

import {
  CountDownTimerClass, HelpClass, Untranslated, type Ref,
} from './all.ts'

export class ScrollClass extends HelpClass {
  IsAutoScroll: boolean = false
  static Counter = new CountDownTimerClass()
  Inertia: number = 0

  // scroll.cpp:63
  Construct_Scroll(): void {
    throw new Untranslated('ScrollClass::ScrollClass')
  }

  // scroll.cpp:240
  Set_Autoscroll(control: number): boolean {
    throw new Untranslated('ScrollClass::Set_Autoscroll')
  }

  // scroll.cpp:91
  override AI(input: Ref<number>, x: number, y: number): void {
    throw new Untranslated('ScrollClass::AI')
  }

  // scroll.h:78
  override Init_IO(): void {
    throw new Untranslated('ScrollClass::Init_IO')
  }
}

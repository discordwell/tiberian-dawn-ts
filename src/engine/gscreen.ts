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

// Translated to TypeScript and changed: GSCREEN.CPP and its header.

import {
  THEATER_NONE, Untranslated, type GadgetClass, type Ref,
} from './all.ts'

export class GScreenClass {
  static Buttons: GadgetClass | null = null
  IsToRedraw: boolean = false
  IsToUpdate: boolean = false

  // gscreen.cpp:74
  Construct_GScreen(): void {
    throw new Untranslated('GScreenClass::GScreenClass')
  }

  // gscreen.cpp:105
  One_Time(): void {
    throw new Untranslated('GScreenClass::One_Time')
  }

  // gscreen.cpp:139
  Init(theater: number = THEATER_NONE): void {
    throw new Untranslated('GScreenClass::Init')
  }

  // gscreen.cpp:166
  Init_Clear(): void {
    throw new Untranslated('GScreenClass::Init_Clear')
  }

  // gscreen.cpp:219
  Init_IO(): void {
    throw new Untranslated('GScreenClass::Init_IO')
  }

  // gscreen.cpp:199
  Init_Theater(theater: number): void {
    throw new Untranslated('GScreenClass::Init_Theater')
  }

  // gscreen.cpp:276
  Input(key: Ref<number>, x: Ref<number>, y: Ref<number>): void {
    throw new Untranslated('GScreenClass::Input')
  }

  // gscreen.h:64
  AI(arg0: Ref<number>, arg1: number, arg2: number): void {
    throw new Untranslated('GScreenClass::AI')
  }

  // gscreen.cpp:325
  Add_A_Button(gadget: GadgetClass): void {
    throw new Untranslated('GScreenClass::Add_A_Button')
  }

  // gscreen.cpp:366
  Remove_A_Button(gadget: GadgetClass): void {
    throw new Untranslated('GScreenClass::Remove_A_Button')
  }

  // gscreen.cpp:250
  Flag_To_Redraw(complete: boolean = false): void {
    throw new Untranslated('GScreenClass::Flag_To_Redraw')
  }

  // gscreen.cpp:390
  Render(): void {
    throw new Untranslated('GScreenClass::Render')
  }

  // gscreen.h:83
  Draw_It(arg0: boolean = false): void {
    throw new Untranslated('GScreenClass::Draw_It') // drawing
  }

  // gscreen.cpp:494
  static Blit_Display(): void {
    throw new Untranslated('GScreenClass::Blit_Display') // drawing
  }

  // gscreen.h:93
  Set_Default_Mouse(mouse: number, wwsmall: boolean): void {
    throw new Error('GScreenClass::Set_Default_Mouse is pure virtual')
  }

  // gscreen.h:94
  Override_Mouse_Shape(mouse: number, wwsmall: boolean): boolean {
    throw new Error('GScreenClass::Override_Mouse_Shape is pure virtual')
  }

  // gscreen.h:95
  Revert_Mouse_Shape(): void {
    throw new Error('GScreenClass::Revert_Mouse_Shape is pure virtual')
  }

  // gscreen.h:96
  Mouse_Small(wwsmall: boolean): void {
    throw new Error('GScreenClass::Mouse_Small is pure virtual')
  }
}

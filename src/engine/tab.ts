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

// Translated to TypeScript and changed: TAB.CPP and its header.

import {
  CreditClass, SidebarClass, Untranslated, type Ref,
} from './all.ts'

export class TabClass extends SidebarClass {
  Credits = new CreditClass()
  IsToRedraw_Tab: boolean = false
  Eva_Width: number = 0
  Tab_Height: number = 0
  static TabShape: Uint8Array | null = null

  // tab.cpp:62
  Construct_Tab(): void {
    throw new Untranslated('TabClass::TabClass')
  }

  // tab.cpp:183
  override AI(input: Ref<number>, x: number, y: number): void {
    throw new Untranslated('TabClass::AI')
  }

  // tab.cpp:87
  override Draw_It(complete: boolean = false): void {
    throw new Untranslated('TabClass::Draw_It') // drawing
  }

  // tab.cpp:251
  override One_Time(): void {
    throw new Untranslated('TabClass::One_Time')
  }

  // tab.cpp:130
  static Draw_Credits_Tab(): void {
    throw new Untranslated('TabClass::Draw_Credits_Tab') // drawing
  }

  // tab.cpp:151
  static Hilite_Tab(tab: number): void {
    throw new Untranslated('TabClass::Hilite_Tab') // drawing
  }

  // tab.h:56
  Redraw_Tab(): void {
    throw new Untranslated('TabClass::Redraw_Tab')
  }

  // tab.h:63
  Get_Tab_Height(): number {
    throw new Untranslated('TabClass::Get_Tab_Height')
  }

  // tab.cpp:235
  Set_Active(select: number): void {
    throw new Untranslated('TabClass::Set_Active')
  }
}

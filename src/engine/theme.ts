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

// Translated to TypeScript and changed: THEME.CPP and its header.

import {
  Untranslated, type Score,
} from './all.ts'

export class ThemeClass {
  Current: number = 0
  Score: number = 0 // ThemeType, 1 byte
  Pending: number = 0 // ThemeType, 1 byte

  // theme.cpp:141
  Construct_Theme(): void {
    throw new Untranslated('ThemeClass::ThemeClass')
  }

  // theme.cpp:354
  static Theme_File_Name(theme: number): string | null {
    throw new Untranslated('ThemeClass::Theme_File_Name')
  }

  // theme.cpp:509
  From_Name(name: string | null): number {
    throw new Untranslated('ThemeClass::From_Name')
  }

  // theme.cpp:386
  Track_Length(theme: number): number {
    throw new Untranslated('ThemeClass::Track_Length')
  }

  // theme.h:72
  Max_Themes(): number {
    throw new Untranslated('ThemeClass::Max_Themes')
  }

  // theme.cpp:165
  Full_Name(theme: number): string | null {
    throw new Untranslated('ThemeClass::Full_Name')
  }

  // theme.cpp:118
  Base_Name(theme: number): string | null {
    throw new Untranslated('ThemeClass::Base_Name')
  }

  // theme.cpp:190
  AI(): void {
    throw new Untranslated('ThemeClass::AI')
  }

  // theme.cpp:283
  Queue_Song(theme: number): void {
    throw new Untranslated('ThemeClass::Queue_Song')
  }

  // theme.cpp:310
  Play_Song(theme: number): number {
    throw new Untranslated('ThemeClass::Play_Song')
  }

  // theme.h:78
  What_Is_Playing(): number {
    throw new Untranslated('ThemeClass::What_Is_Playing')
  }

  // theme.cpp:410
  Stop(): void {
    throw new Untranslated('ThemeClass::Stop')
  }

  // theme.h:80
  Fade_Out(): void {
    throw new Untranslated('ThemeClass::Fade_Out')
  }

  // theme.cpp:437
  Still_Playing(): number {
    throw new Untranslated('ThemeClass::Still_Playing')
  }

  // theme.cpp:231
  Next_Song(theme: number): number {
    throw new Untranslated('ThemeClass::Next_Song')
  }

  // theme.cpp:462
  Is_Allowed(index: number): boolean {
    throw new Untranslated('ThemeClass::Is_Allowed')
  }

  // theme.cpp:555
  static Scan(): void {
    throw new Untranslated('ThemeClass::Scan')
  }
}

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

// Translated to TypeScript and changed: OPTIONS.CPP and its header.

import {
  Untranslated,
} from './all.ts'

export class OptionsClass {
  GameSpeed: number = 0 // 32 bits, no sign
  ScrollRate: number = 0
  Brightness: number = 0 // 8 bits, no sign
  Volume: number = 0 // 8 bits, no sign
  ScoreVolume: number = 0 // 8 bits, no sign
  Contrast: number = 0 // 8 bits, no sign
  Color: number = 0 // 8 bits, no sign
  Tint: number = 0 // 8 bits, no sign
  AutoScroll: boolean = false
  IsScoreRepeat: boolean = false
  IsScoreShuffle: boolean = false
  IsDeathAnnounce: boolean = false
  IsFreeScroll: boolean = false

  // options.cpp:81
  Construct_Options(): void {
    throw new Untranslated('OptionsClass::OptionsClass')
  }

  // options.cpp:120
  One_Time(): void {
    throw new Untranslated('OptionsClass::One_Time')
  }

  // options.cpp:141
  Process(): void {
    throw new Untranslated('OptionsClass::Process')
  }

  // options.cpp:788
  Fixup_Palette(): void {
    throw new Untranslated('OptionsClass::Fixup_Palette')
  }

  // options.cpp:161
  Set_Shuffle(on: number): void {
    throw new Untranslated('OptionsClass::Set_Shuffle')
  }

  // options.cpp:182
  Set_Repeat(on: number): void {
    throw new Untranslated('OptionsClass::Set_Repeat')
  }

  // options.cpp:203
  Set_Score_Volume(volume: number): void {
    throw new Untranslated('OptionsClass::Set_Score_Volume')
  }

  // options.cpp:229
  Set_Sound_Volume(volume: number, feedback: number): void {
    throw new Untranslated('OptionsClass::Set_Sound_Volume')
  }

  // options.cpp:254
  Set_Brightness(brightness: number): void {
    throw new Untranslated('OptionsClass::Set_Brightness')
  }

  // options.cpp:279
  Get_Brightness(): number {
    throw new Untranslated('OptionsClass::Get_Brightness')
  }

  // options.cpp:300
  Set_Color(color: number): void {
    throw new Untranslated('OptionsClass::Set_Color')
  }

  // options.cpp:326
  Get_Color(): number {
    throw new Untranslated('OptionsClass::Get_Color')
  }

  // options.cpp:347
  Set_Contrast(contrast: number): void {
    throw new Untranslated('OptionsClass::Set_Contrast')
  }

  // options.cpp:372
  Get_Contrast(): number {
    throw new Untranslated('OptionsClass::Get_Contrast')
  }

  // options.cpp:392
  Set_Tint(tint: number): void {
    throw new Untranslated('OptionsClass::Set_Tint')
  }

  // options.cpp:417
  Get_Tint(): number {
    throw new Untranslated('OptionsClass::Get_Tint')
  }

  // options.cpp:768
  Normalize_Delay(delay: number): number {
    throw new Untranslated('OptionsClass::Normalize_Delay')
  }

  // options.cpp:794
  Normalize_Sound(volume: number): number {
    throw new Untranslated('OptionsClass::Normalize_Sound')
  }

  // options.cpp:510
  Load_Settings(): void {
    throw new Untranslated('OptionsClass::Load_Settings')
  }

  // options.cpp:678
  Save_Settings(): void {
    throw new Untranslated('OptionsClass::Save_Settings')
  }

  // options.cpp:734
  Set(): void {
    throw new Untranslated('OptionsClass::Set')
  }

  // options.cpp:448
  Adjust_Palette(oldpal: Uint8Array | null, newpal: Uint8Array | null, brightness: number, color: number, tint: number, contrast: number): void {
    throw new Untranslated('OptionsClass::Adjust_Palette')
  }
}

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

// Translated to TypeScript and changed: POWER.CPP and its header.

import {
  GadgetClass, RadarClass, Untranslated, type Ref,
} from './all.ts'

export class PowerButtonClass extends GadgetClass {

  // power.h:82
  Construct_PowerButton(): void {
    throw new Untranslated('PowerButtonClass::PowerButtonClass')
  }

  // power.cpp:466
  override Action(flags: number, key: Ref<number>): number {
    throw new Untranslated('PowerButtonClass::Action')
  }
}

export class PowerClass extends RadarClass {
  PowX: number = 0
  PowY: number = 0
  PowWidth: number = 0
  PowHeight: number = 0
  PowLineSpace: number = 0
  PowLineWidth: number = 0
  IsToRedraw_Power: boolean = false
  static PowerButton = new PowerButtonClass()
  IsActive: boolean = false
  RecordedDrain: number = 0
  RecordedPower: number = 0
  DesiredDrainHeight: number = 0
  DesiredPowerHeight: number = 0
  DrainHeight: number = 0
  PowerHeight: number = 0
  DrainBounce: number = 0
  PowerBounce: number = 0
  PowerDir: number = 0 // 16 bits, with a sign
  DrainDir: number = 0 // 16 bits, with a sign
  static PowerShape: Uint8Array | null = null
  static PowerBarShape: Uint8Array | null = null

  // power.cpp:72
  Construct_Power(): void {
    throw new Untranslated('PowerClass::PowerClass')
  }

  // power.cpp:134
  override One_Time(): void {
    throw new Untranslated('PowerClass::One_Time')
  }

  // power.cpp:104
  override Init_Clear(): void {
    throw new Untranslated('PowerClass::Init_Clear')
  }

  // power.cpp:172
  override Draw_It(complete: boolean = false): void {
    throw new Untranslated('PowerClass::Draw_It') // drawing
  }

  // power.cpp:300
  override AI(input: Ref<number>, x: number, y: number): void {
    throw new Untranslated('PowerClass::AI')
  }

  // power.cpp:401
  override Refresh_Cells(cell: number, list: readonly number[] | null): void {
    throw new Untranslated('PowerClass::Refresh_Cells')
  }

  // power.cpp:423
  Power_Height(value: number): number {
    throw new Untranslated('PowerClass::Power_Height')
  }
}

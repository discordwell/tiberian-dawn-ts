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

// Translated to TypeScript and changed: SUPER.CPP and its header.

import {
  TCountDownTimerClass, Untranslated, VOX_NONE,
} from './all.ts'

export class SuperClass {
  IsPresent: boolean = false
  IsOneTime: boolean = false
  IsReady: boolean = false
  IsSuspended: boolean = false
  Control = new TCountDownTimerClass()
  OldStage: number = 0
  SuspendTime: number = 0
  VoxRecharge: number = 0 // VoxType, 1 byte
  VoxCharging: number = 0 // VoxType, 1 byte
  VoxImpatient: number = 0 // VoxType, 1 byte
  VoxSuspend: number = 0 // VoxType, 1 byte
  RechargeTime: number = 0

  // super.cpp:71
  Construct_Super(recharge: number = 0, ready: number = VOX_NONE, charging: number = VOX_NONE, impatient: number = VOX_NONE, suspend: number = VOX_NONE): void {
    throw new Untranslated('SuperClass::SuperClass')
  }

  // super.cpp:103
  Suspend(on: boolean): boolean {
    throw new Untranslated('SuperClass::Suspend')
  }

  // super.cpp:141
  Enable(onetime: boolean = false, player: boolean = false, quiet: boolean = false): boolean {
    throw new Untranslated('SuperClass::Enable')
  }

  // super.cpp:377
  Forced_Charge(player: boolean = false): void {
    throw new Untranslated('SuperClass::Forced_Charge')
  }

  // super.cpp:270
  AI(player: boolean = false): boolean {
    throw new Untranslated('SuperClass::AI')
  }

  // super.cpp:170
  Remove(forced: boolean = false): boolean {
    throw new Untranslated('SuperClass::Remove')
  }

  // super.cpp:346
  Impatient_Click(): void {
    throw new Untranslated('SuperClass::Impatient_Click')
  }

  // super.cpp:313
  Anim_Stage(): number {
    throw new Untranslated('SuperClass::Anim_Stage')
  }

  // super.cpp:237
  Discharged(player: boolean): boolean {
    throw new Untranslated('SuperClass::Discharged')
  }

  // super.h:56
  Is_Ready(): boolean {
    throw new Untranslated('SuperClass::Is_Ready')
  }

  // super.h:57
  Is_Present(): boolean {
    throw new Untranslated('SuperClass::Is_Present')
  }

  // super.h:58
  Is_One_Time(): boolean {
    throw new Untranslated('SuperClass::Is_One_Time')
  }

  // super.cpp:197
  Recharge(player: boolean = false): boolean {
    throw new Untranslated('SuperClass::Recharge')
  }
}

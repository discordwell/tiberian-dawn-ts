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

// Translated to TypeScript and changed: MISSION.CPP and its header.

import {
  ObjectClass, TCountDownTimerClass, Untranslated,
} from './all.ts'

export class MissionClass extends ObjectClass {
  Mission: number = 0 // MissionType, 1 byte
  SuspendedMission: number = 0 // MissionType, 1 byte
  MissionQueue: number = 0 // MissionType, 1 byte
  Status: number = 0 // 8 bits, with a sign
  Timer = new TCountDownTimerClass()
  static Missions: (string | null)[] = Array.from({ length: 22 }, () => null)

  // mission.cpp:67
  Construct_Mission(): void {
    throw new Untranslated('MissionClass::MissionClass')
  }

  // mission.h:73
  Destruct_Mission(): void {
    throw new Untranslated('MissionClass::~MissionClass')
  }

  // mission.cpp:137
  override Get_Mission(): number {
    throw new Untranslated('MissionClass::Get_Mission')
  }

  // mission.cpp:334
  Assign_Mission(order: number): void {
    throw new Untranslated('MissionClass::Assign_Mission')
  }

  // mission.cpp:300
  Commence(): boolean {
    throw new Untranslated('MissionClass::Commence')
  }

  // mission.cpp:188
  override AI(): void {
    throw new Untranslated('MissionClass::AI')
  }

  // mission.cpp:77
  Mission_Sleep(): number {
    throw new Untranslated('MissionClass::Mission_Sleep')
  }

  // mission.cpp:78
  Mission_Ambush(): number {
    throw new Untranslated('MissionClass::Mission_Ambush')
  }

  // mission.cpp:79
  Mission_Attack(): number {
    throw new Untranslated('MissionClass::Mission_Attack')
  }

  // mission.cpp:80
  Mission_Capture(): number {
    throw new Untranslated('MissionClass::Mission_Capture')
  }

  // mission.cpp:81
  Mission_Guard(): number {
    throw new Untranslated('MissionClass::Mission_Guard')
  }

  // mission.cpp:82
  Mission_Guard_Area(): number {
    throw new Untranslated('MissionClass::Mission_Guard_Area')
  }

  // mission.cpp:83
  Mission_Harvest(): number {
    throw new Untranslated('MissionClass::Mission_Harvest')
  }

  // mission.cpp:84
  Mission_Hunt(): number {
    throw new Untranslated('MissionClass::Mission_Hunt')
  }

  // mission.cpp:85
  Mission_Timed_Hunt(): number {
    throw new Untranslated('MissionClass::Mission_Timed_Hunt')
  }

  // mission.cpp:86
  Mission_Move(): number {
    throw new Untranslated('MissionClass::Mission_Move')
  }

  // mission.cpp:87
  Mission_Retreat(): number {
    throw new Untranslated('MissionClass::Mission_Retreat')
  }

  // mission.cpp:88
  Mission_Return(): number {
    throw new Untranslated('MissionClass::Mission_Return')
  }

  // mission.cpp:89
  Mission_Stop(): number {
    throw new Untranslated('MissionClass::Mission_Stop')
  }

  // mission.cpp:90
  Mission_Unload(): number {
    throw new Untranslated('MissionClass::Mission_Unload')
  }

  // mission.cpp:91
  Mission_Enter(): number {
    throw new Untranslated('MissionClass::Mission_Enter')
  }

  // mission.cpp:92
  Mission_Construction(): number {
    throw new Untranslated('MissionClass::Mission_Construction')
  }

  // mission.cpp:93
  Mission_Deconstruction(): number {
    throw new Untranslated('MissionClass::Mission_Deconstruction')
  }

  // mission.cpp:94
  Mission_Repair(): number {
    throw new Untranslated('MissionClass::Mission_Repair')
  }

  // mission.cpp:95
  Mission_Missile(): number {
    throw new Untranslated('MissionClass::Mission_Missile')
  }

  // mission.cpp:114
  Set_Mission(mission: number): void {
    throw new Untranslated('MissionClass::Set_Mission')
  }

  // mission.cpp:391
  static Mission_Name(mission: number): string | null {
    throw new Untranslated('MissionClass::Mission_Name')
  }

  // mission.cpp:361
  static Mission_From_Name(name: string | null): number {
    throw new Untranslated('MissionClass::Mission_From_Name')
  }

  // mission.cpp:414
  Override_Mission(mission: number, arg1: number, arg2: number): void {
    throw new Untranslated('MissionClass::Override_Mission')
  }

  // mission.cpp:438
  Restore_Mission(): boolean {
    throw new Untranslated('MissionClass::Restore_Mission')
  }
}

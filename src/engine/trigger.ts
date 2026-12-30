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

// Translated to TypeScript and changed: TRIGGER.CPP and its header.

import {
  Triggers, Untranslated, type ObjectClass, type TeamTypeClass,
} from './all.ts'

export class TriggerClass {
  Team: TeamTypeClass | null = null
  IsActive: boolean = false
  IsPersistant: number = 0
  AttachCount: number = 0
  Event: number = 0 // EventType, 1 byte
  Action: number = 0 // ActionType, 1 byte
  House: number = 0 // HousesType, 1 byte
  Data: number = 0
  DataCopy: number = 0
  Name: string = '' // char[5]

  /** C++ new: null when the heap is full. The C++ then does not evaluate the arguments: where one draws a random number, the caller asks Triggers.Avail() first. */
  static New(): TriggerClass | null {
    const object = Triggers.Allocate()
    if (object === null) return null
    object.IsActive = true
    object.Construct_Trigger()
    return object
  }

  // trigger.cpp:283
  Construct_Trigger(): void {
    throw new Untranslated('TriggerClass::TriggerClass')
  }

  // trigger.cpp:311
  Destruct_Trigger(): void {
    throw new Untranslated('TriggerClass::~TriggerClass')
  }

  /** C++ delete. */
  Delete(): void {
    this.Destruct_Trigger()
    this.IsActive = false
    Triggers.Free(this)
  }

  // trigger.cpp:335
  static Init(): void {
    throw new Untranslated('TriggerClass::Init')
  }

  // trigger.cpp:361
  Spring_Eventtype_Object(event: number, obj: ObjectClass | null): boolean {
    throw new Untranslated('TriggerClass::Spring')
  }

  // trigger.cpp:557
  Spring_Eventtype_Cell(event: number, cell: number): boolean {
    throw new Untranslated('TriggerClass::Spring')
  }

  // trigger.cpp:751
  Spring_Eventtype_Housestype_Long(event: number, house: number, data: number = 0): boolean {
    throw new Untranslated('TriggerClass::Spring')
  }

  // trigger.cpp:934
  Remove(): boolean {
    throw new Untranslated('TriggerClass::Remove')
  }

  // trigger.cpp:1029
  static Read_INI(buffer: string | null): void {
    throw new Untranslated('TriggerClass::Read_INI')
  }

  // trigger.cpp:1115
  Fill_In(name: string | null, entry: string | null): void {
    throw new Untranslated('TriggerClass::Fill_In')
  }

  // trigger.h:143
  static INI_Name(): string | null {
    throw new Untranslated('TriggerClass::INI_Name')
  }

  // trigger.cpp:1255
  static As_Pointer(name: string | null): TriggerClass | null {
    throw new Untranslated('TriggerClass::As_Pointer')
  }

  // trigger.h:165
  Get_Name(): string | null {
    throw new Untranslated('TriggerClass::Get_Name')
  }

  // trigger.h:166
  Set_Name(buf: string | null): void {
    throw new Untranslated('TriggerClass::Set_Name')
  }

  // trigger.cpp:1442
  As_Target(): number {
    throw new Untranslated('TriggerClass::As_Target')
  }

  // trigger.cpp:161
  static Event_Need_Object(event: number): boolean {
    throw new Untranslated('TriggerClass::Event_Need_Object')
  }

  // trigger.cpp:190
  static Event_Need_House(event: number): boolean {
    throw new Untranslated('TriggerClass::Event_Need_House')
  }

  // trigger.cpp:226
  static Event_Need_Data(event: number): boolean {
    throw new Untranslated('TriggerClass::Event_Need_Data')
  }

  // trigger.cpp:256
  static Action_Need_Team(action: number): boolean {
    throw new Untranslated('TriggerClass::Action_Need_Team')
  }

  // trigger.cpp:1337
  static Event_From_Name(name: string | null): number {
    throw new Untranslated('TriggerClass::Event_From_Name')
  }

  // trigger.cpp:1370
  static Name_From_Event(event: number): string | null {
    throw new Untranslated('TriggerClass::Name_From_Event')
  }

  // trigger.cpp:1391
  static Action_From_Name(name: string | null): number {
    throw new Untranslated('TriggerClass::Action_From_Name')
  }

  // trigger.cpp:1424
  static Name_From_Action(action: number): string | null {
    throw new Untranslated('TriggerClass::Name_From_Action')
  }
}

// trigger.cpp:1465
export function Do_All_To_Hunt(): void {
  throw new Untranslated('Do_All_To_Hunt')
}

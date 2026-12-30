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

// Translated to TypeScript and changed: EVENT.CPP and its header.

import {
  TARGET_NONE, Untranslated, type Frame, type MPlayerID, type SpecialClass,
} from './all.ts'

/**
 * The union EventClass::Data as one set of fields. An order uses those of its kind, and all objects and targets are TARGET numbers.
 * Where the C++ writes one member of the union and reads another, the owner of this file gives both one field and says so.
 */
export class EventDataClass {
  /** Target.Whom, NavCom.Whom, MegaMission.Whom */
  Whom = 0
  /** NavCom.Where */
  Where = 0
  /** MegaMission */
  Mission = 0
  Target = 0
  Destination = 0
  /** Specific.Type and Place.Type, an RTTIType */
  Type = 0
  /** Specific.ID, Special.ID */
  ID = 0
  /** Place.Cell, Special.Cell */
  Cell = 0
  /** General.Value */
  Value = 0
  /** Anim.What, Anim.Owner, Anim.Where */
  AnimWhat = 0
  AnimOwner = 0
  AnimWhere = 0
  /** Options.Data */
  Special: SpecialClass | null = null
}

export class EventClass {
  Type: number = 0 // EventType, 1 byte
  Frame: number = 0 // 27 bits, no sign
  ID: number = 0 // 4 bits, no sign
  IsExecuted: boolean = false
  MPlayerID: number = 0 // 8 bits, no sign
  Data = new EventDataClass()
  static EventLength = new Uint8Array(26)
  static EventNames: (string | null)[] = Array.from({ length: 26 }, () => null)

  // event.cpp:400
  Execute(): void {
    throw new Untranslated('EventClass::Execute')
  }
}

/** C++ `EventClass(...)`. ID and Frame are set as the C++ constructor sets them. */
export function EventClass_Special(data: SpecialClass): EventClass {
  throw new Untranslated('EventClass::EventClass')
}

/** C++ `EventClass(...)`. ID and Frame are set as the C++ constructor sets them. */
export function EventClass_Target(type: number, target: number): EventClass {
  throw new Untranslated('EventClass::EventClass')
}

/** C++ `EventClass(...)`. ID and Frame are set as the C++ constructor sets them. */
export function EventClass_Type(type: number): EventClass {
  throw new Untranslated('EventClass::EventClass')
}

/** C++ `EventClass(...)`. ID and Frame are set as the C++ constructor sets them. */
export function EventClass_Int(type: number, val: number): EventClass {
  throw new Untranslated('EventClass::EventClass')
}

/** C++ `EventClass(...)`. ID and Frame are set as the C++ constructor sets them. */
export function EventClass_Target_Target(type: number, src: number, dest: number): EventClass {
  throw new Untranslated('EventClass::EventClass')
}

/** C++ `EventClass(...)`. ID and Frame are set as the C++ constructor sets them. */
export function EventClass_Mission(src: number, mission: number, target: number = TARGET_NONE, destination: number = TARGET_NONE): EventClass {
  throw new Untranslated('EventClass::EventClass')
}

/** C++ `EventClass(...)`. ID and Frame are set as the C++ constructor sets them. */
export function EventClass_Rtti_Int(type: number, object: number, id: number): EventClass {
  throw new Untranslated('EventClass::EventClass')
}

/** C++ `EventClass(...)`. ID and Frame are set as the C++ constructor sets them. */
export function EventClass_Rtti_Cell(type: number, object: number, cell: number): EventClass {
  throw new Untranslated('EventClass::EventClass')
}

/** C++ `EventClass(...)`. ID and Frame are set as the C++ constructor sets them. */
export function EventClass_Int_Cell(type: number, id: number, cell: number): EventClass {
  throw new Untranslated('EventClass::EventClass')
}

/** C++ `EventClass(...)`. ID and Frame are set as the C++ constructor sets them. */
export function EventClass_Anim(anim: number, owner: number, coord: number): EventClass {
  throw new Untranslated('EventClass::EventClass')
}

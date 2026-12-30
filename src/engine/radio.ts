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

// Translated to TypeScript and changed: RADIO.CPP and its header.

import {
  MissionClass, Untranslated, type Ref, type TechnoClass,
} from './all.ts'

export class RadioClass extends MissionClass {
  LastMessage: number = 0 // RadioMessageType, 1 byte
  Radio: RadioClass | null = null
  static Messages: (string | null)[] = Array.from({ length: 33 }, () => null)

  // radio.h:82
  Construct_Radio(): void {
    throw new Untranslated('RadioClass::RadioClass')
  }

  // radio.h:84
  Destruct_Radio(): void {
    throw new Untranslated('RadioClass::~RadioClass')
  }

  // radio.h:89
  In_Radio_Contact(): boolean {
    throw new Untranslated('RadioClass::In_Radio_Contact')
  }

  // radio.h:90
  Radio_Off(): void {
    throw new Untranslated('RadioClass::Radio_Off')
  }

  // radio.h:91
  Contact_With_Whom(): TechnoClass | null {
    throw new Untranslated('RadioClass::Contact_With_Whom')
  }

  // radio.cpp:135
  override Receive_Message(from: RadioClass | null, message: number, param: Ref<number>): number {
    throw new Untranslated('RadioClass::Receive_Message')
  }

  // radio.cpp:191
  Transmit_Message_Radiomessagetype_Long_Radio(message: number, param: Ref<number> = { Value: 0 }, to: RadioClass | null = null): number {
    throw new Untranslated('RadioClass::Transmit_Message')
  }

  // radio.cpp:252
  Transmit_Message_Radiomessagetype_Radio(message: number, to: RadioClass | null): number {
    throw new Untranslated('RadioClass::Transmit_Message')
  }

  // radio.cpp:243
  override Limbo(): boolean {
    throw new Untranslated('RadioClass::Limbo')
  }
}

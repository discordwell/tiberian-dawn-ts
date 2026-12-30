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

// Translated to TypeScript and changed: OVERLAY.CPP and its header.

import {
  HOUSE_NONE, ObjectClass, Overlays, Untranslated, type ObjectTypeClass, type OverlayTypeClass,
} from './all.ts'

export class OverlayClass extends ObjectClass {
  static ToOwn: number = 0 // HousesType, 1 byte
  Class: OverlayTypeClass = null!

  /** C++ new: null when the heap is full. The C++ then does not evaluate the arguments: where one draws a random number, the caller asks Overlays.Avail() first. */
  static New(type: number, pos: number = -1, house: number = HOUSE_NONE): OverlayClass | null {
    const object = Overlays.Allocate()
    if (object === null) return null
    object.IsActive = true
    object.Construct_Overlay(type, pos, house)
    return object
  }

  // overlay.cpp:184
  Construct_Overlay(type: number, pos: number = -1, house: number = HOUSE_NONE): void {
    throw new Untranslated('OverlayClass::OverlayClass')
  }

  // overlay.h:61
  Destruct_Overlay(): void {
    throw new Untranslated('OverlayClass::~OverlayClass')
  }

  /** C++ delete. */
  override Delete(): void {
    this.Destruct_Overlay()
    this.IsActive = false
    Overlays.Free(this)
  }

  // overlay.h:63
  override What_Am_I(): number {
    throw new Untranslated('OverlayClass::What_Am_I')
  }

  // overlay.cpp:107
  static override Init(): void {
    throw new Untranslated('OverlayClass::Init')
  }

  // overlay.cpp:349
  static Read_INI(buffer: string | null): void {
    throw new Untranslated('OverlayClass::Read_INI')
  }

  // overlay.h:72
  static INI_Name(): string | null {
    throw new Untranslated('OverlayClass::INI_Name')
  }

  // overlay.cpp:212
  override Mark(mark: number): boolean {
    throw new Untranslated('OverlayClass::Mark')
  }

  // overlay.h:82
  override Class_Of(): ObjectTypeClass {
    throw new Untranslated('OverlayClass::Class_Of')
  }

  // overlay.h:83
  override Draw_It(arg0: number, arg1: number, arg2: number): void {
    throw new Untranslated('OverlayClass::Draw_It') // drawing
  }
}

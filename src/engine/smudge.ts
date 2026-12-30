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

// Translated to TypeScript and changed: SMUDGE.CPP and its header.

import {
  HOUSE_NONE, ObjectClass, Smudges, Untranslated, type ObjectTypeClass, type SmudgeTypeClass,
} from './all.ts'

export class SmudgeClass extends ObjectClass {
  static ToOwn: number = 0 // HousesType, 1 byte
  Class: SmudgeTypeClass = null!

  /** C++ new: null when the heap is full. The C++ then does not evaluate the arguments: where one draws a random number, the caller asks Smudges.Avail() first. */
  static New(type: number, pos: number = -1, house: number = HOUSE_NONE): SmudgeClass | null {
    const object = Smudges.Allocate()
    if (object === null) return null
    object.IsActive = true
    object.Construct_Smudge(type, pos, house)
    return object
  }

  // smudge.cpp:160
  Construct_Smudge(type: number, pos: number = -1, house: number = HOUSE_NONE): void {
    throw new Untranslated('SmudgeClass::SmudgeClass')
  }

  // smudge.h:63
  Destruct_Smudge(): void {
    throw new Untranslated('SmudgeClass::~SmudgeClass')
  }

  /** C++ delete. */
  override Delete(): void {
    this.Destruct_Smudge()
    this.IsActive = false
    Smudges.Free(this)
  }

  // smudge.h:64
  override What_Am_I(): number {
    throw new Untranslated('SmudgeClass::What_Am_I')
  }

  // smudge.cpp:188
  static override Init(): void {
    throw new Untranslated('SmudgeClass::Init')
  }

  // smudge.cpp:292
  static Read_INI(buffer: string | null): void {
    throw new Untranslated('SmudgeClass::Read_INI')
  }

  // smudge.h:73
  static INI_Name(): string | null {
    throw new Untranslated('SmudgeClass::INI_Name')
  }

  // smudge.h:79
  override Class_Of(): ObjectTypeClass {
    throw new Untranslated('SmudgeClass::Class_Of')
  }

  // smudge.cpp:216
  override Mark(mark: number): boolean {
    throw new Untranslated('SmudgeClass::Mark')
  }

  // smudge.h:81
  override Draw_It(arg0: number, arg1: number, arg2: number): void {
    throw new Untranslated('SmudgeClass::Draw_It') // drawing
  }

  // smudge.cpp:389
  Disown(cell: number): void {
    throw new Untranslated('SmudgeClass::Disown')
  }
}

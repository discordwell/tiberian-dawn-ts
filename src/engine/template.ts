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

// Translated to TypeScript and changed: TEMPLATE.CPP and its header.

import {
  ObjectClass, Templates, Untranslated, type ObjectTypeClass, type TemplateTypeClass,
} from './all.ts'

export class TemplateClass extends ObjectClass {
  Class: TemplateTypeClass = null!

  /** C++ new: null when the heap is full. The C++ then does not evaluate the arguments: where one draws a random number, the caller asks Templates.Avail() first. */
  static New(type: number, pos: number = -1): TemplateClass | null {
    const object = Templates.Allocate()
    if (object === null) return null
    object.IsActive = true
    object.Construct_Template(type, pos)
    return object
  }

  // template.cpp:405
  Construct_Template(type: number, pos: number = -1): void {
    throw new Untranslated('TemplateClass::TemplateClass')
  }

  // template.h:61
  Destruct_Template(): void {
    throw new Untranslated('TemplateClass::~TemplateClass')
  }

  /** C++ delete. */
  override Delete(): void {
    this.Destruct_Template()
    this.IsActive = false
    Templates.Free(this)
  }

  // template.h:63
  override What_Am_I(): number {
    throw new Untranslated('TemplateClass::What_Am_I')
  }

  // template.cpp:239
  static override Init(): void {
    throw new Untranslated('TemplateClass::Init')
  }

  // template.h:70
  override Class_Of(): ObjectTypeClass {
    throw new Untranslated('TemplateClass::Class_Of')
  }

  // template.h:71
  Icon_Number(cell: number): number {
    throw new Untranslated('TemplateClass::Icon_Number')
  }

  // template.h:81
  override Draw_It(arg0: number, arg1: number, arg2: number): void {
    throw new Untranslated('TemplateClass::Draw_It') // drawing
  }

  // template.cpp:268
  override Mark(mark: number): boolean {
    throw new Untranslated('TemplateClass::Mark')
  }

  // template.cpp:217
  override As_Target(): number {
    throw new Untranslated('TemplateClass::As_Target')
  }

  // template.cpp:108
  static Read_INI(buffer: string | null): void {
    throw new Untranslated('TemplateClass::Read_INI')
  }

  // template.h:98
  static INI_Name(): string | null {
    throw new Untranslated('TemplateClass::INI_Name')
  }
}

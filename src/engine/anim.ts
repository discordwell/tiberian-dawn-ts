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

// Translated to TypeScript and changed: ANIM.CPP and its header.

import {
  Anims, MARK_CHANGE, ObjectClass, StageClass, Untranslated, type AnimTypeClass, type ObjectTypeClass,
} from './all.ts'

export class AnimClass extends ObjectClass {
  Stage = new StageClass()
  Object: ObjectClass | null = null
  /** C++ `Owner`, which hides the function of ObjectClass. */
  OwnerHouse: number = 0 // HousesType, 1 byte
  Loops: number = 0 // 8 bits, no sign
  IsToDelete: boolean = false
  IsBrandNew: boolean = false
  IsAlternate: boolean = false
  IsInvisible: boolean = false
  Class: AnimTypeClass = null!
  Delay: number = 0 // 8 bits, no sign
  Accum: number = 0 // 8 bits, no sign

  /** C++ new: null when the heap is full. The C++ then does not evaluate the arguments: where one draws a random number, the caller asks Anims.Avail() first. */
  static New(animnum: number, coord: number, timedelay: number = 0, loop: number = 1, alt: boolean = false): AnimClass | null {
    const object = Anims.Allocate()
    if (object === null) return null
    object.IsActive = true
    object.Construct_Anim(animnum, coord, timedelay, loop, alt)
    return object
  }

  // anim.cpp:533
  Construct_Anim(animnum: number, coord: number, timedelay: number = 0, loop: number = 1, alt: boolean = false): void {
    throw new Untranslated('AnimClass::AnimClass')
  }

  // anim.cpp:601
  Destruct_Anim(): void {
    throw new Untranslated('AnimClass::~AnimClass')
  }

  /** C++ delete. */
  override Delete(): void {
    this.Destruct_Anim()
    this.IsActive = false
    Anims.Free(this)
  }

  // anim.h:59
  override What_Am_I(): number {
    throw new Untranslated('AnimClass::What_Am_I')
  }

  // anim.cpp:450
  static override Init(): void {
    throw new Untranslated('AnimClass::Init')
  }

  // anim.cpp:809
  Attach_To(obj: ObjectClass | null): void {
    throw new Untranslated('AnimClass::Attach_To')
  }

  // anim.h:67
  Make_Invisible(): void {
    throw new Untranslated('AnimClass::Make_Invisible')
  }

  // anim.h:69
  Can_Place_Here(arg0: number): boolean {
    throw new Untranslated('AnimClass::Can_Place_Here')
  }

  // anim.cpp:305
  override Mark(mark: number = MARK_CHANGE): boolean {
    throw new Untranslated('AnimClass::Mark')
  }

  // anim.cpp:207
  override Render(forced: boolean): boolean {
    throw new Untranslated('AnimClass::Render')
  }

  // anim.cpp:182
  override Center_Coord(): number {
    throw new Untranslated('AnimClass::Center_Coord')
  }

  // anim.cpp:149
  override Sort_Y(): number {
    throw new Untranslated('AnimClass::Sort_Y')
  }

  // anim.cpp:840
  override In_Which_Layer(): number {
    throw new Untranslated('AnimClass::In_Which_Layer')
  }

  // anim.h:75
  override Class_Of(): ObjectTypeClass {
    throw new Untranslated('AnimClass::Class_Of')
  }

  // anim.cpp:426
  Occupy_List_Void(): readonly number[] | null {
    throw new Untranslated('AnimClass::Occupy_List')
  }

  // anim.cpp:333
  override Overlap_List(): readonly number[] | null {
    throw new Untranslated('AnimClass::Overlap_List')
  }

  // anim.cpp:235
  override Draw_It(x: number, y: number, window: number): void {
    throw new Untranslated('AnimClass::Draw_It') // drawing
  }

  // anim.cpp:660
  override AI(): void {
    throw new Untranslated('AnimClass::AI')
  }

  // anim.cpp:1110
  override As_Target(): number {
    throw new Untranslated('AnimClass::As_Target')
  }

  // anim.cpp:1168
  override Detach(target: number, all: boolean): void {
    throw new Untranslated('AnimClass::Detach')
  }

  // anim.cpp:919
  Middle(): void {
    throw new Untranslated('AnimClass::Middle')
  }

  // anim.cpp:867
  Start(): void {
    throw new Untranslated('AnimClass::Start')
  }

  // anim.cpp:1127
  Adjust_Coord(coord: number): number {
    throw new Untranslated('AnimClass::Adjust_Coord')
  }
}

// anim.cpp:119
export function Shorten_Attached_Anims(obj: ObjectClass | null): void {
  throw new Untranslated('Shorten_Attached_Anims')
}

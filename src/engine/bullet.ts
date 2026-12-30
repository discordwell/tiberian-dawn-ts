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

// Translated to TypeScript and changed: BULLET.CPP and its header.

import {
  Bullets, DIR_N, FacingClass, FlyClass, FuseClass, MARK_CHANGE, ObjectClass, Untranslated, type BulletTypeClass, type ObjectTypeClass, type TechnoClass,
} from './all.ts'

export class BulletClass extends ObjectClass {
  Fly = new FlyClass()
  Fuse = new FuseClass()
  Class: BulletTypeClass = null!
  Payback: TechnoClass | null = null
  PrimaryFacing = new FacingClass()
  IsInaccurate: boolean = false
  IsToAnimate: boolean = false
  Altitude: number = 0
  Riser: number = 0 // 8 bits, with a sign
  TarCom: number = 0 // TARGET
  IsLocked: boolean = false

  /** C++ new: null when the heap is full. The C++ then does not evaluate the arguments: where one draws a random number, the caller asks Bullets.Avail() first. */
  static New(id: number): BulletClass | null {
    const object = Bullets.Allocate()
    if (object === null) return null
    object.IsActive = true
    object.Construct_Bullet(id)
    return object
  }

  // bullet.cpp:194
  Construct_Bullet(id: number): void {
    throw new Untranslated('BulletClass::BulletClass')
  }

  // bullet.h:79
  Destruct_Bullet(): void {
    throw new Untranslated('BulletClass::~BulletClass')
  }

  /** C++ delete. */
  override Delete(): void {
    this.Destruct_Bullet()
    this.IsActive = false
    Bullets.Free(this)
  }

  // bullet.h:80
  override What_Am_I(): number {
    throw new Untranslated('BulletClass::What_Am_I')
  }

  // bullet.cpp:570
  static override Init(): void {
    throw new Untranslated('BulletClass::Init')
  }

  // bullet.h:87
  Assign_Target(target: number): void {
    throw new Untranslated('BulletClass::Assign_Target')
  }

  // bullet.cpp:634
  override Unlimbo(coord: number, dir: number = DIR_N): boolean {
    throw new Untranslated('BulletClass::Unlimbo')
  }

  // bullet.h:89
  override In_Which_Layer(): number {
    throw new Untranslated('BulletClass::In_Which_Layer')
  }

  // bullet.h:90
  override Class_Of(): ObjectTypeClass {
    throw new Untranslated('BulletClass::Class_Of')
  }

  // bullet.cpp:601
  override Detach(target: number, all: boolean): void {
    throw new Untranslated('BulletClass::Detach')
  }

  // bullet.cpp:496
  override Draw_It(x: number, y: number, window: number): void {
    throw new Untranslated('BulletClass::Draw_It') // drawing
  }

  // bullet.cpp:281
  override Mark(mark: number = MARK_CHANGE): boolean {
    throw new Untranslated('BulletClass::Mark')
  }

  // bullet.cpp:310
  override AI(): void {
    throw new Untranslated('BulletClass::AI')
  }

  // bullet.cpp:227
  Occupy_List_Void(): readonly number[] | null {
    throw new Untranslated('BulletClass::Occupy_List')
  }

  // bullet.h:96
  override Overlap_List(): readonly number[] | null {
    throw new Untranslated('BulletClass::Overlap_List')
  }

  // bullet.cpp:781
  override As_Target(): number {
    throw new Untranslated('BulletClass::As_Target')
  }
}

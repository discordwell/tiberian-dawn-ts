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

// Translated to TypeScript and changed: FACTORY.CPP and its header.

import {
  Factories, StageClass, Untranslated, type HouseClass, type TechnoClass, type TechnoTypeClass,
} from './all.ts'

export class FactoryClass {
  Stage = new StageClass()
  IsActive: boolean = false
  IsSuspended: boolean = false
  IsDifferent: boolean = false
  Balance: number = 0
  OriginalBalance: number = 0
  Object: TechnoClass | null = null
  SpecialItem: number = 0
  House: HouseClass = null!

  /** C++ new: null when the heap is full. The C++ then does not evaluate the arguments: where one draws a random number, the caller asks Factories.Avail() first. */
  static New(): FactoryClass | null {
    const object = Factories.Allocate()
    if (object === null) return null
    object.IsActive = true
    object.Construct_Factory()
    return object
  }

  // factory.cpp:108
  Construct_Factory(): void {
    throw new Untranslated('FactoryClass::FactoryClass')
  }

  // factory.cpp:136
  Destruct_Factory(): void {
    throw new Untranslated('FactoryClass::~FactoryClass')
  }

  /** C++ delete. */
  Delete(): void {
    this.Destruct_Factory()
    this.IsActive = false
    Factories.Free(this)
  }

  // factory.cpp:160
  static Init(): void {
    throw new Untranslated('FactoryClass::Init')
  }

  // factory.cpp:556
  Abandon(): boolean {
    throw new Untranslated('FactoryClass::Abandon')
  }

  // factory.cpp:727
  Completed(): boolean {
    throw new Untranslated('FactoryClass::Completed')
  }

  // factory.cpp:321
  Has_Changed(): boolean {
    throw new Untranslated('FactoryClass::Has_Changed')
  }

  // factory.cpp:631
  Has_Completed(): boolean {
    throw new Untranslated('FactoryClass::Has_Completed')
  }

  // factory.h:67
  Is_Building(): boolean {
    throw new Untranslated('FactoryClass::Is_Building')
  }

  // factory.cpp:352
  Set_Technotype_House(object: TechnoTypeClass, house: HouseClass): boolean {
    throw new Untranslated('FactoryClass::Set')
  }

  // factory.cpp:403
  Set_Int_House(type: number, house: HouseClass): boolean {
    throw new Untranslated('FactoryClass::Set')
  }

  // factory.cpp:509
  Start(): boolean {
    throw new Untranslated('FactoryClass::Start')
  }

  // factory.cpp:481
  Suspend(): boolean {
    throw new Untranslated('FactoryClass::Suspend')
  }

  // factory.cpp:609
  Completion(): number {
    throw new Untranslated('FactoryClass::Completion')
  }

  // factory.cpp:658
  Get_Object(): TechnoClass | null {
    throw new Untranslated('FactoryClass::Get_Object')
  }

  // factory.cpp:675
  Get_Special_Item(): number {
    throw new Untranslated('FactoryClass::Get_Special_Item')
  }

  // factory.cpp:233
  AI(): void {
    throw new Untranslated('FactoryClass::AI')
  }

  // factory.cpp:450
  Set_Techno(object: TechnoClass): void {
    throw new Untranslated('FactoryClass::Set')
  }

  // factory.h:77
  Get_House(): HouseClass | null {
    throw new Untranslated('FactoryClass::Get_House')
  }

  // factory.cpp:696
  Cost_Per_Tick(): number {
    throw new Untranslated('FactoryClass::Cost_Per_Tick')
  }
}

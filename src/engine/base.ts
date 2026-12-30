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

// Translated to TypeScript and changed: BASE.CPP and its header.

import {
  STRUCT_NONE, Untranslated, type BuildingClass,
} from './all.ts'

export class BaseNodeClass {
  Type: number = 0 // StructType, 1 byte
  Coord: number = 0 // COORDINATE

  // base.h:47
  Construct_BaseNode(): void {
    throw new Untranslated('BaseNodeClass::BaseNodeClass')
  }
}

export class BaseClass {
  Nodes: BaseNodeClass[] = []
  House: number = 0 // HousesType, 1 byte

  // base.h:68
  Construct_Base(): void {
    throw new Untranslated('BaseClass::BaseClass')
  }

  // base.h:74
  Init(): void {
    throw new Untranslated('BaseClass::Init')
  }

  // base.cpp:136
  Read_INI(buffer: string | null): void {
    throw new Untranslated('BaseClass::Read_INI')
  }

  // base.h:81
  static INI_Name(): string | null {
    throw new Untranslated('BaseClass::INI_Name')
  }

  // base.cpp:365
  Is_Built(index: number): boolean {
    throw new Untranslated('BaseClass::Is_Built')
  }

  // base.cpp:390
  Get_Building(index: number): BuildingClass | null {
    throw new Untranslated('BaseClass::Get_Building')
  }

  // base.cpp:437
  Is_Node(obj: BuildingClass | null): boolean {
    throw new Untranslated('BaseClass::Is_Node')
  }

  // base.cpp:462
  Get_Node_Building(obj: BuildingClass | null): BaseNodeClass | null {
    throw new Untranslated('BaseClass::Get_Node')
  }

  // base.h:106
  Get_Node_Int(index: number): BaseNodeClass | null {
    throw new Untranslated('BaseClass::Get_Node')
  }

  // base.cpp:491
  Next_Buildable(type: number = STRUCT_NONE): BaseNodeClass | null {
    throw new Untranslated('BaseClass::Next_Buildable')
  }
}

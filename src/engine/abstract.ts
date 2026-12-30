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

// Translated to TypeScript and changed: ABSTRACT.CPP and its header.

import {
  FACING_NONE, Untranslated, type Direction_Cell, type Distance_Cell,
} from './all.ts'

export class AbstractClass {
  Coord: number = 0 // COORDINATE
  IsActive: boolean = false

  // abstract.h:69
  Construct_Abstract(): void {
    throw new Untranslated('AbstractClass::AbstractClass')
  }

  // abstract.h:71
  Destruct_Abstract(): void {
    throw new Untranslated('AbstractClass::~AbstractClass')
  }

  /** C++ delete, which is virtual. */
  Delete(): void {
    throw new Error('delete of an abstract object')
  }

  // abstract.h:76
  Owner(): number {
    throw new Untranslated('AbstractClass::Owner')
  }

  // abstract.h:81
  Center_Coord(): number {
    throw new Untranslated('AbstractClass::Center_Coord')
  }

  // abstract.h:82
  Target_Coord(): number {
    throw new Untranslated('AbstractClass::Target_Coord')
  }

  // abstract.h:88
  Direction_Abstract(object: AbstractClass | null): number {
    throw new Untranslated('AbstractClass::Direction')
  }

  // abstract.h:89
  Direction_Coordinate(coord: number): number {
    throw new Untranslated('AbstractClass::Direction')
  }

  // abstract.h:90
  Direction_Target(target: number): number {
    throw new Untranslated('AbstractClass::Direction')
  }

  // abstract.h:91
  Direction_Cell(cell: number): number {
    throw new Untranslated('AbstractClass::Direction')
  }

  // abstract.cpp:58
  Distance_Target(target: number): number {
    throw new Untranslated('AbstractClass::Distance')
  }

  // abstract.h:93
  Distance_Coordinate(coord: number): number {
    throw new Untranslated('AbstractClass::Distance')
  }

  // abstract.h:94
  Distance_Cell(cell: number): number {
    throw new Untranslated('AbstractClass::Distance')
  }

  // abstract.h:95
  Distance_Abstract(object: AbstractClass | null): number {
    throw new Untranslated('AbstractClass::Distance')
  }

  // abstract.h:100
  Can_Enter_Cell(arg0: number, arg1: number = FACING_NONE): number {
    throw new Untranslated('AbstractClass::Can_Enter_Cell')
  }

  // abstract.h:105
  AI(): void {
    throw new Untranslated('AbstractClass::AI')
  }
}

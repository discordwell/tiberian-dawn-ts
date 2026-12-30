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

// Translated to TypeScript and changed: UTRACKER.CPP and its header.

import {
  Untranslated,
} from './all.ts'

export class UnitTrackerClass {
  UnitTotals: Int32Array = new Int32Array(0)
  UnitCount: number = 0
  InNetworkFormat: number = 0

  // utracker.cpp:82
  Construct_UnitTracker(unit_count: number): void {
    throw new Untranslated('UnitTrackerClass::UnitTrackerClass')
  }

  // utracker.cpp:126
  Increment_Unit_Total(unit_type: number): void {
    throw new Untranslated('UnitTrackerClass::Increment_Unit_Total')
  }

  // utracker.cpp:146
  Decrement_Unit_Total(unit_type: number): void {
    throw new Untranslated('UnitTrackerClass::Decrement_Unit_Total')
  }

  // utracker.cpp:186
  Clear_Unit_Total(): void {
    throw new Untranslated('UnitTrackerClass::Clear_Unit_Total')
  }

  // utracker.h:57
  Get_Unit_Total(unit_type: number): number {
    throw new Untranslated('UnitTrackerClass::Get_Unit_Total')
  }

  // utracker.cpp:166
  Get_All_Totals(): unknown {
    throw new Untranslated('UnitTrackerClass::Get_All_Totals')
  }

  // utracker.h:59
  Get_Unit_Count(): number {
    throw new Untranslated('UnitTrackerClass::Get_Unit_Count')
  }
}

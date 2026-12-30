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

/** Counts by type what a house built, lost or destroyed. Only the statistics of a network game read it. */
export class UnitTrackerClass {
  UnitTotals: Int32Array = new Int32Array(0)
  UnitCount: number = 0
  InNetworkFormat: number = 0

  Construct_UnitTracker(unit_count: number): void {
    this.UnitTotals = new Int32Array(unit_count)
    this.UnitCount = unit_count
    this.InNetworkFormat = 0
    this.Clear_Unit_Total()
  }

  Increment_Unit_Total(unit_type: number): void {
    this.UnitTotals[unit_type]!++
  }

  Decrement_Unit_Total(unit_type: number): void {
    this.UnitTotals[unit_type]!--
  }

  Clear_Unit_Total(): void {
    this.UnitTotals.fill(0)
  }

  Get_All_Totals(): Int32Array {
    return this.UnitTotals
  }

  Get_Unit_Count(): number {
    return this.UnitCount
  }
}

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

// Translated to TypeScript and changed: INI.CPP and its header.

import {
  SCEN_DIR_NONE, SCEN_VAR_NONE, Untranslated, type ObjectClass,
} from './all.ts'

// ini.cpp:84
export function Set_Scenario_Name(buf: string | null, scenario: number, player: number, dir: number = SCEN_DIR_NONE, var_: number = SCEN_VAR_NONE): void {
  throw new Untranslated('Set_Scenario_Name')
}

// ini.cpp:210
export function Read_Scenario_Ini(root: string | null, fresh: boolean = true): boolean {
  throw new Untranslated('Read_Scenario_Ini')
}

// ini.cpp:726
export function Assign_Houses(): void {
  throw new Untranslated('Assign_Houses')
}

// ini.cpp:865
export function Remove_AI_Players(): void {
  throw new Untranslated('Remove_AI_Players')
}

// ini.cpp:926
export function Create_Units(): void {
  throw new Untranslated('Create_Units')
}

// ini.cpp:1290
export function Scan_Place_Object(obj: ObjectClass | null, cell: number): number {
  throw new Untranslated('Scan_Place_Object')
}

// ini.cpp:1398
export function Sort_Cells(cells: readonly number[] | null, numcells: number, outcells: readonly number[] | null): void {
  throw new Untranslated('Sort_Cells')
}

// ini.cpp:1452
export function Furthest_Cell(cells: readonly number[] | null, numcells: number, tcells: readonly number[] | null, numtcells: number): number {
  throw new Untranslated('Furthest_Cell')
}

// ini.cpp:1514
export function Clip_Scatter(cell: number, maxdist: number): number {
  throw new Untranslated('Clip_Scatter')
}

// ini.cpp:1589
export function Clip_Move(cell: number, facing: number, dist: number): number {
  throw new Untranslated('Clip_Move')
}

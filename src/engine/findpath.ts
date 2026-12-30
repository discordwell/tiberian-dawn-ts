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

// Translated to TypeScript and changed: FINDPATH.CPP and its header.

import {
  Untranslated, type FootClass, type PathType, type Ref,
} from './all.ts'

// findpath.cpp:123
export function Opposite(face: number): number {
  throw new Untranslated('Opposite')
}

// findpath.cpp:153
export function Next_Direction(facing: number, dir: number): number {
  throw new Untranslated('Next_Direction')
}

// findpath.cpp:207
export function Point_Relative_To_Line(x: number, z: number, x1: number, z1: number, x2: number, z2: number): number {
  throw new Untranslated('Point_Relative_To_Line')
}

// findpath.cpp:1193
export function Optimize_Moves(foot: FootClass, path: PathType | null, threshhold: number): number {
  throw new Untranslated('FootClass::Optimize_Moves')
}

// findpath.cpp:1371
export function Safety_Point(foot: FootClass, src: number, dst: number, start: number, max: number): number {
  throw new Untranslated('FootClass::Safety_Point')
}

// findpath.cpp:1431
export function Passable_Cell(foot: FootClass, cell: number, face: number, threat: number, threshhold: number): number {
  throw new Untranslated('FootClass::Passable_Cell')
}

// findpath.cpp:529
export function Find_Path(foot: FootClass, dest: number, final_moves: unknown, maxlen: number, threshhold: number): PathType | null {
  throw new Untranslated('FootClass::Find_Path')
}

// findpath.cpp:923
export function Follow_Edge(foot: FootClass, start: number, target: number, path: PathType | null, search: number, olddir: number, threat: number, threat_stage: number, max_cells: number, threshhold: number): boolean {
  throw new Untranslated('FootClass::Follow_Edge')
}

// findpath.cpp:329
export function Register_Cell(foot: FootClass, path: PathType | null, cell: number, dir: number, cost: number, threshhold: number): boolean {
  throw new Untranslated('FootClass::Register_Cell')
}

// findpath.cpp:240
export function Unravel_Loop(foot: FootClass, path: PathType | null, cell: Ref<number>, dir: Ref<number>, sx: number, sy: number, dx: number, dy: number, threshhold: number): boolean {
  throw new Untranslated('FootClass::Unravel_Loop')
}

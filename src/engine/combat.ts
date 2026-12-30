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

// Translated to TypeScript and changed: COMBAT.CPP and its header.

import {
  Untranslated, type TechnoClass,
} from './all.ts'

// combat.cpp:72
export function Modify_Damage(damage: number, warhead: number, armor: number, distance: number): number {
  throw new Untranslated('Modify_Damage')
}

// combat.cpp:132
export function Explosion_Damage(coord: number, strength: number, source: TechnoClass | null, warhead: number): void {
  throw new Untranslated('Explosion_Damage')
}

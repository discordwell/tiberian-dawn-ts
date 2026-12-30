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

// Translated to TypeScript and changed: REINF.CPP and its header.

import {
  TMISSION_NONE, Untranslated, type HouseClass, type TeamTypeClass, type TechnoTypeClass,
} from './all.ts'

// reinf.cpp:63
export function Do_Reinforcements(teamtype: TeamTypeClass | null): boolean {
  throw new Untranslated('Do_Reinforcements')
}

// reinf.cpp:460
export function Create_Special_Reinforcement(house: HouseClass | null, type: TechnoTypeClass | null, another: TechnoTypeClass | null, mission: number = TMISSION_NONE, argument: number = 0): boolean {
  throw new Untranslated('Create_Special_Reinforcement')
}

// reinf.cpp:580
export function Create_Air_Reinforcement(house: HouseClass | null, air: number, number: number, mission: number, tarcom: number, navcom: number): number {
  throw new Untranslated('Create_Air_Reinforcement')
}

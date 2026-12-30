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

// Translated to TypeScript and changed: MAPSEL.CPP, what the player may choose on the map between two missions. How it looks is in src/browser/draw/mapsel.ts.

import { G, HOUSE_GOOD, SCEN_DIR_EAST, SCEN_DIR_NONE, SCEN_DIR_WEST, SCEN_VAR_A, SCEN_VAR_B, SCEN_VAR_C, SCEN_VAR_NONE } from './all.ts'

const SDE = SCEN_DIR_EAST
const SDW = SCEN_DIR_WEST
const SDN = SCEN_DIR_NONE
const SVA = SCEN_VAR_A
const SVB = SCEN_VAR_B
const SVC = SCEN_VAR_C
const SVN = SCEN_VAR_NONE

/** One for a mission in the east, where nearly all are, and one for a mission in the west. */
export type EastWest<T> = readonly [east: T, west: T]
export type Three = readonly [number, number, number]

/** What comes after a mission: how many countries there are to choose from, and the direction and the variant of the mission in each. */
const CountryArray: readonly (readonly [Choices: EastWest<number>, CountryDir: EastWest<Three>, CountryVariant: EastWest<Three>])[] = [
  // GDI, from mission 1
  [[1, 1], [[SDE, SDN, SDN], [SDN, SDN, SDN]], [[SVA, SVN, SVN], [SVN, SVN, SVN]]],
  [[1, 1], [[SDE, SDN, SDN], [SDN, SDN, SDN]], [[SVA, SVN, SVN], [SVN, SVN, SVN]]],
  [[3, 3], [[SDW, SDW, SDE], [SDN, SDN, SDN]], [[SVA, SVB, SVA], [SVN, SVN, SVN]]],
  [[2, 2], [[SDE, SDE, SDN], [SDW, SDW, SDN]], [[SVA, SVA, SVN], [SVA, SVB, SVN]]],
  [[2, 2], [[SDE, SDE, SDN], [SDE, SDE, SDN]], [[SVA, SVA, SVN], [SVA, SVA, SVN]]],
  [[2, 2], [[SDE, SDE, SDN], [SDE, SDE, SDN]], [[SVA, SVA, SVN], [SVA, SVA, SVN]]],
  [[2, 2], [[SDE, SDE, SDN], [SDN, SDN, SDN]], [[SVA, SVB, SVN], [SVN, SVN, SVN]]],
  [[1, 1], [[SDE, SDN, SDN], [SDN, SDN, SDN]], [[SVA, SVN, SVN], [SVN, SVN, SVN]]],
  [[2, 1], [[SDE, SDE, SDN], [SDN, SDN, SDN]], [[SVA, SVB, SVN], [SVN, SVN, SVN]]],
  [[1, 1], [[SDE, SDN, SDN], [SDN, SDN, SDN]], [[SVA, SVN, SVN], [SVN, SVN, SVN]]],
  [[2, 1], [[SDE, SDE, SDN], [SDN, SDN, SDN]], [[SVA, SVB, SVN], [SVN, SVN, SVN]]],
  [[2, 1], [[SDE, SDE, SDN], [SDN, SDN, SDN]], [[SVA, SVB, SVN], [SVN, SVN, SVN]]],
  [[1, 1], [[SDE, SDN, SDN], [SDN, SDN, SDN]], [[SVA, SVN, SVN], [SVN, SVN, SVN]]],
  [[3, 1], [[SDE, SDE, SDE], [SDN, SDN, SDN]], [[SVA, SVB, SVC], [SVN, SVN, SVN]]],
  // Nod, from mission 1
  [[2, 1], [[SDE, SDE, SDN], [SDN, SDN, SDN]], [[SVA, SVB, SVN], [SVN, SVN, SVN]]],
  [[2, 1], [[SDE, SDE, SDN], [SDN, SDN, SDN]], [[SVA, SVB, SVN], [SVN, SVN, SVN]]],
  [[2, 1], [[SDE, SDE, SDN], [SDN, SDN, SDN]], [[SVA, SVB, SVN], [SVN, SVN, SVN]]],
  [[1, 1], [[SDE, SDN, SDN], [SDN, SDN, SDN]], [[SVA, SVN, SVN], [SVN, SVN, SVN]]],
  [[3, 1], [[SDE, SDE, SDE], [SDN, SDN, SDN]], [[SVA, SVB, SVC], [SVN, SVN, SVN]]],
  [[3, 1], [[SDE, SDE, SDE], [SDN, SDN, SDN]], [[SVA, SVB, SVC], [SVN, SVN, SVN]]],
  [[2, 1], [[SDE, SDE, SDN], [SDN, SDN, SDN]], [[SVA, SVB, SVN], [SVN, SVN, SVN]]],
  [[1, 1], [[SDE, SDN, SDN], [SDN, SDN, SDN]], [[SVA, SVN, SVN], [SVN, SVN, SVN]]],
  [[2, 1], [[SDE, SDE, SDN], [SDN, SDN, SDN]], [[SVA, SVB, SVN], [SVN, SVN, SVN]]],
  [[2, 1], [[SDE, SDE, SDN], [SDN, SDN, SDN]], [[SVA, SVB, SVN], [SVN, SVN, SVN]]],
  [[1, 1], [[SDE, SDN, SDN], [SDN, SDN, SDN]], [[SVA, SVN, SVN], [SVN, SVN, SVN]]],
  [[3, 1], [[SDE, SDE, SDE], [SDN, SDN, SDN]], [[SVA, SVB, SVC], [SVN, SVN, SVN]]],
]

/** The row of a mission in this list, and in the one of src/browser/draw/mapsel.ts. */
export const Country_Row = (): number => G.Scenario - 1 + (G.PlayerPtr!.Class.House === HOUSE_GOOD ? 0 : 14)

/** So many countries there are to choose from after this mission. After the last one of a side there is no map. */
export function Country_Choices(): number {
  if (G.Scenario === (G.PlayerPtr!.Class.House === HOUSE_GOOD ? 15 : 13)) return 0
  return CountryArray[Country_Row()][0][G.ScenDir]
}

/** The player has chosen. The next mission is the one after G.Scenario, in the direction ScenDir and the variant ScenVar. */
export function Choose_Country(selection: number): void {
  const [, CountryDir, CountryVariant] = CountryArray[Country_Row()]
  G.ScenVar = CountryVariant[G.ScenDir][selection]
  G.ScenDir = CountryDir[G.ScenDir][selection]
}

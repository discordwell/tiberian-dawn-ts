// Engineers of the enemy who hunt, attack a base with their team and guard an area, soldiers who lie in ambush, harvesters that are told to guard, a woman who is sent somewhere, and a new refinery
// on whose free cell a car stands.
//
//   node judge/plays/generate.ts SCJ04EA -plan win -ticks 7000 -script judge/plays/reach/thieves.ts -out judge/orders/SCJ04EA-thieves.txt

import * as td from '../../../src/engine/all.ts'
import type { Foot, General, Script } from '../general.ts'
import { alone, at, build, building, EMPTY, lines, man, ME, team, trigger, unit } from './stage.ts'

const [FOE, THIRD] = ['BadGuy', 'GoodGuy']
export const change = `${EMPTY}
[${ME}] Credits=300
[Waypoints] 0=${at(36, 31)}
[Waypoints] 1=${at(50, 28)}
${team('base', FOE, ['E6:3'], ['Attack Base:20'])}
${team('men', FOE, ['E6:1', 'E1:2'], ['Attack Units:20'])}
${team('hunt', FOE, ['E6:2'], ['Move:0', 'Defend Base:20'])}
${['base', 'men', 'hunt'].map((name, i) => trigger(`T${i}`, 'Time', 'Create Team', 1 + 2 * i, FOE, name)).join('')}
${lines('STRUCTURES', [
  building(ME, 'FACT', 30, 33), building(ME, 'NUK2', 34, 33), building(ME, 'NUK2', 26, 34), building(ME, 'SILO', 40, 30), building(ME, 'HQ', 44, 34), building(ME, 'NUKE', 48, 32),
  building(FOE, 'HAND', 55, 28), building(FOE, 'NUKE', 58, 32), building(THIRD, 'NUKE', 52, 38),
])}
${lines('INFANTRY', [
  man(ME, 'E1', 41, 32), man(ME, 'C3', 33, 36), man(ME, 'C5', 34, 36), man(ME, 'E1', 47, 34),
  man(FOE, 'E6', 53, 30, 0, 'Hunt'), man(FOE, 'E6', 53, 33, 0, 'Area Guard'), man(FOE, 'E6', 52, 31, 1, 'Attack'), ...[1, 2, 3].map((spot) => man(FOE, 'E6', 54, 31, spot)), man(FOE, 'E1', 50, 36, 0, 'Ambush'), man(FOE, 'E1', 44, 30, 0, 'Ambush'),
  man(THIRD, 'E1', 51, 37, 0, 'Hunt'), man(THIRD, 'E6', 54, 37, 0, 'Hunt'),
])}
${lines('UNITS', [unit(ME, 'HARV', 37, 34, 'Area Guard'), unit(FOE, 'HARV', 56, 34, 'Area Guard'), unit(ME, 'JEEP', 41, 41), unit(ME, 'JEEP', 43, 41), unit(FOE, 'BGGY', 52, 27, 'Ambush')])}
`

export default function* (g: General): Script {
  alone(g)
  const { hands } = g
  yield* g.wait(20)
  const women = g.take(/^C[35]$/) as Foot[]
  const cars = g.take(/^JEEP$/) as Foot[]
  hands.click([women[0]!], at(32, 38))
  hands.click([women[1]!], at(34, 38))
  // The car drives onto the cell of the refinery that its harvester comes out on
  yield* build(g, td.STRUCT_REFINERY, at(42, 37))
  const refinery = g.buildings.find((o) => o.Class.Type === td.STRUCT_REFINERY)
  if (refinery) hands.click(cars, td.Coord_Cell(td.Adjacent_Coord(refinery.Center_Coord(), td.FACING_SW)), { alt: true })
  yield* g.wait(5500)
}

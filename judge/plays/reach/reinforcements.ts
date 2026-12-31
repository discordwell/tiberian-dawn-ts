// Reinforcements of every kind over every edge of the map, for the player and for others: by land, boat, helicopter and plane, with a team that has orders and without, and teams with every order there is.
//
//   node judge/plays/generate.ts SCJ04EA -plan win -ticks 20000 -script judge/plays/reach/reinforcements.ts -out judge/orders/SCJ04EA-reinforcements.txt

import type { General, Script } from '../general.ts'
import { at, building, EMPTY, lines, man, ME, team, trigger, unit } from './stage.ts'

const TEAMS: readonly (readonly [house: string, people: readonly string[], orders: readonly string[]])[] = [
  // The player's, which also come without orders
  [ME, ['LST:1', 'E1:5'], []], [ME, ['TRAN:1', 'E1:3'], []], [ME, ['MTNK:2', 'E1:3'], []], [ME, ['BOAT:1'], []], [ME, ['TRAN:1'], []], [ME, ['ORCA:1'], []], [ME, ['A10:2'], []], [ME, ['C17:1', 'BGGY:1'], []],
  [ME, ['LST:1', 'MTNK:1'], ['Move:1']], [ME, ['TRAN:1', 'E6:2'], ['Move:2', 'Unload:2']], [ME, ['APC:1', 'E3:3'], ['Move:1', 'Unload:1', 'Guard:3']],
  // The enemy's
  ['BadGuy', ['C17:1', 'LTNK:1'], ['Unload:0', 'Attack Base:20']], ['BadGuy', ['HELI:2'], ['Attack Units:20']], ['BadGuy', ['TRAN:1', 'E3:4'], ['Move:3', 'Unload:3', 'Attack Base:40']],
  ['BadGuy', ['LST:1', 'FTNK:1'], ['Attack Units:30']], ['BadGuy', ['A10:1'], ['Attack Units:30']], ['BadGuy', ['BOAT:1'], ['Guard:10']], ['GoodGuy', ['JEEP:2', 'E1:2'], ['Move:3', 'Retreat:5']],
  ['Special', ['TREX:1', 'RAPT:1'], ['Rampage:20']], ['Special', ['TRIC:1'], ['Attack Tarcom:16384']], ['Special', ['STEG:1'], ['Defend Base:20']],
  ['GoodGuy', ['MTNK:1', 'E2:2'], [`Move to Cell:${at(42, 31)}`, 'Attack Civil.:30', 'Loop:0']], ['BadGuy', ['BGGY:3'], ['Move:3', 'Move:4', 'Guard:4', 'Loop:0']], ['Neutral', ['C1:3'], ['Move:1', 'Guard:2', 'Retreat:3']],
]
const name = (i: number): string => `T${String(i).padStart(2, '0')}`

export const change = `${EMPTY}
[${ME}] Edge=West
[BadGuy] Edge=North
[GoodGuy] Edge=South
[Special] Edge=East
[Waypoints] 0=${at(36, 30)}
[Waypoints] 1=${at(40, 40)}
[Waypoints] 2=${at(33, 41)}
[Waypoints] 3=${at(44, 30)}
[Waypoints] 4=${at(54, 30)}
[Waypoints] 26=${at(38, 41)}
${TEAMS.map(([house, people, orders], i) => team(name(i), house, people, orders)).join('')}
${TEAMS.map(([house], i) => trigger(name(i), 'Time', 'Reinforce.', 3 + 4 * i, house, name(i), i === 22 ? 2 : 0)).join('')}
${lines('INFANTRY', [...[34, 37, 40, 44].map((x) => man(ME, 'E1', x, 37)), man('Neutral', 'C3', 45, 31), man('Neutral', 'C4', 47, 31)])}
${lines('UNITS', [unit(ME, 'HTNK', 38, 32), unit(ME, 'MSAM', 42, 37)])}
${lines('STRUCTURES', [
  building(ME, 'FACT', 30, 33), building(ME, 'NUK2', 34, 33), building(ME, 'NUK2', 37, 33), building(ME, 'ATWR', 40, 33), building(ME, 'GUN', 41, 35), building(ME, 'SAM', 43, 34), building(ME, 'HPAD', 30, 37), building(ME, 'AFLD', 46, 37),
  building('BadGuy', 'NUKE', 53, 16), building('BadGuy', 'AFLD', 50, 20), building('Neutral', 'V02', 46, 32),
])}
`

export default function* (g: General): Script {
  g.plan.alone = true
  yield* g.wait(11000)
}

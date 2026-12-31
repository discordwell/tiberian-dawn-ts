// A house dies with its mobile headquarters: buildings, soldiers, vehicles with people in them and helicopters. First the enemy's, then a third one's, and at last the player's own.
//
//   node judge/plays/generate.ts SCJ04EA -plan win -ticks 9000 -script judge/plays/reach/headquarters.ts -out judge/orders/SCJ04EA-headquarters.txt

import type { Foot, General, Script } from '../general.ts'
import { alive } from '../player.ts'
import { alone, at, building, EMPTY, lines, man, ME, team, trigger, unit, until } from './stage.ts'

const HOUSES = ['BadGuy', 'GoodGuy'] as const
export const change = `${EMPTY}
[Waypoints] 0=${at(45, 24)}
${HOUSES.map((house, i) => team(`air${i}`, house, ['HELI:2'], ['Move:0', 'Guard:20'])).join('')}
${HOUSES.map((house, i) => team(`apc${i}`, house, ['APC:1', 'E1:4'], ['Guard:20'])).join('')}
${HOUSES.map((house, i) => trigger(`AIR${i}`, 'Time', 'Reinforce.', 2 + i, house, `air${i}`)).join('')}
${HOUSES.map((house, i) => trigger(`APC${i}`, 'Time', 'Reinforce.', 3 + i, house, `apc${i}`)).join('')}
${lines('STRUCTURES', [
  ...HOUSES.flatMap((house, i) => ['FACT', 'NUKE', 'PROC', 'HPAD', 'SILO', 'GTWR', 'WEAP'].map((type, k) => building(house, type, 30 + 4 * k + (k > 1 ? 1 : 0), 14 + 5 * i))),
  building(ME, 'FACT', 30, 33), building(ME, 'NUK2', 34, 33), building(ME, 'HPAD', 37, 33), building(ME, 'PROC', 40, 33),
])}
${lines('INFANTRY', [...HOUSES.flatMap((house, i) => [0, 1, 2, 3].map((k) => man(house, 'E1', 32 + 5 * k, 17 + 5 * i, k, 'Sleep'))), man(ME, 'E1', 33, 36), man(ME, 'E1', 39, 36), man(ME, 'E3', 41, 37)])}
${lines('UNITS', [
  ...HOUSES.flatMap((house, i) => [unit(house, 'MHQ', 50 + 3 * i, 24, 'Sleep'), unit(house, 'BGGY', 34, 17 + 5 * i, 'Sleep'), unit(house, 'HARV', 38, 17 + 5 * i, 'Harvest')]), unit(ME, 'MHQ', 44, 37), unit(ME, 'APC', 42, 38),
  ...[0, 1, 2, 3].map((i) => unit(ME, 'HTNK', 48 + i, 28)),
])}
`

export default function* (g: General): Script {
  alone(g)
  const { hands } = g
  yield* g.wait(20)
  const tanks = g.take(/^HTNK$/)
  const [carrier] = g.take(/^APC$/)
  hands.click(g.take(/^E3$/), carrier!)
  yield* g.wait(500)
  for (let i = 0; i < 3; i++) {
    const [goal] = (i < 2 ? g.foes : g.men).filter((o) => o.Class_Of().IniName === 'MHQ') as Foot[]
    if (goal === undefined) continue
    yield* until(() => {
      if (g.now % 40 === 0) hands.click(tanks.filter((o) => alive(o) && o.TarCom !== goal.As_Target()), goal, { ctrl: true })
      return !alive(goal)
    }, 2000)
    yield* g.wait(200)
  }
}

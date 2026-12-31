// The desk of a player whose sidebar shows nothing but the special weapons, for somebody with a mouse. He gives no orders himself:
//
//   node judge/plays/generate.ts SCJ04EA -plan win -ticks 4000 -script judge/plays/reach/armoury.ts -out judge/orders/SCJ04EA-armoury.txt
//   node judge/run.ts judge/orders/SCJ04EA-armoury.txt --clicker 1

import type { General, Script } from '../general.ts'
import { at, building, EMPTY, lines, man, trigger, unit } from './stage.ts'

const [ME, FOE] = ['BadGuy', 'GoodGuy']
export const change = `${EMPTY}
[MAP] TacticalPos=${at(29, 31)}
[BASIC] Player=${ME}
${trigger('NUKE', 'Time', 'Nuclear Missile', 5, ME, 'None', 2)}
${trigger('AIR', 'Time', 'Airstrike', 3, ME, 'None', 2)}
${lines('STRUCTURES', [
  building(ME, 'NUK2', 30, 33, 100), building(ME, 'NUK2', 33, 33), building(ME, 'HQ', 36, 33), building(ME, 'TMPL', 30, 37), building(ME, 'EYE', 34, 37), building(ME, 'SILO', 39, 34), building(ME, 'OBLI', 41, 33), building(ME, 'NUK2', 44, 33),
  building(FOE, 'SAM', 47, 28), building(FOE, 'NUKE', 50, 27), building(FOE, 'V01', 36, 28), building(FOE, 'SILO', 44, 26),
])}
${lines('INFANTRY', [man(ME, 'E1', 32, 36), man(ME, 'E3', 37, 36), man(ME, 'RMBO', 40, 36), man(FOE, 'E1', 39, 28, 0, 'Sleep')])}
${lines('UNITS', [unit(ME, 'HTNK', 34, 32), unit(ME, 'MCV', 38, 32), unit(ME, 'HARV', 42, 32), unit(FOE, 'LTNK', 42, 28, 'Sleep')])}
`

export default function* (g: General): Script {
  g.plan.alone = true
  yield* g.wait(3000)
}

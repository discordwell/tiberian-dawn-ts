// Everything on the desk of the player at once, for somebody with a mouse: a radar map, a full sidebar, the special weapons, something to sell and to repair, all kinds of people, and enemies near.
// He gives no orders himself:
//
//   node judge/plays/generate.ts SCJ04EA -plan win -ticks 4000 -script judge/plays/reach/desk.ts -out judge/orders/SCJ04EA-desk.txt
//   node judge/run.ts judge/orders/SCJ04EA-desk.txt --clicker 1

import type { General, Script } from '../general.ts'
import { alone, at, building, EMPTY, lines, man, team, trigger, unit } from './stage.ts'

const [ME, FOE] = ['BadGuy', 'GoodGuy']
export const change = `${EMPTY}
[MAP] TacticalPos=${at(29, 31)}
[BASIC] Player=${ME}
[${ME}] Credits=300
[Waypoints] 26=${at(35, 36)}
[Waypoints] 0=${at(36, 31)}
${trigger('NUKE', 'Time', 'Nuclear Missile', 4, ME, 'None', 2)}
${trigger('AIR', 'Time', 'Airstrike', 3, ME, 'None', 2)}
${team('men', FOE, ['E1:3', 'JEEP:1'], ['Move:0', 'Attack Units:20'], { most: 9 })}
${trigger('MEN', 'Time', 'Reinforce.', 8, FOE, 'men', 2)}
${lines('STRUCTURES', [
  building(ME, 'FACT', 30, 33, 200), building(ME, 'NUK2', 34, 33), building(ME, 'NUK2', 26, 34), building(ME, 'NUK2', 53, 37), building(ME, 'NUK2', 37, 33), building(ME, 'NUK2', 40, 33), building(ME, 'HQ', 43, 33, 200), building(ME, 'TMPL', 30, 37), building(ME, 'EYE', 34, 37),
  building(ME, 'WEAP', 37, 37), building(ME, 'HAND', 41, 37), building(ME, 'PYLE', 44, 37), building(ME, 'HPAD', 47, 34), building(ME, 'FIX', 47, 37), building(ME, 'GUN', 41, 31), building(ME, 'SAM', 43, 30), building(ME, 'AFLD', 50, 33), building(ME, 'SBAG', 40, 40),
  building(FOE, 'SAM', 47, 28), building(FOE, 'NUKE', 50, 27), building(FOE, 'V01', 36, 28), building(FOE, 'SILO', 44, 26),
])}
${lines('INFANTRY', [
  ...['E1', 'E2', 'E3', 'E4', 'E5', 'E6', 'RMBO', 'C1', 'MOEBIUS', 'C2', 'C5', 'DELPHI', 'CHAN'].map((type, i) => man(ME, type, 31 + i, 36, i % 5)), ...[0, 1, 2, 3, 4].map((spot) => man(FOE, 'E1', 39, 28, spot, 'Sleep')), man('Neutral', 'C1', 35, 30),
])}
${lines('UNITS', [
  ...['APC', 'HTNK', 'MCV', 'STNK', 'HARV', 'ARTY', 'BIKE'].map((type, i) => unit(ME, type, 32 + 2 * i, 32, 'Guard', 120)), unit(ME, 'JEEP', 48, 38), unit(FOE, 'LTNK', 42, 28, 'Sleep'), unit(FOE, 'HARV', 46, 25, 'Harvest'),
])}
${['SBAG', 'CYCL', 'BRIK', 'BARB', 'WOOD'].map((type, i) => `[OVERLAY] ${at(33 + i, 29)}=${type}\n`).join('')}
`

export default function* (g: General): Script {
  alone(g)
  yield* g.wait(3500)
}

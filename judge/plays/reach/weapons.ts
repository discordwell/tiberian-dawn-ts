// Nod's nuclear missile, air strikes and the ion cannon on everything that can be hit, also on the Temple and on his own.
//
//   node judge/plays/generate.ts SCJ04EA -plan win -ticks 20000 -script judge/plays/reach/weapons.ts -out judge/orders/SCJ04EA-weapons.txt

import * as td from '../../../src/engine/all.ts'
import { weapon } from '../../possible.ts'
import type { General, Script } from '../general.ts'
import { cellOf } from '../player.ts'
import { at, building, EMPTY, lines, man, trigger, unit, until } from './stage.ts'

const [ME, FOE] = ['BadGuy', 'GoodGuy']
export const change = `${EMPTY}
[BASIC] Player=${ME}
${trigger('NUKE', 'Time', 'Nuclear Missile', 6, ME, 'None', 2)}
${trigger('AIR', 'Time', 'Airstrike', 4, ME, 'None', 2)}
${lines('STRUCTURES', [
  building(ME, 'FACT', 30, 34), building(ME, 'NUK2', 34, 34), building(ME, 'NUK2', 37, 34), building(ME, 'NUK2', 40, 34), building(ME, 'TMPL', 30, 38), building(ME, 'EYE', 34, 38), building(ME, 'HQ', 37, 38),
  building(ME, 'SILO', 40, 38), building(ME, 'OBLI', 44, 33), building(ME, 'SILO', 43, 38), building(ME, 'SILO', 46, 38), building(ME, 'HAND', 46, 34),
  building(FOE, 'TMPL', 30, 16), building(FOE, 'EYE', 35, 16), building(FOE, 'PROC', 39, 15), building(FOE, 'SILO', 43, 16), building(FOE, 'SAM', 46, 17), building(FOE, 'OBLI', 49, 16), building(FOE, 'NUK2', 52, 16),
  building(FOE, 'HPAD', 55, 16), building(FOE, 'V01', 58, 16), building(FOE, 'ARCO', 60, 18),
])}
${lines('INFANTRY', [
  // Buildings count when somebody has seen them
  ...[33, 37, 41, 45].map((x) => man(ME, 'E1', x, 37)),
  ...[0, 1, 2, 3, 4].map((spot) => man(FOE, 'E1', 34, 20, spot, 'Sleep')), ...[0, 1, 2, 3, 4].map((spot) => man(FOE, 'E3', 44, 20, spot))])}
${lines('UNITS', [unit(FOE, 'HTNK', 40, 20, 'Sleep'), unit(FOE, 'APC', 50, 20), unit(FOE, 'HARV', 43, 21, 'Harvest')])}
[OVERLAY] ${at(38, 21)}=BRIK
[OVERLAY] ${at(39, 21)}=SBAG
[OVERLAY] ${at(37, 21)}=TI5
`

export default function* (g: General): Script {
  g.plan.alone = true
  const { hands } = g
  yield* g.wait(30)
  /** Fires at somebody of this type, or at a cell, as soon as the weapon is ready. */
  const fire = function* (id: number, on: RegExp | number): Script {
    yield* until(() => weapon(id)!.Is_Ready(), 9500)
    const goal = typeof on === 'number' ? on : g.find(on)
    if (goal !== undefined) hands.give('SPECIAL_PLACE', id, typeof goal === 'number' ? goal : cellOf(goal))
    yield* g.wait(5)
  }
  const several = function* (id: number, ...on: (RegExp | number)[]): Script {
    for (const one of on) yield* fire(id, one)
  }
  yield* g.together(
    several(td.SPC_AIR_STRIKE, /^PROC$/, /^E1$/, /^HTNK$/, /^SAM$/, /^HARV$/, at(1, 9), at(1, 1), at(62, 62), at(57, 30), /^OBLI$/, /^V01$/, /^HAND$/),
    several(td.SPC_NUCLEAR_BOMB, /^HPAD$/), // He has one bomb in a mission
    several(td.SPC_ION_CANNON, /^TMPL$/),
  )
  yield* g.wait(500)
}

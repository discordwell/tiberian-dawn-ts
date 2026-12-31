// Nod finds the three pieces of the nuclear bomb in crates, builds the Temple and waits until the bomb is ready.
//
//   node judge/plays/generate.ts SCB12EA -plan win -ticks 20000 -script judge/plays/reach/pieces.ts -out judge/orders/SCB12EA-pieces.txt

import * as td from '../../../src/engine/all.ts'
import { weapon } from '../../possible.ts'
import type { General, Script } from '../general.ts'
import { alone, at, building, EMPTY, lines, man, unit, until } from './stage.ts'

const [ME, FOE] = ['BadGuy', 'GoodGuy']
const CRATES = [[14, 52], [16, 50], [12, 54], [10, 52]] as const
export const change = `${EMPTY}
${CRATES.map(([x, y], i) => `[OVERLAY] ${at(x, y)}=${i === 3 ? 'WCRATE' : 'SCRATE'}\n`).join('')}
${lines('STRUCTURES', [building(ME, 'FACT', 4, 42), building(ME, 'NUK2', 8, 42), building(ME, 'NUK2', 11, 42), building(ME, 'TMPL', 14, 42), building(ME, 'HQ', 18, 42), building(FOE, 'NUKE', 22, 55), building(FOE, 'PYLE', 25, 54)])}
${lines('INFANTRY', [man(ME, 'E1', 7, 45), man(ME, 'E1', 13, 45), man(ME, 'E1', 17, 45), man(ME, 'E1', 9, 50)])}
${lines('UNITS', [unit(ME, 'BGGY', 12, 48), unit(ME, 'LTNK', 14, 48)])}
`

export default function* (g: General): Script {
  alone(g)
  const { hands } = g
  yield* g.wait(20)
  const collectors = [...g.take(/^BGGY$/), ...g.take(/^LTNK$/), ...g.take(/^BGGY$/), ...g.take(/^E1$/)]
  for (const [i, [x, y]] of CRATES.entries()) hands.click([collectors[i]!], at(x, y))
  yield* g.wait(300)
  for (const [x, y] of CRATES) {
    hands.click([collectors[0]!], at(x, y))
    yield* g.wait(250)
  }
  yield* until(() => weapon(td.SPC_NUCLEAR_BOMB)!.Is_Ready(), 14000)
  hands.give('SPECIAL_PLACE', td.SPC_NUCLEAR_BOMB, at(23, 55))
  yield* g.wait(900)
}

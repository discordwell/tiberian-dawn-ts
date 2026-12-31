// Walls and trees: every kind of wall is built, sold, crushed, shot and burned, and a forest burns down with people in it.
//
//   node judge/plays/generate.ts SCJ04EA -plan win -ticks 20000 -script judge/plays/reach/walls.ts -out judge/orders/SCJ04EA-walls.txt

import * as td from '../../../src/engine/all.ts'
import type { General, Script } from '../general.ts'
import { alive } from '../player.ts'
import { at, build, building, EMPTY, lines, man, ME, unit, until } from './stage.ts'

const WALLS = [td.STRUCT_SANDBAG_WALL, td.STRUCT_CYCLONE_WALL, td.STRUCT_BRICK_WALL, td.STRUCT_BARBWIRE_WALL, td.STRUCT_WOOD_WALL]
const NAMES = ['SBAG', 'CYCL', 'BRIK', 'BARB', 'WOOD']
const TREES = ['T01', 'T02', 'T03', 'T05', 'T06', 'T07', 'T08', 'T10', 'T11', 'T12', 'T13', 'T14', 'T15', 'T16', 'T17', 'TC01', 'TC02', 'TC03', 'TC04', 'TC05', 'SPLIT2', 'SPLIT3']
export const change = `${EMPTY}
${NAMES.flatMap((type, i) => Array.from({ length: 8 }, (_, k) => `[OVERLAY] ${at(50 + k, 16 + 2 * i)}=${type}\n`)).join('')}
${TREES.map((type, i) => `[TERRAIN] ${at(30 + (i % 8) * 2, 16 + 3 * Math.floor(i / 8))}=${type},None\n`).join('')}
${lines('STRUCTURES', [building(ME, 'FACT', 30, 33), building(ME, 'NUK2', 34, 33), building('BadGuy', 'SBAG', 41, 28), building('BadGuy', 'BRIK', 42, 28), building('BadGuy', 'WOOD', 43, 28), building('BadGuy', 'BARB', 44, 28), building('BadGuy', 'CYCL', 45, 28)])}
${lines('INFANTRY', [man(ME, 'E1', 33, 36), man(ME, 'E4', 31, 24), man(ME, 'E4', 33, 24), man(ME, 'E5', 35, 24), man('Neutral', 'C1', 34, 18), man('Neutral', 'C2', 36, 20), man(ME, 'E2', 48, 17), man(ME, 'E2', 48, 19), man(ME, 'E3', 48, 21)])}
${lines('UNITS', [unit(ME, 'HTNK', 47, 16), unit(ME, 'HTNK', 47, 18), unit(ME, 'MTNK', 47, 20), unit(ME, 'FTNK', 47, 22), unit(ME, 'FTNK', 47, 24), unit(ME, 'FTNK', 38, 24), unit(ME, 'ARTY', 45, 21), unit(ME, 'JEEP', 45, 22)])}
`

export default function* (g: General): Script {
  g.plan.alone = true
  const { hands } = g
  yield* g.wait(20)
  const cars = g.take(/^(HTNK|MTNK|FTNK|ARTY|JEEP)$/)
  const men = g.take(/^E[2345]$/)
  // Over them, or as far as it goes, and shots at what is left
  cars.slice(0, 5).forEach((car, i) => hands.click([car], at(58, 16 + 2 * i)))
  hands.click([cars[5]!, ...men.slice(0, 3)], at(34, 18), { ctrl: true })
  yield* g.wait(500)
  hands.click([cars[5]!, ...men.slice(0, 3)].filter(alive), at(40, 16), { ctrl: true })
  for (let i = 0; i < 5; i++) {
    hands.click([cars[i]!, cars[6]!, men[3 + (i % 3)]!].filter(alive), at(55, 16 + 2 * ((i + 2) % 5)), { ctrl: true })
    yield* g.wait(250)
  }
  // His own, side by side, so that they join
  for (const [i, type] of WALLS.entries()) {
    for (const k of [0, 1]) yield* build(g, type, at(34 + 2 * i, 36 + k))
  }
  yield* g.wait(30)
  hands.click([cars[5]!].filter(alive), at(40, 36), { ctrl: true })
  yield* g.wait(200)
  for (let i = 0; i < WALLS.length; i++) for (const k of [0, 1]) hands.give('SELL', td.As_Target_Cell(at(34 + 2 * i, 36 + k)))
  yield* until(() => false, 300)
}

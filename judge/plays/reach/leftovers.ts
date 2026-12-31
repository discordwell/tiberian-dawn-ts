// What happens seldom and belongs nowhere else: the construction vehicle of the computer, a boat that begins to the east, walls that are shot one by one, a refinery whose harvester has no room to stand.
//
//   node judge/plays/generate.ts SCJ04EA -plan win -ticks 9000 -script judge/plays/reach/leftovers.ts -out judge/orders/SCJ04EA-leftovers.txt

import * as td from '../../../src/engine/all.ts'
import type { Foot, General, Script } from '../general.ts'
import { alive } from '../player.ts'
import { alone, at, build, building, EMPTY, lines, man, ME, unit } from './stage.ts'

const FOE = 'BadGuy'
const WALLS = ['BRIK', 'SBAG', 'CYCL', 'BARB', 'WOOD']
/** Pairs of walls, each apart from the others. */
const PAIRS = WALLS.flatMap((type, i) => Array.from({ length: 6 }, (_, k) => [type, 42 + 3 * k, 14 + 2 * i] as const))
export const change = `${EMPTY}
${PAIRS.map(([type, x, y]) => `[OVERLAY] ${at(x, y)}=${type}\n[OVERLAY] ${at(x + 1, y)}=${type}\n`).join('')}
${lines('STRUCTURES', [building(ME, 'FACT', 30, 33), building(ME, 'NUK2', 34, 33), building(ME, 'NUK2', 37, 33), building(FOE, 'NUKE', 56, 30)])}
${lines('INFANTRY', [
  man(ME, 'E1', 33, 36), ...[0, 1, 2, 3, 4].map((spot) => man(ME, 'E3', 42, 24, spot)), ...[0, 1, 2, 3, 4].map((spot) => man(ME, 'E2', 46, 24, spot)),
  // Around the place of the refinery
  ...Array.from({ length: 12 }, (_, x) => [35, 41].map((y) => man(ME, 'E1', 34 + x, y))).flat(), ...[36, 37, 38, 39, 40].flatMap((y) => [34, 35, 40, 41, 44, 45].map((x) => man(ME, 'E1', x, y))),
])}
${lines('UNITS', [
  unit(FOE, 'MCV', 52, 34, 'Hunt'), unit(FOE, 'MCV', 58, 41, 'Hunt'), unit(FOE, 'BGGY', 53, 36, 'Sleep'), unit(FOE, 'BOAT', 50, 12, 'Hunt', 256, 'None', 64), unit(ME, 'BOAT', 54, 12, 'Hunt', 256, 'None', 192),
  ...[0, 1, 2, 3].map((i) => unit(ME, 'ARTY', 48 + i, 25)), ...[0, 1, 2].map((i) => unit(ME, 'MSAM', 53 + i, 25)),
])}
`

export default function* (g: General): Script {
  alone(g)
  const { hands } = g
  yield* g.wait(20)
  const guns = [...g.take(/^ARTY$/), ...g.take(/^MSAM$/), ...g.take(/^E3$/), ...g.take(/^E2$/)] as Foot[]
  const wall = (cell: number): boolean => {
    const { Overlay } = td.Map.Cell(cell)
    return Overlay !== td.OVERLAY_NONE && td.OverlayTypeClass.As_Reference(Overlay).IsWall
  }
  yield* g.together(
    (function* (): Script {
      yield* build(g, td.STRUCT_REFINERY, at(37, 36))
      yield* g.wait(300)
    })(),
    (function* (): Script {
      for (const [, x, y] of PAIRS) {
        for (const cell of [at(x, y), at(x + 1, y)]) {
          for (let i = 0; i < 6 && wall(cell); i++) {
            const some = guns.filter(alive)
            hands.click([some[(i + x) % some.length]!, some[(i + x + 5) % some.length]!], cell, { ctrl: true })
            yield* g.wait(70)
          }
        }
      }
    })(),
  )
  yield* g.wait(200)
}

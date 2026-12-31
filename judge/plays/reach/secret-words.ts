// The rules that secret words in CONQUER.INI switch on: the construction yard folds up again, also where the vehicle has no room, cars turn in three points, buildings without their aprons stand side by side,
// a helipad without its helicopter, trees as targets, soldiers who shoot while they walk and run from what is thrown at them.
//
//   node judge/plays/generate.ts SCJ04EA -plan win -ticks 20000 -words all -script judge/plays/reach/secret-words.ts -out judge/orders/SCJ04EA-secret-words.txt

import * as td from '../../../src/engine/all.ts'
import type { Foot, General, Script } from '../general.ts'
import { alive, cellOf } from '../player.ts'
import { alone, at, build, building, EMPTY, lines, man, ME, unit, until } from './stage.ts'

const FOE = 'BadGuy'
export const change = `${EMPTY}
${lines('STRUCTURES', [
  building(ME, 'FACT', 30, 33), building(ME, 'NUK2', 34, 33), building(ME, 'NUK2', 37, 33), building(ME, 'FACT', 40, 38), building(ME, 'FACT', 30, 38, 90), building(ME, 'FACT', 54, 38), building(FOE, 'FACT', 56, 16), building(FOE, 'GUN', 50, 24), building(FOE, 'HAND', 53, 16),
])}
[TERRAIN] ${at(44, 30)}=T01,None
[TERRAIN] ${at(46, 30)}=T05,None
[TERRAIN] ${at(48, 31)}=TC01,None
${['BRIK', 'SBAG', 'BRIK', 'BRIK', 'BRIK', 'BRIK', 'BRIK', 'BRIK', 'BRIK', 'BRIK', 'BRIK', 'BRIK'].map((type, i) => `[OVERLAY] ${at(39 + (i % 6), i < 6 ? 37 : 40)}=${type}\n`).join('')}
${lines('INFANTRY', [
  ...['E1', 'E2', 'E3', 'E1', 'E1'].map((type, i) => man(ME, type, 33, 36, i)), man(ME, 'E1', 43, 38), man(ME, 'E1', 53, 38), man(ME, 'E1', 33, 41), ...[0, 1, 2, 3, 4].map((spot) => man(FOE, 'E2', 47, 24, spot)), ...[0, 1, 2, 3, 4].map((spot) => man(FOE, 'E1', 48, 22, spot)),
])}
${lines('UNITS', [
  ...['JEEP', 'BGGY', 'BIKE', 'TRUK', 'MLRS', 'JEEP', 'BGGY'].map((type, i) => unit(ME, type, 32 + 2 * i, 28, 'Guard', 256, 'None', 32 * i)), unit(ME, 'HTNK', 42, 31), unit(ME, 'FTNK', 43, 32), unit(FOE, 'BGGY', 53, 24, 'Hunt'), unit(FOE, 'LTNK', 54, 22),
  // Around this yard the vehicle finds no room
  ...[[43, 38], [43, 39], [43, 40], [42, 41], [41, 41], [40, 41]].map(([x, y]) => unit(ME, 'HARV', x!, y!, 'Sleep')),
])}
`

export default function* (g: General): Script {
  alone(g)
  const { hands } = g
  yield* g.wait(20)
  const cars = g.take(/^(JEEP|BGGY|BIKE|MLRS)$/)
  const guns = g.take(/^(HTNK|FTNK)$/)
  const men = g.take(/^E\d$/, 5)
  hands.click(guns, at(44, 30))
  // To and fro, so that they have to turn round
  for (let i = 0; i < 24; i++) {
    for (const [k, car] of cars.entries()) if (alive(car)) hands.click([car], at(30 + ((i * 7 + k * 3) % 18), 26 + ((i * 5 + k) % 6)))
    if (i === 8) hands.click(guns, at(46, 30))
    if (i === 12) hands.click(men, at(46, 26))
    if (i === 16) hands.click(men, g.find(/^GUN$/) ?? at(50, 24))
    yield* g.wait(45)
  }
  const yards = () => g.buildings.filter((b) => b.Class.Type === td.STRUCT_CONST)
  yield* build(g, td.STRUCT_BARRACKS)
  yield* build(g, td.STRUCT_REFINERY)
  yield* build(g, td.STRUCT_HELIPAD)
  yield* g.wait(200)
  hands.give('PRODUCE', td.RTTI_AIRCRAFTTYPE, td.AIRCRAFT_ORCA)
  yield* g.wait(300)
  // All yards but the first one fold up, and one of the vehicles unfolds again
  for (const yard of yards().slice(1)) hands.give('SELL', yard.As_Target())
  yield* g.wait(400)
  const [mcv] = g.take(/^MCV$/) as Foot[]
  if (mcv) {
    hands.click([mcv], at(48, 41))
    yield* until(() => cellOf(mcv) === at(48, 41), 900)
    hands.click([mcv], mcv)
    yield* g.wait(200)
  }
  for (const pad of g.buildings.filter((b) => b.Class.Type === td.STRUCT_HELIPAD)) hands.give('SELL', pad.As_Target())
  yield* g.wait(300)
}

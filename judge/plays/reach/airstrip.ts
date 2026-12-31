// The cargo plane brings what was ordered, and the airstrip is sold, taken, shot or full when it comes. There is a second one, and then there is none.
//
//   node judge/plays/generate.ts SCB12EA -plan win -ticks 20000 -script judge/plays/reach/airstrip.ts -out judge/orders/SCB12EA-airstrip.txt

import * as td from '../../../src/engine/all.ts'
import type { General, Script } from '../general.ts'
import { factoryOf } from '../../possible.ts'
import { alive } from '../player.ts'
import { build, building, EMPTY, lines, man, unit, until } from './stage.ts'

const ME = 'BadGuy'
export const change = `${EMPTY}
${lines('STRUCTURES', [building(ME, 'FACT', 4, 42), building(ME, 'NUK2', 8, 42), building(ME, 'NUK2', 11, 42), building(ME, 'PROC', 14, 42), building(ME, 'AFLD', 18, 43), building(ME, 'AFLD', 18, 47), building(ME, 'FIX', 8, 47), building(ME, 'HAND', 12, 47)])}
${lines('INFANTRY', [man(ME, 'E1', 7, 45), man(ME, 'E1', 17, 45), man(ME, 'E1', 17, 47)])}
${lines('UNITS', [unit(ME, 'LTNK', 21, 41), unit(ME, 'LTNK', 22, 41), unit(ME, 'LTNK', 23, 41)])}
`

export default function* (g: General): Script {
  g.plan.alone = true
  const { hands } = g
  yield* g.wait(20)
  const strips = () => g.buildings.filter((b) => b.Class.Type === td.STRUCT_AIRSTRIP)
  const planes = () => td.Aircraft.ActivePointers.filter((a) => a.Class.Type === td.AIRCRAFT_CARGO && !a.IsInLimbo)
  const order = function* (type: number): Script {
    yield* until(() => factoryOf(td.RTTI_UNITTYPE) === null && planes().length === 0, 3000)
    hands.give('PRODUCE', td.RTTI_UNITTYPE, type)
    yield* until(() => planes().length > 0, 3000)
  }
  const goal = () => strips().find((b) => planes().some((a) => a.NavCom === b.As_Target()))
  // The other one first, or none
  for (const b of strips()) hands.click([b], b)
  yield* order(td.UNIT_BUGGY)
  yield* g.wait(20)
  const first = goal()
  if (first) hands.give('SELL', first.As_Target())
  yield* order(td.UNIT_BIKE)
  yield* order(td.UNIT_BUGGY)
  yield* g.wait(20)
  const second = goal()
  if (second) hands.give('SELL', second.As_Target())
  yield* g.wait(900)
  // A new one, which is shot by his own men
  yield* build(g, td.STRUCT_AIRSTRIP)
  yield* g.wait(200)
  yield* order(td.UNIT_BUGGY)
  const third = strips()[0]
  if (third) {
    hands.click(g.take(/^LTNK$/), third, { ctrl: true })
    yield* until(() => !alive(third), 1500)
  }
  yield* g.wait(700)
  // The money is back when it is called off, and the plane does not come
  yield* build(g, td.STRUCT_AIRSTRIP)
  yield* g.wait(200)
  hands.give('PRODUCE', td.RTTI_UNITTYPE, td.UNIT_BUGGY)
  yield* g.wait(60)
  if (strips()[0]) hands.give('SELL', strips()[0]!.As_Target())
  yield* g.wait(800)
}

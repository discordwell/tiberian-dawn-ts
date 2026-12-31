// Engineers go into every kind of building of the enemy, and then what they took is used, sold and repaired.
//
//   node judge/plays/generate.ts SCG11EA -plan win -ticks 6000 -script judge/plays/reach/engineers.ts -out judge/orders/SCG11EA-engineers.txt

import * as td from '../../../src/engine/all.ts'
import type { General, Script } from '../general.ts'
import { building, EMPTY, lines, man } from './stage.ts'

const TYPES = ['TMPL', 'EYE', 'WEAP', 'GTWR', 'ATWR', 'OBLI', 'GUN', 'FACT', 'PROC', 'SILO', 'HPAD', 'HQ', 'SAM', 'AFLD', 'NUKE', 'NUK2', 'HOSP', 'BIO', 'PYLE', 'HAND', 'FIX', 'MISS', 'V01', 'ARCO', 'V19']
const spot = (i: number): [number, number] => [5 + (i % 5) * 6, 32 + Math.floor(i / 5) * 5]
export const change = `${EMPTY}
${lines('STRUCTURES', TYPES.map((type, i) => building(/^(V|MISS|ARCO)/.test(type) ? 'Neutral' : 'BadGuy', type, ...spot(i))))}
${lines('INFANTRY', TYPES.flatMap((_, i) => [man('GoodGuy', 'E6', spot(i)[0] - 1, spot(i)[1] + 3)]))}
`

export default function* (g: General): Script {
  g.plan.alone = true
  const { hands } = g
  yield* g.wait(30)
  const engineers = g.take(/^E6$/)
  const goals = g.everybody.filter((o) => o.What_Am_I() === td.RTTI_BUILDING)
  const over = td.Frame + 700
  yield* g.together(...engineers.map((man, i) => g.press([man], goals[i]!, () => td.Frame > over)))
  // What he took he repairs, chooses, uses and sells, and then he wants to sell something twice
  const own = g.buildings
  for (const b of own) if (b.Can_Repair()) hands.give('REPAIR', b.As_Target())
  yield* g.wait(200)
  for (const b of own) hands.click([b], b)
  for (const rtti of [td.RTTI_BUILDINGTYPE, td.RTTI_UNITTYPE, td.RTTI_INFANTRYTYPE, td.RTTI_AIRCRAFTTYPE]) hands.give('PRODUCE', rtti, g.offers(rtti)[0]!)
  yield* g.wait(400)
  for (const b of g.buildings) if (b.Can_Demolish()) hands.give('SELL', b.As_Target())
  yield* g.wait(20)
  for (const b of g.buildings) if (b.Can_Demolish()) hands.give('SELL', b.As_Target())
  yield* g.wait(400)
}

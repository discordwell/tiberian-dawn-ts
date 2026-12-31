// The commando and his charges: in buildings that work, that are sold, taken or repaired before they go off, two men at one door, his own house, and those who come out.
//
//   node judge/plays/generate.ts SCJ04EA -plan win -ticks 9000 -script judge/plays/reach/commando.ts -out judge/orders/SCJ04EA-commando.txt

import * as td from '../../../src/engine/all.ts'
import type { Foot, General, Script } from '../general.ts'
import { alive } from '../player.ts'
import { at, building, EMPTY, lines, man, ME, unit, until } from './stage.ts'

const FOE = 'BadGuy'
const TYPES = ['NUKE', 'SILO', 'HAND', 'PROC', 'HQ', 'HPAD', 'GUN', 'SAM', 'FACT', 'AFLD', 'V01', 'V19', 'ARCO', 'MISS', 'BIO', 'WEAP', 'FIX', 'EYE']
const spot = (i: number): [number, number] => [30 + (i % 6) * 5, 15 + Math.floor(i / 6) * 8]
export const change = `${EMPTY}
${lines('STRUCTURES', [
  ...TYPES.map((type, i) => building(/^(V|MISS|ARCO)/.test(type) ? 'Neutral' : FOE, type, ...spot(i))),
  building(ME, 'NUK2', 29, 40), building(ME, 'SILO', 33, 41), building(ME, 'PYLE', 36, 40), building(ME, 'SILO', 40, 41), building(ME, 'PROC', 44, 39), building(FOE, 'SILO', 48, 41), building(FOE, 'SILO', 51, 41),
])}
${lines('INFANTRY', [
  ...TYPES.map((_, i) => man(ME, 'RMBO', spot(i)[0], spot(i)[1] + 4, 1)), man(ME, 'E6', 49, 43), man(ME, 'RMBO', 48, 43, 1), man(ME, 'RMBO', 51, 43, 1), man(ME, 'RMBO', 52, 43, 1),
  man(ME, 'RMBO', 33, 43, 1), man(ME, 'RMBO', 40, 43, 1), man(ME, 'RMBO', 36, 43, 1), man(ME, 'RMBO', 45, 43, 1), man(ME, 'RMBO', 57, 38, 1), man(FOE, 'RMBO', 60, 33, 0, 'Hunt'),
])}
${lines('UNITS', [unit(FOE, 'LTNK', 58, 38, 'Sleep'), unit(FOE, 'HARV', 47, 22, 'Harvest'), unit(FOE, 'APC', 58, 36, 'Sleep')])}
`

export default function* (g: General): Script {
  g.plan.alone = true
  const { hands } = g
  yield* g.wait(20)
  const men = g.take(/^RMBO$/)
  const [engineer] = g.take(/^E6$/)
  const buildings = g.everybody.filter((o): o is td.BuildingClass => o.What_Am_I() === td.RTTI_BUILDING)
  const near = (man: Foot, own: boolean) => buildings.filter((b) => g.mine(b) === own).reduce((best, b) => (man.Distance_Abstract(b) < man.Distance_Abstract(best) ? b : best))
  const first = men.slice(0, TYPES.length)
  yield* g.together(...first.map((man, i) => g.press([man], buildings[i]!, () => td.Frame > 900)))
  yield* g.wait(100)
  // At one door: one alone and an engineer, and two
  const [one, two, three, ...home] = men.slice(TYPES.length)
  hands.click([one!], near(one!, false))
  hands.click([engineer!], near(engineer!, false))
  hands.click([two!, three!], near(two!, false))
  yield* g.wait(300)
  // His own: one is sold and one repaired while the charge burns, the others are lost, the refinery with whoever is in it
  for (const man of home.slice(0, 4)) hands.click([man], near(man, true), { ctrl: true })
  yield* until(() => g.buildings.some((b) => b.IsGoingToBlow), 400)
  for (const b of g.buildings) if (b.IsGoingToBlow && b.Can_Demolish()) hands.give(b.Class.Type === td.STRUCT_STORAGE ? 'SELL' : 'REPAIR', b.As_Target())
  yield* g.wait(300)
  // He cannot do it to a vehicle
  const last = home[4]!
  for (const name of [/^LTNK$/, /^APC$/, /^HARV$/]) {
    const car = g.foes.find((o) => name.test(o.Class_Of().IniName))
    if (car !== undefined && alive(last)) hands.click([last], car)
    yield* g.wait(300)
  }
  yield* g.wait(300)
}

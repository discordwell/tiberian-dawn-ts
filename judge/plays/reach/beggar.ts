// A skirmish in which the player has given up his base: a crate brings another construction vehicle, or a harvester to a refinery that has none.
//
//   node judge/plays/generate.ts SCM01EA -skirmish "0 1 9999 1 0 1 9 7 1" -plan win -seed 3 -ticks 30000 -script judge/plays/reach/beggar.ts -out judge/orders/SCM01EA-beggar.txt

import * as td from '../../../src/engine/all.ts'
import type { Foot, General, Script } from '../general.ts'
import { alive, apart, cellOf } from '../player.ts'
import { alone, build, until } from './stage.ts'
import { crates } from './crates.ts'

export default function* (g: General): Script {
  const { hands } = g
  // The general finds a place for the yard
  Object.assign(g.plan, { build: false, train: false, attack: false, repair: false })
  const yard = () => g.buildings.find((b) => b.Class.Type === td.STRUCT_CONST)
  const fetch = function* (): Script {
    yield* until(() => {
      const [goal] = crates()
      const men = (g.men as Foot[]).filter((o) => alive(o) && /^(JEEP|BGGY|MTNK|LTNK|E1)$/.test(o.Class_Of().IniName))
      if (goal !== undefined && td.Frame % 40 === 0 && men.length > 0) hands.click([men.reduce((best, man) => (apart(cellOf(man), goal) < apart(cellOf(best), goal) ? man : best))], goal)
      return goal === undefined
    }, 2500)
    yield* g.wait(30)
  }
  yield* until(() => yard() !== undefined, 5000)
  alone(g)
  yield* g.wait(200)
  // Without a base there may be a construction vehicle in the crate
  hands.give('SELL', yard()!.As_Target())
  yield* g.wait(200)
  yield* fetch()
  if (g.men.some((o) => o.Class_Of().IniName === 'MCV')) {
    g.plan.alone = false
    yield* until(() => yard() !== undefined, 5000)
    g.plan.alone = true
    yield* g.wait(200)
    yield* build(g, td.STRUCT_POWER)
    yield* build(g, td.STRUCT_REFINERY)
    yield* g.wait(300)
    // He shoots his harvester himself
    const car = g.men.find((o) => o.Class_Of().IniName === 'HARV')
    if (car) {
      yield* until(() => {
        if (td.Frame % 60 === 0) hands.click((g.men as Foot[]).filter((o) => /^(MTNK|JEEP|APC|E\d)$/.test(o.Class_Of().IniName)), car, { ctrl: true })
        return !alive(car)
      }, 3000)
    }
    // The next crate comes in a quarter of an hour
    yield* until(() => crates().length > 0, 15000)
    yield* fetch()
  }
}

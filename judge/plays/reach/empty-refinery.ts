// A skirmish in which the player shoots his own harvester and then runs after crates until one gives him another.
//
//   node judge/plays/generate.ts SCM05EA -seed 24 -skirmish "0 1 9999 1 0 1 50 7 1" -plan win -ticks 30000 -script judge/plays/reach/empty-refinery.ts -out judge/orders/SCM05EA-crate-harvester.txt

import * as td from '../../../src/engine/all.ts'
import type { Foot, General, Script } from '../general.ts'
import { alive } from '../player.ts'
import crates from './crates.ts'
import { until } from './stage.ts'

export default function* (g: General): Script {
  const refinery = () => g.buildings.some((b) => b.Class.Type === td.STRUCT_REFINERY)
  // One that unloads is in no cell, but it lives
  const cars = () => Array.from({ length: td.Units.Count() }, (_, i) => td.Units.Ptr(i)).filter((o) => o.House === td.G.PlayerPtr && o.Class.Type === td.UNIT_HARVESTER)
  Object.assign(g.plan, { train: false, attack: false, repair: false })
  yield* until(() => refinery() && cars().length > 0, 9000)
  g.plan.build = false
  yield* until(() => {
    const [car] = cars()
    if (car && !car.IsInLimbo && td.Frame % 60 === 0) g.hands.click((g.men as Foot[]).filter((o) => alive(o) && /^(MTNK|JEEP|APC|E\d)$/.test(o.Class_Of().IniName)), car, { ctrl: true })
    return car === undefined
  }, 9000)
  const hunt = crates(g)
  while (refinery() && cars().length === 0) {
    hunt.next()
    yield
  }
  yield* g.wait(300)
}

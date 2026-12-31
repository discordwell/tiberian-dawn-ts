// Capture the flag against a computer, which no dialog offers: the flag of the player rides on his construction vehicle and falls to the ground with it, and a house dies with its headquarters.
//
//   node judge/plays/generate.ts SCM01EA -skirmish "0 1 9999 1 0 1 12 7 2 1" -plan win -ticks 30000 -script judge/plays/reach/flags.ts -out judge/orders/SCM01EA-flags.txt

import type { Foot, General, Script } from '../general.ts'
import { alive, cellOf, nameOf } from '../player.ts'
import { until } from './stage.ts'

export default function* (g: General): Script {
  g.hands.raw = true
  Object.assign(g.plan, { wave: 6, goal: (foe: Parameters<typeof nameOf>[0]) => nameOf(foe) === 'MHQ' })
  yield* g.wait(10)
  // The flag drives about, and then its carrier unfolds, which leaves it on the ground
  const [mcv] = g.take(/^MCV$/) as Foot[]
  yield* g.walk([mcv!], cellOf(mcv!) + 5, { until: () => g.now > 300 })
  const [jeep] = g.take(/^JEEP$/) as Foot[]
  g.led.delete(mcv!)
  yield* until(() => !mcv!.IsActive, 4000)
  // His own car drives over it
  for (let i = 0; i < 6 && jeep && alive(jeep); i++) {
    g.hands.click([jeep], cellOf(mcv!) + i - 3)
    yield* g.wait(60)
  }
  yield* until(() => !g.foes.some((foe) => nameOf(foe) === 'MHQ'), 25000)
  yield* g.wait(300)
}

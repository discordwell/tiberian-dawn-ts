import * as td from '../../../src/engine/all.ts'
import type { General } from '../general.ts'
import type { Script } from '../missions.ts'
import { alive, cellOf } from '../player.ts'

/** The strike force goes to the damaged base in the east, past the guards in the south, and holds together until it is there. Then the general has a base to repair and to build an army in. */
export default function* (g: General): Script {
  const { plan } = g
  plan.attack = false
  const force = g.take(/./)
  while (g.buildings.length === 0) {
    if (td.Frame % 15 === 7) {
      const men = force.filter(alive)
      const south = g.foes.filter((foe) => td.Cell_Y(cellOf(foe)) >= 45 && td.Cell_X(cellOf(foe)) >= 18)
      if (!g.march(men, g.foes, south)) yield* g.walk(men, td.XY_Cell(45, 54), { near: 2, until: () => g.buildings.length > 0 })
    }
    yield
  }
  yield* g.walk(force.filter(alive), td.XY_Cell(45, 53), { near: 2 })
  for (const man of force) g.led.delete(man)
  plan.attack = true
  plan.wave = 16
  plan.harvesters = 2
}

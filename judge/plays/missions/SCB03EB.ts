import * as td from '../../../src/engine/all.ts'
import type { General } from '../general.ts'
import type { Script } from '../missions.ts'
import { danger, ways } from '../paths.ts'
import { alive, cellOf, nameOf } from '../player.ts'

/** An engineer has to walk into the prison (MISS). Who destroys it has lost. */
export default function* (g: General): Script {
  const { goal } = g.plan
  g.plan.goal = (foe) => nameOf(foe) !== 'MISS' && goal(foe)
  g.plan.spare = (foe) => nameOf(foe) === 'MISS'
  yield
  const prison = g.find(/^MISS$/)!
  // The free ground in front of it
  const door = cellOf(prison) + 2 * td.MAP_CELL_W
  const engineers = g.take(/^E6$/)
  while (alive(prison)) {
    engineers.push(...g.take(/^E6$/))
    const man = engineers.find(alive)
    if (man !== undefined) {
      // As soon as no gun reaches the way there
      const guns = danger(g.foes, man)
      if (ways(man, guns, 1).to(door).every((cell) => guns[cell] === 0)) {
        yield* g.walk([man], door, { fear: 1, shoot: false })
        yield* g.press([man], prison)
      }
    }
    yield* g.wait(30)
  }
}

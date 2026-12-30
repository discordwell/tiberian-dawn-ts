import type { General } from '../general.ts'
import type { Script } from '../missions.ts'
import { nameOf } from '../player.ts'

/** The village's leader has to die, and nobody else. */
export default function* (g: General): Script {
  g.plan.goal = (foe) => nameOf(foe) === 'C10'
}

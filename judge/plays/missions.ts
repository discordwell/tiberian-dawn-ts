// What single missions ask of the general, beyond beating everybody. judge/README.md says how to write one.

import type { General } from './general.ts'
import { nameOf } from './player.ts'

/** It runs from one `yield` to the next in each tick. */
export type Script = Generator<void, void, void>

export const SCRIPTS: Record<string, (g: General) => Script> = {
  /** The village's leader has to die, and nobody else. */
  *SCB01EA(g) {
    g.plan.goal = (foe) => nameOf(foe) === 'C10'
  },
}

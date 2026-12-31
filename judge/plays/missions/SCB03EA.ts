import * as td from '../../../src/engine/all.ts'
import type { General } from '../general.ts'
import type { Script } from '../missions.ts'

/** The prison may not be destroyed: an engineer has to take it. There are only soldiers to beat the camp with, so they come as a crowd. */
export default function* (g: General): Script {
  const { plan } = g
  const { goal } = plan
  const prison = g.find(/^MISS$/)!
  plan.spare = (foe) => foe === prison
  plan.goal = (foe) => foe !== prison && goal(foe)
  plan.order = [td.STRUCT_POWER, td.STRUCT_HAND, td.STRUCT_REFINERY, td.STRUCT_POWER, td.STRUCT_REFINERY]
  plan.wave = 26
  plan.crowd = 45
  plan.soldiers = ['E1', 'E1', 'E1', 'E1', 'E1', 'E3']

  while (g.foes.some((foe) => foe.Is_Weapon_Equipped())) yield
  while (prison.House !== g.house) {
    const engineer = yield* g.make(td.RTTI_INFANTRYTYPE, td.INFANTRY_E7, /^E6$/)
    if (yield* g.walk([engineer], td.XY_Cell(18, 18), { fear: 1 })) yield* g.press([engineer], prison)
  }
}

import * as td from '../../../src/engine/all.ts'
import type { Foot, General } from '../general.ts'
import type { Script } from '../missions.ts'
import { alive, apart, cellOf, isInfantry, nameOf } from '../player.ts'

/** Smoke marks this place on the other bank when the soldier beside the western SAM site is dead. A helicopter flies only to where the player has seen the ground. */
const SMOKE = td.XY_Cell(30, 41)
const idle = (man: Foot): boolean => !td.Target_Legal(man.NavCom) && !td.Target_Legal(man.TarCom)

/**
 * A commando alone. He blows up the two SAM sites south of the river, so that a helicopter can come for him, flies over the river to the smoke, walks to the west gate
 * of the base, and blows up the airstrip. Any building of the base wins, but the briefing asks for this one, and only without it the next mission is left out.
 */
export default function* (g: General): Script {
  // His rifle is good against soldiers only
  g.plan.spare = (foe) => !isInfantry(foe)
  const commando = yield* g.meet(/^RMBO$/)
  const blow = function* (name: string, cell: number): Script {
    yield* g.walk([commando], cell, { near: 5, fear: 0.3 })
    const building = g.foes.find((foe) => nameOf(foe) === name && apart(cellOf(foe), cell) < 3)
    if (building !== undefined) yield* g.press([commando], building)
  }

  yield* blow('SAM', td.XY_Cell(53, 40))
  yield* blow('SAM', td.XY_Cell(38, 40))
  const helicopter = yield* g.meet(/^TRAN$/)
  while (helicopter.In_Which_Layer() !== td.LAYER_GROUND) yield
  yield* g.walk([commando], cellOf(helicopter), { near: 2, fear: 0.3 })
  yield* g.press([commando], helicopter, () => commando.IsInLimbo)
  while (alive(helicopter) && cellOf(helicopter) !== SMOKE) {
    if (td.Frame % 30 === 0 && idle(helicopter)) g.hands.click([helicopter], SMOKE)
    yield
  }
  yield* g.press([helicopter], helicopter, () => helicopter.Cargo.How_Many() === 0)
  yield* blow('AFLD', td.XY_Cell(58, 4))
}

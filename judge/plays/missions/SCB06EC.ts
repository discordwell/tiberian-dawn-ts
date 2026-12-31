import * as td from '../../../src/engine/all.ts'
import type { Foot, General } from '../general.ts'
import type { Script } from '../missions.ts'
import { alive, apart, cellOf, nameOf } from '../player.ts'

/** The only way over the river. A tank stands in it. */
const FORD = td.XY_Cell(40, 28)
/** The detonator, in the middle of the base, and the way out to where the helicopter would land. */
const CRATE = td.XY_Cell(24, 22)
const OUT = td.XY_Cell(20, 53)

/** There is no base and no money: a few men and tanks have to steal the detonator. All of them clear the ford, then the tanks drive through the base without a fight. One may stay behind there. */
export default function* (g: General): Script {
  g.plan.attack = false
  const troop = g.take(/./)
  // The heap gives the place of a dead man to somebody new, who may be an enemy
  const men = (names: RegExp): Foot[] => troop.filter((o) => alive(o) && g.mine(o) && names.test(nameOf(o)))
  for (;;) {
    const guards = g.foes.filter((foe) => foe.Is_Weapon_Equipped() && apart(cellOf(foe), FORD) <= 6)
    if (guards.length === 0) break
    if (td.Frame % 15 === 0) g.march(men(/^(?!E6)/), g.foes, guards)
    yield
  }
  for (const cell of [CRATE, OUT]) {
    for (let there = false; !there; ) {
      const tanks = men(/^LTNK$/).sort((a, b) => apart(cellOf(a), cell) - apart(cellOf(b), cell))
      if (tanks.length === 0) return
      there = yield* g.walk(tanks, cell, { near: 0, fear: 0.05, shoot: false })
    }
  }
}

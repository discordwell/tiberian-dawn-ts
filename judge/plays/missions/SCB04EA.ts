import * as td from '../../../src/engine/all.ts'
import type { Foot, General } from '../general.ts'
import type { Script } from '../missions.ts'
import { alive, apart, cellOf, isInfantry, nameOf } from '../player.ts'

const ROCKETS = /^(E3|BIKE)$/

/**
 * The eight villagers and 14 of their houses have to go, and nobody new comes to help. So everybody stays together and shoots at what his weapon is made for.
 * The patrol that is called when the guards are seen drives through the village to the southern ford, and the villagers flee after it, into the arms of those who wait there.
 */
export default function* (g: General): Script {
  const all = g.take(/./)
  const village = new Set(g.foes.filter((foe) => /^(C\d|V2[0-24-9]|V30)$/.test(nameOf(foe))))
  g.plan.goal = (foe) => village.has(foe) && /^[CV]/.test(nameOf(foe))
  g.plan.wave = 1

  const fight = (far: number): Foot[] => {
    const foes = g.foes.filter((foe) => foe.Is_Weapon_Equipped())
    const free = all.filter(alive).filter((man) => {
      const own = foes.filter((foe) => isInfantry(foe) !== ROCKETS.test(nameOf(man)))
      return g.fight([man], own, far).length > 0
    })
    return g.fight(free, foes, far)
  }
  /** Goes there together, and on when nearly all have come and nobody is left to shoot at. */
  function* gather(cell: number, near: number, far: number): Script {
    for (;;) {
      if (td.Frame % 15 === 0) {
        const free = fight(far)
        const late = free.filter((man) => apart(cellOf(man), cell) > near)
        for (const man of late) if (!td.Target_Legal(man.NavCom) || td.Target_Legal(man.TarCom)) g.hands.click([man], cell)
        if (free.length === all.filter(alive).length && late.length < 2) return
      }
      yield
    }
  }
  // Past the hill, down to the guards at the end of the valley, and to the southern ford
  yield* gather(td.XY_Cell(40, 41), 2, 4)
  yield* gather(td.XY_Cell(39, 49), 4, 14)
  yield* gather(td.XY_Cell(29, 54), 3, 9)
  g.led.clear()
}

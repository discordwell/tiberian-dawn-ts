import * as td from '../../../src/engine/all.ts'
import type { Foot, General } from '../general.ts'
import type { Script } from '../missions.ts'
import { alive, apart, cellOf, isAircraft, nameOf } from '../player.ts'

/**
 * GDI has 2000 credits and one harvester. If that never brings its first load home, GDI cannot buy another, and an army of soldiers is enough.
 * The mission also asks for a SAM site.
 */
export default function* (g: General): Script {
  const order = [td.STRUCT_POWER, td.STRUCT_REFINERY, td.STRUCT_HAND]
  const rest = [td.STRUCT_REFINERY, td.STRUCT_SAM]
  g.plan.order = order
  g.plan.soldiers = ['E1', 'E3', 'E4']
  g.plan.crowd = 34

  // The base stands beside the big field, where the soldiers can guard the harvesters
  const base = td.XY_Cell(38, 46)
  const [mcv] = g.take(/^MCV$/)
  g.hands.click([mcv!], base)
  g.hands.click(g.men.filter((man) => /^(E\d|LTNK)$/.test(nameOf(man))), base - 1)

  // The fast ones meet GDI's harvester on its way home, stand in its way, and come back around GDI's tanks
  const riders = new Map<Foot, number[]>(g.take(/^(BIKE|BGGY)$/).map((man) => [man, [td.XY_Cell(25, 33), td.XY_Cell(17, 32)]]))
  for (let hunting = true; ; ) {
    if (!alive(mcv!) || apart(cellOf(mcv!), base) <= 1) g.led.delete(mcv!)
    const harvester = g.foes.find((foe) => nameOf(foe) === 'HARV')
    if (hunting && harvester === undefined) {
      hunting = false
      for (const man of riders.keys()) riders.set(man, [td.XY_Cell(12, 44), td.XY_Cell(24, 47), base])
    }
    if (td.Frame % 15 === 0) for (const [man, way] of riders) {
      const near = hunting && apart(cellOf(man), cellOf(harvester!)) < 6
      if (near) way.length = 0
      if (way.length > 0 && apart(cellOf(man), way[0]!) < 3) way.shift()
      if (!alive(man) || (!hunting && way.length === 0)) {
        riders.delete(man)
        g.led.delete(man)
      } else if (near) {
        if (man.TarCom !== harvester!.As_Target()) g.hands.click([man], harvester!)
      } else {
        const next = way[0] ?? cellOf(harvester!)
        if (!td.Target_Legal(man.NavCom) || apart(td.As_Cell(man.NavCom), next) > 3) g.hands.click([man], next)
      }
    }

    if (td.Frame === 1500) g.plan.order = [...order, ...rest]
    // When all is built, the construction yard is worth more as 2500 credits of soldiers
    const yard = g.buildings.find((b) => b.Class.Type === td.STRUCT_CONST)
    if (td.Frame % 30 === 0 && yard !== undefined && g.count(td.STRUCT_SAM) === 1 && g.count(td.STRUCT_REFINERY) === 2) g.hands.give('SELL', yard.As_Target())
    // Against the last few nobody waits for a big army
    g.plan.wave = Math.max(8, 2 + 2 * g.foes.filter((foe) => foe.Is_Weapon_Equipped() && !isAircraft(foe)).length)
    yield
  }
}

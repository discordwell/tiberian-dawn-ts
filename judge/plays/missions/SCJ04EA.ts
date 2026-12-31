import * as td from '../../../src/engine/all.ts'
import { factoryOf } from '../../possible.ts'
import type { Foot, General } from '../general.ts'
import type { Mine } from '../hands.ts'
import type { Script } from '../missions.ts'
import { alive, apart, cellOf, nameOf } from '../player.ts'

type Orca = Foot & td.AircraftClass

const { STRUCT_BARRACKS, STRUCT_HELIPAD, STRUCT_POWER, STRUCT_REFINERY, STRUCT_WEAP } = td
/** Whoever drives over it lights the smoke that shows the island in the north west. */
const SMOKE = td.XY_Cell(36, 57)
const seen = (o: Mine) => td.Map.Cell(cellOf(o)).IsVisible
/** One that is loaded and stands, or one in the air with rockets and nobody to shoot at. The one that has landed keeps its last target. */
const ready = (o: Orca) => (o.Altitude > 0 ? o.Ammo > 1 && (!td.Target_Legal(o.TarCom) || o.Mission === td.MISSION_ENTER) : o.Ammo === 6 && o.Mission === td.MISSION_GUARD)

/**
 * The dinosaurs sleep until somebody comes near or shoots at them, and every 10800 ticks four new ones look for the base. Their teeth hardly hurt steel. So the money goes into medium tanks,
 * which wait for the first four and then clean the land herd by herd. Two of the big ones live on an island, where only helicopters get at them.
 */
export default function* (g: General): Script {
  const { hands, plan } = g
  Object.assign(plan, { attack: false, infantry: 0, tanks: ['MTNK'], artillery: 0, harvesters: 1, heal: false, wave: 8, order: [STRUCT_POWER, STRUCT_REFINERY, STRUCT_WEAP] })
  // One bite kills a soldier
  g.take(/^(E1|JEEP)$/)
  const orcas = new Set<Orca>()
  let driver: Foot | undefined
  let smoke = false

  /** Helicopters shoot at what nobody can walk to, or else at what is nearest to the base, and no more of them than it takes. */
  function fly(): void {
    const own = g.buildings.map(cellOf)
    const island = (foe: Mine) => td.Cell_X(cellOf(foe)) < 25 && td.Cell_Y(cellOf(foe)) < 9
    const far = (foe: Mine) => (island(foe) ? 0 : Math.min(...own.map((cell) => apart(cell, cellOf(foe)))))
    for (const foe of g.foes.filter(seen).sort((a, b) => far(a) - far(b))) {
      let left = foe.Strength
      for (const o of orcas) if (o.TarCom === foe.As_Target() && o.Mission === td.MISSION_ATTACK && !ready(o)) left -= o.Ammo * 30
      for (const o of [...orcas].filter(ready).sort((a, b) => a.Distance_Abstract(foe) - b.Distance_Abstract(foe))) {
        if (left <= 0) break
        hands.click([o], foe)
        left -= o.Ammo * 30
      }
    }
    // One of them walks about on the island, out of sight. A helicopter that lands beside it uncovers it
    const [scout] = [...orcas].filter(ready)
    const last = g.foes.filter(island)
    if (!smoke || scout === undefined || last.length === 0 || last.some(seen) || td.Target_Legal(scout.NavCom)) return
    const at = cellOf(last[0]!)
    for (let far = 1; far < 6; far++) {
      const cell = [-1, 0, 1].flatMap((y) => [-1, 0, 1].map((x) => at + far * (y * td.MAP_CELL_W + x))).find((c) => c !== cellOf(scout) && td.Map.In_Radar(c) && td.Map.Cell(c).IsVisible)
      if (cell !== undefined) return hands.click([scout], cell)
    }
  }

  for (;; yield) {
    const tanks = g.men.filter((o) => nameOf(o) === 'MTNK')
    if (!plan.attack && td.Frame > 11500 && tanks.length >= 8 && g.foes.every((o) => o.Mission === td.MISSION_GUARD_AREA)) {
      plan.attack = true
      plan.order = [STRUCT_POWER, STRUCT_REFINERY, STRUCT_WEAP, STRUCT_BARRACKS, STRUCT_HELIPAD, STRUCT_POWER, STRUCT_HELIPAD]
    }
    // First the helicopters, then more tanks
    plan.train = !plan.attack || g.count(STRUCT_HELIPAD) > 1 || g.house.Available_Money() > 2500 || factoryOf(td.RTTI_UNITTYPE) !== null
    for (const o of g.take(/^ORCA$/) as Orca[]) orcas.add(o)
    for (const o of orcas) if (!alive(o)) orcas.delete(o)
    if (td.Frame % 4 === 1) fly()
    // One that has lost its helipad stands about without rockets until somebody shows it another one
    const pad = g.buildings.find((b) => b.Class.Type === STRUCT_HELIPAD && !b.In_Radio_Contact())
    const empty = [...orcas].find((o) => o.Altitude === 0 && o.Ammo < 6 && !o.In_Radio_Contact())
    if (td.Frame % 60 === 0 && pad !== undefined && empty !== undefined) hands.click([empty], pad)
    // Once the south is empty, or nobody is left on the mainland
    if (!smoke && td.Frame % 15 === 0 && plan.attack && g.foes.every((o) => apart(cellOf(o), SMOKE) > 12)) {
      if (driver === undefined || !alive(driver)) driver = (tanks as Foot[]).filter((o) => o.Strength > 100).sort((a, b) => apart(cellOf(a), SMOKE) - apart(cellOf(b), SMOKE))[0]
      if (driver !== undefined) {
        g.led.add(driver)
        smoke = cellOf(driver) === SMOKE
        if (smoke) g.led.delete(driver)
        else if (!td.Target_Legal(driver.NavCom)) hands.click([driver], SMOKE)
      }
    }
  }
}

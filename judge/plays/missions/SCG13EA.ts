import * as td from '../../../src/engine/all.ts'
import type { General } from '../general.ts'
import type { Script } from '../missions.ts'
import { alive, cellOf, nameOf } from '../player.ts'

/** At the foot of the hill, south of the laboratory. */
const FOOT = td.XY_Cell(48, 15)

/**
 * Only the laboratory (BIO) has to go. It stands on a hill without a way up, out of reach of every gun and SAM, so Orcas shoot it down. One comes with each helipad, and what the barracks
 * and the yard sell for pays for the third pad and two more Orcas. An Orca only hovers over ground that somebody has seen: tanks and launchers fight their way to the foot of the hill, from
 * where the launchers see its edge. The laboratory itself stays under the shroud, so the Orcas shoot at its cell with the control key.
 */
export default function* (g: General): Script {
  g.plan.order = [td.STRUCT_POWER, td.STRUCT_BARRACKS, td.STRUCT_HELIPAD, td.STRUCT_HELIPAD, td.STRUCT_HELIPAD]
  g.plan.train = false
  g.plan.attack = false
  yield
  yield* g.together(scout(g), sell(g), bomb(g, g.find(/^BIO$/)!))
}

function* scout(g: General): Script {
  const group = g.take(/^(MTNK|MSAM)$/)
  // The heap gives the place of a dead one to somebody new, who may be an enemy
  for (let left = group; left.length > 0; left = group.filter((o) => alive(o) && g.mine(o))) {
    yield* g.walk(left, FOOT, { near: 0 })
    yield
  }
}

/** Sells what is not needed any more, when it is time. */
function* sell(g: General): Script {
  const pads = () => g.count(td.STRUCT_HELIPAD)
  for (const [type, when] of [[td.STRUCT_BARRACKS, () => pads() === 2 && g.house.Available_Money() < 50], [td.STRUCT_CONST, () => pads() === 3]] as const) {
    while (!when()) yield
    for (const one of g.buildings) if (one.Class.Type === type) g.hands.give('SELL', one.As_Target())
  }
}

/** The enemy repairs the laboratory, but not as fast as four or five Orcas shoot. */
function* bomb(g: General, lab: td.TechnoClass): Script {
  // Its corner in the south east
  const at = cellOf(lab) + td.MAP_CELL_W + 1
  while (alive(lab)) {
    g.take(/^ORCA$/)
    const orcas = g.men.filter((o) => nameOf(o) === 'ORCA') as td.AircraftClass[]
    if (td.Frame % 10 === 0 && g.count(td.STRUCT_HELIPAD) === 3) g.hands.give('PRODUCE', td.RTTI_AIRCRAFTTYPE, td.AIRCRAFT_ORCA)
    if (td.Frame % 30 === 0 && td.Map.Cell(at + 2 * td.MAP_CELL_W).IsVisible) {
      for (const orca of orcas) if (orca.Ammo === orca.Class.MaxAmmo && orca.Altitude === 0) g.hands.click([orca], at, { ctrl: true })
    }
    yield
  }
}

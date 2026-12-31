import * as td from '../../../src/engine/all.ts'
import { factoryOf } from '../../possible.ts'
import type { Foot, General } from '../general.ts'
import type { Script } from '../missions.ts'
import { alive, cellOf, nameOf } from '../player.ts'

type Bird = td.AircraftClass & Foot

/** How far a commando sees, and how near a dinosaur lets him come before it notices him. */
const SIGHT = 5.3
const NEAR = 3.9
const seen = (o: td.ObjectClass): boolean => td.Map.Cell(cellOf(o)).IsVisible
const straight = (a: number, b: number): number => Math.hypot(td.Cell_X(a) - td.Cell_X(b), td.Cell_Y(a) - td.Cell_Y(b))
const around = (cell: number): number[] =>
  Array.from({ length: 121 }, (_, i) => cell + td.MAP_CELL_W * (Math.floor(i / 11) - 5) + (i % 11) - 5).filter((other) => straight(cell, other) <= SIGHT && td.Map.In_Radar(other))

/**
 * Nine dinosaurs have to die, and there is no money for an army. They stand still until somebody comes near, and none of them minds a helicopter that shoots at it. So Orcas kill them one
 * by one. An Orca only finds what somebody has seen: a commando flies from dinosaur to dinosaur and looks. The other three shoot the wounded one on the island, whose death shows the base.
 */
export default function* (g: General): Script {
  g.plan.train = g.plan.attack = false
  const men = g.take(/^RMBO$/)
  const wounded = g.find(/^TRIC$/)!
  const carrier = (yield* g.meet(/^TRAN$/)) as Bird
  yield* g.together(orcas(g), (function* () {
    while (carrier.Altitude > 0) yield
    // Over the river
    yield* hop(g, carrier, men, cellOf(wounded), () => td.Cell_X(cellOf(men[0]!)) < 28)
    yield* g.walk(men.slice(1), td.XY_Cell(17, 4))
    yield* g.press(men.slice(1), wounded)
    for (; g.foes.length > 0; yield) {
      if (g.foes.some(seen)) continue
      const far = (foe: td.ObjectClass) => straight(cellOf(foe), cellOf(carrier))
      const foe = g.foes.reduce((best, other) => (far(other) < far(best) ? other : best))
      yield* hop(g, carrier, men.slice(0, 1), cellOf(foe), () => !alive(foe) || seen(foe))
    }
  })())
}

/** The place already seen from which the fewest hops lead to a view of `goal`, the one that is the farthest from all dinosaurs. */
function place(g: General, goal: number): number {
  const danger = (cell: number) => g.foes.reduce((least, foe) => Math.min(least, straight(cell, cellOf(foe))), 99)
  const done = new Set([goal])
  for (let edge = [goal]; edge.length > 0; ) {
    edge = [...new Set(edge.flatMap(around))].filter((cell) => !done.has(cell) && td.Map.Cell(cell).Is_Generally_Clear() && danger(cell) > NEAR)
    for (const cell of edge) done.add(cell)
    const known = edge.filter((cell) => td.Map.Cell(cell).IsVisible)
    if (known.length > 0) return known.reduce((best, cell) => (danger(cell) > danger(best) ? cell : best))
  }
  return goal
}

/** The helicopter only lands where somebody has been or looked. So it hops: each time its passengers get out and see the next place. */
function* hop(g: General, carrier: Bird, men: readonly Foot[], goal: number, until: () => boolean): Script {
  while (!until()) {
    yield* g.press(men, carrier, () => men.every((man) => man.IsInLimbo))
    const cell = place(g, goal)
    for (; cellOf(carrier) !== cell || carrier.Altitude > 0; yield) if (td.Frame % 15 === 0 && carrier.NavCom !== td.As_Target_Cell(cell)) g.hands.click([carrier], cell)
    for (; men.some((man) => man.IsInLimbo); yield) if (td.Frame % 15 === 0) g.hands.click([carrier], carrier)
    yield* g.wait(15)
  }
}

/** One comes with each of the two helipads, and the money is enough for three more. */
function* orcas(g: General): Script {
  for (; ; yield* g.wait(10)) {
    if (factoryOf(td.RTTI_AIRCRAFTTYPE) === null && g.house.Available_Money() >= 1200) g.hands.give('PRODUCE', td.RTTI_AIRCRAFTTYPE, td.AIRCRAFT_ORCA)
    g.take(/^ORCA$/)
    const birds = g.men.filter((o) => nameOf(o) === 'ORCA') as Bird[]
    const pads = g.buildings.filter((b) => b.Class.Type === td.STRUCT_HELIPAD && !b.In_Radio_Contact())
    for (const bird of birds) if (bird.Altitude === 0 && bird.Ammo < bird.Class.MaxAmmo && !bird.In_Radio_Contact() && pads.length > 0) g.hands.click([bird], pads.pop()!)
    // On the ground he still aims at the last one, but he does not take off again by himself
    const ready = (bird: Bird) => (bird.Altitude === 0 ? bird.Ammo === bird.Class.MaxAmmo && bird.Mission === td.MISSION_GUARD : bird.Ammo > 0 && !td.Target_Legal(bird.TarCom))
    const free = new Set(birds.filter(ready))
    for (const foe of g.foes.filter(seen)) {
      let left = foe.Strength - birds.reduce((sum, bird) => sum + (bird.TarCom === foe.As_Target() && !free.has(bird) ? bird.Ammo * 30 : 0), 0)
      for (const bird of free) {
        if (left <= 0) break
        g.hands.click([bird], foe)
        free.delete(bird)
        left -= bird.Ammo * 30
      }
    }
  }
}

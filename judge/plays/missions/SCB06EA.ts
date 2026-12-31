import * as td from '../../../src/engine/all.ts'
import type { Foot, General } from '../general.ts'
import type { Mine } from '../hands.ts'
import type { Script } from '../missions.ts'
import { alive, apart, cellOf, isBuilding, isInfantry, nameOf } from '../player.ts'

const { XY_Cell } = td

/**
 * Steal the crate that stands inside a fence in the middle of the enemy's base, and bring it to the landing zone in the south. There is no base of his own. While
 * the others shoot at the construction yard over the northern wall and draw guards there, the recon bike breaks through that wall further east.
 */
export default function* (g: General): Script {
  g.plan.attack = false
  // Whoever shoots at a house wakes the base too early
  g.plan.spare = isBuilding
  const all = g.take(/./)
  const [bike] = all.filter((o) => nameOf(o) === 'BIKE')
  // Two groups start apart from each other, and no way leads from one to the other
  const [tank, ...soldiers] = all.filter((o) => td.Cell_X(cellOf(o)) > 23 && o !== bike).sort((a, b) => b.What_Am_I() - a.What_Am_I())
  const east = [tank!, ...soldiers]
  const west = all.filter((o) => td.Cell_X(cellOf(o)) <= 23)

  /** The enemies around a place that can move. */
  const troops = (x: number, y: number, far: number): Mine[] => g.foes.filter((foe) => !isBuilding(foe) && g.plan.goal(foe) && apart(cellOf(foe), XY_Cell(x, y)) <= far)
  function* go(men: readonly Foot[], x: number, y: number, near: number): Script {
    while (men.some(alive)) if (yield* g.walk(men.filter(alive), XY_Cell(x, y), { near })) return
  }
  /** Goes there until none of them is left. */
  function* clear(men: readonly Foot[], x: number, y: number, foes: () => readonly Mine[]): Script {
    while (men.some(alive) && foes().length > 0) {
      const free = td.Frame % 5 === 0 ? g.fight(men.filter(alive), foes(), 5) : []
      if (free.length > 0) yield* g.walk(free, XY_Cell(x, y), { fear: 0, until: () => foes().length === 0 || td.Frame % 5 === 4 })
      yield
    }
  }
  /** Tanks hardly hit soldiers, but they drive over them. */
  function* crush(tanks: readonly Foot[], foes: () => readonly Mine[]): Script {
    while (tanks.some(alive) && foes().length > 0) {
      if (td.Frame % 10 === 0) {
        for (const tank of tanks.filter(alive)) {
          const there = cellOf(foes().reduce((best, foe) => (tank.Distance_Abstract(foe) < tank.Distance_Abstract(best) ? foe : best)))
          if (!td.Target_Legal(tank.NavCom) || td.As_Cell(tank.NavCom) !== there) g.hands.click([tank], there, { shift: true })
        }
      }
      yield
    }
  }
  /** Shoots a hole into a fence. */
  function* open(x: number, y: number): Script {
    while (alive(bike!) && td.Map.Cell(XY_Cell(x, y)).Overlay !== td.OVERLAY_NONE) {
      if (td.Frame % 10 === 0 && !td.Target_Legal(bike!.TarCom)) g.hands.click([bike!], XY_Cell(x, y))
      yield
    }
  }
  const ride = (x: number, y: number) => g.walk([bike!], XY_Cell(x, y), { near: 0, fear: 0, shoot: false })

  /** They keep the western valley against the patrol and the teams that come. */
  function* hold(): Script {
    const tanks = west.filter((o) => nameOf(o) === 'LTNK')
    yield* crush(tanks, () => troops(18, 31, 4))
    yield* go(west.filter((o) => !tanks.includes(o)), 18, 31, 2)
    for (; ; yield) if (td.Frame % 5 === 0) g.fight(west.filter(alive), g.foes.filter((foe) => west.some((man) => alive(man) && apart(cellOf(man), cellOf(foe)) <= 5)), 40)
  }
  /** Along the north of the map to the base. There the others draw the guards to the wall, and the bike goes in. */
  function* steal(): Script {
    yield* go(soldiers, 26, 23, 1)
    yield* crush([tank!], () => troops(24, 28, 3).filter(isInfantry))
    yield* clear([...east, bike!], 27, 29, () => troops(26, 32, 6))
    // The first one sets the pace
    yield* go([...soldiers, tank!, bike!], 53, 27, 1)
    yield* clear([...east, bike!], 58, 27, () => troops(59, 25, 3))
    yield* g.together(lure(), fetch())
  }
  /** Whoever defends the yard leaves the way of the bike. */
  function* lure(): Script {
    yield* go(east, 50, 30, 0)
    const yard = g.find(/^FACT$/)
    if (yard !== undefined) yield* g.press(east, yard)
  }
  /** Through the wall, into the fence, and out by the south gate. */
  function* fetch(): Script {
    yield* ride(60, 28)
    yield* open(60, 31)
    // Here neither the tank at 59,36 nor the one at 53,45 reaches him
    yield* ride(60, 41)
    yield* open(59, 42)
    yield* ride(59, 43)
    yield* open(59, 44)
    yield* ride(58, 47)
    yield* ride(53, 57)
  }
  yield* g.together(hold(), steal())
}

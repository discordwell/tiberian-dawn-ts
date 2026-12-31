// The last yard of Nod stands in ruins on a plateau that no way leaves, without money or Tiberium. Ten soldiers break through to it: the mission is lost if all of them die on the way.
// Whoever killed the tank and its three soldiers gets a transport helicopter. The yard is sold, and the money and an engineer take the base that GDI has left behind in the east, whose
// refinery is caught with the harvester in it. From then on it is a war like any other, with GDI's own tanks.

import * as td from '../../../src/engine/all.ts'
import type { Foot, General, Script } from '../general.ts'
import type { Mine } from '../hands.ts'
import { alive, apart, cellOf, isBuilding, nameOf } from '../player.ts'

const at = td.XY_Cell
const X = (o: td.ObjectClass) => td.Cell_X(cellOf(o))
const Y = (o: td.ObjectClass) => td.Cell_Y(cellOf(o))
const seen = (o: Mine) => td.Map.Cell(cellOf(o)).IsVisible
const nearest = (man: Mine, list: readonly Mine[]) => list.reduce((best, o) => (o.Distance_Abstract(man) + o.Strength < best.Distance_Abstract(man) + best.Strength ? o : best))

/** The ten soldiers of the beginning beat everybody between them and the yard. */
function* breakthrough(g: General): Script {
  const squad = g.take(/^E[13]$/)
  const ours = (name: string) => squad.filter((o) => alive(o) && o.House === g.house && nameOf(o) === name)
  const foes = (names: RegExp, to = 99) => g.foes.filter((o) => names.test(nameOf(o)) && X(o) > 34 && X(o) < to && Y(o) < 10)
  const when = new Map<Foot, number>()
  // Under the shroud a click only sends him there
  const attack = (man: Foot, on: Mine) => {
    const since = td.Frame - (when.get(man) ?? -100)
    if (man.TarCom === on.As_Target() || since < 25 || (since < 100 && !seen(on) && td.Target_Legal(man.NavCom))) return
    when.set(man, td.Frame)
    g.hands.click([man], on)
  }
  const rifles = ours('E1')
  rifles.forEach((man, i) => g.hands.click([man], at(39 + (i % 2), 3 + (i % 3))))
  yield* g.wait(150)
  // The three riflemen in front, all together
  for (let near; (near = foes(/^E1$/, 47)).length > 0; yield) for (const man of [...ours('E1'), ...ours('E3')]) attack(man, nearest(man, near))
  // The rockets shoot the tank from where no grenade reaches them. One rifleman shows it to them, the others cover them
  const scout = ours('E1').reduce((best, o) => (o.Strength > best.Strength ? o : best))
  for (let tank; (tank = foes(/^MTNK$/)[0]) !== undefined; yield) {
    for (const man of ours('E3')) attack(man, tank)
    ours('E1').forEach((man, i) => {
      const close = foes(/^E1$/).filter((o) => o.Distance_Abstract(man) < 3 * 256)
      if (close.length > 0) attack(man, nearest(man, close))
      else if (man === scout && !seen(tank)) attack(man, tank)
      else if (td.Frame % 30 === 0) g.hands.click([man], at(43, 2 + (i % 4)))
    })
  }
  // Then all riflemen at once, side by side, so that a grenade hits only one
  for (let rest; (rest = foes(/^E.$/)).length > 0; yield) {
    const on = rest.reduce((best, o) => (X(o) < X(best) ? o : best))
    for (const man of ours('E3')) if (on.Distance_Abstract(man) > 4.2 * 256 || seen(on)) attack(man, on)
    ours('E1').forEach((man, i) => {
      if (seen(on)) attack(man, on)
      else if (td.Frame % 30 === 0) g.hands.click([man], at(Math.max(47, X(on) - 2), 2 + (i % 5)))
    })
  }
  ;[...ours('E1'), ...ours('E3')].forEach((man, i) => g.hands.click([man], at(55 + (i % 4), 5 + (i % 3) * 2)))
}

const high = (ship: Foot) => (ship as Mine as td.AircraftClass).Altitude > 0

/** Flies there and sits down. It only flies where the shroud is gone. */
function* fly(g: General, ship: Foot, cell: number): Script {
  for (; alive(ship) && (apart(cellOf(ship), cell) > 1 || high(ship)); yield) if (td.Frame % 20 === 0 && !td.Target_Legal(ship.NavCom)) g.hands.click([ship], cell)
}

/** Takes them along, and lets them out there. */
function* carry(g: General, ship: Foot, who: readonly Foot[], cell: number): Script {
  for (const man of who) g.led.add(man)
  for (; alive(ship) && who.some(alive); yield) if (td.Frame % 60 === 0) for (const man of who) if (alive(man) && !td.Target_Legal(man.NavCom)) g.hands.click([man], ship)
  yield* fly(g, ship, cell)
  for (; alive(ship) && ship.Cargo.How_Many() > 0; yield) if (td.Frame % 30 === 0) g.hands.click([ship], ship)
}

/**
 * Lets an engineer take a building. Who gets into the upper left corner of the cell in its middle only stands there, in the original too, since the game takes him for the one who is
 * nearest in that cell. He has to come out and go in again.
 */
function* capture(g: General, man: Foot, building: Mine): Script {
  for (let stuck = 0; alive(man) && building.House !== g.house; yield) {
    stuck = td.Map.Cell(cellOf(man)).Cell_Building() === building && !man.IsDriving ? stuck + 1 : 0
    if (stuck > 30) {
      const ring = Array.from({ length: 25 }, (_, i) => cellOf(building) + td.MAP_CELL_W * (Math.floor(i / 5) - 2) + (i % 5) - 2)
      g.hands.click([man], g.dice.pick(ring.filter((cell) => man.Can_Enter_Cell(cell) === td.MOVE_OK)))
      yield* g.wait(60)
      stuck = 0
    } else if (stuck === 0 && td.Frame % 20 === 0 && !td.Target_Legal(man.NavCom)) g.hands.click([man], building)
  }
}

export default function* (g: General): Script {
  const { hands, plan } = g
  Object.assign(plan, { attack: false, build: false, train: false, repair: false })
  const own = (type: number) => g.buildings.find((o) => o.Class.Type === type)
  yield* breakthrough(g)
  while (own(td.STRUCT_CONST) === undefined) yield
  // An engineer comes out of a sold yard three times out of four
  yield* g.wait(5)
  hands.give('SELL', own(td.STRUCT_CONST)!.As_Target())
  while (own(td.STRUCT_CONST) !== undefined) yield

  const landing = at(54, 24)
  const down = (o: Mine) => Y(o) > 17
  const [ship] = g.take(/^TRAN$/, 1) as [Foot]
  let busy = true
  const [yard, mill] = ['FACT', 'PROC'].map((name) => g.foes.find((o) => nameOf(o) === name && X(o) > 40)!) as [td.BuildingClass, td.BuildingClass]
  const recruit = function* (...types: number[]): Script {
    for (; types.length > 0; yield) if (td.Frame % 10 === 3 && hands.give('PRODUCE', td.RTTI_INFANTRYTYPE, types[0]!)) types.shift()
  }
  /** The best of the soldiers who are still up there. */
  const people = (most: number) => (g.men.filter((o) => /^E[13]$/.test(nameOf(o)) && !down(o)) as Foot[]).sort((a, b) => b.Strength - a.Strength).slice(0, most)
  /** Who has landed holds the place. */
  const hold = function* (): Script {
    for (; busy; yield) {
      if (td.Frame % 6 !== 0) continue
      const men = [...g.led].filter((o) => alive(o) && o.House === g.house && down(o) && /^E[13]$/.test(nameOf(o))) as Foot[]
      const free = g.fight(men, g.foes.filter((o) => !isBuilding(o) && nameOf(o) !== 'HARV' && apart(cellOf(o), at(55, 26)) < 6), 7)
      if (td.Frame % 30 === 0) for (const man of free) if (apart(cellOf(man), at(55, 26)) > 2) hands.click([man], at(55, 26))
    }
  }
  const engineers = function* (first: Foot, second: Foot): Script {
    hands.click([second], at(57, 25))
    yield* capture(g, first, yard)
    // The harvester that unloads in the refinery belongs to who takes it
    while (alive(second) && mill.Cargo.Attached_Object() === null) yield
    yield* capture(g, second, mill)
  }
  const ferry = function* (): Script {
    yield* carry(g, ship, people(5), landing)
    yield* fly(g, ship, at(57, 8))
    const [first, second] = g.take(/^E6$/, 2) as [Foot, Foot]
    yield* carry(g, ship, [first, second, ...people(3)], landing)
    yield* g.together(engineers(first, second), (function* (): Script {
      while (alive(ship) && people(1).length > 0) {
        yield* fly(g, ship, at(57, 8))
        yield* carry(g, ship, people(5), landing)
      }
    })())
    busy = false
  }
  const base = function* (): Script {
    while (yard.House !== g.house) yield
    // The second refinery brings a second harvester. Each piece is paid as it grows, so it can begin before the money is there
    plan.order = [td.STRUCT_REFINERY, td.STRUCT_REFINERY, td.STRUCT_WEAP]
    plan.build = true
  }
  hands.give('REPAIR', own(td.STRUCT_POWER)!.As_Target())
  yield* g.together(recruit(td.INFANTRY_E7, td.INFANTRY_E1, td.INFANTRY_E1, td.INFANTRY_E1), hold(), ferry(), base())
  for (const man of g.led) if (down(man) && man !== ship) g.led.delete(man)
  Object.assign(plan, { train: true, repair: true, harvesters: 5, infantry: 0, soldiers: ['E3', 'E3', 'E1'] })
  while (own(td.STRUCT_WEAP) === undefined) yield
  plan.order = [td.STRUCT_REFINERY, td.STRUCT_REFINERY, td.STRUCT_WEAP, td.STRUCT_POWER, td.STRUCT_POWER, td.STRUCT_REFINERY, td.STRUCT_BARRACKS, td.STRUCT_GTOWER, td.STRUCT_GTOWER, td.STRUCT_POWER, td.STRUCT_REPAIR]
  while (own(td.STRUCT_BARRACKS) === undefined) yield
  // Whom the hand of Nod makes never gets off the plateau
  plan.infantry = 6
  if (own(td.STRUCT_HAND) !== undefined) hands.give('SELL', own(td.STRUCT_HAND)!.As_Target())

  const army = new Set<Foot>()
  const fit = (o: Mine) => o.Strength > o.Class_Of().MaxStrength * 0.7
  /** Waits for so many new tanks that are whole, and takes them and all soldiers along. */
  const muster = function* (many: number): Script {
    for (;; yield) {
      const ready = g.men.filter((o) => /^(MTNK|HTNK|E1|E3)$/.test(nameOf(o)) && !g.led.has(o) && down(o) && fit(o)) as Foot[]
      if (ready.filter((o) => /TNK$/.test(nameOf(o))).length + army.size < many) continue
      for (const man of ready) {
        g.led.add(man)
        army.add(man)
      }
      return
    }
  }
  /** Leads the army from one of these to the next until none is left, or nobody. Who is badly hit goes back to the workshop. */
  const advance = function* (goal: (o: Mine) => boolean): Script {
    for (;; yield) {
      if (td.Frame % 15 !== 7) continue
      for (const man of army) {
        // His place in the heap may have gone to somebody of GDI
        if (alive(man) && man.House === g.house && man.Strength > man.Class_Of().MaxStrength * 0.35) continue
        army.delete(man)
        g.led.delete(man)
      }
      const goals = g.foes.filter((o) => all(o) && nameOf(o) !== 'BOAT' && nameOf(o) !== 'ORCA' && nameOf(o) !== 'A10' && goal(o))
      if (goals.length === 0 || army.size === 0) return
      g.march([...army], g.foes.filter((o) => nameOf(o) !== 'BOAT'), goals)
    }
  }
  const all = plan.goal
  // The outposts around the Tiberium in the east. The boats do not count for victory, and the army keeps out of their way
  yield* muster(5)
  yield* advance((o) => X(o) > 28 && Y(o) < 46)
  for (;;) {
    yield* muster(12)
    // The gate in the east, which no advanced tower guards
    yield* advance((o) => X(o) > 28)
    yield* advance((o) => X(o) > 17 && Y(o) > 46)
    yield* advance(() => true)
    yield
  }
}

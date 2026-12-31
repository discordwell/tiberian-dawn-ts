import * as td from '../../../src/engine/all.ts'
import type { Foot, General } from '../general.ts'
import type { Mine } from '../hands.ts'
import type { Script } from '../missions.ts'
import { alive, apart, cellOf, isBuilding, nameOf } from '../player.ts'

const { STRUCT_AIRSTRIP, STRUCT_CONST, STRUCT_HAND, STRUCT_POWER, STRUCT_REFINERY, STRUCT_SAM, STRUCT_STORAGE } = td
const at = td.XY_Cell
const column = (o: td.ObjectClass): number => td.Cell_X(cellOf(o))
const row = (o: td.ObjectClass): number => td.Cell_Y(cellOf(o))
const north = (o: td.ObjectClass): boolean => row(o) < 37

/** GDI has a base on the player's island, and two on the other side of a river that only helicopters cross. */
export default function* (g: General): Script {
  const { plan, hands } = g
  const { goal } = plan
  const armed = () => g.men.filter((o) => o.Is_Weapon_Equipped() && !north(o)).length

  // Two gunboats go up and down in the rivers, and reach the rest of the island
  plan.place = (cell) => td.Cell_Y(cell) >= 44 && td.Cell_Y(cell) <= 48
  // Whoever goes through the gate between the towers in the east starts GDI's factories
  const gate = (foe: Mine): boolean => isBuilding(foe) && !north(foe) && column(foe) > 45
  plan.goal = (foe) => goal(foe) && !north(foe) && !gate(foe) && !/^(BOAT|TRAN)$/.test(nameOf(foe))
  plan.spare = gate
  plan.crush = false
  plan.attack = plan.train = false
  const base = [STRUCT_CONST, STRUCT_POWER, STRUCT_REFINERY, STRUCT_REFINERY, STRUCT_POWER, STRUCT_AIRSTRIP]
  plan.order = base
  plan.harvesters = 2
  while (g.count(STRUCT_AIRSTRIP) === 0) yield
  plan.train = true
  plan.artillery = 0
  while (armed() < 6) yield
  plan.harvesters = 3
  plan.artillery = 0.5
  plan.infantry = plan.crowd = 0
  while (armed() < 10) yield
  base.push(STRUCT_HAND, STRUCT_POWER, STRUCT_SAM, STRUCT_STORAGE)
  plan.wave = 9
  plan.attack = true
  while (armed() < 12) yield
  plan.train = false
  const engineers: Foot[] = []
  const cannons = g.take(/^ARTY$/)
  yield* g.together(
    raise(g, engineers, 4, td.RTTI_INFANTRYTYPE, td.INFANTRY_E7, /^E6$/),
    raise(g, cannons, 5, td.RTTI_UNITTYPE, td.UNIT_ARTY, /^ARTY$/),
  )
  while (g.foes.some(plan.goal)) yield
  // Two stay at home
  const guards = g.take(/^LTNK$/, 2)
  const army = g.take(/^(LTNK|BGGY)$/)
  for (const man of guards) g.led.delete(man)
  const ferries: td.AircraftClass[] = []
  yield* g.together(sink(g, army), steal(g, cannons, engineers.slice(0, 2), ferries))

  // The smoke at the landing place has shown the ground around it. Helicopters go nowhere under the shroud
  const [first, second] = ferries as [td.AircraftClass, td.AircraftClass]
  yield* g.together(
    transport(g, first, [engineers[2]!], at(18, 50), at(14, 27)),
    transport(g, second, [engineers[3]!], at(16, 52), at(14, 25)),
  )
  yield* g.together(capture(g, engineers[2]!, 'HOSP'), capture(g, engineers[3]!, 'NUK2'))

  // Out of reach of GDI's towers, and so are the planes that bring vehicles: they come from the east along the row
  plan.place = (cell) => td.Cell_Y(cell) >= 22 && td.Cell_Y(cell) <= 30
  plan.ore = (cell) => td.Cell_Y(cell) < 36
  base.push(STRUCT_REFINERY)
  while (!g.buildings.some((b) => north(b) && b.Class.Type === STRUCT_REFINERY)) yield
  // A full harvester would go to a refinery on the other bank and keep it from those that can reach it
  const old = td.Units.ActivePointers.filter((o) => g.mine(o) && nameOf(o) === 'HARV' && !(alive(o) && north(o)))
  for (const harvester of old) g.led.add(harvester)
  for (const o of g.buildings) if (!north(o) && [STRUCT_REFINERY, STRUCT_AIRSTRIP].includes(o.Class.Type)) hands.give('SELL', o.As_Target())
  base.splice(0, Infinity, STRUCT_CONST, STRUCT_POWER, STRUCT_POWER, STRUCT_POWER, STRUCT_REFINERY, STRUCT_AIRSTRIP, STRUCT_SAM, STRUCT_SAM, STRUCT_REFINERY, STRUCT_STORAGE)
  plan.goal = (foe) => goal(foe) && north(foe) && !/^(BOAT|TRAN)$/.test(nameOf(foe))
  plan.spare = () => false
  plan.train = true
  plan.harvesters = 3
  plan.attack = true
  plan.wave = 14
  for (;;) {
    // Whoever is still in the south stays there
    for (const man of g.men) if (!north(man)) g.led.add(man)
    const here = g.men.filter((o) => north(o) && o.Is_Weapon_Equipped())
    plan.artillery = here.filter((o) => nameOf(o) === 'ARTY').length < 0.4 * here.length ? 1 : 0
    for (const harvester of old) if (alive(harvester) && harvester.Mission !== td.MISSION_GUARD && td.Frame % 60 === 0) hands.key([harvester], 'IDLE')
    yield
  }
}

/** Makes people of one type until the group has this size. */
function* raise(g: General, group: Foot[], size: number, rtti: number, type: number, name: RegExp): Script {
  while (group.length < size) group.push(yield* g.make(rtti, type, name))
}

/** A helicopter takes some people from one place to another. */
function* transport(g: General, ferry: td.AircraftClass, who: readonly Foot[], from: number, to: number): Script {
  yield* fly(g, ferry, from)
  yield* board(g, who, ferry)
  yield* fly(g, ferry, to)
  yield* land(g, ferry)
}

/** An engineer takes the nearest building of this name. */
function* capture(g: General, man: Foot, name: string): Script {
  const prize = g.foes.filter((foe) => nameOf(foe) === name).sort((a, b) => man.Distance_Abstract(a) - man.Distance_Abstract(b))[0]!
  yield* g.press([man], prize, () => g.mine(prize))
}

/** Everybody gets into the helicopter. */
function* board(g: General, who: readonly Foot[], ferry: td.AircraftClass): Script {
  for (let tick = 0; who.some(alive); tick++) {
    if (tick % 60 === 0) for (const man of who) if (alive(man)) g.hands.click([man], ferry)
    yield
  }
}

/** Flies to a cell and lands there. */
function* fly(g: General, ferry: td.AircraftClass, to: number): Script {
  for (let tick = 0; apart(cellOf(ferry), to) > 1 || ferry.Altitude > 0; tick++) {
    if (tick % 60 === 0 && apart(cellOf(ferry), to) > 1) g.hands.click([ferry], to)
    yield
  }
}

/** Those inside get out where the helicopter is. */
function* land(g: General, ferry: td.AircraftClass): Script {
  for (let tick = 0; ferry.Cargo.How_Many() > 0; tick++) {
    if (tick % 60 === 0) g.hands.click([ferry], ferry)
    yield
  }
}

/** The gunboat in the northern river dies from the shore. */
function* sink(g: General, who: readonly Foot[]): Script {
  const boat = g.foes.find((foe) => nameOf(foe) === 'BOAT' && north(foe))!
  while (boat.IsActive && boat.Strength > 0) {
    if (td.Frame % 15 === 0) {
      for (const [i, man] of who.entries()) {
        if (!alive(man)) continue
        const post = at(22 + i, 38)
        if (alive(boat) && Math.abs(column(boat) - column(man)) < 6 && row(man) < 41) {
          if (man.TarCom !== boat.As_Target()) g.hands.click([man], boat)
        } else if (apart(cellOf(man), post) > 1 && (!td.Target_Legal(man.NavCom) || td.Frame % 150 === 0)) g.hands.click([man], post)
      }
    }
    yield
  }
}

/**
 * Engineers take GDI's empty helicopters, which wait in two little forts at the river. Who goes there through the gate between the two towers starts GDI's factories, but beside it stand only
 * a wall and a tree.
 */
function* steal(g: General, cannons: readonly Foot[], engineers: readonly Foot[], ferries: td.AircraftClass[]): Script {
  const near = g.together(...engineers.map((man) => g.walk([man], at(46, 53), { shoot: false })))
  for (const foe of g.foes.filter((foe) => isBuilding(foe) && !north(foe)).sort((a, b) => column(a) - column(b))) {
    // They stand south of it, so that nobody drives through the gate to get at it
    yield* g.together(...cannons.filter(alive).map((man) => g.walk([man], at(column(foe), row(foe) + 5), { near: 2 })), near)
    yield* g.press(cannons, foe)
  }
  yield* bombard(g, cannons, at(56, 48), () => td.Map.Cell(at(56, 48)).Overlay === td.OVERLAY_NONE)
  yield* bombard(g, cannons, at(55, 47), () => td.Map.Cell(at(55, 47)).Cell_Terrain() === null)
  const waiting = g.foes.filter((foe) => nameOf(foe) === 'TRAN' && !north(foe)) as td.AircraftClass[]
  yield* g.together(...engineers.map((man) => g.walk([man], at(56, 51), { shoot: false })))
  // The gunboat shoots into the forts
  while (g.foes.some((foe) => nameOf(foe) === 'BOAT' && north(foe) && column(foe) > 28)) yield
  yield* g.together(...engineers.map((man, i) => (function* (): Script {
    for (const cell of [at(56, 48), at(56, 47), at(55, 47), at(54, 46)]) yield* step(g, man, cell)
    // Here he springs the smoke at the landing place, but only when he gets as far as the middle of the cell
    while (alive(man) && td.Target_Legal(man.NavCom)) yield
    yield* g.press([man], waiting[i]!, () => g.mine(waiting[i]!))
  })()))
  for (const ferry of waiting) if (alive(ferry) && g.mine(ferry)) ferries.push(ferry)
  for (const ferry of ferries) g.led.add(ferry)
}

/** Shoots at a place, whatever stands there. */
function* bombard(g: General, who: readonly Foot[], cell: number, until: () => boolean): Script {
  for (let tick = 0; !until() && who.some(alive); tick++) {
    if (tick % 90 === 0) g.hands.click(who.filter(alive), td.Map.Cell(cell).Cell_Terrain() ?? cell, { ctrl: true })
    yield
  }
}

/** Goes to a cell, and not beside it. */
function* step(g: General, man: Foot, cell: number): Script {
  for (let tick = 0; alive(man) && cellOf(man) !== cell; tick++) {
    if (tick % 120 === 0) g.hands.click([man], cell)
    yield
  }
}

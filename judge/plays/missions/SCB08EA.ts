import * as td from '../../../src/engine/all.ts'
import { inReach } from '../../mouse.ts'
import { factoryOf } from '../../possible.ts'
import type { Foot, General } from '../general.ts'
import type { Mine } from '../hands.ts'
import type { Script } from '../missions.ts'
import { weaponsOf } from '../paths.ts'
import { alive, apart, cellOf, isAircraft, isBuilding, isInfantry, nameOf } from '../player.ts'

type Ship = Foot & td.AircraftClass

const { Map: map } = td
const at = td.XY_Cell
const x = (o: Mine): number => td.Cell_X(cellOf(o))
const y = (o: Mine): number => td.Cell_Y(cellOf(o))
const far = (cell: number, man: Mine): number => td.Distance(td.Cell_Coord(cell), man.Center_Coord())

/** Where the helicopter lands: at Nod's ruins in the south-east, and at GDI's old base in the south-west. */
const [HOME, WEST] = [at(56, 56), at(21, 60)]
/** Where the soldiers stand in the west, so that the harvester does not run over them. */
const CAMP = [[17, 56], [18, 56], [19, 56], [19, 53], [16, 60], [15, 60], [14, 60], [16, 59], [15, 59], [14, 59], [13, 60], [12, 60]].map(([x, y]) => at(x!, y!))
/** GDI's buildings that could make up for a loss, or shoot. */
const FIRST = /^(FACT|WEAP|PYLE|PROC|GTWR|ATWR)$/

const inEast = (o: Mine): boolean => x(o) > 35 && y(o) > 51
/** GDI makes nothing until somebody steps on x 23 or 24 between the old base and the river, or on the cells north of its power plant. */
const awake = (): boolean => td.HouseClass.As_Pointer(td.HOUSE_GOOD)!.IsStarted
const quiet = (o: Mine): boolean => x(o) < 22 && (x(o) < 19 || y(o) > 52)

/** Whom each man was sent against last is in `told`, with the time. He takes who is near, weak and dangerous. */
function aim(g: General, man: Foot, foes: readonly Mine[], told: Map<Foot, number>): void {
  const worth = (foe: Mine) => Math.max(0, man.Distance_Abstract(foe) / 256 - weaponsOf(man, foe).range) - (weaponsOf(foe, man).hurt + weaponsOf(man, foe).hurt) / foe.Strength
  const foe = foes.reduce((best, one) => (worth(one) < worth(best) ? one : best))
  if (!inReach(foe)) {
    if (!td.Target_Legal(man.NavCom) && !td.Target_Legal(man.TarCom)) g.hands.click([man], cellOf(foe))
  } else if (man.TarCom !== foe.As_Target() && td.Frame - (told.get(man) ?? -100) > 30) {
    g.hands.click([man], foe)
    told.set(man, td.Frame)
  }
}

/** All at once against these enemies, until they are dead. */
function* storm(g: General, men: readonly Foot[], whom: (foe: Mine) => boolean, longest: number): Script {
  const told = new Map<Foot, number>()
  for (let i = 0; i < longest; i++) {
    const foes = g.foes.filter(whom)
    if (foes.length === 0 || !men.some(alive)) return
    if (i % 5 === 0) for (const man of men.filter(alive)) aim(g, man, foes, told)
    yield
  }
}

/** The men make a block of four rows down to the edge of the map, with its front at this x. */
function* gather(g: General, men: readonly Foot[], front: number, longest: number): Script {
  const free = Array.from({ length: 12 }, (_, i) => at(front - Math.floor(i / 4), 60 - (i % 4)))
  const places = men.filter(alive).map((man) => {
    const cell = free.reduce((best, one) => (far(one, man) < far(best, man) ? one : best))
    free.splice(free.indexOf(cell), 1)
    return [man, cell] as const
  })
  for (let i = 0; i < longest; i++) {
    const late = places.filter(([man, cell]) => alive(man) && cellOf(man) !== cell)
    if (late.length === 0) return
    if (i % 5 === 0) for (const [man, cell] of late) if (!td.Target_Legal(man.NavCom)) g.hands.click([man], cell)
    yield
  }
}

/** The helicopter can only be sent to a cell that was seen. */
function* fly(g: General, ship: Ship, cell: number): Script {
  for (let i = 0; alive(ship) && (apart(cellOf(ship), cell) > 1 || ship.Altitude > 0); i++) {
    if (i % 60 === 0 && !td.Target_Legal(ship.NavCom)) g.hands.click([ship], cell)
    yield
  }
}

/** Brings up to five people to the west. */
function* ferry(g: General, ship: Ship, people: readonly Foot[]): Script {
  yield* g.press(people, ship)
  yield* fly(g, ship, WEST)
  for (let i = 0; alive(ship) && ship.Cargo.How_Many() > 0; i++) {
    if (i % 30 === 0) g.hands.click([ship], ship)
    yield
  }
}

function* sell(g: General, building: Mine): Script {
  while (alive(building)) {
    if (td.Frame % 30 === 0) g.hands.give('SELL', building.As_Target())
    yield
  }
}

/** Builds it at this cell, or as near to it as it can stand. */
function* build(g: General, type: number, cell: number): Script {
  for (; ; yield) {
    const factory = factoryOf(td.RTTI_BUILDINGTYPE)
    if (td.Frame % 10 !== 0) continue
    if (factory === null) g.hands.give('PRODUCE', td.RTTI_BUILDINGTYPE, type)
    if (!factory?.Has_Completed()) continue
    const building = factory.Get_Object() as td.BuildingClass
    const [site] = Array.from({ length: 81 }, (_, i) => cell + td.MAP_CELL_W * (Math.floor(i / 9) - 4) + (i % 9) - 4)
      .filter((one) => map.In_Radar(one) && building.Passes_Proximity_Check(one) && building.Can_Enter_Cell(one) === td.MOVE_OK)
      .sort((a, b) => td.Distance(td.Cell_Coord(a), td.Cell_Coord(cell)) - td.Distance(td.Cell_Coord(b), td.Cell_Coord(cell)))
    if (site === undefined || !g.hands.give('PLACE', td.RTTI_BUILDING, site)) continue
    yield* g.wait(5)
    if (factoryOf(td.RTTI_BUILDINGTYPE) === null) return
  }
}

/**
 * Ten soldiers clear the bank south of the river. Nod's ruins there pay for engineers, whom a helicopter brings to GDI's old base in the west. It is held in silence until there are ten tanks.
 */
export default function* (g: General): Script {
  const { plan, hands } = g
  const { goal } = plan
  Object.assign(plan, { build: false, train: false, attack: false, repair: false, harvesters: 1, infantry: 0, artillery: 0, tanks: ['MTNK'] })
  plan.goal = (foe) => goal(foe) && (awake() ? !isBuilding(foe) || FIRST.test(nameOf(foe)) || !g.foes.some((o) => FIRST.test(nameOf(o))) : quiet(foe))
  plan.ore = (cell) => (awake() ? td.Cell_X(cell) < 38 && td.Cell_Y(cell) > 35 : td.Cell_X(cell) < 19 && td.Cell_Y(cell) > 47)

  const troops = g.take(/^E\d$/)
  yield* gather(g, troops, 38, 250)
  yield* storm(g, troops, (foe) => isInfantry(foe) && inEast(foe) && x(foe) <= 44, 400)
  yield* gather(g, troops, 42, 200)
  yield* storm(g, troops, (foe) => isInfantry(foe) && inEast(foe) && x(foe) <= 48, 600)
  yield* gather(g, troops, 46, 200)
  yield* storm(g, troops, inEast, 1000)
  const left = troops.filter(alive)

  // Nod's yard brings 2500, some soldiers and often an engineer
  const own = (name: string, east: boolean) => g.buildings.find((b) => nameOf(b) === name && inEast(b) === east)
  while (own('FACT', true) === undefined) {
    if (td.Frame % 30 === 0) for (const man of left) if (!td.Target_Legal(man.NavCom)) hands.click([man], at(60, 55))
    yield
  }
  yield* sell(g, own('FACT', true)!)
  const ship = (yield* g.meet(/^TRAN$/)) as Ship
  yield* fly(g, ship, HOME)
  const engineers = g.take(/^E6$/)
  const squad = g.take(/^E1$/)
  while (squad.length < 5) squad.push(yield* g.make(td.RTTI_INFANTRYTYPE, td.INFANTRY_E1, /^E1$/))

  const recruit = function* (): Script {
    while (engineers.length < 3) engineers.push(yield* g.make(td.RTTI_INFANTRYTYPE, td.INFANTRY_E7, /^E6$/))
    for (const building of g.buildings) yield* sell(g, building)
  }
  // Until GDI is awake they do not go where they would wake it, not even after somebody whom they shoot at
  const hold = function* (): Script {
    const told = new Map<Foot, number>()
    for (; !awake(); yield) {
      for (const man of g.take(/^E[1-5]$/)) squad.push(man)
      if (td.Frame % 5 !== 0) continue
      const foes = g.foes.filter((foe) => !isBuilding(foe) && nameOf(foe) !== 'HARV' && x(foe) < 27 && y(foe) > 44 && inReach(foe))
      squad.filter((man) => alive(man) && !inEast(man)).forEach((man, i) => {
        const post = CAMP[i % CAMP.length]!
        const target = td.As_Object(man.TarCom) as Mine | null
        const near = foes.filter((foe) => weaponsOf(man, foe).hurt > 1 && (man.In_Range_Object_Int(foe, 0) || quiet(foe) || (x(foe) === 22 && y(foe) > 52)))
        if (!quiet(man) || (target !== null && !man.In_Range_Object_Int(target, 0) && !quiet(target))) {
          if (target !== null || !td.Target_Legal(man.NavCom)) hands.click([man], post)
        } else if (near.length > 0) aim(g, man, near, told)
        else if (!td.Target_Legal(man.NavCom) && target === null && cellOf(man) !== post) hands.click([man], post)
      })
    }
    for (const man of squad) g.led.delete(man)
  }
  const capture = function* (engineer: Foot, name: string, when: (building: Mine) => boolean = () => true): Script {
    const building = g.everybody.find((o) => nameOf(o) === name && x(o) < 25)!
    for (let i = 0; i < 2500 && !when(building); i++) yield
    yield* g.press([engineer], building, () => g.mine(building))
  }
  const follow = function* (): Script {
    for (;;) {
      yield* fly(g, ship, HOME)
      const people = [...left, ...squad].filter((man) => alive(man) && inEast(man)).slice(0, 5)
      if (people.length === 0 || !alive(ship)) return
      yield* ferry(g, ship, people)
      squad.push(...people.filter((man) => !squad.includes(man)))
    }
  }
  const settle = function* (): Script {
    while (own('FACT', false) === undefined) yield
    plan.repair = true
    yield* build(g, td.STRUCT_BARRACKS, at(22, 53))
    yield* build(g, td.STRUCT_GTOWER, at(22, 52))
    yield* build(g, td.STRUCT_GTOWER, at(23, 57))
    // Its door opens to the inside of the base
    yield* build(g, td.STRUCT_WEAP, at(17, 58))
    plan.train = true
    yield* build(g, td.STRUCT_POWER, at(24, 55))
    yield* sell(g, own('FACT', false)!)
    plan.harvesters = 3
    while (g.men.filter((man) => nameOf(man) === 'MTNK').length < 10) yield
    plan.attack = true
    for (; ; yield) plan.wave = Math.min(5, Math.ceil(g.foes.filter((foe) => foe.Is_Weapon_Equipped() && !isAircraft(foe)).length / 3))
  }

  // First soldiers, against the two who would shoot at everything there from behind the rocks
  yield* g.together(recruit(), (function* (): Script {
    yield* ferry(g, ship, squad)
    yield* g.together(fly(g, ship, HOME), storm(g, squad, (foe) => isInfantry(foe) && x(foe) < 18 && y(foe) > 50, 1500))
    yield* g.together(hold(), settle(), (function* (): Script {
      while (engineers.length < 3) yield
      yield* ferry(g, ship, [...engineers, ...left.slice(0, 2)])
      squad.push(...left.slice(0, 2))
      // The harvester goes along with the refinery while it unloads there
      yield* g.together(capture(engineers[0]!, 'FACT'), capture(engineers[1]!, 'NUKE'), capture(engineers[2]!, 'PROC', (b) => b.Cargo.How_Many() > 0), follow())
    })())
  })())
}

import * as td from '../../../src/engine/all.ts'
import { factoryOf } from '../../possible.ts'
import type { Foot, General } from '../general.ts'
import type { Mine } from '../hands.ts'
import type { Script } from '../missions.ts'
import { danger, ways, weaponsOf } from '../paths.ts'
import { alive, apart, cellOf, isAircraft, isBuilding, isInfantry, nameOf } from '../player.ts'

const at = td.XY_Cell
const xOf = (o: td.ObjectClass): number => td.Cell_X(cellOf(o))
const yOf = (o: td.ObjectClass): number => td.Cell_Y(cellOf(o))
const within = (o: td.ObjectClass, left: number, top: number, right: number, bottom: number): boolean => xOf(o) >= left && xOf(o) <= right && yOf(o) >= top && yOf(o) <= bottom
const seen = (o: td.ObjectClass): boolean => td.Map.Cell(cellOf(o)).IsVisible
const armed = (foe: Mine): boolean => foe.Is_Weapon_Equipped() && nameOf(foe) !== 'BOAT'
const cells = (...list: [number, number][]): number[] => list.map(([x, y]) => at(x, y))
const AROUND = [1, -1, td.MAP_CELL_W, -td.MAP_CELL_W, td.MAP_CELL_W + 1, -td.MAP_CELL_W - 1, td.MAP_CELL_W - 1, 1 - td.MAP_CELL_W]

/** The north does not go into the walled base before this. */
const ENTRY = 9000
const HARVESTERS = 7
/** So many guns and tanks set out for GDI's base, within so many ticks after the bombers: these come every 15300 ticks, and hit most where many stand together. */
const ARMY = 36
const BOMBERS = 15300
const CLEAR = 4000
/** Where the new ones wait: the first in the base, and from five on in the corridor behind it, where GDI's harvesters pass. */
const YARD = cells([24, 34], [22, 34], [24, 36], [22, 36], [20, 34], [20, 36], [18, 34], [18, 36], [24, 32], [22, 32], [20, 32], [18, 32], [16, 34], [16, 36], [14, 36], [23, 30], [21, 30])
const CORRIDOR = cells(
  [33, 27], [31, 27], [29, 27], [32, 29], [30, 29], [28, 29], [32, 31], [30, 31], [28, 31], [32, 33], [30, 33], [28, 33], [34, 34], [36, 34], [33, 35], [31, 35], [29, 35], [35, 36], [32, 37], [30, 37],
)
/** The only way by land to GDI's gate. */
const MARCH = cells([31, 24], [36, 22], [42, 22], [48, 20])
/** Whoever is hit here calls all of GDI's reserve to the shore, and there it stays. */
const FORD = at(12, 42)

/**
 * A dozen people stand in the north and eighteen in the south, without a base. The walled base beside the river stands empty, but for its towers and a harvester that unloads there. The guns in the
 * south shell the towers over the river, and the north walks in and takes the refinery with the harvester inside, the communications center and a power plant. An Obelisk holds the gate. Then
 * harvesters, and from there on guns and tanks: GDI makes its own again and again, but never more of them. When there are 36, all go to its base together.
 *
 * It wins on difficulty 1, but only just: with 32 it wins too, and with 40 or 50 not within 200000 ticks, since the bombers and the patrols take as many as the money makes.
 */
export default function* (g: General): Script {
  yield
  Object.assign(g.plan, { attack: false, build: false, train: false })
  const men = g.men as Foot[]
  const lower = men.filter((man) => yOf(man) > 45)
  const upper = men.filter((man) => yOf(man) < 45 && !/^(HARV|ARTY|LTNK)$/.test(nameOf(man)))
  for (const man of [...upper, ...lower]) g.led.add(man)
  // With `-play` and `-after` the script also goes on from a base that stands
  const stands = g.count(td.STRUCT_OBELISK) > 0
  yield* g.together(...(stands ? [hold(g, upper), train(g), battery(g, lower.filter((man) => nameOf(man) === 'ARTY'))] : [north(g, upper), south(g, lower)]), fetch(g), army(g))
}

const ofThem = (g: General, men: readonly Foot[], names = /./): Foot[] => men.filter((man) => alive(man) && g.mine(man) && names.test(nameOf(man)))

// ---- The base in the north

function* north(g: General, men: readonly Foot[]): Script {
  const of = (names: RegExp) => ofThem(g, men, names)
  const near = (cell: number, far: number) => g.foes.filter((foe) => armed(foe) && apart(cellOf(foe), cell) <= far)
  // Two soldiers and a jeep at the bridge, and then the tank west of the way, which comes by itself
  for (let i = 0; i < 1500 && near(at(10, 10), 5).length > 0; i++) {
    if (td.Frame % 10 === 0) {
      g.fight(of(/^E[13]$/), near(at(8, 7), 7), 9)
      g.fight(of(/^RMBO$/), near(at(8, 7), 7).filter(isInfantry), 9)
    }
    yield
  }
  yield* g.walk([...of(/^E3$/), ...of(/^E1$/)], at(9, 16), { near: 2 })
  for (let i = 0; i < 2000 && near(at(6, 18), 9).length > 0; i++) {
    if (td.Frame % 10 === 0) {
      g.fight(of(/^E[13]$/), near(at(6, 18), 9), 12)
      g.fight(of(/^RMBO$/), near(at(6, 18), 12).filter(isInfantry), 20)
    }
    yield
  }
  // Far from the harvesters' way: whoever shoots at one of them has all of GDI after him
  of(/./).forEach((man, i) => g.hands.click([man], at(6 + (i % 4) * 2, 15 + Math.floor(i / 4) * 2)))
  const towers = () => g.foes.some((foe) => nameOf(foe) === 'GTWR' && yOf(foe) > 30)
  const road = () => g.foes.some((foe) => armed(foe) && !isInfantry(foe) && !isAircraft(foe) && !isBuilding(foe) && (within(foe, 0, 23, 45, 46) || within(foe, 0, 12, 38, 23)))
  while (g.now < ENTRY || towers() || road()) yield
  yield* g.together(g.walk([...of(/^E3$/), ...of(/^E1$/), ...of(/^E6$/)], at(10, 37), { near: 2, shoot: false }), ...of(/^RMBO$/).map((man) => scout(g, man)))
  yield* g.together(hold(g, men), capture(g, of(/^E6$/)), base(g))
}

/** The commando goes the same way and shoots every soldier that he sees. */
function* scout(g: General, man: Foot): Script {
  const way = cells([18, 21], [30, 25], [29, 36], [20, 42], [10, 35])
  while (alive(man) && g.mine(man) && way.length > 0) {
    if (td.Frame % 15 === 0) {
      const [soldier] = g.foes.filter((foe) => isInfantry(foe) && armed(foe) && seen(foe) && apart(cellOf(foe), cellOf(man)) <= 7)
      if (apart(cellOf(man), way[0]!) <= 3) way.shift()
      if (soldier !== undefined) {
        if (man.TarCom !== soldier.As_Target()) g.hands.click([man], soldier)
      } else if (way.length > 0 && !td.Target_Legal(man.NavCom)) g.hands.click([man], way[0]!)
    }
    yield
  }
}

function* capture(g: General, [first, second, third]: readonly Foot[]): Script {
  const of = (name: string) => g.foes.find((o) => nameOf(o) === name && within(o, 0, 27, 25, 45))
  const take = (man: Foot | undefined, name: string) => {
    const building = of(name)
    return man === undefined || building === undefined ? [] : [g.press([man], building, () => g.mine(building))]
  }
  yield* g.together(...take(first, 'HQ'), ...take(third, 'NUKE'), (function* (): Script {
    const refinery = of('PROC') as td.BuildingClass | undefined
    if (second === undefined || refinery === undefined) return
    yield* g.walk([second], at(17, 34), { shoot: false })
    // Who takes a refinery while a harvester unloads there gets both
    const docked = () => refinery.Contact_With_Whom()
    for (let i = 0; i < 4000 && !(docked() && apart(cellOf(docked()!), cellOf(refinery)) < 2); i++) yield
    yield* g.press([second], refinery, () => g.mine(refinery))
  })())
}

/** The yard goes at the end, for the money of the first harvesters. */
function* base(g: General): Script {
  const sell = (type: number) => g.buildings.filter((b) => b.Class.Type === type).forEach((b) => g.hands.give('SELL', b.As_Target()))
  yield* construct(g, td.STRUCT_POWER, at(8, 33))
  yield* construct(g, td.STRUCT_OBELISK, at(9, 36))
  sell(td.STRUCT_RADAR)
  yield* construct(g, td.STRUCT_POWER, at(5, 34))
  yield* construct(g, td.STRUCT_AIRSTRIP, at(17, 32))
  yield* construct(g, td.STRUCT_POWER, at(4, 36))
  sell(td.STRUCT_CONST)
  yield* train(g)
}

/** Builds something as near to a cell as it can stand. */
function* construct(g: General, type: number, goal: number): Script {
  for (let placed = false; !placed; yield) {
    if (td.Frame % 10 !== 0) continue
    const factory = factoryOf(td.RTTI_BUILDINGTYPE)
    if (factory === null) g.hands.give('PRODUCE', td.RTTI_BUILDINGTYPE, type)
    else if (factory.Has_Completed()) {
      const building = factory.Get_Object() as td.BuildingClass
      const far = (cell: number) => Math.hypot(td.Cell_X(cell) - td.Cell_X(goal), td.Cell_Y(cell) - td.Cell_Y(goal))
      const [cell] = Array.from({ length: 625 }, (_, i) => goal + td.MAP_CELL_W * (Math.floor(i / 25) - 12) + (i % 25) - 12)
        .filter((one) => td.Map.In_Radar(one) && building.Passes_Proximity_Check(one) && building.Can_Enter_Cell(one) === td.MOVE_OK)
        .sort((a, b) => far(a) - far(b))
      placed = cell !== undefined && g.hands.give('PLACE', td.RTTI_BUILDING, cell)
    }
  }
}

/** Harvesters first, then guns, and a tank for every third of them. Nobody can build the refinery a second time, so what is damaged goes before all of them. */
function* train(g: General): Script {
  for (; ; yield) {
    if (td.Frame % 10 !== 0 || g.house.Available_Money() <= 0) continue
    const hurt = g.buildings.filter((b) => b.Can_Repair())
    for (const b of hurt) if (!b.IsRepairing) g.hands.give('REPAIR', b.As_Target())
    if (factoryOf(td.RTTI_UNITTYPE) !== null || hurt.some((b) => b.Health_Ratio() < 0x80)) continue
    const count = (name: string) => g.men.filter((o) => nameOf(o) === name && yOf(o) < 45).length
    g.hands.give('PRODUCE', td.RTTI_UNITTYPE, count('HARV') < HARVESTERS ? td.UNIT_HARVESTER : count('ARTY') > 3 * count('LTNK') + 2 ? td.UNIT_LTANK : td.UNIT_ARTY)
  }
}

/** The general calls a harvester home when a gun reaches the field. Here one always does, and who does not dare to go out has no money for the army. */
function* fetch(g: General): Script {
  for (; ; yield) {
    if (td.Frame % 30 !== 0) continue
    for (const car of g.men as Foot[]) {
      if (nameOf(car) !== 'HARV') continue
      g.led.add(car)
      if (car.Mission !== td.MISSION_GUARD || car.In_Radio_Contact() || td.Target_Legal(car.NavCom)) continue
      const { cost } = ways(car)
      const field = g.ore.reduce((best, cell) => (best < 0 || cost[cell]! < cost[best]! ? cell : best), -1)
      if (field >= 0 && cost[field]! < Infinity) g.hands.click([car], field)
    }
  }
}

/** Rockets and rifles stand apart from each other around the Obelisk, and the commando shoots soldiers from afar and steps back from whoever comes too near. */
function* hold(g: General, men: readonly Foot[]): Script {
  const POSTS = cells([7, 35], [12, 35], [10, 32], [14, 34])
  const CORNERS = cells([9, 33], [16, 34], [23, 30], [23, 35], [10, 36], [20, 32])
  const home = at(10, 35)
  for (; ; yield) {
    if (td.Frame % 15 === 0) {
      const free = g.fight(ofThem(g, men, /^E[13]$/), g.foes.filter((foe) => armed(foe) && within(foe, 0, 26, 26, 42)), 9)
      for (const man of free) {
        const post = POSTS[men.indexOf(man) % POSTS.length]!
        if (apart(cellOf(man), post) > 1 && !td.Target_Legal(man.NavCom)) g.hands.click([man], post)
      }
    }
    const [man] = ofThem(g, men, /^RMBO$/)
    if (man === undefined || td.Frame % 5 !== 0) continue
    const far = (foe: Mine) => td.Distance(foe.Center_Coord(), man.Center_Coord()) / 256
    const near = g.foes.filter((foe) => armed(foe) && within(foe, 0, 27, 26, 44)).sort((a, b) => far(a) - far(b))
    const bad = g.foes.find((foe) => nameOf(foe) === 'A10' && far(foe) < 16) ?? near.find((foe) => far(foe) < weaponsOf(foe, man).range + (isInfantry(foe) ? 0.7 : 2.5))
    const goal = near.find(isInfantry)
    if (bad !== undefined) {
      const [dx, dy] = [xOf(man) - xOf(bad), yOf(man) - yOf(bad)]
      const away = CORNERS.reduce((best, cell) => (dx * td.Cell_X(cell) + dy * td.Cell_Y(cell) > dx * td.Cell_X(best) + dy * td.Cell_Y(best) ? cell : best))
      if (man.NavCom !== td.As_Target_Cell(away)) g.hands.click([man], away)
    } else if (goal !== undefined && far(goal) < 9) {
      if (man.TarCom !== goal.As_Target()) g.hands.click([man], goal)
    } else if (apart(cellOf(man), home) > 2 && !td.Target_Legal(man.NavCom)) g.hands.click([man], home)
  }
}

// ---- The guns in the south

function* south(g: General, men: readonly Foot[]): Script {
  const all = () => ofThem(g, men)
  const foes = () => g.foes.filter((foe) => yOf(foe) > 46 && g.plan.goal(foe))
  // The tank comes by itself
  for (let i = 0; i < 2000 && foes().some((foe) => nameOf(foe) === 'MTNK'); i++) yield
  while (boatOf(g) < 50) yield
  while (boatOf(g) > 44) yield
  yield* g.wait(40)
  for (let goal = foes(); goal.length > 0 && all().length > 0; goal = foes()) {
    const nearest = goal.reduce((best, foe) => (xOf(foe) > xOf(best) ? foe : best))
    if (!isInfantry(nearest) && all().some((man) => yOf(man) < 53)) {
      // Out of the reach of the gunboat first
      all().forEach((man, i) => g.hands.click([man], at(42 + (i % 4), 55 + Math.floor(i / 4))))
      for (let i = 0; i < 1200 && all().some((man) => yOf(man) < 54); i++) {
        if (td.Frame % 60 === 0) for (const man of all()) if (yOf(man) < 54 && !td.Target_Legal(man.NavCom)) g.hands.click([man], at(43, 56))
        yield
      }
    }
    yield* leapfrog(g, () => (alive(nearest) ? all() : []), cellOf(nearest), isInfantry(nearest) ? /ARTY/ : /E3/, foes)
    yield
  }
  const guns = ofThem(g, men, /^ARTY$/).filter((man) => man.Strength > 45)
  if (guns.length === 0) return
  yield* g.walk(guns, at(11, 54), { near: 2, fear: 1, shoot: false })
  yield* battery(g, guns)
}

/** Goes to a cell in hops, those of `front` before the others, and nobody goes on before all are together. Rifles leave vehicles alone, and rockets soldiers that are not near. */
function* leapfrog(g: General, men: () => Foot[], cell: number, front: RegExp, foes: () => Mine[]): Script {
  const SIGHT = 8
  let next = -1
  let rear = -1
  for (let since = 0; ; since++, yield) {
    const all = men()
    if (all.length === 0) return
    if (td.Frame % 10 !== 0) continue
    const lead = all.filter((man) => front.test(nameOf(man)))
    const first = lead.find((man) => nameOf(man) === 'ARTY') ?? lead[0] ?? all[0]!
    const close = foes().filter((foe) => apart(cellOf(foe), cellOf(first)) <= SIGHT)
    const goals = close.some(armed) ? close.filter(armed) : close.filter((foe) => apart(cellOf(foe), cellOf(first)) <= 7)
    const target = (man: Foot) => (lead.includes(man) ? next : rear)
    const there = (man: Foot) => apart(cellOf(man), target(man)) <= 2
    if (goals.length > 0) {
      const cars = goals.filter((foe) => !isInfantry(foe))
      const near = goals.filter((foe) => all.some((man) => apart(cellOf(foe), cellOf(man)) <= 3))
      g.fight(all.filter((man) => nameOf(man) === 'ARTY'), goals, SIGHT + 3)
      g.fight(all.filter((man) => nameOf(man) === 'E3'), cars.length > 0 ? cars : near, 12)
      g.fight(all.filter((man) => nameOf(man) === 'E1'), near, 4)
      next = -1
    } else if (next < 0 || all.every(there) || since > 400) {
      if (all.filter((man) => apart(cellOf(man), cell) <= 3).length > all.length * 0.7) return
      const way = ways(first, danger(g.foes, first), 0.02).to(cell)
      next = way[Math.min(5, way.length - 1)] ?? cell
      rear = way[Math.min(1, way.length - 1)] ?? cell
      since = 0
    }
    if (next >= 0 && (td.Frame % 30 === 0 || since === 0)) for (const man of all) if (!there(man) && (since === 0 || !td.Target_Legal(man.NavCom))) g.hands.click([man], target(man))
  }
}

const boatOf = (g: General): number => {
  const boat = g.foes.find((foe) => nameOf(foe) === 'BOAT')
  return boat === undefined ? 99 : xOf(boat)
}

/** Goes along the south bank from one place to the next from which it hits somebody who does not hit back, and hides in the village while the gunboat is near. */
function* battery(g: General, guns: readonly Foot[]): Script {
  const VILLAGE = at(11, 54)
  const bank = Array.from({ length: 23 * 6 }, (_, i) => at(3 + (i % 23), 47 + Math.floor(i / 23)))
  for (let boat = 0, before = 0, hide = false; ofThem(g, guns).length > 0; before = boat, yield) {
    boat = boatOf(g)
    if (boat < 36 && boat < before) hide = true
    if (boat > 18 && boat > before) hide = false
    if (td.Frame % 20 !== 0) continue
    const passes = g.foes.some((foe) => nameOf(foe) === 'HARV' && within(foe, 7, 33, 21, 44))
    const goals = g.foes.filter((foe) => armed(foe) && !isAircraft(foe) && within(foe, 0, 39, 31, 63))
    const taken = new Set<number>()
    // A tank at the shore reaches the first row
    const line = goals.some((foe) => !isBuilding(foe) && !isInfantry(foe) && yOf(foe) < 45) ? 48 : 47
    for (const gun of ofThem(g, guns)) {
      // Whoever aims at a gun that dies goes looking for the others in the north, so weak ones stay out of it
      const hidden = hide || gun.Strength < 35
      const reach = g.foes.map((foe) => [foe.Center_Coord(), weaponsOf(foe, gun)] as const).filter(([, { hurt }]) => hurt >= 1)
      const safe = (cell: number) => !reach.some(([coord, { range }]) => td.Distance(td.Cell_Coord(cell), coord) < range * 256 + 0x80)
      const reaches = (cell: number, foe: Mine) => td.Distance(td.Cell_Coord(cell), foe.Center_Coord()) <= 0x600 + (isBuilding(foe) ? 0x80 : 0)
      const here = goals.filter((foe) => gun.In_Range_Object_Int(foe, 0)).sort((a, b) => a.Strength - b.Strength)[0]
      const stays = !hidden && safe(cellOf(gun))
      if (stays && here !== undefined && (yOf(gun) >= line || line === 47)) {
        // Nobody sees over the river, but whoever knows the place can shell it
        if (gun.TarCom !== (seen(here) ? here.As_Target() : td.As_Target_Cell(cellOf(here)))) g.hands.click([gun], seen(here) ? here : cellOf(here), { ctrl: !seen(here) })
        taken.add(cellOf(gun))
      } else if (stays && passes && gun.In_Range_Coordinate_Int(td.Cell_Coord(FORD), 0)) {
        if (gun.TarCom !== td.As_Target_Cell(FORD)) g.hands.click([gun], FORD, { ctrl: true })
        taken.add(cellOf(gun))
      } else {
        if (gun.TarCom === td.As_Target_Cell(FORD)) g.hands.key([gun], 'IDLE')
        const { cost } = ways(gun, danger(g.foes, gun), 0.5)
        const posts = hidden ? [] : bank.filter((cell) => td.Cell_Y(cell) >= line && cost[cell]! < Infinity && !taken.has(cell) && safe(cell) && goals.some((foe) => reaches(cell, foe)))
        const post = hidden ? VILLAGE : posts.sort((a, b) => cost[a]! - cost[b]!)[0] ?? at(11 + guns.indexOf(gun), line)
        taken.add(post)
        if (cellOf(gun) !== post && gun.NavCom !== td.As_Target_Cell(post) && (!hidden || apart(cellOf(gun), post) > 1)) g.hands.click([gun], post)
      }
    }
  }
}

// ---- The army

function* army(g: General): Script {
  const guns = () => (g.men as Foot[]).filter((o) => /^(ARTY|LTNK)$/.test(nameOf(o)) && yOf(o) < 45)
  const out = new Set<Foot>(guns().filter((man) => xOf(man) > 26))
  const post = (list: readonly Foot[], places: readonly number[]) => list.forEach((man, i) => {
    const cell = places[i % places.length]!
    if (cellOf(man) !== cell && !td.Target_Legal(man.NavCom) && !td.Target_Legal(man.TarCom)) g.hands.click([man], cell)
  })
  for (let last = 99; guns().length < ARMY || (g.now - 300) % BOMBERS > CLEAR; yield) {
    if (td.Frame % 15 !== 0) continue
    const all = guns()
    for (const man of all) g.led.add(man)
    for (const man of out) if (!all.includes(man)) out.delete(man)
    const boat = boatOf(g)
    // Behind the gunboat's back
    if (last < boat && boat > 20 && boat < 32 && all.length - out.size >= (out.size > 3 ? 3 : 5)) for (const man of all) out.add(man)
    last = boat
    aim(g, [...out], g.foes.filter((foe) => armed(foe) || nameOf(foe) === 'HARV'))
    if (td.Frame % 90 !== 0) continue
    post(all.filter((man) => !out.has(man)), YARD)
    // The tanks stand in front
    post([...out].sort((a, b) => Number(nameOf(b) === 'LTNK') - Number(nameOf(a) === 'LTNK')), CORRIDOR)
  }
  yield* march(g, guns)
  yield* storm(g, guns)
}

/** Each one shoots at the nearest whom he reaches from where he stands, at those with a weapon first. Says who has nobody. */
function aim(g: General, guns: readonly Foot[], foes: readonly Mine[]): Foot[] {
  return guns.filter((gun) => {
    const near = foes.filter((foe) => !isAircraft(foe) && nameOf(foe) !== 'BOAT' && seen(foe) && gun.In_Range_Object_Int(foe, 0))
    const foe = near.sort((a, b) => Number(armed(b)) - Number(armed(a)) || apart(cellOf(a), cellOf(gun)) - apart(cellOf(b), cellOf(gun)))[0]
    if (foe !== undefined && gun.TarCom !== foe.As_Target()) g.hands.click([gun], foe)
    return foe === undefined
  })
}

/** From one place to the next, on when a third of them are there and nobody shoots any more. The others come after. */
function* march(g: General, guns: () => Foot[]): Script {
  const moved = new Map<Foot, readonly [cell: number, when: number]>()
  for (const goal of MARCH) {
    const [first] = guns()
    if (first === undefined) return
    // How far it is from everywhere to the goal
    const { cost } = ways(first)
    const steps = new Map([[goal, 0]])
    for (const cell of steps.keys()) for (const step of AROUND.slice(0, 4)) if (!steps.has(cell + step) && cost[cell + step]! < Infinity) steps.set(cell + step, steps.get(cell)! + 1)
    const from = (cell: number) => steps.get(cell) ?? Infinity
    const towers = g.foes.filter((foe) => isBuilding(foe) && armed(foe))
    const free = [...steps.keys()].filter((cell) => !towers.some((tower) => apart(cell, cellOf(tower)) < weaponsOf(tower, first).range + 1))
    const place = new Map<Foot, number>()
    // A click on something far away is forgotten in a crowd, so everybody goes nine cells at a time
    const hop = (man: Foot, cell: number) => {
      if (apart(cellOf(man), cell) < 7 || from(cellOf(man)) === Infinity) return cell
      let next = cellOf(man)
      for (let i = 0; i < 9; i++) next = AROUND.reduce((best, step) => (from(next + step) < from(best) ? next + step : best), next)
      return [0, ...AROUND].map((step) => next + step).find((one) => steps.has(one) && !td.Map.Cell(one).Cell_Techno()) ?? next
    }
    for (let quiet = 0, fresh = true; ; yield) {
      if (td.Frame % 15 !== 0) continue
      const all = guns()
      if (all.length === 0) return
      for (const man of all) g.led.add(man)
      for (const man of all.sort((a, b) => Number(nameOf(b) === 'LTNK') - Number(nameOf(a) === 'LTNK') || from(cellOf(a)) - from(cellOf(b)))) if (!place.has(man)) place.set(man, free.shift()!)
      const foes = g.foes.filter((foe) => armed(foe) && !isBuilding(foe))
      const threat = foes.some((foe) => !isAircraft(foe) && seen(foe) && all.filter((man) => apart(cellOf(man), cellOf(foe)) < 9).length > 2)
      if (threat) quiet = 0
      else quiet += 15
      const taken = new Set<number>()
      for (const man of aim(g, all, foes)) {
        const [here, cell] = [cellOf(man), place.get(man)!]
        if (moved.get(man)?.[0] !== here) moved.set(man, [here, td.Frame])
        const stood = td.Frame - moved.get(man)![1]
        if (here === cell || (threat && apart(here, goal) < 8)) continue
        const open = AROUND.map((step) => here + step).filter((one) => from(one) <= from(here) && !taken.has(one) && man.Can_Enter_Cell(one, td.FACING_NONE) === td.MOVE_OK)
        const next = open.reduce((best, one) => (from(one) < from(best) ? one : best), open[0] ?? -1)
        if (stood > 60 && td.Target_Legal(man.NavCom)) {
          // In a jam everybody waits for the other. Who has a free cell before him goes there, and the others stop
          if (next >= 0) {
            taken.add(next)
            g.hands.click([man], next)
          } else if (stood < 90) g.hands.key([man], 'IDLE')
        } else if (fresh || (!td.Target_Legal(man.NavCom) && (stood <= 60 || next >= 0 || apart(here, cell) <= 6))) g.hands.click([man], hop(man, cell))
      }
      fresh = false
      if (quiet > 60 && all.filter((man) => apart(cellOf(man), place.get(man)!) < 3).length > all.length * 0.35) break
    }
  }
}

/** Together and out of the reach of the towers, but an advanced one, which reaches further than the guns, falls to all of them at once. First at whoever comes, and then at what stands. */
function* storm(g: General, guns: () => Foot[]): Script {
  const leptons = (cell: number, foe: Mine) => td.Distance(td.Cell_Coord(cell), foe.Center_Coord())
  let goal: Mine | undefined
  for (; ; yield) {
    if (td.Frame % 15 !== 0) continue
    const all = guns()
    const foes = g.foes.filter((foe) => g.plan.goal(foe) && !isAircraft(foe) && nameOf(foe) !== 'BOAT')
    if (all.length === 0 || foes.length === 0) continue
    for (const man of all) g.led.add(man)
    const around = (man: Foot) => all.filter((other) => apart(cellOf(man), cellOf(other)) < 7).length
    const middle = all.reduce((best, man) => (around(man) > around(best) ? man : best))
    const whole = around(middle) >= all.length * 0.75
    const towers = foes.filter((foe) => isBuilding(foe) && armed(foe))
    const { cost, to } = ways(middle)
    const square = (cell: number, far: number) => Array.from({ length: (2 * far + 1) ** 2 }, (_, i) => cell + (i % (2 * far + 1)) - far + (Math.floor(i / (2 * far + 1)) - far) * td.MAP_CELL_W)
    if (goal === undefined || !alive(goal) || g.mine(goal)) {
      const price = (foe: Mine) => (isBuilding(foe) ? 0 : 1000) + Math.min(...square(cellOf(foe), 4).map((cell) => cost[cell] ?? Infinity))
      goal = foes.reduce((best, foe) => (price(foe) < price(best) ? foe : best))
    }
    const aimed = goal
    const quiet = (cell: number) => !towers.some((tower) => leptons(cell, tower) < weaponsOf(tower, middle).range * 256 + 0x80 && !(whole && nameOf(tower) === 'ATWR' && leptons(cell, tower) > 0x580))
    const stand = square(cellOf(goal), 6).filter((cell) => cost[cell]! < Infinity && leptons(cell, aimed) <= 0x5e0 && quiet(cell)).reduce((best, cell) => (best < 0 || cost[cell]! < cost[best]! ? cell : best), -1)
    const way = stand < 0 ? [] : to(stand)
    const step = way.length > 5 ? way[4]! : stand
    const taken = new Set<number>()
    for (const gun of all) {
      const near = foes.filter((foe) => gun.In_Range_Object_Int(foe, 0)).sort((a, b) => leptons(cellOf(gun), a) - leptons(cellOf(gun), b))
      const foe = near.find((one) => armed(one) && !isBuilding(one) && (seen(one) || !(one as Foot).IsDriving)) ?? (quiet(cellOf(gun)) ? near.find(armed) ?? near.find((one) => one === goal) ?? near.find(isBuilding) : undefined)
      if (foe !== undefined) {
        if (gun.TarCom !== (seen(foe) ? foe.As_Target() : td.As_Target_Cell(cellOf(foe)))) g.hands.click([gun], seen(foe) ? foe : cellOf(foe), { ctrl: !seen(foe) })
        continue
      }
      // Who is far from the others comes back to them first
      const next = whole || apart(cellOf(gun), cellOf(middle)) < 7 ? step : cellOf(middle)
      if (next < 0 || (!whole && next === step)) continue
      const spot = [0, ...AROUND, 2, -2, 2 * td.MAP_CELL_W, -2 * td.MAP_CELL_W].map((offset) => next + offset).find((cell) => !taken.has(cell) && cost[cell]! < Infinity && quiet(cell))
      if (spot === undefined) continue
      taken.add(spot)
      if (cellOf(gun) !== spot && (!td.Target_Legal(gun.NavCom) || apart(td.As_Cell(gun.NavCom), spot) > 2)) g.hands.click([gun], spot)
    }
  }
}

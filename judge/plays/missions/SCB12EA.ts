import * as td from '../../../src/engine/all.ts'
import { factoryOf } from '../../possible.ts'
import type { Foot, General } from '../general.ts'
import type { Mine } from '../hands.ts'
import type { Script } from '../missions.ts'
import { danger, passable, ways } from '../paths.ts'
import { alive, apart, cellOf, isAircraft, isBuilding, isInfantry, nameOf } from '../player.ts'

const at = td.XY_Cell
const xOf = (o: td.ObjectClass): number => td.Cell_X(cellOf(o))
const yOf = (o: td.ObjectClass): number => td.Cell_Y(cellOf(o))

/** The base beside the first ford, in this order. */
const BASE: readonly (readonly [number, number])[] = [
  [td.STRUCT_POWER, at(35, 48)], [td.STRUCT_REFINERY, at(31, 51)], [td.STRUCT_AIRSTRIP, at(31, 48)], [td.STRUCT_HAND, at(32, 51)],
]
const TANKS = 5
const ENGINEERS = 3

/** Where the tanks wait behind the second ford, out of the reach of the towers. */
const PLACES = [at(47, 19), at(46, 19), at(45, 19), at(47, 20), at(46, 20), at(45, 20), at(44, 19), at(44, 20), at(46, 21), at(45, 21)]
/** Behind the rocks right of the gate no tower reaches either. */
const POCKET = [at(59, 17), at(58, 17), at(59, 18), at(58, 18), at(60, 17), at(60, 18), at(58, 19)]
/** Here the wall is shot open, from these places. */
const HOLE = at(57, 13)
const STANDS = [at(59, 16), at(57, 16), at(57, 17), at(58, 16), at(58, 15), at(57, 15)]
/** Through the hole, and beside the column of cells that the engineers need. */
const INSIDE = [at(57, 11), at(59, 12), at(57, 10), at(59, 11), at(57, 12)]
const INNER = [at(57, 10), at(59, 12), at(57, 9), at(59, 11), at(57, 12)]

/**
 * An engineer has to get into the communications center in the corner behind the walls. GDI builds nothing before somebody enters the ford at 24,53, so everybody stays
 * on this side until the money is spent. Then the soldiers and tanks clear the way to the gate. A tower keeps shooting at the first who comes into its reach, armed or
 * not: the harvester and one tank stand in the gate and take the fire of all four, while the others run past, through a hole in the wall east of it.
 *
 * It hardly ever works. The play in orders/ is the only win of about 300 tries, most of them with other settings: seed 31 with the general of e3d1904, who repairs the base
 * and fights beside the script. He has changed since, and seed 31 does not win with him any more. With `alone`, and the repairs done here, none of the seeds 1 to 120 won.
 */
export default function* (g: General): Script {
  const { plan, hands } = g
  Object.assign(plan, { build: false, train: false, attack: false, heal: false })

  // ---- The base
  const [mcv] = g.take(/^MCV$/, 1)
  const site = at(35, 52)
  while (alive(mcv!) && cellOf(mcv!) !== site) {
    if (td.Frame % 30 === 0 && !td.Target_Legal(mcv!.NavCom)) hands.click([mcv!], site)
    yield
  }
  const first = g.take(/^(LTNK|BGGY|BIKE)$/)
  while (g.count(td.STRUCT_CONST) === 0) {
    if (td.Frame % 30 === 0 && alive(mcv!)) hands.click([mcv!], mcv!)
    yield
  }
  for (const [i, man] of first.entries()) hands.click([man], at(31 + (i % 3), 56 + Math.floor(i / 3)))
  const yard = g.buildings.find((b) => b.Class.Type === td.STRUCT_CONST)!
  const sell = (type: number) => {
    const old = g.buildings.find((b) => b.Class.Type === type)
    if (old !== undefined && old.Mission !== td.MISSION_DECONSTRUCTION && td.Frame % 30 === 0) hands.give('SELL', old.As_Target())
  }
  const built = new Set<number>()
  const build = () => {
    if (td.Frame % 10 !== 0 || !alive(yard)) return
    for (const [type] of BASE) if (g.count(type) > 0) built.add(type)
    const next = BASE.find(([type]) => !built.has(type))
    const factory = factoryOf(td.RTTI_BUILDINGTYPE)
    if (next === undefined) sell(td.STRUCT_CONST)
    else if (factory === null) hands.give('PRODUCE', td.RTTI_BUILDINGTYPE, next[0])
    else if (factory.Has_Completed()) {
      const building = factory.Get_Object() as td.BuildingClass
      let best = -1
      for (let cell = 0; cell < td.MAP_CELL_TOTAL; cell++) {
        if (!td.Map.In_Radar(cell) || (best >= 0 && apart(cell, next[1]) >= apart(best, next[1])) || !building.Passes_Proximity_Check(cell) || building.Can_Enter_Cell(cell) !== td.MOVE_OK) continue
        best = cell
      }
      // Somebody may stand there now
      if (best >= 0 && apart(best, next[1]) < 2) hands.give('PLACE', td.RTTI_BUILDING, best)
    }
  }

  // ---- The army
  const engineers = () => g.men.filter((o) => nameOf(o) === 'E6') as Foot[]
  const lorries = () => g.men.filter((o) => nameOf(o) === 'HARV') as Foot[]
  const army = () => g.men.filter((o) => o.Is_Weapon_Equipped() && !isBuilding(o)) as Foot[]
  const start = (rtti: number, type: number) => {
    const factory = factoryOf(rtti)
    if (factory === null) hands.give('PRODUCE', rtti, type)
    else if (factory.Has_Completed()) hands.give('PLACE', rtti, -1)
    // The game puts on hold what cannot be paid. Another click goes on with it
    else if (factory.IsSuspended) hands.give('PRODUCE', rtti, (factory.Get_Object() as td.UnitClass | td.InfantryClass).Class.Type)
  }
  const recruit = () => {
    if (td.Frame % 10 !== 0) return
    const money = g.house.Available_Money()
    const strip = g.count(td.STRUCT_AIRSTRIP) > 0
    const coming = td.Aircraft.ActivePointers.some((o) => nameOf(o) === 'C17')
    const tanks = army().filter((o) => nameOf(o) === 'LTNK').length
    const enough = tanks + (coming ? 1 : 0) >= TANKS
    if (g.count(td.STRUCT_HAND) > 0) {
      const [E1, E6] = [td.INFANTRY_E1, td.INFANTRY_E7]
      if ((!strip || enough) && money >= 100 && !(strip && alive(yard))) start(td.RTTI_INFANTRYTYPE, engineers().length < ENGINEERS && money >= 500 ? E6 : E1)
      else if (factoryOf(td.RTTI_INFANTRYTYPE)?.Has_Completed()) hands.give('PLACE', td.RTTI_INFANTRYTYPE, -1)
    }
    if (!strip) return
    if (!enough || factoryOf(td.RTTI_UNITTYPE) !== null) start(td.RTTI_UNITTYPE, td.UNIT_LTANK)
    if (factoryOf(td.RTTI_UNITTYPE)?.Has_Completed()) hands.give('PLACE', td.RTTI_UNITTYPE, -1)
    // What is not needed any more pays for soldiers
    sell(td.STRUCT_REFINERY)
    if (tanks >= TANKS && factoryOf(td.RTTI_UNITTYPE) === null && !coming) sell(td.STRUCT_AIRSTRIP)
  }
  const ready = () => g.count(td.STRUCT_HAND) > 0 && g.count(td.STRUCT_AIRSTRIP, td.STRUCT_CONST, td.STRUCT_REFINERY) === 0 && g.house.Available_Money() < 100 && factoryOf(td.RTTI_INFANTRYTYPE) === null

  /** All ways to a cell, as if a tank stood there. */
  const from = (cell: number, dangers: Float32Array | null = null) => ways(Object.create(first[0]!, { Center_Coord: { value: () => td.Cell_Coord(cell) } }) as Foot, dangers, 0.02)
  const reach = (man: Foot, foe: Mine) => man.Distance_Abstract(foe) / 256
  /**
   * Each shoots at the nearest one, within the zone if there is one. Nobody walks a long way round to somebody beyond a river or a wall. On the `march` tanks take
   * towers too, and soldiers only who comes near. Says who has nobody.
   */
  const shown = new Map<Mine, readonly [number, number]>()
  const fight = (who: readonly Foot[], far: number, march: boolean, zone: (cell: number) => boolean = () => true): Foot[] => {
    const foes = g.foes.filter((foe) => foe.Is_Weapon_Equipped() && !isAircraft(foe) && who.some((man) => reach(man, foe) < 9))
    const roads = new Map(foes.map((foe) => [foe, from(cellOf(foe))]))
    return who.filter((man) => {
      const isTank = nameOf(man) === 'LTNK'
      const near = foes.filter((foe) => {
        if (reach(man, foe) > far || (isBuilding(foe) && !(march && isTank)) || (march && isInfantry(man) && reach(man, foe) >= 4)) return false
        return man.In_Range_Object_Int(foe, 0) || (zone(cellOf(foe)) && roads.get(foe)!.cost[cellOf(man)]! < 1.5 * far + 2)
      })
      if (near.length === 0) return true
      const worth = (foe: Mine) => reach(man, foe) + (foe.As_Target() === man.TarCom ? -1 : 0) + foe.Strength / 300
      const foe = near.reduce((best, other) => (worth(other) < worth(best) ? other : best))
      const [last, when] = shown.get(man) ?? [0, 0]
      if (man.TarCom === foe.As_Target() || (last === foe.As_Target() && td.Frame - when < 60) || hands.room < 10) return false
      shown.set(man, [foe.As_Target(), td.Frame])
      hands.click([man], foe)
      return false
    })
  }

  /** Leads the cars to a place, those in front no more than `close` cells before `share` of the others, and everybody on foot `behind` them. */
  function* go(cell: number, { share = 0.7, close = 5, behind = 10 } = {}): Script {
    for (;; yield) {
      build()
      recruit()
      if (td.Frame % 15 !== 0) continue
      const all = army()
      if (all.length === 0) return
      const found = from(cell, danger(g.foes, first[0]!))
      const left = (man: Foot) => found.cost[cellOf(man)]!
      const cars = all.filter((man) => !isInfantry(man))
      const order = cars.map(left).filter((far) => far < Infinity).sort((a, b) => a - b)
      const front = order[0] ?? 0
      const most = order[Math.floor(order.length * share)] ?? front
      const free = fight(all, 6, true)
      if (cars.every((man) => free.includes(man)) && most < 5) return
      const walk = (man: Foot, ahead: number) => {
        const way = found.to(cellOf(man))
        const next = way[way.length - 1 - ahead] ?? cell
        if (apart(cellOf(man), next) < 2 || (td.Target_Legal(man.NavCom) && apart(td.As_Cell(man.NavCom), next) <= 3) || hands.room < 10) return
        const beside = [next, next - 1, next + 1, next - 64, next + 64, next - 65, next + 65].filter((one) => passable(man, one) && found.cost[one]! < Infinity)
        hands.click([man], g.dice.pick(beside.length > 0 ? beside : [next]))
      }
      for (const man of free) if (left(man) > (isInfantry(man) ? front + behind : most - close)) walk(man, 7)
      for (const lorry of lorries()) if (left(lorry) > front + 3) walk(lorry, 7)
      for (const man of engineers()) if (left(man) > front + behind) walk(man, 4)
    }
  }

  // ---- On this side of the first ford. A bike draws the two Mammoths over that stand in it
  const ford = at(24, 53)
  const home = (cell: number) => td.Cell_X(cell) > 27 && td.Cell_Y(cell) > 46
  const bait = first.find((man) => nameOf(man) === 'BIKE')!
  const mammoths = g.foes.filter((foe) => nameOf(foe) === 'HTNK' && apart(cellOf(foe), ford) < 3)
  let harvester: Foot | undefined
  let beaten = false
  for (; !ready(); yield) {
    for (const man of g.take(/^HARV$/, 1)) harvester = man
    // Their places in the heap go to others later
    beaten ||= !mammoths.some(alive)
    if (td.Frame % 15 === 0) {
      // The soldiers stand where they are neither in the way of the cars nor before their own door, and the harvester stays too
      const post = (man: Foot) => (isInfantry(man) ? at(38, 52) : beaten ? at(28, 55) : at(32, 56))
      const garage = at(32, 57)
      if (harvester !== undefined && (harvester.Mission === td.MISSION_HARVEST || (apart(cellOf(harvester), garage) > 2 && !td.Target_Legal(harvester.NavCom)))) hands.click([harvester], garage)
      const luring = !beaten && alive(bait) && mammoths.some((foe) => alive(foe) && apart(cellOf(foe), ford) < 3)
      if (luring && td.Frame % 60 === 0 && !td.Target_Legal(bait.TarCom)) hands.click([bait], mammoths.find(alive)!)
      // Who chased somebody into the ford comes back
      const strays = luring ? [] : army().filter((man) => xOf(man) < 27)
      for (const man of strays) if (!td.Target_Legal(man.NavCom) || td.Cell_X(td.As_Cell(man.NavCom)) < 27) hands.click([man], post(man))
      for (const man of fight(army().filter((man) => (!luring || man !== bait) && !strays.includes(man)), 6, false, home)) {
        if (apart(cellOf(man), post(man)) > 2 && !td.Target_Legal(man.NavCom)) hands.click([man], post(man) + g.dice.below(3) - 1)
      }
    }
    build()
    recruit()
  }

  // ---- To the second ford
  g.take(/^HARV$/)
  yield* go(at(19, 43), { close: 99, share: 0.9 })
  yield* go(at(19, 33))
  yield* go(at(37, 30))
  yield* go(at(43, 27), { close: 99, behind: 3, share: 0.85 })

  // ---- Over it, and in
  const center = g.find(/^EYE$/)!
  const closed = () => td.Map.Cell(HOLE).Land_Type() === td.LAND_WALL
  const isOver = (o: Foot) => yOf(o) < 23 && xOf(o) > 43
  const isEast = (o: td.ObjectClass) => xOf(o) > 51 && yOf(o) > 13
  /** Between the ford and the gate. */
  const field = (cell: number) => td.Cell_Y(cell) > 16 && td.Cell_X(cell) > 42 && td.Cell_X(cell) < 51
  const send = (man: Foot, cell: number, near = 1) => {
    if (apart(cellOf(man), cell) > near && (!td.Target_Legal(man.NavCom) || apart(td.As_Cell(man.NavCom), cell) > near)) hands.click([man], cell)
  }
  const aim = (man: Foot, foe: Mine) => {
    if (man.TarCom !== foe.As_Target()) hands.click([man], foe)
  }
  /** The tank that stays behind as the second bait. */
  let second: Foot | undefined
  let calm = 0
  /** When the tanks left for the pocket, when the wall was open, when the baits left, and when the tanks went in. */
  let [away, opened, baited, entered] = [-1, -1, -1, -1]
  for (; ; yield) {
    build()
    recruit()
    if (!closed() && opened < 0) opened = td.Frame
    if (td.Frame % 15 !== 0) continue
    const tanks = army().filter((man) => !isInfantry(man))
    const men = army().filter(isInfantry)
    const mobile = g.foes.filter((foe) => foe.Is_Weapon_Equipped() && !isAircraft(foe) && !isBuilding(foe))
    const blocked = mobile.some((foe) => apart(cellOf(foe), at(46, 22)) < 4)
    const met = mobile.some((foe) => nameOf(foe) !== 'MSAM' && field(cellOf(foe)))
    const cars = lorries().filter((o) => xOf(o) > 35)
    /** Two cars at a time: who finds the ford full drives round the whole map. */
    const cross = (those: readonly Foot[], place: (car: Foot) => number) => {
      if (blocked) return
      const waiting = [...those].sort((a, b) => apart(cellOf(a), at(45, 24)) - apart(cellOf(b), at(45, 24))).filter((car) => !isOver(car))
      for (const [i, car] of waiting.entries()) {
        if (i < 2) send(car, place(car))
        else if (td.Target_Legal(car.NavCom)) hands.key([car], 'IDLE')
      }
    }
    // The soldiers go first and hold the ground behind the ford, since tanks do nothing to soldiers
    if (baited < 0) {
      const free = blocked ? fight([...men, ...(away < 0 ? tanks : [])], 9, false)
        : fight([...men, ...(away < 0 ? tanks.filter(isOver) : [])], 5, false, (cell) => field(cell) || td.Cell_Y(cell) > 23)
      for (const man of free) if (isInfantry(man)) send(man, blocked && !isOver(man) ? at(44, 26) : at(45, 20) + (men.indexOf(man) % 3))
    }
    if (away < 0) {
      if (men.filter(isOver).length >= men.length * 0.7) cross(tanks, (car) => PLACES[tanks.indexOf(car) % PLACES.length]!)
      calm = !met && tanks.every(isOver) ? calm + 1 : 0
      if (calm > 4 || tanks.length === 0) {
        away = td.Frame
        second = [...tanks].sort((a, b) => b.Strength - a.Strength)[0]
      }
    } else {
      // The tank of GDI that lives in the pocket comes before the wall
      const lodger = mobile.filter((foe) => isEast(foe) && /^(MTNK|HTNK)$/.test(nameOf(foe))).sort((a, b) => apart(cellOf(a), at(57, 17)) - apart(cellOf(b), at(57, 17)))[0]
      const outside = tanks.filter((o) => o !== second && yOf(o) > 12).sort((a, b) => apart(cellOf(a), HOLE) - apart(cellOf(b), HOLE) || tanks.indexOf(a) - tanks.indexOf(b))
      for (const [i, man] of tanks.entries()) {
        const [pocket, stand] = [POCKET[i % POCKET.length]!, STANDS[i % STANDS.length]!]
        if (man === second) {
          if (baited >= 0) send(man, at(48, 14), 0)
          else send(man, at(46, 20))
        } else if (entered >= 0 && lodger === undefined) {
          // One after the other: who finds the hole full drives in through the gate
          if (outside.indexOf(man) > 0) send(man, pocket, 0)
          else if (yOf(man) > 12) send(man, INSIDE[i % INSIDE.length]!, 0)
          else {
            // Three soldiers get out of a shot APC, who do more harm than it does. So that may go on shooting at the tanks
            const weakest = mobile.filter((foe) => nameOf(foe) !== 'APC' && reach(man, foe) < 5 && yOf(foe) < 13).sort((a, b) => a.Strength - b.Strength)[0]
            if (weakest === undefined) send(man, INNER[i % INNER.length]!, 0)
            else aim(man, weakest)
          }
        } else if (!isEast(man) || (lodger === undefined && xOf(man) < 55)) send(man, closed() ? stand : pocket, 0)
        else if (lodger !== undefined) aim(man, lodger)
        else if (!closed()) send(man, pocket, 0)
        else if (man.TarCom !== td.As_Target_Cell(HOLE)) {
          if (cellOf(man) === stand || td.Distance(man.Center_Coord(), td.Cell_Coord(HOLE)) < 0x3e0) hands.click([man], HOLE, { ctrl: true })
          else send(man, stand, 0)
        }
      }
      // The harvester and the engineers cross when the pocket is free, and set out when the wall is open
      const free = !closed() || tanks.length === 0
      if (free || (lodger === undefined && tanks.some((man) => xOf(man) > 54))) {
        cross(cars, () => at(46, 21))
        if (baited < 0 && cars.every(isOver)) for (const man of engineers()) send(man, at(46, 21))
      }
      if (baited < 0 && free && td.Frame > opened && (!met || td.Frame - opened > 200) && engineers().every(isOver) && cars.every(isOver)) baited = td.Frame
    }
    if (baited < 0) continue
    // All four towers reach the middle of the gate
    for (const lorry of cars) send(lorry, at(49, 14), 0)
    if (entered < 0 && td.Frame - baited > 150) entered = td.Frame
    if (td.Frame - baited <= 90) continue
    for (const man of men) if (xOf(man) < 55 || fight([man], 5, false).length > 0) send(man, xOf(man) < 55 ? at(57, 14) : at(57, 10))
    for (const man of engineers()) {
      const step = xOf(man) < 57 ? at(57, 15) : HOLE
      if (yOf(man) > 13 && cellOf(man) !== step) send(man, step, 0)
      else if (man.TarCom !== center.As_Target() && man.NavCom !== center.As_Target()) hands.click([man], center)
    }
  }
}

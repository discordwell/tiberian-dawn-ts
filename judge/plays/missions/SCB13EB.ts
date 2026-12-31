import * as td from '../../../src/engine/all.ts'
import { factoryOf } from '../../possible.ts'
import type { Foot, General, Script } from '../general.ts'
import type { Mine } from '../hands.ts'
import { danger, ways } from '../paths.ts'
import { alive, apart, cellOf, isAircraft, isBuilding, isInfantry, nameOf, onMap } from '../player.ts'

const { STRUCT_POWER: NUKE, STRUCT_ADVANCED_POWER: NUK2, STRUCT_REFINERY: PROC, STRUCT_HAND: HAND, STRUCT_TURRET: GUN, STRUCT_SAM: SAM } = td
const { STRUCT_AIRSTRIP: AFLD, STRUCT_REPAIR: FIX, STRUCT_CONST: FACT } = td
const at = td.XY_Cell
const south = (cell: number): boolean => td.Cell_Y(cell) > 12
const north = (cell: number): boolean => !south(cell)
const TANKS = /^(LTNK|ARTY)$/
/** Where they gather. */
const CAMP = at(53, 20)

/** The sites of the buildings. In the north the way to the ford at 20,5 stays open. */
const SITES: Record<number, readonly number[]> = {
  [NUKE]: [at(32, 1), at(34, 2)], [PROC]: [at(27, 4), at(24, 4), at(32, 4), at(49, 14), at(46, 14)], [HAND]: [at(30, 5)], [AFLD]: [at(56, 18)], [NUK2]: [at(55, 14), at(57, 15)],
  [GUN]: [at(28, 8), at(27, 8), at(26, 8), at(25, 8), at(51, 18), at(49, 18), at(53, 18), at(55, 22)], [SAM]: [at(52, 18), at(47, 18)],
}

/** Parts of the south, in the order in which the tanks clear them: x and y from, x and y to, how many go while GDI has tanks, and how many when it has none. */
const FRONT: readonly (readonly [number, number, number, number, number, number])[] = [
  [34, 13, 46, 24, 6, 5], [33, 24, 41, 45, 12, 5], [24, 43, 41, 54, 8, 5], [44, 24, 56, 34, 9, 6], [36, 34, 50, 45, 10, 6], [42, 43, 50, 52, 10, 7], [42, 38, 61, 55, 10, 7], [19, 20, 31, 40, 12, 8],
  [2, 13, 61, 61, 12, 6],
]

/**
 * Nod begins on a strip in the north, behind a river that nobody can cross. There the first base makes the money. A second construction vehicle comes to the southern bank after 13230
 * ticks. That base makes the tanks. GDI's own break on its turrets, and then the tanks go from one GDI base to the next. When the Tiberium of both banks is gone, engineers take
 * GDI's full stores, and with them the refinery beside the field in the south west, which pays for the rest.
 */
export default function* (g: General): Script {
  const { plan } = g
  /** What the engineers are to take, and nobody shoots at. */
  const loot = (foe: Mine): boolean => /^(SILO|PROC)$/.test(nameOf(foe)) && td.Cell_X(cellOf(foe)) > 24 && !g.mine(foe)
  Object.assign(plan, { train: false, attack: false, order: [], spare: loot })
  /** The buildings of the two bases, in the order in which they are built. */
  const bases = { north: [NUKE, PROC, HAND, GUN, GUN, GUN, GUN], south: [] as number[] }
  const wants = { harvesters: 0, soldiers: 0, tanks: 0, rockets: 0, engineers: 0 }

  /** The first that a base lacks. */
  const lack = (list: readonly number[], here: (cell: number) => boolean, only?: number): number | undefined => {
    const have = g.buildings.filter((b) => here(cellOf(b))).map((b) => b.Class.Type as number)
    return list.find((type) => (!have.includes(type) || have.splice(have.indexOf(type), 1).length === 0) && (only === undefined || type === only))
  }
  /** When the building that waits for its place was finished. */
  let done = 0
  const build = (): void => {
    const weak = g.house.Power < g.house.Drain && bases.south.length > 0
    const next = weak ? NUK2 : lack(bases.north, north) ?? lack(bases.south, south)
    plan.order = next === undefined ? [] : Array(g.count(next) + 1).fill(next)
    plan.build = true
    const factory = factoryOf(td.RTTI_BUILDINGTYPE)
    if (!factory?.Has_Completed()) {
      done = td.Frame
      return
    }
    const building = factory.Get_Object() as td.BuildingClass
    const { Type } = building.Class
    plan.place = lack(bases.north, north, Type) !== undefined ? north : south
    const sites = (SITES[Type] ?? []).filter((cell) => plan.place(cell) && !g.buildings.some((b) => td.Coord_Cell(b.Coord) === cell))
    const site = sites.find((cell) => building.Passes_Proximity_Check(cell) && building.Can_Enter_Cell(cell) === td.MOVE_OK)
    if (site !== undefined) g.hands.give('PLACE', td.RTTI_BUILDING, site)
    // Somebody stands there, or Tiberium
    else if (sites.length > 0 && td.Frame - done < 600) {
      plan.build = false
      if (td.Frame % 60 === 0) g.hands.key(g.men.filter((o) => nameOf(o) !== 'HARV' && sites.some((cell) => apart(cell, cellOf(o)) < 4)), 'SCATTER')
    }
  }

  const mine = (men: readonly Foot[]): Foot[] => men.filter((man) => alive(man) && g.mine(man))
  /** The soldiers with rockets protect the tanks from the helicopters. */
  const rockets: Foot[] = []
  const engineers: Foot[] = []
  /** Takes those of one bank of the river. */
  const recruit = (names: RegExp, here: (cell: number) => boolean): Foot[] => {
    const found = (g.men as Foot[]).filter((man) => names.test(nameOf(man)) && !g.led.has(man) && here(cellOf(man)))
    for (const man of found) g.led.add(man)
    return found
  }

  const count = (names: RegExp): number => g.men.filter((o) => names.test(nameOf(o))).length
  const make = (rtti: number, type: number): void => {
    if (g.offers(rtti).includes(type) && factoryOf(rtti) === null) g.hands.give('PRODUCE', rtti, type)
  }
  const train = (): void => {
    // Who found the door blocked waits inside for another click
    if (td.Frame % 60 === 0) for (const rtti of [td.RTTI_UNITTYPE, td.RTTI_INFANTRYTYPE]) if (factoryOf(rtti)?.Has_Completed()) g.hands.give('PLACE', rtti, -1)
    // Also those that a refinery has inside
    const harvesters = td.Units.ActivePointers.filter((o) => o.IsActive && g.mine(o) && o.Class.Type === td.UNIT_HARVESTER).length
    if (harvesters < Math.min(wants.harvesters, ore.length / 6)) make(td.RTTI_UNITTYPE, td.UNIT_HARVESTER)
    else if (count(TANKS) < wants.tanks) {
      const tanks = count(/^LTNK$/)
      make(td.RTTI_UNITTYPE, count(/^ARTY$/) * 3 < tanks ? td.UNIT_ARTY : td.UNIT_LTANK)
    }
    if (mine(engineers).length < wants.engineers) make(td.RTTI_INFANTRYTYPE, td.INFANTRY_E7)
    else if (wants.rockets > 0) {
      if (mine(rockets).length < wants.rockets) make(td.RTTI_INFANTRYTYPE, td.INFANTRY_E3)
    } else if (count(/^E[1-5]$/) < wants.soldiers) make(td.RTTI_INFANTRYTYPE, count(/^E4$/) * 2 < count(/^E1$/) ? td.INFANTRY_E4 : td.INFANTRY_E1)
  }

  /** The part of the land that the tanks clear now. */
  let front = 0
  /** The Tiberium that no gun reaches. */
  let ore: number[] = []
  /** Harvesters go to the nearest Tiberium to which a way leads, and home when they are full. By themselves they also set out for what lies behind the river, and stop at its bank. */
  const dig = (): void => {
    g.take(/^HARV$/)
    const harvesters = g.men.filter((o) => nameOf(o) === 'HARV') as (Foot & td.UnitClass)[]
    if (harvesters.length === 0) return
    const guns = danger(g.foes.filter((foe) => nameOf(foe) !== 'BOAT' && !isAircraft(foe) && !isInfantry(foe)), harvesters[0]!)
    ore = Array.from({ length: td.MAP_CELL_TOTAL }, (_, cell) => cell).filter((cell) => td.Map.In_Radar(cell) && td.Map.Cell(cell).Land_Type() === td.LAND_TIBERIUM && guns[cell] === 0 && (front > 4 || td.Cell_Y(cell) < 40))
    for (const harvester of harvesters) {
      const { NavCom, Mission } = harvester
      const going = td.Target_Legal(NavCom)
      const here = north(cellOf(harvester))
      const refinery = harvester.Contact_With_Whom()
      if (refinery !== null ? north(cellOf(refinery)) === here : going && !td.Is_Target_Cell(NavCom)) continue
      if (harvester.Tiberium_Load() >= 0x100) {
        const homes = g.buildings.filter((b) => b.Class.Type === PROC && north(cellOf(b)) === here && !b.In_Radio_Contact())
        const [home] = homes.sort((a, b) => apart(cellOf(a), cellOf(harvester)) - apart(cellOf(b), cellOf(harvester)))
        if (home !== undefined) g.hands.click([harvester], home)
        continue
      }
      const { cost } = ways(harvester, guns, 1)
      if (going ? cost[td.As_Cell(NavCom)]! < Infinity : Mission === td.MISSION_HARVEST && ore.includes(cellOf(harvester))) continue
      const [next] = ore.filter((cell) => cost[cell]! < 70).sort((a, b) => cost[a]! - cost[b]!)
      if (next !== undefined) g.hands.click([harvester], next)
    }
  }

  // Those who cannot cross the river guard the northern base
  const guards: Foot[] = g.take(/^(E\d|LTNK)$/)
  const boat = g.foes.find((foe) => nameOf(foe) === 'BOAT' && north(cellOf(foe)))!
  let hunted = true
  const guard = (): void => {
    guards.push(...recruit(/^E\d$/, north))
    const here = mine(guards)
    // Against the tank that comes first they stand apart, so that it does not run over several at once
    const post = (i: number): number => (hunted ? at(46 + (i % 2) * 2, 3 + ((i * 2) % 5)) : at(38 + (i % 5), 3 + (i % 2)))
    const sink = alive(boat) && !hunted && apart(cellOf(boat), at(28, 11)) < 5 ? here.filter((man) => /^(E3|LTNK)$/.test(nameOf(man))) : []
    for (const man of sink) if (man.TarCom !== boat.As_Target()) g.hands.click([man], boat)
    const near = g.foes.filter((foe) => north(cellOf(foe)) && (wants.soldiers > 0 || td.Cell_X(cellOf(foe)) > 25) && !isBuilding(foe) && nameOf(foe) !== 'BOAT')
    const free = g.fight(here.filter((man) => !sink.includes(man)), near, hunted ? 12 : 16)
    for (const man of free) {
      const place = post(here.indexOf(man))
      if ((!td.Target_Legal(man.NavCom) || man.TarCom === boat.As_Target()) && apart(cellOf(man), place) > 1) g.hands.click([man], place)
    }
  }

  // The tanks of the south wait at the camp until enough of them are whole, and clear one part of the land after the other
  const tanks: Foot[] = []
  const wave = new Set<Foot>()
  const inside = ([x0, y0, x1, y1]: readonly number[], cell: number): boolean => td.Cell_X(cell) >= x0! && td.Cell_X(cell) <= x1! && td.Cell_Y(cell) >= y0! && td.Cell_Y(cell) <= y1!
  const whole = (man: Foot): boolean => man.Strength > man.Class_Of().MaxStrength * 0.6
  const war = (): void => {
    tanks.push(...recruit(TANKS, south))
    rockets.push(...recruit(/^E3$/, south))
    engineers.push(...recruit(/^E6$/, south))
    const foes = g.foes.filter((foe) => south(cellOf(foe)) && nameOf(foe) !== 'BOAT')
    const goals = (): Mine[] => foes.filter((foe) => !isAircraft(foe) && plan.goal(foe) && !loot(foe) && inside(FRONT[front]!, cellOf(foe)))
    while (front < FRONT.length - 1 && goals().length === 0) front++
    for (const man of wave) if (!alive(man) || !g.mine(man) || man.Strength < man.Class_Of().MaxStrength * 0.35) wave.delete(man)
    const reserve = mine(tanks).filter((man) => !wave.has(man))
    // Towers alone do little to tanks
    const armed = foes.filter((foe) => foe.What_Am_I() === td.RTTI_UNIT && foe.Is_Weapon_Equipped()).length
    const enough = Math.min(FRONT[front]![4], FRONT[front]![5] + armed)
    if (wave.size < enough / 2) wave.clear()
    // Without money nobody is repaired, and without tanks GDI does not strike back
    const broke = front > 2 && armed === 0 && g.house.Available_Money() < 100
    if (wave.size === 0 && reserve.filter((man) => broke || whole(man)).length >= enough) for (const man of reserve) wave.add(man)
    if (wave.size > 0) g.march([...wave], foes, goals())
    // The rockets walk behind the one that has the most others around him
    const around = (man: Foot): number => [...wave].filter((other) => apart(cellOf(man), cellOf(other)) < 7).length
    const middle = wave.size > 0 ? cellOf([...wave].reduce((best, man) => (around(man) > around(best) ? man : best))) : CAMP
    const escort = mine(rockets)
    for (const man of g.fight(escort, foes.filter((foe) => !isBuilding(foe)), 5)) {
      if (!td.Target_Legal(man.NavCom) && !td.Target_Legal(man.TarCom) && apart(cellOf(man), middle) > 3) g.hands.click([man], onMap(td.Cell_X(middle) + (escort.indexOf(man) % 3) - 1, td.Cell_Y(middle) - 1))
    }
    const shop = g.buildings.find((b) => b.Class.Type === FIX)
    const near = foes.filter((foe) => !isBuilding(foe) && apart(cellOf(foe), CAMP) < 8)
    const waiting = reserve.filter((man) => !wave.has(man))
    for (const man of g.fight(waiting, near, 8)) {
      if (td.Target_Legal(man.NavCom) || man.In_Radio_Contact()) continue
      if (shop !== undefined && !whole(man) && !shop.In_Radio_Contact()) g.hands.click([man], shop)
      else if (apart(cellOf(man), CAMP) > 3) g.hands.click([man], at(td.Cell_X(CAMP) + (waiting.indexOf(man) % 5) - 2, td.Cell_Y(CAMP) + (waiting.indexOf(man) % 3) - 1))
    }
  }

  const until = function* (over: () => boolean): Script {
    while (!over()) {
      build()
      if (td.Frame % 10 === 0) train()
      if (td.Frame % 30 === 5) dig()
      if (td.Frame % 15 === 0) guard()
      if (td.Frame % 15 === 8) war()
      yield
    }
  }
  const unfold = function* (mcv: Foot, cell: number): Script {
    const go = g.walk([mcv], cell, { near: 0, fear: 1, shoot: false })
    yield* until(() => go.next().done!)
    const yards = g.count(FACT)
    yield* until(() => {
      if (alive(mcv) && td.Frame % 30 === 0) g.hands.click([mcv], mcv)
      return g.count(FACT) > yards || !alive(mcv)
    })
  }
  const sell = (which: (b: td.BuildingClass) => boolean): void => {
    for (const b of g.buildings.filter(which)) g.hands.give('SELL', b.As_Target())
  }

  const [first] = g.take(/^MCV$/)
  const near = g.walk([first!], at(46, 3), { shoot: false })
  yield* until(() => {
    near.next()
    return !g.foes.some((foe) => nameOf(foe) === 'MTNK' && north(cellOf(foe)))
  })
  hunted = false
  yield* unfold(first!, at(30, 2))
  // The gunboat shoots at everything south of row 3. Four turrets sink it, and then they are sold
  yield* until(() => !alive(boat))
  bases.north = [NUKE, PROC, HAND, PROC, NUKE, PROC, PROC]
  sell((b) => b.Class.Type === GUN)
  yield* until(() => g.count(PROC) > 2)
  wants.soldiers = 12

  yield* until(() => g.men.some((o) => nameOf(o) === 'MCV'))
  const [second] = g.take(/^MCV$/)
  yield* unfold(second!, at(53, 16))
  bases.south = [PROC, AFLD, GUN, GUN, NUK2, FIX, GUN, PROC, HAND, GUN, SAM]
  Object.assign(wants, { harvesters: 4, tanks: 6 })
  yield* until(() => g.house.Available_Money() < 400)
  sell((b) => b.Class.Type === FACT && north(cellOf(b)))
  Object.assign(wants, { harvesters: 9, tanks: 40 })
  yield* until(() => g.buildings.some((b) => b.Class.Type === HAND && south(cellOf(b))))
  // Else soldiers for the south come out in the north
  bases.north = bases.north.filter((type) => type !== HAND)
  sell((b) => b.Class.Type === HAND && north(cellOf(b)))
  wants.rockets = 6
  yield* until(() => front > 2 || count(/^LTNK$/) > 14)
  Object.assign(wants, { engineers: 4, tanks: 0 })
  yield* until(() => mine(engineers).length > 3)
  Object.assign(wants, { engineers: 0, tanks: 40 })
  // By now the Tiberium of the north is nearly gone
  yield* until(() => front > 2)
  bases.north = []
  sell((b) => north(cellOf(b)))
  const thieves = mine(engineers)
  const walk = g.walk(thieves, at(38, 47), { near: 3, fear: 1, shoot: false })
  yield* until(() => walk.next().done!)
  yield* until(() => {
    if (td.Frame % 30 === 0) {
      const goods = g.foes.filter(loot).sort((a, b) => Number(nameOf(b) === 'PROC') - Number(nameOf(a) === 'PROC'))
      mine(thieves).forEach((man, i) => {
        if (goods[i] !== undefined && !td.Target_Legal(man.NavCom)) g.hands.click([man], goods[i])
      })
    }
    return mine(thieves).length === 0 || !g.foes.some(loot)
  })
  plan.spare = () => false
  yield* until(() => false)
}

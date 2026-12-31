// Nod's last mission, version C. He begins on an island with one field of Tiberium, and nothing on wheels gets off it. A second construction vehicle comes at tick 17910
// in the west of the mainland, where GDI has a base in the middle, one in the south west, one in the north east, and a village.
//
// The island saves money for the second yard. There a few obelisks wear out all that GDI sends, artillery that stands together does the same outside, and flame tanks burn
// the towers, whose rockets do little to steel. GDI builds again what it lost, in a fixed order, and waits for ever where a place is taken: a sandbag on the right place,
// the power plant of the middle and the communications centre of the south west, ends that behind it. Engineers take silos while they are full, factories and yards, which are sold.
//
// orders/SCB13EC-won.txt, won at tick 174482, was not played in one go by this script. It was made in seven pieces with -play and -after by earlier versions of it, each going on from
// the best moment of the one before.
//
// From the first tick on the script does not win by itself. Tried with players 1 to 4 over 300000 ticks: 1 and 2 stay undecided, 3 loses at tick 209903 and 4 at 279242. All four take the
// middle and get no further than the south west, whose towers cost one army after the other while the harvesters bring in less and less. Of about 40 runs of different versions, many of them
// shorter, one won, at tick 249598, and no longer did after a change to the general.

import * as td from '../../../src/engine/all.ts'
import { inReach } from '../../mouse.ts'
import { factoryOf } from '../../possible.ts'
import type { Foot, General } from '../general.ts'
import type { Mine } from '../hands.ts'
import type { Script } from '../missions.ts'
import { beside, danger, ways } from '../paths.ts'
import { alive, apart, cellOf, isAircraft, isBuilding, nameOf } from '../player.ts'

const { XY_Cell: at, Cell_X: X, Cell_Y: Y } = td
const {
  STRUCT_POWER: NUKE, STRUCT_REFINERY: PROC, STRUCT_STORAGE: SILO, STRUCT_HAND: HAND, STRUCT_AIRSTRIP: AFLD, STRUCT_ADVANCED_POWER: NUK2, STRUCT_RADAR: HQ, STRUCT_OBELISK: OBLI, STRUCT_SAM: SAM,
  STRUCT_CONST: FACT, STRUCT_SANDBAG_WALL: SBAG,
} = td

type Box = readonly [number, number, number, number]
/** GDI's bases, in the order in which they fall. */
const BASES = { MID: [14, 21, 27, 30], SW: [3, 45, 29, 62], SE: [44, 45, 62, 62], EAST: [45, 21, 62, 44], NE: [26, 1, 62, 20] } as const
type Base = keyof typeof BASES
/** Where everybody meets before he goes there. */
const MEET: Record<Base, number> = { MID: at(11, 28), SW: at(8, 43), SE: at(50, 48), EAST: at(48, 36), NE: at(42, 25) }
/** The gate of the south west. Only a lane from the north leads to it. */
const GATE: Box = [5, 49, 13, 52]
/** The towers of the north east, from the south inwards. The first two can be shot over the river. */
const NORTH = [at(41, 17), at(42, 16), at(38, 13), at(39, 14), at(45, 7), at(37, 1), at(48, 12), at(52, 14)]

const inside = (o: td.ObjectClass, [x0, y0, x1, y1]: Box): boolean => X(cellOf(o)) >= x0 && X(cellOf(o)) <= x1 && Y(cellOf(o)) >= y0 && Y(cellOf(o)) <= y1
const far = (a: td.ObjectClass, cell: number): number => Math.hypot(X(cellOf(a)) - X(cell), Y(cellOf(a)) - Y(cell))
const is = (o: td.ObjectClass, ...names: readonly string[]): boolean => names.includes(nameOf(o))
const tower = (o: td.ObjectClass): boolean => is(o, 'ATWR', 'GTWR')
/** Not on the island where he began, nor on that of the commando. */
const ashore = (o: td.ObjectClass): boolean => !inside(o, [0, 0, 23, 14]) && !inside(o, [0, 0, 8, 21])
/** Goes somewhere already. */
const goes = (man: Foot): boolean => td.Target_Legal(man.NavCom)

export default function* (g: General): Script {
  const { hands, plan } = g
  plan.train = plan.attack = plan.build = false
  plan.goal = (foe) => foe.House.Class.IniName === 'GoodGuy'

  const money = () => g.house.Available_Money()
  const gdi = () => g.foes.filter((o) => plan.goal(o) && !isAircraft(o))
  const fighters = () => gdi().filter((o) => !isBuilding(o) && o.Is_Weapon_Equipped())
  const own = (type: number, where: (o: td.ObjectClass) => boolean = ashore) => g.buildings.filter((b) => b.Class.Type === type && where(b))
  const people = (...names: readonly string[]) => g.men.filter((o) => ashore(o) && is(o, ...names)) as Foot[]
  const nearest = <T extends td.ObjectClass>(list: readonly T[], cell: number): T | undefined => [...list].sort((a, b) => far(a, cell) - far(b, cell))[0]
  /** GDI has no yard any more: what falls now stays down. */
  const broken = () => !gdi().some((o) => is(o, 'FACT'))
  let base: Base = 'MID'
  let begun = false
  const wanted = { engineers: 0, scout: false }

  // ---- The base

  /** Builds this, as near to a cell as it can be. */
  function* build(type: number, near: number): Script {
    for (let ready = 0; ; yield) {
      if (td.Frame % 10 !== 0) continue
      const factory = factoryOf(td.RTTI_BUILDINGTYPE)
      if (factory === null) hands.give('PRODUCE', td.RTTI_BUILDINGTYPE, type)
      if (!factory?.Has_Completed()) continue
      ready ||= td.Frame
      const building = factory.Get_Object() as td.BuildingClass
      let [best, least] = [-1, 11]
      for (let y = Y(near) - 10; y <= Y(near) + 10; y++) for (let x = X(near) - 10; x <= X(near) + 10; x++) {
        const cell = at(x, y)
        const away = Math.hypot(x - X(near), y - Y(near))
        if (away < least && x > 0 && y > 0 && td.Map.In_Radar(cell) && building.Can_Enter_Cell(cell) === td.MOVE_OK && building.Passes_Proximity_Check(cell)) [best, least] = [cell, away]
      }
      // Somebody may stand there: he waits a little before he takes a worse place
      if (best < 0 || (least > 2 && td.Frame - ready < 400) || !hands.give('PLACE', td.RTTI_BUILDING, best)) continue
      yield* g.wait(9)
      if (factoryOf(td.RTTI_BUILDINGTYPE) === null) return
    }
  }
  function* sell(building: td.BuildingClass | undefined): Script {
    for (; building !== undefined && alive(building); yield) if (td.Frame % 50 === 0) hands.give('SELL', building.As_Target())
  }

  function* works(): Script {
    const [mcv] = g.take(/^MCV$/, 1)
    for (; alive(mcv!); yield) if (td.Frame % 30 === 0) hands.click([mcv!], cellOf(mcv!) === at(15, 5) ? mcv! : at(15, 5))
    const plants = [[NUKE, at(15, 1)], [NUK2, at(20, 3)], [NUK2, at(5, 7)], [NUK2, at(3, 7)]] as const
    const island = [
      plants[0], [PROC, at(11, 4)], [HQ, at(17, 1)], [SILO, at(13, 1)], [SILO, at(14, 7)], plants[1], [SILO, at(9, 7)], [HAND, at(4, 5)], [SAM, at(18, 6)], plants[2], [SILO, at(17, 5)], plants[3],
    ] as const
    // The first obelisk is ready when the second yard unfolds, since a patrol stands beside it
    const mainland = [
      [OBLI, at(8, 32)], [SBAG, at(7, 34)], [PROC, at(7, 35)], [OBLI, at(10, 35)], [PROC, at(10, 37)], [AFLD, at(8, 28)], [OBLI, at(13, 38)], [NUK2, at(6, 26)], [HAND, at(3, 34)],
    ] as const
    for (const [type, cell] of [...island, ...mainland]) {
      yield* build(type, cell)
      yield* power()
    }
    for (; ; yield) {
      if (td.Frame % 30 !== 0) continue
      yield* rescue()
      yield* power()
      // A sandbag on the place of what GDI would build next
      const silo = own(SILO, (b) => inside(b, BASES.MID)).length > 0
      if (silo && free(at(20, 25))) yield* build(SBAG, at(20, 25))
      if (own(NUK2, (b) => inside(b, BASES.SW)).length > 0 && free(at(5, 54)) && free(at(5, 53)) && free(at(4, 54))) yield* build(SBAG, at(5, 54))
      // What has done its work is worth half its price
      const off = (o: td.ObjectClass) => !ashore(o)
      if (begun && base !== 'MID') for (const type of [HAND, SILO]) yield* sell(own(type, off)[0])
      if (own(NUK2, (b) => inside(b, BASES.SW)).length > 1) yield* sell(own(NUK2, off)[0])
      if (broken()) for (const type of [SAM, SILO, HAND]) yield* sell(g.buildings.find((b) => b.Class.Type === type))
      if (broken() && fighters().length < 4) {
        yield* sell(own(OBLI)[0])
        if (g.house.Power > g.house.Drain + 200) yield* sell(own(NUK2)[0])
      }
      if (td.Frame > 36000 && g.count(SAM) === 1 && money() > 850 && !broken()) yield* build(SAM, at(13, 41))
    }
  }
  /** When the last harvester is gone, everything that can be missed is sold for a new one. */
  function* rescue(): Script {
    if (harvesters() > 0 || broken() || money() > 1500 || td.Frame < 26000) return
    const spare = g.buildings.find((b) => (!ashore(b) && [HAND, SILO, SAM].includes(b.Class.Type)) || (b.Class.Type === SAM && ashore(b))) ?? own(OBLI)[2] ?? own(NUK2, (b) => !ashore(b))[0]
    yield* sell(spare)
  }
  const harvesters = () => td.Units.ActivePointers.filter((o) => g.mine(o) && is(o, 'HARV') && (o.IsInLimbo || ashore(o))).length
  const free = (cell: number) => td.Map.Cell(cell).Overlay !== td.OVERLAY_SANDBAG_WALL && td.Map.Cell(cell).Cell_Building() === null
  /** Obelisks sleep without full power, and the A10s take a plant now and then. */
  function* power(): Script {
    while (td.Frame > 23000 && g.house.Power < g.house.Drain + (broken() ? 0 : 60)) yield* build(NUK2, at(6, 26))
  }

  /** The commando takes the money that lies under a hut. From the west he would stop at the free corner of the hut and not blow it up. */
  function* crate(): Script {
    const commando = yield* g.meet(/^RMBO$/)
    while (commando.IsDriving) yield
    const hut = td.Map.Cell(at(6, 19)).Cell_Building()
    yield* g.walk([commando], at(6, 20), { near: 0 })
    if (hut !== null) yield* g.press([commando], hut)
    yield* g.wait(60)
    yield* g.walk([commando], at(6, 19), { near: 0 })
  }
  /** The first men beat those of GDI who are on the island. */
  function* guard(): Script {
    const men = g.take(/^(E1|E3|BGGY)$/)
    for (; td.Frame < 2500; yield) {
      if (td.Frame % 10 !== 0) continue
      const left = men.filter(alive)
      const foes = gdi().filter((foe) => !ashore(foe) && left.some((m) => apart(cellOf(m), cellOf(foe)) < 8))
      const [post, wide] = td.Frame < 1300 ? [at(17, 5), 3] : [at(12, 9), 1]
      for (const m of g.fight(left, foes, 8)) if (apart(cellOf(m), post) > wide && !goes(m)) hands.click([m], post)
    }
  }

  function* landing(): Script {
    let mcv: Foot | undefined
    for (; mcv === undefined; yield) mcv = people('MCV')[0]
    g.led.add(mcv)
    const yard = td.BuildingTypeClass.As_Reference(FACT)
    while (alive(mcv)) {
      const here = cellOf(mcv)
      let [goal, least] = [at(6, 32), Infinity]
      for (let y = 29; y < 46; y++) for (let x = 4; x < 18; x++) {
        const price = Math.hypot(x - 6, y - 32) + Math.hypot(x - X(here), y - Y(here)) / 4
        if (price < least && yard.Legal_Placement(at(x - 1, y - 1)) && !g.everybody.some((o) => o !== mcv && apart(cellOf(o), at(x, y)) < 2)) [goal, least] = [at(x, y), price]
      }
      yield* g.walk([mcv], goal, { near: 0, shoot: false })
      for (let i = 0; i < 100 && alive(mcv); i++, yield) if (i % 40 === 5) hands.click([mcv], mcv)
    }
    begun = true
    // A full harvester of the mainland would ask the refinery of the island for a dock, and wait for ever
    yield* sell(own(FACT, (b) => !ashore(b))[0])
    yield* sell(own(PROC, (b) => !ashore(b))[0])
  }

  function* train(): Script {
    for (; ; yield) {
      if (!begun || td.Frame % 10 !== 0) continue
      // Who found the door blocked waits inside for another click
      for (const rtti of [td.RTTI_UNITTYPE, td.RTTI_INFANTRYTYPE]) if (td.Frame % 60 === 0 && factoryOf(rtti)?.Has_Completed()) hands.give('PLACE', rtti, -1)
      const engineers = people('E6').length < wanted.engineers
      if (factoryOf(td.RTTI_INFANTRYTYPE) === null && own(HAND).length > 0 && money() > 550) {
        if (wanted.scout && people('E1').length === 0) hands.give('PRODUCE', td.RTTI_INFANTRYTYPE, td.INFANTRY_E1)
        else if (engineers) hands.give('PRODUCE', td.RTTI_INFANTRYTYPE, td.INFANTRY_E7)
      }
      if (own(AFLD).length === 0 || factoryOf(td.RTTI_UNITTYPE) !== null || (engineers && money() < 1500)) continue
      const some = harvesters()
      const flames = people('FTNK').length
      if (some === 0 && !broken() && money() < 1450) continue
      const type = some < (td.Frame < 40000 ? 2 : base === 'MID' ? 3 : 4) && money() > 1450 && !broken() ? td.UNIT_HARVESTER : (base === 'MID' ? people('ARTY').length > 5 && flames < 5 : flames < 5 || broken()) ? td.UNIT_FTANK : td.UNIT_ARTY
      // Some money stays for repairs, and for the building that is on its way
      const rest = (factoryOf(td.RTTI_BUILDINGTYPE)?.Balance ?? 0) + (base === 'MID' ? 400 : 100)
      if (type === td.UNIT_HARVESTER || money() > td.UnitTypeClass.As_Reference(type).Cost + rest) hands.give('PRODUCE', td.RTTI_UNITTYPE, type)
    }
  }

  /** How many steps of Tiberium lie round a cell. 28 are a load. */
  const crop = (cell: number): number => {
    let sum = 0
    for (const y of [-128, -64, 0, 64, 128]) for (let x = -2; x <= 2; x++) if (td.Map.In_Radar(cell + y + x) && td.Map.Cell(cell + y + x).Land_Type() === td.LAND_TIBERIUM) sum += td.Map.Cell(cell + y + x).OverlayData + 1
    return sum
  }
  /** Harvesters keep away from where they are shot at, and go to a refinery that has room. */
  function* harvest(): Script {
    for (; ; yield) {
      if (!begun || td.Frame % 30 !== 11) continue
      const docks = own(PROC).filter((b) => b.Contact_With_Whom() === null)
      const enemies = g.foes.filter((o) => !isAircraft(o))
      const south = enemies.some((o) => is(o, 'ATWR') && inside(o, GATE)) ? 42 : 52
      for (const h of g.men.filter((o) => is(o, 'HARV')) as (Foot & td.UnitClass)[]) {
        g.led.add(h)
        const idle = h.Mission === td.MISSION_GUARD && !goes(h)
        const dock = h.Contact_With_Whom()
        if (!ashore(h)) {
          if (h.Mission !== td.MISSION_GUARD) hands.click([h], at(19, 7))
          continue
        }
        if (h.Tiberium >= 28 || (h.Tiberium > 0 && idle)) {
          const door = nearest(docks, cellOf(h))
          if (door !== undefined && (dock === null ? idle : !ashore(dock))) hands.click([h], door)
          continue
        }
        if (dock !== null) continue
        const risk = danger(enemies, h)
        for (let cell = at(0, south); cell < td.MAP_CELL_TOTAL; cell++) risk[cell]! += 1
        const to = goes(h) ? td.As_Cell(h.NavCom) : cellOf(h)
        // The game sends them to the nearest crumbs. A trip is worth it where a good part of a load lies together
        const poor = h.Mission === td.MISSION_HARVEST && crop(to) < 8
        if (!idle && !poor && risk[to] === 0) continue
        const { cost } = ways(h, risk, 1)
        let [best, least] = [-1, 90]
        for (let y = 18; y < south; y++) for (let x = 3; x < (td.Frame > 45000 ? 62 : 32); x++) {
          const cell = at(x, y)
          if (risk[cell] === 0 && cost[cell]! < least && td.Map.Cell(cell).Land_Type() === td.LAND_TIBERIUM && crop(cell) > (td.Frame < 80000 ? 15 : 7)) [best, least] = [cell, cost[cell]!]
        }
        if (best >= 0) least > 20 ? go(h, best) : hands.click([h], best)
        else if (h.Tiberium > 0 && docks.length > 0) hands.click([h], docks[0]!)
        else if (far(h, at(5, 34)) > 4 && apart(to, at(5, 34)) > 3) hands.click([h], at(5, 34))
      }
    }
  }

  // ---- The army

  /** Sends one towards a cell, round the towers, a few cells at a time. */
  const go = (m: Foot, to: number) => {
    const way = ways(m, danger(gdi().filter(tower), m), 3).to(to)
    hands.click([m], way[Math.min(8, way.length - 1)] ?? to)
  }
  /** Where a group gathers before it strikes: out of reach of every tower, and near its target. */
  function gathering(first: Foot, target: Mine): number {
    const cell = cellOf(target)
    const big = is(target, 'ATWR')
    if (tower(target) && inside(target, GATE)) return big ? MEET.SW : at(8, 45)
    if (cell === at(38, 13) || cell === at(39, 14)) return at(35, 20)
    const towers = gdi().filter(tower)
    const { cost } = ways(first, danger(towers, first), 2)
    const [low, high] = big ? [7.6, 9.5] : tower(target) ? [5.2, 7] : [4, 7]
    let [best, least] = [-1, Infinity]
    for (let y = Math.max(1, Y(cell) - 10); y <= Math.min(62, Y(cell) + 10); y++) for (let x = Math.max(3, X(cell) - 10); x <= Math.min(62, X(cell) + 10); x++) {
      const away = far(target, at(x, y))
      if (away < low || away > high || cost[at(x, y)]! + away >= least || towers.some((o) => far(o, at(x, y)) < (is(o, 'ATWR') ? 7.5 : 5))) continue
      const room = [-65, -64, -63, -1, 0, 1, 63, 64, 65].filter((step) => cost[at(x, y) + step]! < Infinity).length
      if (room >= 7) [best, least] = [at(x, y), cost[at(x, y)]! + away]
    }
    return best
  }
  /** What an engineer brings: half the price, and what GDI cannot store any more. The power plant of the south west gives the place beside it, for the sandbag. */
  const worth = (o: Mine): number => {
    if (is(o, 'NUK2')) return inside(o, BASES.SW) && own(NUK2, (b) => inside(b, BASES.SW)).length < 2 ? 1250 : 0
    const { Capacity, Tiberium } = o.House
    return { FACT: 2500, WEAP: 1000 }[nameOf(o)] ?? Math.max(0, (o as td.BuildingClass).Class.Capacity - (Capacity - Tiberium))
  }
  const good = (o: Mine) => isBuilding(o) && worth(o) > 700

  function* army(): Script {
    const order = Object.keys(BASES) as Base[]
    const garrison = new Set<Foot>()
    const taken = new Set<number>()
    let target: Mine | undefined
    let [place, chosen, cleared, spared, since] = [-1, 0, 0, 0, 0]
    let [out, met, strike] = [false, true, false]
    for (; ; yield) {
      if (!begun || td.Frame % 15 !== 0) continue
      const crew = people('ARTY', 'FTNK')
      for (const m of crew) g.led.add(m)
      const foes = gdi()
      const mobile = fighters()
      const buildings = foes.filter(isBuilding)
      const nobody = broken() && mobile.length < 4

      // Where he was already he goes again only at the end
      while (buildings.length > 0 && !buildings.some((o) => inside(o, BASES[order[0]!]))) order.push(order.shift()!)
      if (order[0] !== base) {
        base = order[0]!
        ;[target, met, since] = [undefined, base === 'MID' || base === 'SW', td.Frame]
      }
      const here = buildings.filter((o) => inside(o, BASES[base]))
      const towers = here.filter(tower)
      const camp = base === 'MID' || base === 'SW' ? at(5, 29) : at(43, 26)
      const meet = broken() ? at(35, 20) : MEET[base]

      // Over the river a few guns reach the first tower of GDI's list. While it is missing nothing else is built again
      if (target !== undefined && !alive(target)) taken.add(cellOf(target))
      if (broken()) garrison.clear()
      else if (base === 'NE' && taken.has(at(42, 16))) {
        for (const m of garrison) if (!alive(m)) garrison.delete(m)
        for (const m of crew.filter((o) => is(o, 'ARTY')).sort((a, b) => far(a, at(42, 24)) - far(b, at(42, 24)))) if (garrison.size < 5) garrison.add(m)
        const first = [at(42, 16), at(41, 17)].map((cell) => towers.find((o) => cellOf(o) === cell)).find((o) => o !== undefined && inReach(o))
        for (const [i, m] of [...garrison].entries()) {
          if (first === undefined ? far(m, at(42, 24)) > 2 && !goes(m) : m.TarCom !== first.As_Target()) hands.click([m], first ?? at(41 + (i % 2), 23 + (i >> 1)))
        }
      }
      const men = crew.filter((m) => !garrison.has(m))
      const force = men.reduce((sum, m) => sum + ((is(m, 'FTNK') ? 2.5 : 1) * m.Strength) / m.Class_Of().MaxStrength, 0)
      const middle = men.length > 0 ? cellOf(men[men.length >> 1]!) : camp

      // Without its yard GDI builds nothing again. If no engineer comes, it burns
      // Before that GDI still sends all it has, and the obelisks are better at that than he is
      const early = base === 'MID' && td.Frame < 40000 && force < 13
      const yard = base === 'NE' && NORTH.slice(0, 4).every((cell) => taken.has(cell)) ? here.find((o) => is(o, 'FACT')) : undefined
      if (yard === undefined) spared = td.Frame
      const late = yard !== undefined && td.Frame - spared > 2500
      if (here.some((o) => !good(o))) cleared = td.Frame
      if (target === undefined || !alive(target) || g.mine(target) || td.Frame - chosen > 4000 || (late && target !== yard)) {
        const find = (...names: readonly string[]) => names.map((name) => here.find((o) => is(o, name))).find((o) => o !== undefined)
        // These come before the towers beside them in GDI's list
        const plant = base === 'MID' && !find('GTWR') ? find('NUK2') : undefined
        const eye = base === 'SW' && !towers.some((o) => inside(o, GATE)) ? find('EYE') : undefined
        const heavy = base === 'MID' ? foes.find((o) => is(o, 'HTNK') && inside(o, [11, 18, 17, 24])) : undefined
        const safe = here.filter((o) => !towers.some((t) => is(t, 'ATWR') && far(t, cellOf(o)) < 8.5))
        // When hardly anybody is left who shoots, nobody new shall come
        const end = broken() ? ((mobile.length < 5 ? find('WEAP', 'PYLE') : undefined) ?? nearest(safe, middle)) : undefined
        const next = NORTH.filter((cell) => !taken.has(cell)).map((cell) => towers.find((o) => cellOf(o) === cell)).find((o) => o !== undefined)
        const close = towers.find((o) => cellOf(o) === at(15, 27)) ?? heavy
        target = early ? close : end ?? (late ? yard : undefined) ?? eye ?? close ?? plant ?? next ?? nearest(towers.filter((o) => is(o, 'ATWR') && far(o, middle) < far(nearest(towers, middle)!, middle) + 6), middle) ?? nearest(towers, middle) ?? nearest(here.filter((o) => !good(o)), middle)
          ?? (td.Frame - cleared > 12000 ? nearest(here, middle) : undefined)
        ;[strike, chosen] = [false, td.Frame]
        place = target !== undefined && men.length > 0 ? gathering(nearest(men, middle)!, target) : -1
      }

      // A pair of the big towers needs all guns. The small ones do not reach the artillery
      const big = target !== undefined && is(target, 'ATWR') ? towers.filter((o) => is(o, 'ATWR') && far(o, cellOf(target!)) < 9).length : 0
      const size = nobody ? (big > 0 ? 5 : 0.3) : broken() ? Math.min(11, Math.max(big > 0 ? 5 : 3, mobile.length + 1)) : big > 1 ? 12 : big === 1 ? 6.5 : base === 'MID' ? (td.Frame < 40000 ? 6.5 : 5) : 2.6
      if (early && target === undefined) out = false
      else if (!out && force >= size) {
        ;[out, strike] = [true, false]
        if (broken() && !nobody) [met, since] = [false, td.Frame]
      }
      if (out && !nobody && force < (broken() && mobile.length > 8 ? 5 : base === 'MID' ? 2.5 : 1)) out = false
      // He does not stand before the big towers with half a force
      if (out && !strike && !broken() && big > 0 && force < size * 0.9) out = false
      const together = (cell: number, wide: number) => men.filter((m) => apart(cellOf(m), cell) <= wide).length >= men.length * 0.8
      if (out && !met && (td.Frame - since > 6000 || together(meet, 4))) {
        met = true
        if (target !== undefined && men.length > 0) place = gathering(nearest(men, meet)!, target)
      }
      if (out && met && target !== undefined && (force >= size * 0.9 || (broken() && !nobody)) && (place < 0 || !tower(target) || together(place, men.length > 9 ? 4 : 2) || td.Frame - chosen > 2000)) strike = true

      // A soldier looks for what still lies under the shroud
      wanted.scout = out && target !== undefined && !inReach(target)
      if (wanted.scout) for (const e of people('E1')) {
        g.led.add(e)
        const eye = beside(ways(e, danger(towers, e), 0.3), cellOf(target!), 3)
        if (eye >= 0 && !goes(e)) hands.click([e], eye)
      }
      if (out && met && strike && target !== undefined) {
        const there = tower(target) ? men.filter((m) => far(m, cellOf(target!)) < 7.5) : []
        for (const m of [...there, ...g.fight(men.filter((o) => !there.includes(o)), mobile, 6)]) {
          if (m.TarCom === target.As_Target()) continue
          if (inReach(target)) hands.click([m], target)
          else if (place >= 0 && apart(cellOf(m), place) > 2 && !goes(m)) hands.click([m], place)
          else if (is(m, 'FTNK') && !goes(m)) {
            // Nobody has seen it yet. He goes and looks for himself
            const eye = beside(ways(m), cellOf(target), 3)
            if (eye >= 0) hands.click([m], eye)
          }
        }
      } else {
        const [post, wide] = !out ? [camp, 2] : !met ? [meet, 3] : place >= 0 ? [place, men.length > 9 ? 3 : 2] : [camp, 2]
        for (const m of out ? g.fight(men, mobile, 6) : men) if (apart(cellOf(m), post) > wide && !goes(m)) go(m, at(X(post) - 1 + g.dice.below(3), Y(post) - 1 + g.dice.below(3)))
      }

      // They take a while to come, so they are made when only the small towers are left. At the end the soldiers at home take what GDI built again in the middle
      wanted.engineers = base === 'SW' ? (towers.some((o) => is(o, 'ATWR') && inside(o, GATE)) ? 0 : 3) : base === 'MID' ? (out && !early ? 2 : 0) : broken() ? 0 : 1
      const last = nobody ? foes.find((o) => tower(o) && inside(o, BASES.MID)) : undefined
      if (last !== undefined) for (const m of people('E1').filter((o) => X(cellOf(o)) < 25)) {
        g.led.add(m)
        if (inReach(last) ? m.TarCom !== last.As_Target() : !goes(m)) hands.click([m], inReach(last) ? last : at(18, 27))
      }
    }
  }

  /** Engineers take what is worth more than they are, as soon as nobody shoots there. */
  function* capture(): Script {
    const sent = new Map<Foot, readonly [Mine, number]>()
    for (; ; yield) {
      if (!begun || td.Frame % 15 !== 0) continue
      const armed = gdi().filter((o) => o.Is_Weapon_Equipped())
      const goods = gdi().filter((o) => good(o) && inside(o, BASES[base]) && inReach(o)
        && ![...sent].some(([m, [to]]) => alive(m) && to === o) && !armed.some((a) => far(a, cellOf(o)) < (is(a, 'ATWR') ? 6.5 : is(a, 'GTWR') ? 4 : 5))).sort((a, b) => worth(b) - worth(a))
      const open = base !== 'SW' || !gdi().some((o) => tower(o) && inside(o, GATE))
      const wait = base === 'NE' ? at(41, 26) : base === 'MID' ? at(11, 29) : base === 'SW' && !gdi().some((o) => is(o, 'ATWR') && inside(o, GATE)) ? MEET.SW : at(5, 29)
      for (const m of people('E6')) {
        g.led.add(m)
        const [mine, when] = sent.get(m) ?? []
        if (mine !== undefined && alive(mine) && !g.mine(mine) && td.Frame - when! < 1500) {
          if (!goes(m)) hands.click([m], mine)
        } else if (open && goods.length > 0) sent.set(m, [goods.shift()!, td.Frame])
        else if (apart(cellOf(m), wait) > 2 && !goes(m)) go(m, wait)
      }
      if (td.Frame % 60 === 0) for (const b of g.buildings) if (b.IsCaptured && is(b, 'FACT', 'WEAP')) hands.give('SELL', b.As_Target())
    }
  }

  const tasks = [works(), crate(), guard(), landing(), train(), harvest(), army(), capture()]
  for (; ; yield) for (const task of tasks) task.next()
}

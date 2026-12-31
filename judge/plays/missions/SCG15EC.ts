import * as td from '../../../src/engine/all.ts'
import { BESIDE, inReach } from '../../mouse.ts'
import { factoryOf } from '../../possible.ts'
import type { Foot, General } from '../general.ts'
import type { Mine } from '../hands.ts'
import type { Script } from '../missions.ts'
import { danger, ways, weaponsOf, type Ways } from '../paths.ts'
import { alive, apart, cellOf, HARMLESS, isAircraft, isBuilding, isInfantry, nameOf, onMap } from '../player.ts'

const { Map: map } = td
const X = (o: td.ObjectClass): number => td.Cell_X(cellOf(o))
const Y = (o: td.ObjectClass): number => td.Cell_Y(cellOf(o))

type Site = readonly [type: number, x: number, y: number]
type Unit = readonly [name: 'HARV' | 'MTNK' | 'E6' | 'APC', count: number]

/** What is made at home, in this order, and again when it is lost. */
const HOME: readonly (Site | Unit)[] = [
  [td.STRUCT_POWER, 51, 5], [td.STRUCT_REFINERY, 48, 8], [td.STRUCT_REFINERY, 54, 7], [td.STRUCT_REFINERY, 57, 5], [td.STRUCT_WEAP, 54, 2], ['MTNK', 4], ['HARV', 3], ['MTNK', 7],
  [td.STRUCT_REPAIR, 57, 1], ['MTNK', 18], [td.STRUCT_BARRACKS, 52, 1], ['E6', 4], ['APC', 1],
  // Nothing of Nod's gets through a wall of sandbags, nor tries to
  ...[[47, 8], [47, 7], [47, 9], [47, 10], [47, 11], [47, 12], [46, 12], [45, 13], [44, 14], [45, 14]].map(([x, y]): Site => [td.STRUCT_SANDBAG_WALL, x!, y!]),
  [td.STRUCT_ADVANCED_POWER, 59, 9], ['MTNK', 60],
]
/** What is made first when the north west base has fallen. The workshop stands where Nod had his airstrip: so he cannot build it again, nor what stands behind it in his list. */
const OUTPOST: readonly (Site | Unit)[] = [[td.STRUCT_BARRACKS, 9, 11], ['E6', 1], [td.STRUCT_REPAIR, 10, 13]]
/** The sandbags in the wall that make way for the army. */
const GATE = [[47, 8], [47, 9], [47, 10]].map(([x, y]) => td.XY_Cell(x!, y!))
/** Before the gate, and behind it. */
const PORCH = td.XY_Cell(45, 9)
const DOOR = td.XY_Cell(50, 11)
/** Where the tanks wait at home, out of the sight of Nod's patrol. */
const RALLY = td.XY_Cell(58, 13)
/** Where a helicopter brings Nod's engineers at the beginning. */
const LANDING = td.XY_Cell(45, 17)

/** Nod's guns and the SAM this side of the river, where the tanks gather for each, and how many. */
const GUNS = [[48, 21, 51, 15, 4], [55, 21, 53, 15, 4], [56, 32, 57, 24, 7], [52, 33, 53, 26, 6], [54, 32, 53, 27, 4]] as const

/** A place on the way of an army. Some first go there alone, all run there without a fight, or they wait there for others and for the workshop. */
type Place = readonly [x: number, y: number, how?: 'some' | 'run' | 'wait']
/** The first army goes to the power plants in the west end of the north west base, out of the reach of its obelisk. */
const WEST: readonly Place[] = [
  [43, 9], [34, 14, 'some'], [38, 19, 'run'], [31, 20], [24, 21], [16, 22], [9, 23], [6, 19], [7, 14], [9, 11], [13, 12], [18, 13], [20, 11], [20, 16], [14, 25], [8, 31], [8, 37], [10, 41], [9, 44], [8, 37], [12, 28],
]
/** The next ones take what is left there, become strong, and go for the power plant behind the cliff at 26,39, for the south, the east and the temple. */
const SOUTH: readonly Place[] = [
  [43, 9], [34, 14, 'some'], [38, 19, 'run'], [30, 21], [20, 16], [20, 12], [17, 6], [17, 12, 'wait'], [7, 13], [20, 16], [30, 21], [38, 24], [36, 33], [32, 39], [36, 45], [36, 50], [32, 54], [28, 54], [22, 54],
  [18, 55], [30, 54], [38, 58], [28, 61], [38, 60], [40, 43], [46, 43], [52, 45], [55, 46], [50, 53], [56, 54], [50, 53], [40, 43], [30, 44], [24, 44], [27, 36], [20, 30], [8, 31], [8, 37], [10, 41], [9, 44],
]
/** Where the first army shoots its way through the wall of that base, and the bricks. */
const [BREACH_X, BREACH_Y] = [6, 19]
const BRICKS = [6, 7, 5].map((x) => td.XY_Cell(x, 17))

/** What the first engineers take: a refinery beside a field that nobody has touched, and the silos with Nod's Tiberium. */
const LOOT = [[12, 10], [9, 9], [5, 9], [3, 8]] as const
/** What the next ones take, in this order. Some only while the obelisks are dark, the power plants only when they are not. */
const PRIZES: readonly (readonly [x: number, y: number, when?: 'dark' | 'lit'])[] = [
  [20, 10, 'dark'], [22, 46, 'dark'], [24, 46, 'dark'], [26, 46, 'dark'], [11, 14], [22, 9, 'dark'], [5, 14, 'lit'], [3, 14, 'lit'], [5, 11, 'lit'],
]
/** Tiberium north of that base, its west end first. */
const FIELD = [[6, 5], [4, 5], [5, 3], [7, 6], [3, 2], [7, 2], [8, 4], [2, 5], [3, 6], [6, 1]].map(([x, y]) => td.XY_Cell(x!, y!))

/** What those who play their parts here tell each other. */
interface War {
  /** Whether the gate in the wall is open. */
  open: boolean
  /** Whether nobody shoots in the north west any more, so that the harvesters can go there. */
  safe: boolean
  /** Whether somebody waits for the workshop. */
  sick: boolean
  /** The last place that the army has reached. */
  place: number
  /** Whether the engineers are on their way, and whether they have been there. */
  raid: boolean
  taken: boolean
  /** How many more of them are wanted. */
  engineers: number
  /** Whether the army leaves for the south, and the old base does not matter any more. */
  storm: boolean
}

/**
 * Everything of Nod's has to go: three bases, eight obelisks, and more money than he can spend. The base in the north east lies behind a river and a wall of sandbags, and nobody gets in.
 * A first army of tanks empties the north west base and dies there. Engineers rob its silos and take its refinery, whose field pays for the second army. That one first shoots two power
 * plants, for Nod has just enough power: without them all his obelisks are dead.
 *
 * judge/orders/SCG15EC-won.txt is what it does as player 1 on difficulty 1, with the general as he was in 1fd5408. The first army meets as many of Nod's as it can just beat, and each change
 * of the general or the player gives another war: with the general of 3d09c7d none of the players 1 to 5 wins. Three lose, and two are undecided after 150000 ticks.
 */
export default function* (g: General): Script {
  g.plan.build = g.plan.train = g.plan.attack = false
  g.plan.ore = (cell) => td.Cell_X(cell) >= 44 && td.Cell_Y(cell) < 38
  const war: War = { open: false, safe: false, sick: false, place: -1, raid: false, taken: false, engineers: 0, storm: false }
  yield* g.together(settle(g, td.XY_Cell(52, 9)), make(g, war), outpost(g), fight(g, war), raid(g, war))
}

function* settle(g: General, cell: number): Script {
  const mcv = yield* g.meet(/^MCV$/)
  g.hands.click([mcv], cell)
  yield* g.wait(5)
  for (; alive(mcv); yield) if (!td.Target_Legal(mcv.NavCom) && !mcv.IsDriving && td.Frame % 15 === 0) g.hands.click([mcv], cellOf(mcv) === cell ? mcv : cell)
}

function* unload(g: General, car: Foot): Script {
  for (; alive(car) && car.Cargo.How_Many() > 0; yield) if (td.Frame % 30 === 0 && car.Mission !== td.MISSION_UNLOAD) g.hands.click([car], car)
}

const isSite = (one: Site | Unit): one is Site => one.length === 3
const isWall = (cell: number): boolean => map.Cell(cell).Overlay !== td.OVERLAY_NONE && td.OverlayTypeClass.As_Reference(map.Cell(cell).Overlay).IsWall

/** Spends the money on the first things of the list that are missing. */
function* make(g: General, war: War): Script {
  const { hands } = g
  const stands = ([type, x, y]: Site) => (type === td.STRUCT_SANDBAG_WALL ? isWall(td.XY_Cell(x, y)) : g.buildings.some((b) => b.Class.Type === type && td.Coord_Cell(b.Coord) === td.XY_Cell(x, y)))
  const inGate = ([, x, y]: Site) => war.open && GATE.includes(td.XY_Cell(x, y))
  // Also the harvester that is in the refinery
  const have = (name: string) => [...td.Units.ActivePointers, ...td.Infantry.ActivePointers].filter((o) => g.mine(o) && o.Strength > 0 && nameOf(o) === name).length
  const wanted = ([name, count]: Unit) => (!war.raid ? count : name === 'E6' ? war.engineers : name === 'APC' ? 0 : count)
  const rttiOf = (one: Site | Unit) => (isSite(one) ? td.RTTI_BUILDINGTYPE : one[0] === 'E6' ? td.RTTI_INFANTRYTYPE : td.RTTI_UNITTYPE)
  const place = (building: td.BuildingClass) => {
    // It may have been begun for another place, when something was lost since
    const site = [...OUTPOST, ...HOME].find((one): one is Site => isSite(one) && one[0] === building.Class.Type && !stands(one) && building.Passes_Proximity_Check(td.XY_Cell(one[1], one[2])) && !inGate(one))
    if (site !== undefined) hands.give('PLACE', td.RTTI_BUILDING, td.XY_Cell(site[1], site[2]))
    else if (td.Frame % 500 === 0) hands.give('ABANDON', td.RTTI_BUILDINGTYPE)
  }
  for (;; yield) {
    // The radar of the outpost is only good for its price
    if (td.Frame === 3000) for (const b of g.buildings) if (nameOf(b) === 'HQ') hands.give('SELL', b.As_Target())
    if (td.Frame % 5 !== 0) continue
    let money = g.house.Available_Money()
    const busy = new Set<number>()
    for (const one of [...(war.taken ? OUTPOST : []), ...HOME]) {
      if (isSite(one) ? inGate(one) || stands(one) || g.count(td.STRUCT_CONST) === 0 : have(one[0]) >= wanted(one)) continue
      const rtti = rttiOf(one)
      // Engineers bring more than they cost
      if (one[0] === 'MTNK' && war.engineers > 0 && money < 1500) continue
      // The workshop needs some of it
      if (!isSite(one) && one[1] > 10 && factoryOf(rtti) === null && war.sick && money < 500) continue
      if (busy.has(rtti)) continue
      busy.add(rtti)
      const factory = factoryOf(rtti)
      if (factory === null) {
        const type = isSite(one) ? one[0] : g.offers(rtti).find((id) => (one[0] === 'E6' ? td.InfantryTypeClass : td.UnitTypeClass).As_Reference(id).IniName === one[0])
        if (type !== undefined) hands.give('PRODUCE', rtti, type)
      } else if (factory.Has_Completed()) {
        if (isSite(one)) place(factory.Get_Object() as td.BuildingClass)
        else if (td.Frame % 60 === 0) hands.give('PLACE', rtti, -1)
      }
      money -= factoryOf(rtti)?.Balance ?? 0
      if (money < 0 || busy.size === 3) break
    }
  }
}

/**
 * The outpost beside the base. Whoever sees its power plant calls a helicopter with engineers, who take the first building they reach. So the soldiers wait where it lands before the
 * carrier goes there. Then two engineers take the outpost's radar and its power plant.
 */
function* outpost(g: General): Script {
  const north = (o: Mine) => Y(o) < 8
  const soldiers = () => g.foes.filter((foe) => isInfantry(foe) && X(foe) >= 44 && Y(foe) <= 20)
  const tank = yield* g.meet(/^MTNK$/)
  yield* g.walk([tank], LANDING - 2 * td.MAP_CELL_W, { near: 0, shoot: false })
  const apc = yield* g.meet(/^APC$/)
  yield* g.walk([apc], td.XY_Cell(53, 11), { near: 0, shoot: false })
  yield* unload(g, apc)
  const troop = [tank, apc, ...g.take(/^E[12]$/)]
  let landed = false
  // The engineers first
  const first = (foes: readonly Mine[]) => (foes.some((foe) => nameOf(foe) === 'E6') ? foes.filter((foe) => nameOf(foe) === 'E6') : foes)
  const kill = function* (whom: () => readonly Mine[], until: () => boolean): Script {
    for (; !until(); yield) if (td.Frame % 5 === 0) crush(g, troop.filter((o) => alive(o) && g.mine(o) && (o !== tank || landed)), first(whom()))
  }
  yield* kill(() => soldiers().filter(north), () => !soldiers().some(north))
  yield* g.walk([apc], td.XY_Cell(51, 4), { near: 0, shoot: false })
  yield* g.together(...troop.slice(1).map((man) => g.walk([man], LANDING - 2 * td.MAP_CELL_W, { near: 1, shoot: false, until: () => soldiers().length > 0 })))
  yield* kill(soldiers, () => soldiers().length > 0)
  landed = true
  yield* kill(soldiers, () => soldiers().length === 0)
  g.led.delete(tank)
  // Out of the reach of Nod's gun
  for (const man of troop) if (alive(man)) g.hands.click([man], RALLY)
  yield* g.together(...[/^HQ$/, /^NUKE$/].map(function* (name): Script {
    const engineer = yield* g.meet(/^E6$/)
    const prize = g.everybody.find((o) => name.test(nameOf(o)) && !g.mine(o) && Y(o) < 4)
    if (prize !== undefined) yield* g.press([engineer], prize, () => g.mine(prize))
  }))
}

/** Tanks drive over soldiers, and the others shoot at them. */
function crush(g: General, who: readonly Foot[], foes: readonly Mine[]): void {
  const tanks = who.filter((man) => nameOf(man) === 'MTNK')
  g.fight(who.filter((man) => !tanks.includes(man)), foes, 40)
  for (const tank of tanks) {
    const near = foes.filter(alive).sort((a, b) => tank.Distance_Abstract(a) - tank.Distance_Abstract(b))[0]
    if (near !== undefined && tank.NavCom !== near.As_Target()) g.hands.click([tank], near, { alt: true })
  }
}

/** The tanks: they silence the guns this side of the river, meet at the wall whatever comes, and go out together, from one of Nod's places to the next, until none of them is left. */
function* fight(g: General, war: War): Script {
  const tanks = new Set<Foot>()
  /** Those who go to the workshop, and those who are outside with the army. */
  const [sick, front] = [new Set<Foot>(), new Set<Foot>()]
  /** Whether an army has been out, when the last one ended, and whether this one waits beside the workshop in the west. */
  let [struck, ended, resting] = [false, 0, false]
  const health = (tank: Foot) => tank.Strength / tank.Class_Of().MaxStrength
  const strength = (some: Iterable<Foot>) => [...some].reduce((sum, tank) => sum + tank.Strength, 0)
  const go = (tank: Foot, cell: number, far: number) => {
    if (apart(cellOf(tank), cell) > far && (stuck(tank) || !(td.Target_Legal(tank.NavCom) && apart(td.As_Cell(tank.NavCom), cell) <= far))) g.hands.click([tank], onMap(td.Cell_X(cell) + g.dice.below(3) - 1, td.Cell_Y(cell) + g.dice.below(3) - 1))
  }
  const outside = (tank: Foot) => (X(tank) < 48 && Y(tank) < 14) || X(tank) < 43
  const enemies = () => g.foes.filter((foe) => !isAircraft(foe))
  /** Who stands before the wall, or has come in. */
  const besiegers = () => enemies().filter((foe) => !isBuilding(foe) && ((X(foe) >= 36 && Y(foe) <= 14) || (X(foe) >= 44 && Y(foe) <= 36)))
  const homeward = (some: readonly Foot[]) => move(g, some.filter((tank) => outside(tank) && !tank.In_Radio_Contact()), war.open ? DOOR : PORCH)

  const shops = () => g.buildings.filter((b) => b.Class.Type === td.STRUCT_REPAIR)
  const atWestShop = (tank: Foot) => shops().some((b) => X(b) < 20 && apart(cellOf(b), cellOf(tank)) < 16)
  /** Who is there and well. The others go to the workshop: at home all with a scratch, in the west while the army waits there, and on the way nobody, for he would stand in the way of the others. */
  const muster = (): Foot[] => {
    for (const tank of g.take(td.Frame > 3500 ? /^(MTNK|E1)$/ : /^MTNK$/)) tanks.add(tank)
    const near = (tank: Foot) => shops().reduce((best, b) => (apart(cellOf(b), cellOf(tank)) < apart(cellOf(best), cellOf(tank)) ? b : best))
    const money = g.house.Available_Money()
    // Without money nobody is repaired
    const calm = besiegers().length <= 4 && money >= 60
    for (const tank of tanks) {
      const least = !front.has(tank) ? (calm ? 0.8 : 0.33) : resting && money > 100 && atWestShop(tank) ? 0.85 : 0
      if (!alive(tank) || !g.mine(tank)) for (const set of [tanks, sick, front]) set.delete(tank)
      else if (shops().length === 0 || isInfantry(tank) || health(tank) > (calm ? 0.95 : 0.4)) sick.delete(tank)
      else if (health(tank) < least) sick.add(tank)
    }
    for (const tank of sick) front.delete(tank)
    war.sick = sick.size > 0
    homeward([...sick].filter((tank) => !atWestShop(tank)))
    let place = 0
    for (const tank of sick) if ((!outside(tank) || atWestShop(tank)) && !tank.In_Radio_Contact() && td.Frame % 60 === 0) {
      if (atWestShop(tank) || place++ < 2) g.hands.click([tank], near(tank))
      else go(tank, RALLY, 4)
    }
    return [...tanks].filter((tank) => !sick.has(tank))
  }

  /** Those at home. They shoot over the wall, and come out when there are enough of them for what stands before it. */
  const guard = (home: readonly Foot[]): void => {
    const all = besiegers()
    // While they are few they do not wake those who only stand there
    const ready = struck || home.length >= 24
    const out = ready && all.length > 0 && home.length >= Math.max(8, all.length)
    const passes = g.men.some((o) => o.What_Am_I() === td.RTTI_UNIT && Math.abs(X(o) - td.Cell_X(PORCH)) <= 3 && Math.abs(Y(o) - td.Cell_Y(PORCH)) <= 5)
    war.open = out || war.safe || passes || [...front].some((tank) => !outside(tank))
    if (war.open) for (const cell of GATE) if (isWall(cell)) g.hands.give('SELL', td.As_Target_Cell(cell))
    const near = out ? all : all.filter((foe) => X(foe) >= (ready ? 44 : 46))
    const free = home.length >= 6 || near.some((foe) => X(foe) >= 48) ? g.fight(home, near, 20) : home
    homeward(free)
    for (const tank of free) if (!outside(tank)) go(tank, RALLY, 4)
  }

  /** Where each one of the army stands or goes. */
  const slots = new Map<Foot, number>()
  /** Where each one was sent last, and when. */
  const told = new Map<Foot, readonly [cell: number, tick: number]>()
  let center = -1
  /** Everybody gets a place of his own around a cell, the foremost the farthest one, so that nobody has to pass anybody. */
  const form = (some: readonly Foot[], cell: number, fit: (at: number) => boolean = () => true): void => {
    if (some.length === 0) return
    if (center !== cell) slots.clear()
    center = cell
    const { cost } = ways(some[0]!, null, 0, cell)
    for (const tank of slots.keys()) if (!some.includes(tank)) slots.delete(tank)
    const fresh = some.filter((tank) => !slots.has(tank)).sort((a, b) => cost[cellOf(a)]! - cost[cellOf(b)]!)
    if (fresh.length > 0) {
      const from = ways(middleOf(some)).cost
      const taken = new Set(slots.values())
      const places = Array.from(cost, (price, at) => ({ price, at })).filter(({ price, at }) => price < 9 && !taken.has(at) && !narrow(at) && fit(at)).sort((a, b) => a.price - b.price).slice(0, fresh.length)
      places.sort((a, b) => from[b.at]! - from[a.at]!)
      for (const [n, tank] of fresh.entries()) slots.set(tank, places[n]?.at ?? cell)
    }
    for (const tank of some) {
      // Whoever has not passed the corridor at 36,11 yet only thinks of that: when it is full, the game finds him a way through Nod's base
      const before = X(tank) > 27 && (Y(tank) < 11 || X(tank) > 41) && cost[cellOf(tank)]! > 14
      const at = !before ? slots.get(tank)! : td.Cell_X(cell) > 41 ? cell : td.XY_Cell(36 + (tank.As_Target() % 5), 16 + (tank.As_Target() % 4))
      if (cellOf(tank) === at || (!stuck(tank) && tank.NavCom === td.As_Target_Cell(at))) continue
      // The game lets him stop beside a place that somebody else has not left yet
      const [last, tick] = told.get(tank) ?? [-1, 0]
      if (war.taken && last === at && td.Frame - tick < 90) continue
      told.set(tank, [at, td.Frame])
      g.hands.click([tank], at)
    }
  }

  // Nod's guns this side of the river. The tanks gather out of its reach and then go for one all at once
  for (const [x, y, stageX, stageY, least] of GUNS) {
    for (let ready = false; ; yield) {
      if (td.Frame % 15 !== 0) continue
      const army = muster()
      const gun = g.foes.find((foe) => isBuilding(foe) && cellOf(foe) === td.XY_Cell(x, y))
      if (gun === undefined) break
      if (army.length === 0) continue
      const stage = td.XY_Cell(stageX, stageY)
      ready = army.length >= (ready ? 2 : least) && (ready || army.filter((tank) => apart(cellOf(tank), stage) <= 3).length >= least)
      const reaches = (tank: Foot) => ready && tank.In_Range_Object_Int(gun, 0)
      for (const tank of army) if (reaches(tank) && tank.TarCom !== gun.As_Target()) g.hands.click([tank], gun)
      if (army.length < least && !ready) guard(army)
      else move(g, army.filter((tank) => !reaches(tank)), ready ? spot(ways(army[0]!), gun) : stage, ready ? 0 : 2)
    }
  }

  const spared = (foe: Mine): boolean => {
    const name = nameOf(foe)
    // Each obelisk that falls saves Nod power for the others. While they are all dark, or a power plant can still be shot, nobody touches them
    if (name === 'OBLI' && war.taken && Y(foe) > 30) {
      const { Power, Drain } = foe.House
      return (Power < Drain && Power >= Drain - 160) || Y(middleOf([...front])) < 45
    }
    if (X(foe) >= 16 || Y(foe) >= 16) return false
    // The silos are for the engineers. And when the refinery and all three power plants with it are lost, the temple fires its missile
    return (name === 'SILO' && !war.taken) || ((name === 'PROC' || cellOf(foe) === td.XY_Cell(3, 11)) && g.find(/^TMPL$/) !== undefined && !war.storm)
  }
  /**
   * Everybody shoots at what is in his range, first at what does the most harm for the shots that it takes, and no more of them at one than it needs. The game's own way to a target may
   * lead around the whole map, so nobody is sent against somebody out of range. Says who has nothing to shoot at, the nearest enemy that they can go for, and the cell from which they reach him.
   */
  const battle = (army: readonly Foot[], goal: number): { free: Foot[]; next: Mine | undefined; far: number } => {
    const middle = middleOf(army)
    // The first army keeps away from the obelisks. The next ones are strong enough
    const lasers = war.taken ? new Float32Array(td.MAP_CELL_TOTAL) : obelisks(g, middle)
    const found = ways(middle, lasers, 0.05)
    const near = enemies().filter((foe) => foe.Cloak !== td.CLOAKED && !HARMLESS.test(nameOf(foe)) && !spared(foe) && apart(cellOf(foe), cellOf(middle)) <= 14)
    const spots = new Map(near.map((foe) => [foe, spot(found, foe)]))
    const price = new Map(near.map((foe) => [foe, lasers[spots.get(foe)!]! > 0 ? Infinity : (found.cost[spots.get(foe)!] ?? Infinity)]))
    const cheaper = (a: Mine, b: Mine) => price.get(a)! - price.get(b)!
    // Without these Nod's obelisks are dead
    const plant = (foe: Mine) => /^(NUK2|NUKE)$/.test(nameOf(foe)) && (war.taken || (X(foe) < 9 && Y(foe) < 18))
    const hurt = (foe: Mine) => weaponsOf(foe, middle).hurt
    const matters = near.filter((foe) => hurt(foe) > 0 || plant(foe))
    // A tower that reaches somebody: all of them go for it, for it does not stop before it falls
    const plants = matters.some((foe) => plant(foe) && price.get(foe)! < 18)
    const reaches = (foe: Mine) => army.some((tank) => apart(cellOf(tank), cellOf(foe)) <= weaponsOf(foe, tank).range + 0.5)
    const [tower] = matters.filter((foe) => isBuilding(foe) && !plant(foe) && !(nameOf(foe) === 'OBLI' && plants) && price.get(foe)! < 18 && reaches(foe)).sort((a, b) => hurt(b) - hurt(a) || cheaper(a, b))
    const wanted = near.filter((foe) => price.get(foe)! < 6 && (nameOf(foe) !== 'SAM' || apart(cellOf(foe), goal) < 4))
    const next = tower ?? wanted.sort((a, b) => Number(matters.includes(b)) - Number(matters.includes(a)) || cheaper(a, b))[0]
    const worth = new Map(near.map((foe) => [foe, (0.5 + (plant(foe) ? 300 : hurt(foe) * (foe === tower ? 3 : 1))) / (foe.Strength / weaponsOf(middle, foe).hurt)]))
    const left = new Map(near.map((foe) => [foe, foe.Strength]))
    const free = army.filter((tank) => {
      const seen = near.filter((foe) => (matters.includes(foe) || next === undefined || !matters.includes(next)) && tank.In_Range_Object_Int(foe, 0) && inReach(foe))
      const rush = tower !== undefined && nameOf(tower) === 'OBLI' && !seen.includes(tower)
      if (seen.length === 0 || rush || lasers[cellOf(tank)]! > 0 || narrow(cellOf(tank))) return true
      const value = (foe: Mine) => worth.get(foe)! * (tank.TarCom === foe.As_Target() ? 1.5 : 1) * (left.get(foe)! > 0 ? 1 : 0.1)
      const foe = seen.reduce((best, other) => (value(other) > value(best) ? other : best))
      // What two rounds of his do
      left.set(foe, left.get(foe)! - weaponsOf(tank, foe).hurt)
      if (tank.TarCom !== foe.As_Target() && g.hands.room > 10) g.hands.click([tank], foe)
      return false
    })
    return { free, next, far: next === undefined ? 0 : spots.get(next)! }
  }
  /** At the end, whoever is left and the nearest. */
  const last = (): Place => {
    const { cost } = ways(middleOf([...front]))
    const price = (foe: Mine) => cost[spot({ cost }, foe)] ?? Infinity
    const [foe] = enemies().sort((a, b) => price(a) - price(b))
    return foe === undefined ? [0, 0] : [X(foe), Y(foe)]
  }

  for (;;) {
    for (;; yield) {
      if (td.Frame % 15 !== 0) continue
      const home = muster()
      const again = struck && td.Frame - ended > 1500 && home.length >= (war.taken ? 10 : 8) && (home.every((tank) => health(tank) > 0.75) || td.Frame - ended > 2500)
      if ((home.length >= 24 || again) && besiegers().length < 5 && !home.some(outside)) break
      guard(home)
    }
    // Some stay, for a helicopter may bring engineers
    for (const tank of muster().slice(0, -3)) front.add(tank)
    struck = true
    const way = war.taken ? SOUTH : WEST
    // Where they gather when they have lost each other, or -1
    let camp = -1
    for (let i = 0, calm = 0, since = td.Frame; front.size > 0; yield) {
      if (td.Frame % 15 !== 0) continue
      const [x, y, how] = way[i] ?? last()
      const cell = td.XY_Cell(x, y)
      resting = how === 'wait'
      const all = muster()
      const home = all.filter((tank) => !front.has(tank))
      if (resting) for (const tank of home) if (atWestShop(tank)) front.add(tank)
      if (resting && home.filter((tank) => !atWestShop(tank)).length >= 5) for (const tank of home.slice(2)) front.add(tank)
      guard(home.filter((tank) => !front.has(tank)))
      const out = all.filter((tank) => front.has(tank))
      if (out.length === 0) break
      // Before the corridor the best ones silence the guns behind it, and the others wait
      const best = [...out].sort((a, b) => Number(Y(b) > 11) - Number(Y(a) > 11) || b.Strength - a.Strength).slice(0, 7)
      const army = how === 'some' ? best : out
      for (const tank of out) if (!army.includes(tank)) go(tank, td.XY_Cell(43, 9), 3)
      const { free, next, far } = how === 'run' ? { free: army, next: undefined, far: 0 } : battle(army, cell)
      const middle = cellOf(middleOf(army))
      const group = army.filter((tank) => apart(cellOf(tank), middle) <= 12)
      const together = group.filter((tank) => apart(cellOf(tank), middle) <= 5).length > group.length * (war.taken && camp < 0 ? 0.4 : 0.7) || (next !== undefined && free.length < army.length)
      camp = together ? -1 : war.taken && camp >= 0 && apart(camp, middle) <= 12 ? camp : middle
      const bricks = x === BREACH_X && y === BREACH_Y ? BRICKS.filter(isWall) : []
      if (bricks.length > 0 && next === undefined) for (const tank of free) if (apart(cellOf(tank), bricks[0]!) <= 4 && tank.TarCom !== td.As_Target_Cell(bricks[0]!)) g.hands.click([tank], bricks[0]!, { ctrl: true })
      if (next !== undefined && together) form(free, far, (at) => Math.hypot(td.Cell_X(at) - X(next), td.Cell_Y(at) - Y(next)) <= 4.2)
      else form(free, together || how === 'run' ? cell : camp)
      const there = how !== 'run' || army.filter((tank) => apart(cellOf(tank), cell) <= 5).length > army.length * 0.8
      calm = together && next === undefined && apart(middle, cell) <= 4 && there && !bricks.includes(BRICKS[0]!) ? calm + 1 : 0
      const time = td.Frame - since
      if (resting ? (front.size < 32 || strength(front) < 340 * front.size) && time < 30000 : calm < 2 && time < 1500) continue
      war.place = i
      war.storm ||= resting
      ;[i, calm, since] = [Math.min(i + 1, way.length), 0, td.Frame]
    }
    front.clear()
    ended = td.Frame
  }
}

/** Behind the first army a carrier brings four engineers into the north west base, as often as it takes. */
function* raid(g: General, war: War): Script {
  while (td.Frame < 5000) yield
  while (!(yield* heist(g, war))) {
    war.raid = false
    yield
  }
  war.taken = true
  yield* occupy(g, war)
}

/** Says whether the refinery was taken. */
function* heist(g: General, war: War): Generator<void, boolean, void> {
  const crew: Foot[] = []
  for (; crew.filter(alive).length < LOOT.length; yield) crew.push(...g.take(/^E6$/))
  let apc: Foot | undefined
  while ((apc = g.men.find((o) => nameOf(o) === 'APC') as Foot | undefined) === undefined) yield
  g.led.add(apc)
  for (; alive(apc) && crew.some(alive); yield) if (td.Frame % 60 === 0) for (const man of crew) if (alive(man) && (!td.Target_Legal(man.NavCom) || stuck(man))) g.hands.click([man], apc)
  war.raid = true
  // When the army has been there, and hardly anybody is left who shoots
  const inside = WEST.findIndex(([x, y]) => x === 7 && y === 14)
  const armed = () => g.foes.filter((foe) => !isBuilding(foe) && weaponsOf(foe, apc).hurt > 0 && X(foe) < 27 && Y(foe) < 25).length
  while (alive(apc) && (war.place < inside - 2 || armed() > 4)) yield
  for (const [x, y] of WEST.slice(0, inside + 1)) for (; apart(cellOf(apc), td.XY_Cell(x, y)) > 3; yield) {
    if (!alive(apc)) return false
    if (td.Frame % 10 === 0) move(g, [apc], td.XY_Cell(x, y))
  }
  yield* unload(g, apc)
  // Out of the way of the barracks
  g.hands.click([apc], td.XY_Cell(6, 9))
  const men = g.take(/^E6$/).concat(crew.filter(alive))
  yield* g.together(...LOOT.map(function* ([x, y], i): Script {
    const prize = g.everybody.find((o) => isBuilding(o) && !g.mine(o) && apart(cellOf(o), td.XY_Cell(x, y)) <= 1)
    if (men[i] !== undefined && prize !== undefined) yield* g.press([men[i]], prize, () => g.mine(prize))
  }))
  return g.buildings.some((b) => nameOf(b) === 'PROC' && X(b) < 16)
}

/** More engineers take what makes soldiers and tanks there, again whenever Nod has built it anew, and the silos in the south. The harvesters come to the field. */
function* occupy(g: General, war: War): Script {
  const free = new Set<Foot>()
  const sent = new Map<Foot, Mine>()
  /** What brings money only once. */
  const emptied = new Set<number>()
  let trained = 0
  for (;; yield) {
    if (td.Frame % 15 !== 0) continue
    for (const b of g.buildings) if (/^(SILO|AFLD|HAND|HQ)$/.test(nameOf(b)) && X(b) < 28 && b.Can_Demolish()) g.hands.give('SELL', b.As_Target())
    const barracks = g.buildings.find((b) => nameOf(b) === 'PYLE' && X(b) < 16)
    if (barracks !== undefined && !barracks.IsLeader) g.hands.click([barracks], barracks)
    for (const [man, prize] of sent) {
      if (alive(prize) && g.mine(prize) && /^(SILO|HQ)$/.test(nameOf(prize))) emptied.add(cellOf(prize))
      if (!alive(man) || !alive(prize) || g.mine(prize)) sent.delete(man)
    }
    war.safe = !g.foes.some((foe) => nameOf(foe) !== 'SAM' && weaponsOf(foe, foe).hurt > 0 && X(foe) < 27 && Y(foe) < 18)
    if (war.safe) for (const harvester of g.men.filter((o) => nameOf(o) === 'HARV') as Foot[]) {
      const waits = harvester.Mission === td.MISSION_GUARD && !td.Target_Legal(harvester.NavCom) && td.Frame % 60 === 0
      if (g.led.has(harvester) && !waits) continue
      g.led.add(harvester)
      const ore = FIELD.find((cell) => map.Cell(cell).Land_Type() === td.LAND_TIBERIUM)
      if (ore !== undefined) g.hands.click([harvester], ore)
    }
    const powered = g.foes.some((foe) => nameOf(foe) === 'OBLI' && foe.House.Power_Fraction() >= 0x100)
    const goals = PRIZES.filter(([, , when]) => when === undefined || (when === 'lit') === powered)
      .flatMap(([x, y]) => g.foes.filter((foe) => /^(NUK2|AFLD|HAND|HQ|SILO)$/.test(nameOf(foe)) && apart(cellOf(foe), td.XY_Cell(x, y)) <= 1))
      .filter((foe) => ![...sent.values()].includes(foe) && !emptied.has(cellOf(foe)))
    const wanted = trained < 7 ? goals.length : g.house.Available_Money() > 700 ? goals.filter((foe) => /^(AFLD|HAND)$/.test(nameOf(foe))).length : 0
    war.engineers = barracks === undefined || goals.length === 0 ? 0 : Math.min(4, sent.size + wanted)
    for (const man of g.take(/^E6$/)) {
      free.add(man)
      trained++
    }
    for (const man of free) {
      const prize = goals.shift()
      if (!alive(man)) free.delete(man)
      else if (prize !== undefined) {
        free.delete(man)
        sent.set(man, prize)
      }
    }
    for (const [man, prize] of sent) if (!td.Target_Legal(man.NavCom) || stuck(man)) g.hands.click([man], prize)
  }
}

/**
 * Leads vehicles to a cell, a few steps at a time, the nearest first, around the obelisks. Who has somebody standing before him waits. The game looks for a way of his own for each one,
 * and while others stand in a narrow place it leads around the whole map.
 */
function move(g: General, group: readonly Foot[], cell: number, near = 2): void {
  if (group.length === 0) return
  const { cost } = ways(group[0]!, obelisks(g, group[0]!), 0.05, cell)
  const standing = new Set(td.Units.ActivePointers.filter((o) => alive(o) && !td.Target_Legal(o.NavCom) && !o.IsDriving).map(cellOf))
  for (const tank of [...group].sort((a, b) => cost[cellOf(a)]! - cost[cellOf(b)]!)) {
    let step = cellOf(tank)
    if (apart(step, cell) <= near) continue
    for (let i = 0; i < 8 && cost[step]! > 1; i++) {
      const next = BESIDE.map((offset) => step + offset).filter((at) => !standing.has(at)).reduce((best, at) => (cost[at]! < cost[best]! ? at : best), step)
      if (next === step) break
      step = next
    }
    // Who is on his way there goes on
    const going = tank.Mission === td.MISSION_MOVE && td.Is_Target_Cell(tank.NavCom) && cost[td.As_Cell(tank.NavCom)]! < cost[cellOf(tank)]! - 2 && !stuck(tank)
    if (step === cellOf(tank) || going) continue
    g.hands.click([tank], step)
    // The next one shall not take the same place
    standing.add(step)
  }
}

/** What the obelisks reach, as long as Nod has enough power for them. */
function obelisks(g: General, tank: Foot): Float32Array {
  const all = g.foes.filter((foe) => nameOf(foe) === 'OBLI')
  return danger(all.length > 0 && all[0]!.House.Power_Fraction() >= 0x100 ? all : [], tank)
}

const stood = new Map<Foot, readonly [place: number, since: number]>()
/** Whether somebody has a goal and has not moved for a while: others are in his way, and he needs a new order. */
function stuck(man: Foot): boolean {
  const [place, since] = stood.get(man) ?? [-1, 0]
  if (place !== man.Coord || !td.Target_Legal(man.NavCom)) stood.set(man, [man.Coord, td.Frame])
  else if (td.Frame - since > 45) {
    stood.delete(man)
    return true
  }
  return false
}

/** Who stops here is in the way of all behind him. */
function narrow(cell: number): boolean {
  return BESIDE.filter((offset) => map.In_Radar(cell + offset) && td.Ground[map.Cell(cell + offset).Land_Type()]!.Cost[td.SPEED_TRACK]! > 0).length <= 5
}

/** The nearest cell from which a tank reaches somebody, or -1. */
function spot({ cost }: Pick<Ways, 'cost'>, foe: Mine): number {
  const at = cellOf(foe)
  let best = -1
  for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) {
    const cell = at + td.MAP_CELL_W * y + x
    if (Math.hypot(x, y) <= 4.2 && !narrow(cell) && cost[cell]! < (best < 0 ? Infinity : cost[best]!)) best = cell
  }
  return best
}

/** The one with the most others around him. */
function middleOf(army: readonly Foot[]): Foot {
  const around = (one: Foot) => army.filter((other) => apart(cellOf(one), cellOf(other)) <= 5).length
  return army.reduce((best, one) => (around(one) > around(best) ? one : best))
}

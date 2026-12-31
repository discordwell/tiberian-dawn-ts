import * as td from '../../../src/engine/all.ts'
import { factoryOf } from '../../possible.ts'
import type { Foot, General } from '../general.ts'
import type { Mine } from '../hands.ts'
import type { Script } from '../missions.ts'
import { beside, danger, ways, weaponsOf } from '../paths.ts'
import { alive, apart, cellOf, isAircraft, isBuilding, isInfantry, nameOf } from '../player.ts'

const at = td.XY_Cell
const inside = (x0: number, y0: number, x1: number, y1: number) => (foe: Mine): boolean => {
  const [x, y] = [td.Cell_X(cellOf(foe)), td.Cell_Y(cellOf(foe))]
  return x >= x0 && y >= y0 && x <= x1 && y <= y1
}
/** Those who still live. The heap gives the place of a dead man to somebody new, who may be an enemy. */
const living = (g: General, men: Iterable<Foot>): Foot[] => [...men].filter((man) => alive(man) && g.mine(man) && td.Map.In_Radar(cellOf(man)))
const guards = (g: General): Mine[] => g.foes.filter((foe) => !isBuilding(foe) && !isAircraft(foe) && foe.Is_Weapon_Equipped())
const until = function* (done: () => boolean): Script { while (!done()) yield }

const told = new WeakMap<Foot, readonly [td.ObjectClass | number, number]>()
/** A click, but not the same one again and again. */
function tell(g: General, man: Foot, on: td.ObjectClass | number): void {
  const [last, when] = told.get(man) ?? [-1, 0]
  if (last === on && td.Frame - when < 90 && td.Frame > when) return
  told.set(man, [on, td.Frame])
  g.hands.click([man], on)
}

/** Everybody shoots at what he reaches from where he is, or in a few steps: at whom he takes out of the fight the soonest. Says who has nobody to shoot at. */
function shoot(g: General, men: readonly Foot[], foes: readonly Mine[], steps = 0): Foot[] {
  const free: Foot[] = []
  /** What a foe costs us in 100 ticks. */
  const threat = new Map(foes.map((foe) => [foe, men.reduce((most, man) => Math.max(most, weaponsOf(foe, man).hurt / man.Strength * man.Techno_Type_Class().Cost), 1)]))
  const taken = new Set<Mine>()
  for (const man of men) {
    let [best, worth, over] = [null as Mine | null, 0, false]
    // Soldiers of the computer do not run away from a tank before mission 9
    const { cost } = nameOf(man) === 'LTNK' && foes.some((foe) => isInfantry(foe) && apart(cellOf(man), cellOf(foe)) < 9) ? ways(man) : { cost: null }
    for (const foe of foes) {
      if (!alive(foe) || foe.Cloak === td.CLOAKED) continue
      const { hurt, range } = weaponsOf(man, foe)
      const far = man.Distance_Abstract(foe) / 256 - range
      if (hurt < 1 || (far > steps && !man.In_Range_Object_Int(foe, 0))) continue
      const way = cost !== null && isInfantry(foe) && !taken.has(foe) ? cost[cellOf(foe)]! : Infinity
      const crush = way < 1.5 * (steps + range) && way * 0.15 + 0.1 < foe.Strength / hurt
      const price = threat.get(foe)! / (crush ? way * 0.15 + 0.1 : foe.Strength / hurt + Math.max(0, far) * 0.2 + 0.3) * (foe.As_Target() === man.TarCom ? 1.5 : 1)
      if (price > worth) [best, worth, over] = [foe, price, crush]
    }
    if (best === null) free.push(man)
    else if (over) {
      taken.add(best)
      if (!td.Target_Legal(man.NavCom) || td.As_Cell(man.NavCom) !== cellOf(best)) g.hands.click([man], best, { alt: true })
    } else if (man.TarCom !== best.As_Target()) tell(g, man, best)
  }
  return free
}

/** Leads those of a group who have nothing else to do a few cells further towards a place, so that they stay together. True when they are there. */
function follow(g: General, men: readonly Foot[], free: readonly Foot[], cell: number, near = 2, fear = 0.05): boolean {
  const around = (man: Foot) => men.filter((other) => apart(cellOf(man), cellOf(other)) < 4).length
  const middle = men.reduce((best, man) => (around(man) > around(best) ? man : best))
  if (apart(cellOf(middle), cell) <= near && free.length === men.length) return true
  const found = ways(middle, danger(g.foes, middle), fear)
  const goal = found.cost[cell]! < Infinity ? cell : beside(found, cell, 3)
  const way = found.to(goal)
  const next = way[Math.min(way.length - 1, around(middle) >= men.length * 0.7 ? 6 : 3)] ?? goal
  for (const man of free) if (apart(cellOf(man), next) > 1 && (!td.Target_Legal(man.NavCom) || td.Frame % 40 === 0)) tell(g, man, next)
  return false
}

/** Leads a group to a cell, close together. */
function* march(g: General, group: readonly Foot[], cell: number, { near = 2, fear = 0.05, steps = 0 } = {}): Script {
  for (; ; yield) {
    if (td.Frame % 10 !== 0) continue
    const men = living(g, group)
    if (men.length === 0 || follow(g, men, shoot(g, men, guards(g), steps), cell, near, fear)) return
  }
}

/** Everybody at his post shoots at those of the enemy whom `whom` names, until none is left. */
function* hold(g: General, posts: ReadonlyMap<Foot, number>, whom: (foe: Mine) => boolean, steps: number): Script {
  for (let quiet = 0; quiet < 3; yield) {
    if (td.Frame % 10 !== 0) continue
    const foes = guards(g).filter(whom)
    const men = living(g, posts.keys())
    if (men.length === 0) return
    quiet = foes.length > 0 || men.some((man) => apart(cellOf(man), posts.get(man)!) > 1) ? 0 : quiet + 1
    for (const man of shoot(g, men, foes, steps)) {
      const post = posts.get(man)!
      if (cellOf(man) !== post && (!td.Target_Legal(man.NavCom) || td.Frame % 100 === 0)) tell(g, man, post)
    }
  }
}

/** The village and the flare at first, and then GDI's base, while two of its tanks are on their way to the old one. */
function* arrive(g: General): Script {
  const all = g.take(/./)
  const those = (names: RegExp) => all.filter((man) => names.test(nameOf(man)))
  const [engineers, tanks] = [those(/^E6$/), those(/^LTNK$/)]
  // The tanks go alone at first. In the narrow way soldiers would hold them up, and grenades hardly hurt them
  const drive = (function* () {
    // North of the village the towers do not reach
    const posts = new Map(tanks.map((man, i) => [man, at(12 + i, 45)]))
    yield* hold(g, posts, inside(3, 40, 30, 50), 9)
    // One cell of the ford lights a flare at the old base, which is unknown until then. The harvester drives off, and that calls two tanks of GDI's
    yield* go(g, living(g, tanks)[0]!, at(11, 42))
    yield* g.together(...tanks.map((man, i) => march(g, [man], at(21 + i, 46), { near: 0 })))
  })()
  const walk = (function* () {
    yield* until(() => living(g, tanks).every((man) => td.Cell_X(cellOf(man)) < 40))
    yield* g.together(march(g, those(/^E1$/), at(25, 45)), march(g, those(/^E3$/), at(27, 46)), march(g, those(/^E6$/), at(29, 46)), march(g, those(/^E4$/), at(33, 46)))
  })()
  yield* g.together(drive, walk)
  // They pass, and the old base has to deal with them. Meanwhile their own is open
  const patrol = () => g.foes.filter((foe) => nameOf(foe) === 'MTNK' && inside(5, 38, 16, 58)(foe)).length
  yield* until(() => patrol() > 0 && g.foes.some((foe) => nameOf(foe) === 'MTNK' && inside(5, 38, 16, 47)(foe)))
  const since = td.Frame
  yield* until(() => patrol() === 0 || td.Frame - since > 3000)
  const towers = [at(13, 50), at(17, 50), at(10, 53)].map((cell) => g.foes.find((o) => nameOf(o) === 'GTWR' && cellOf(o) === cell)!)
  // Who burns stands apart from the others: he takes them with him when he dies
  const [men, burners] = [those(/^E[13]$/), those(/^E4$/)]
  const area = inside(9, 40, 23, 55)
  const strike = g.together(storm(g, tanks, men, towers, area), storm(g, tanks, burners, towers.slice(1, 3), area))
  const take = (function* () {
    yield* g.together(...engineers.map((man) => go(g, man, at(20, 46))))
    yield* until(() => !towers.slice(0, 2).some(alive) && !guards(g).some((foe) => isInfantry(foe) && inside(14, 48, 24, 56)(foe)))
    const [yard, barracks] = ['FACT', 'PYLE'].map((name) => g.foes.find((o) => nameOf(o) === name)!)
    yield* g.together(sell(g, engineers[0]!, yard!), (function* () {
      yield* capture(g, engineers[1]!, barracks!)
      // Who is trained comes out in the middle of their base
      if (g.mine(barracks!)) g.hands.click([barracks!], barracks!)
    })())
  })()
  while (take.next().done !== true) {
    strike.next()
    yield
  }
}

/** Everybody goes from one building to the next, the tanks in front, whom grenades and towers hardly hurt. */
function* storm(g: General, tanks: readonly Foot[], soldiers: readonly Foot[], targets: readonly Mine[], whom: (foe: Mine) => boolean): Script {
  for (const target of targets) {
    for (; alive(target) && !g.mine(target); yield) {
      if (td.Frame % 10 !== 0) continue
      const [front, back] = [living(g, tanks), living(g, soldiers)]
      if (front.length + back.length === 0) return
      const foes = guards(g).filter(whom)
      const attack = (men: readonly Foot[]) => { for (const man of men) if (man.TarCom !== target.As_Target()) tell(g, man, target) }
      attack(shoot(g, front, foes, 0))
      const near = front.length === 0 || front.some((man) => apart(cellOf(man), cellOf(target)) <= 3)
      const free = shoot(g, back, foes, 3)
      if (near) attack(free)
      else for (const man of free) if (apart(cellOf(man), cellOf(front[0]!)) > 6 && !td.Target_Legal(man.NavCom)) tell(g, man, cellOf(front[0]!))
    }
  }
}

/** Drives or walks to a cell, whoever shoots at him. */
function* go(g: General, man: Foot, cell: number): Script {
  for (; living(g, [man]).length > 0 && cellOf(man) !== cell; yield) if (td.Frame % 20 === 0 && (!td.Target_Legal(man.NavCom) || td.As_Cell(man.NavCom) !== cell)) tell(g, man, cell)
}

function* capture(g: General, man: Foot, building: Mine): Script {
  yield* march(g, [man], cellOf(building), { near: 3 })
  while (living(g, [man]).length > 0 && nameOf(man) === 'E6' && !g.mine(building)) {
    if (td.Frame % 20 === 0 && !td.Target_Legal(man.NavCom)) tell(g, man, building)
    yield
  }
}

function* sell(g: General, man: Foot, building: Mine): Script {
  yield* capture(g, man, building)
  while (alive(building) && g.mine(building)) {
    if (td.Frame % 20 === 0) g.hands.give('SELL', building.As_Target())
    yield
  }
}

/** The barracks in the middle of GDI's base make engineers, who take what is worth money, and soldiers, who destroy the rest. The old base is sold for that, and its guard deals with the tanks in the north. */
function* finish(g: General): Script {
  g.plan.train = g.plan.build = false
  const { RTTI_INFANTRYTYPE: kind, INFANTRY_E1, INFANTRY_E3, INFANTRY_E7 } = td
  const [east, wave] = [new Set<Foot>(), new Set<Foot>()]
  for (let made = 0; ; yield) {
    if (td.Frame % 10 !== 0) continue
    const [x, y] = [(o: Mine) => td.Cell_X(cellOf(o)), (o: Mine) => td.Cell_Y(cellOf(o))]
    for (const man of g.take(/^(E[1346]|LTNK)$/)) if (x(man) > 35) east.add(man)
    const all = living(g, g.led as Set<Foot>)
    const engineers = all.filter((man) => nameOf(man) === 'E6' && x(man) < 35)
    const houses = g.foes.filter((o) => isBuilding(o) && g.plan.goal(o))

    // Each engineer goes to a building of his own, and all but the refinery is sold
    const powered = g.house.Power >= 100
    const prizes = [...(powered ? [] : ['NUKE']), 'HQ', 'WEAP', 'FACT', 'PROC'].flatMap((name) => houses.filter((o) => nameOf(o) === name && x(o) > 12).slice(0, 1))
    engineers.forEach((man, i) => {
      const prize = prizes[i] ?? houses.filter((o) => !o.Is_Weapon_Equipped())[i]
      if (prize !== undefined && man.NavCom !== prize.As_Target() && (!td.Target_Legal(man.NavCom) || td.Frame % 60 === 0)) tell(g, man, prize)
    })
    for (const b of g.buildings) if (/^(WEAP|HQ|SILO|HOSP|FACT)$/.test(nameOf(b)) || (x(b) > 35 && nameOf(b) !== 'NUKE')) g.hands.give('SELL', b.As_Target())
    if (factoryOf(kind)?.Has_Completed()) g.hands.give('PLACE', kind, -1)
    else if (factoryOf(kind) === null) {
      const tanks = guards(g).filter((foe) => !isInfantry(foe) && y(foe) > 45).length
      if ((tanks === 0 || (!powered && made > 1)) && engineers.length === 0 && prizes.length > 0) g.hands.give('PRODUCE', kind, INFANTRY_E7)
      else if (g.hands.give('PRODUCE', kind, tanks > 0 || made % 4 === 0 ? INFANTRY_E3 : INFANTRY_E1)) made++
    }

    const men = all.filter((man) => man.Is_Weapon_Equipped())
    const [home, there] = [men.filter((man) => east.has(man)), men.filter((man) => !east.has(man))]
    const north = guards(g).filter((foe) => y(foe) < 40)
    const free = shoot(g, home, north, 3)
    const [lead] = home
    const prey = north.filter((foe) => nameOf(foe) === 'MTNK').sort((a, b) => apart(cellOf(a), cellOf(lead!)) - apart(cellOf(b), cellOf(lead!)))[0]
    if (lead !== undefined && prey !== undefined) follow(g, home, free, cellOf(prey))
    else east.clear()

    // Ten go out together, since towers shoot single men one after the other. The others wait beside the barracks
    for (const man of wave) if (!there.includes(man)) wave.delete(man)
    const reserve = there.filter((man) => !wave.has(man))
    if (reserve.length >= 10 || g.house.Available_Money() < 100 || (wave.size > 0 && wave.size < 4 && reserve.length > 4)) for (const man of reserve) wave.add(man)
    const south = guards(g).filter((foe) => y(foe) > 42)
    for (const man of shoot(g, there.filter((one) => !wave.has(one)), south, 2)) if (apart(cellOf(man), at(20, 55)) > 2 && !td.Target_Legal(man.NavCom)) tell(g, man, at(20, 55))
    const troop = [...wave]
    const [first] = troop
    if (first === undefined) continue
    const others = shoot(g, troop, south, 3)
    const found = ways(first, danger(houses, first), 0.05)
    const price = (o: Mine) => found.cost[beside(found, cellOf(o), 2)] ?? Infinity
    const goals = g.foes.filter((o) => !isAircraft(o) && g.plan.goal(o) && price(o) < Infinity)
    if (goals.length === 0) continue
    const goal = goals.reduce((best, o) => (price(o) < price(best) ? o : best))
    if (price(goal) > 6) follow(g, troop, others, cellOf(goal), 3)
    else for (const man of others) if (man.TarCom !== goal.As_Target()) tell(g, man, goal)
  }
}

/** The old base in the north-east is small and damaged. GDI makes nothing until somebody comes, so the start force takes its construction yard and its barracks before it has made much. */
export default function* (g: General): Script {
  // Also those of GDI's who come out of a house as civilians
  g.plan.goal = (foe) => foe.House.Class.House === td.HOUSE_GOOD
  Object.assign(g.plan, { attack: false, repair: false, soldiers: ['E3'], crowd: 60, order: [td.STRUCT_HAND] })
  yield* arrive(g)
  yield* finish(g)
}

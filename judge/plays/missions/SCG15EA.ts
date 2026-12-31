// Everything of Nod has to go. His army is worth five times what the player gets, but until the first strike it stays at home but for a few teams, so there is time: three refineries at once, a
// dozen soldiers against those teams, and then tanks. When tanks and soldiers together are worth as much as his army, all of them go. His men come to the western base one after the other, and
// there the soldiers and tanks beat them. Then falls whatever makes new men, there and in the main base, and at last the two yards, since from them he puts up again what he loses. A shot at the
// temple brings a rocket, and so does the end of the western base, but by then there is nobody left to profit from it.
// The kept play is that of `-player 1`. It is a close thing: with players 2 to 6 the army beats his too, but he has another one before the main base is finished, and nobody wins within 90000 ticks.

import * as td from '../../../src/engine/all.ts'
import { inReach } from '../../mouse.ts'
import { factoryOf } from '../../possible.ts'
import type { Foot, General, Script } from '../general.ts'
import type { Mine } from '../hands.ts'
import { beside, danger, passable, ways, weaponsOf } from '../paths.ts'
import { alive, apart, cellOf, isBuilding, isInfantry, nameOf, onMap } from '../player.ts'

const at = td.XY_Cell
const { STRUCT_POWER: PLANT, STRUCT_REFINERY: REFINERY, STRUCT_BARRACKS: BARRACKS, STRUCT_WEAP: FACTORY, STRUCT_REPAIR: WORKSHOP } = td

/** What is built, and near which cell. */
type Site = readonly [type: number, x: number, y: number]
const BASE: readonly Site[] = [[PLANT, 22, 5], [REFINERY, 24, 4], [REFINERY, 27, 7], [PLANT, 22, 3], [REFINERY, 24, 9], [BARRACKS, 20, 9], [PLANT, 19, 3], [FACTORY, 17, 10]]
/** What comes when there is money to spare. */
const MORE: readonly Site[] = [[REFINERY, 27, 3], [td.STRUCT_ADVANCED_POWER, 17, 3], [WORKSHOP, 14, 10]]

const isTank = (o: Mine): boolean => /TNK$/.test(nameOf(o))
const armed = (o: Mine): boolean => o.Is_Weapon_Equipped() && nameOf(o) !== 'SAM'
/** What is left of some people, in credits. */
const worth = (troop: readonly Mine[]): number => Math.floor(troop.reduce((sum, o) => sum + (o.Techno_Type_Class().Cost * o.Strength) / o.Class_Of().MaxStrength, 0))

/** Puts up the first building that is missing, again and again. */
function* build(g: General, sites: readonly Site[]): Script {
  /** Since when a building waits for its place. */
  const since = new WeakMap<td.BuildingClass, number>()
  for (; ; yield) {
    if (td.Frame % 10 !== 0) continue
    const site = missing(g, sites)
    const factory = factoryOf(td.RTTI_BUILDINGTYPE)
    if (factory === null) {
      if (site !== undefined && g.house.Available_Money() > 50) g.hands.give('PRODUCE', td.RTTI_BUILDINGTYPE, site[0])
      continue
    }
    if (!factory.Has_Completed()) continue
    const building = factory.Get_Object() as td.BuildingClass
    const [, x, y] = site?.[0] === building.Class.Type ? site : (sites.find(([type]) => type === building.Class.Type) ?? [0, 24, 8])
    let [best, off] = [-1, 99]
    for (let dy = -8; dy <= 8; dy++) for (let dx = -8; dx <= 8; dx++) {
      const cell = at(x + dx, y + dy)
      if (Math.hypot(dx, dy) < off && td.Map.In_Radar(cell) && building.Passes_Proximity_Check(cell) && building.Can_Enter_Cell(cell) === td.MOVE_OK) [best, off] = [cell, Math.hypot(dx, dy)]
    }
    // Perhaps only somebody stands in the way
    const near = g.men.filter((o) => isInfantry(o) && apart(cellOf(o), at(x + 1, y + 1)) < 4)
    if (off > 1 && near.length > 0 && td.Frame % 100 === 0) g.hands.key(near, 'SCATTER')
    if (!since.has(building)) since.set(building, td.Frame)
    if (best >= 0 && (off <= 1 || td.Frame - since.get(building)! > 200)) g.hands.give('PLACE', td.RTTI_BUILDING, best)
  }
}

const missing = (g: General, sites: readonly Site[]): Site | undefined => {
  const have = g.buildings.map((b) => b.Class.Type as number)
  return sites.find(([type]) => !have.includes(type) || (have.splice(have.indexOf(type), 1), false))
}

function* train(g: General, sites: readonly Site[]): Script {
  const count = (name: string) => g.men.filter((o) => nameOf(o) === name).length
  const make = (rtti: number, type: number) => factoryOf(rtti) === null && g.hands.give('PRODUCE', rtti, type)
  for (; ; yield) {
    if (td.Frame % 10 !== 5) continue
    const next = missing(g, sites)?.[0]
    const factory = factoryOf(td.RTTI_BUILDINGTYPE)
    // What earns money comes first, but the first teams come at 9000
    const saving = (next === REFINERY || next === FACTORY) && factory !== null && !factory.Has_Completed() && g.house.Available_Money() < 600
    const soldiers = count('E1')
    if (soldiers < (td.Frame < 4500 ? 4 : td.Frame < 9000 ? 12 : 35) && (!saving || (td.Frame > 7000 && soldiers < 10))) make(td.RTTI_INFANTRYTYPE, td.INFANTRY_E1)
    if (g.count(FACTORY) === 0) continue
    if (count('HARV') < 5) make(td.RTTI_UNITTYPE, td.UNIT_HARVESTER)
    else if (g.count(WORKSHOP) > 0) make(td.RTTI_UNITTYPE, td.UNIT_HTANK)
    else if (!saving) make(td.RTTI_UNITTYPE, td.UNIT_MTANK)
  }
}

/** Soldiers step out of the way of whoever is about to run them over. His harvesters do that too, and each took ten men. It looks further ahead than the general's own `dodge`. */
class Dodge {
  private readonly until = new WeakMap<Mine, number>()
  private readonly g: General
  constructor(g: General) {
    this.g = g
  }

  /** Whether he is just stepping aside, and nobody should disturb him. */
  busy(man: Mine): boolean {
    return (this.until.get(man) ?? 0) > td.Frame
  }

  *run(): Script {
    for (; ; yield) if (td.Frame % 3 === 0) this.step()
  }

  private step(): void {
    const { g } = this
    const place = (o: Mine) => [td.Coord_X(o.Center_Coord()) / 256, td.Coord_Y(o.Center_Coord()) / 256] as const
    const men = g.men.filter((o) => isInfantry(o) && !this.busy(o)) as Foot[]
    for (const foe of men.length > 0 ? g.foes : []) {
      if (foe.What_Am_I() !== td.RTTI_UNIT || !(foe as td.UnitClass).Class.IsCrusher || !(foe as td.UnitClass).IsDriving) continue
      const angle = ((foe as td.UnitClass).PrimaryFacing.Current() / 256) * 2 * Math.PI
      const [hx, hy] = [Math.sin(angle), -Math.cos(angle)]
      const [fx, fy] = place(foe)
      /** How far a place is from the line on which he drives. */
      const side = (x: number, y: number) => (x - fx) * hy - (y - fy) * hx
      for (const man of men) {
        const [x, y] = place(man)
        const ahead = (x - fx) * hx + (y - fy) * hy
        if (ahead < -0.5 || ahead > 3 || Math.abs(side(x, y)) > 0.95 || g.hands.room < 8) continue
        let [best, most] = [-1, Math.abs(side(x, y)) + 0.3]
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const cell = at(Math.floor(x) + dx, Math.floor(y) + dy)
          if ((dx === 0 && dy === 0) || !td.Map.In_Radar(cell) || man.Can_Enter_Cell(cell) !== td.MOVE_OK) continue
          const there = side(Math.floor(x) + dx + 0.5, Math.floor(y) + dy + 0.5)
          const off = Math.abs(there) + (Math.sign(there) === Math.sign(side(x, y)) ? 0.4 : 0)
          if (off > most) [best, most] = [cell, off]
        }
        if (best < 0) continue
        this.until.set(man, td.Frame + 25)
        g.hands.click([man], best)
      }
    }
  }
}

/**
 * Gives each one an enemy within `far` cells to shoot at, the nearest armed one first, and lets tanks drive over soldiers. Says who has none. The general's `fight` also gives up whom somebody
 * cannot get at. The kept play was made without that, and with it this script does not win.
 */
function shooting(g: General): (men: readonly Foot[], foes: readonly Mine[], far: number) => Foot[] {
  /** Whom each one was sent against last, and when. */
  const shown = new WeakMap<Foot, readonly [target: number, tick: number]>()
  return (men, foes, far) => {
    const close = (man: Mine, foe: Mine) => apart(cellOf(man), cellOf(foe)) <= far
    const seen = foes.filter((foe) => foe.Cloak !== td.CLOAKED && (g.plan.goal(foe) || foe.Is_Weapon_Equipped()) && men.some((man) => close(man, foe)) && inReach(foe))
    return men.filter((man) => {
      const price = (foe: Mine) => man.Distance_Abstract(foe) / 256 + (foe.Is_Weapon_Equipped() ? 0 : 5) - (foe.As_Target() === man.TarCom ? 2 : 0)
      const near = seen.filter((foe) => close(man, foe) && weaponsOf(man, foe).hurt > 1)
      if (near.length === 0) return true
      const foe = near.reduce((best, other) => (price(other) < price(best) ? other : best))
      const cell = cellOf(foe)
      if (isInfantry(foe) && !isInfantry(man) && apart(cellOf(man), cell) <= 4 && passable(man, cell)) {
        if (man.NavCom !== td.As_Target_Cell(cell) && g.hands.room >= 10) g.hands.click([man], cell)
        return false
      }
      const target = foe.As_Target()
      const [last, tick] = shown.get(man) ?? [0, 0]
      if (man.TarCom === target || (last === target && td.Frame - tick < 120) || g.hands.room < 10) return false
      shown.set(man, [target, td.Frame])
      g.hands.click([man], foe)
      return false
    })
  }
}

export default function* (g: General): Script {
  const { hands, plan } = g
  const fight = shooting(g)
  Object.assign(plan, { train: false, build: false, attack: false, repair: false })
  const sites = [...BASE]
  const dodge = new Dodge(g)
  /** Those who guard the base, and those who are away. */
  const [home, force, troop] = [new Set<Foot>(), new Set<Foot>(), new Set<Foot>()]
  const all = (some: ReadonlySet<Foot>) => [...some].filter(alive)
  const move = (from: Set<Foot>, to: Set<Foot>) => {
    for (const man of from) to.add(man)
    from.clear()
  }
  const soft = () => g.foes.filter((o) => !isBuilding(o))
  /** Worth leading on: a beaten force goes home, as long as he has an army. */
  const fit = () => all(force).length > 0 && (worth(all(force)) > 800 || worth(soft().filter(armed)) < 1500)

  /** Whoever is not away beats those who come, and else waits beside the base. */
  const guard = function* (): Script {
    for (; ; yield) {
      if (td.Frame % 15 !== 0 || td.Frame < 2000) continue
      plan.repair = true
      for (const man of g.take(/^(E1|MTNK|HTNK)$/)) home.add(man)
      for (const some of [home, force, troop]) for (const man of some) if (!alive(man)) some.delete(man)
      const near = soft().filter((o) => armed(o) && td.Cell_X(cellOf(o)) < 40 && td.Cell_Y(cellOf(o)) < 21)
      for (const man of fight(all(home).filter((o) => !dodge.busy(o)), near, 14)) {
        if (!td.Target_Legal(man.NavCom) && hands.room >= 20 && apart(cellOf(man), at(29, 11)) > 3) hands.click([man], at(27 + g.dice.below(5), 10 + g.dice.below(2)))
      }
      if (force.size > 0 && worth(all(home)) > 2500) move(home, force)
    }
  }

  /** The one with the most others around him, and how many they are. */
  const middle = (men: readonly Foot[]): [man: Foot, others: number] => {
    const around = (man: Foot) => men.filter((other) => apart(cellOf(man), cellOf(other)) < 6).length
    const man = men.reduce((best, other) => (around(other) > around(best) ? other : best))
    return [man, around(man)]
  }

  /** Where each one was sent by `lead`. */
  const told = new WeakMap<Foot, number>()
  /** One order to people who go to a cell together, around the guns, and shoot at who is within `far` cells. True when they are there. */
  const lead = (men: readonly Foot[], cell: number, foes: readonly Mine[], { far = 4, near = 3, fear = 0.2 } = {}): boolean => {
    if (men.length === 0) return false
    const [man, others] = middle(men)
    const free = fight(men.filter((o) => !dodge.busy(o)), foes, far)
    const there = apart(cellOf(man), cell) <= near
    const found = ways(man, danger(g.foes.filter((o) => /^(OBLI|GUN)$/.test(nameOf(o))), man), fear)
    const way = found.to([0, 1, 2, 3, 4, 5].map((r) => beside(found, cell, r)).find((land) => land >= 0) ?? cell)
    const step = way[Math.min(way.length - 1, others >= men.length * 0.7 ? 7 : 1)] ?? cell
    for (const o of free) {
      if (apart(cellOf(o), step) <= 2 || (td.Target_Legal(o.NavCom) && apart(told.get(o) ?? 0, step) <= 2) || hands.room < 12) continue
      told.set(o, step)
      hands.click([o], onMap(td.Cell_X(step) + g.dice.below(3) - 1, td.Cell_Y(step) + g.dice.below(3) - 1))
    }
    return there
  }

  const go = function* (some: ReadonlySet<Foot>, ...way: [x: number, y: number][]): Script {
    for (const [x, y] of way) while (all(some).length > 0 && !(td.Frame % 15 === 0 && lead(all(some), at(x, y), soft()))) yield
  }

  /** Beats everybody with a weapon around a place. Where he puts up his guns again it ends after some time. */
  const clear = function* (x: number, y: number, far: number, longest = Infinity): Script {
    for (const end = td.Frame + longest; fit() && td.Frame < end; yield) {
      if (td.Frame % 15 !== 0) continue
      const foes = g.foes.filter((o) => armed(o) && apart(cellOf(o), at(x, y)) <= far)
      const [man] = middle(all(force))
      const found = ways(man, danger(foes.filter((o) => nameOf(o) === 'OBLI'), man), 0.05)
      const cost = (o: Mine) => found.cost[beside(found, cellOf(o), 2)] ?? Infinity
      const near = foes.filter((o) => cost(o) < Infinity)
      if (near.length === 0) return
      lead(all(force), cellOf(near.reduce((best, o) => (cost(o) < cost(best) ? o : best))), g.foes.filter(armed), { far: 5, near: 0, fear: 0.05 })
    }
  }

  /** The tanks shoot buildings of some kind to pieces, the nearest first, while the soldiers keep the others off. */
  const raze = function* (kind: RegExp, x: number, y: number, far: number): Script {
    for (; fit(); yield) {
      if (td.Frame % 15 !== 0) continue
      const tanks = all(force).filter(isTank)
      const marks = g.foes.filter((o) => kind.test(nameOf(o)) && apart(cellOf(o), at(x, y)) <= far)
      if (marks.length === 0 || tanks.length === 0) return
      const here = cellOf(middle(all(force))[0])
      const mark = marks.reduce((best, o) => (apart(cellOf(o), here) < apart(cellOf(best), here) ? o : best))
      if (td.Frame % 60 === 0) for (const tank of tanks) if (tank.TarCom !== mark.As_Target() && hands.room > 12) hands.click([tank], mark)
      for (const man of fight(all(force).filter((o) => !isTank(o) && !dodge.busy(o)), g.foes.filter(armed), 6)) {
        if (td.Target_Legal(man.NavCom) || hands.room < 12 || apart(cellOf(man), cellOf(mark)) <= 5) continue
        const found = ways(man)
        const way = found.to(beside(found, cellOf(mark), 3))
        if (way.length > 0) hands.click([man], way[Math.min(way.length - 1, 6)]!)
      }
    }
  }

  /** When he makes nobody any more, each one goes for what is nearest to him. */
  const mop = function* (): Script {
    for (; all(force).length > 0; yield) {
      if (td.Frame % 15 !== 0) continue
      const foes = g.foes.filter((o) => plan.goal(o) || armed(o))
      for (const [i, man] of all(force).entries()) {
        if (i % 4 !== (td.Frame / 15) % 4 || dodge.busy(man) || hands.room < 12) continue
        const found = ways(man)
        const spot = (foe: Mine) => beside(found, cellOf(foe), isTank(man) ? 3 : 1)
        const cost = (foe: Mine) => (found.cost[spot(foe)] ?? Infinity) - (armed(foe) ? 6 : 0)
        const near = foes.filter((foe) => cost(foe) < Infinity)
        if (near.length === 0) continue
        const foe = near.reduce((best, other) => (cost(other) < cost(best) ? other : best))
        const way = found.to(spot(foe))
        const step = way[7] ?? way.at(-1)
        if (way.length <= 6 || step === undefined) {
          if (man.TarCom !== foe.As_Target()) hands.click([man], foe)
        } else if (!td.Target_Legal(man.NavCom) || apart(td.As_Cell(man.NavCom), step) > 5) hands.click([man], step)
      }
    }
  }

  const strike = function* (): Script {
    while (td.Frame < 24000 || g.house.Available_Money() < 1000) yield
    sites.push(...MORE)
    for (let enough = 13000; ; enough = 5000, yield) {
      while (worth(all(home)) < enough) yield
      move(home, force)
      const stands = (kind: string, x: number, y: number) => g.foes.some((o) => nameOf(o) === kind && apart(cellOf(o), at(x, y)) <= 3)
      if (stands('HAND', 29, 34) || stands('AFLD', 29, 40)) {
        yield* clear(34, 28, 6)
        for (const kind of [/^OBLI$/, /^HAND$/, /^AFLD$/]) yield* raze(kind, 34, 36, 9)
        yield* clear(34, 38, 9)
      }
      // The gate of the main base
      yield* go(force, [35, 45], [45, 42], [53, 44])
      yield* raze(/^OBLI$/, 52, 48, 2)
      yield* raze(/^GUN$/, 52, 46, 1)
      yield* raze(/^GUN$/, 46, 46, 1)
      yield* raze(/^HAND$/, 44, 48, 3)
      yield* raze(/^AFLD$/, 46, 52, 9)
      yield* clear(46, 52, 8, 2500)
      yield* raze(/^FACT$/, 45, 57, 3)
      // As long as the other yard stands, he builds these again
      yield* raze(/^AFLD$/, 46, 52, 9)
      yield* raze(/^HAND$/, 44, 48, 3)
      yield* raze(/^FACT$/, 6, 54, 9)
      yield* raze(/^(AFLD|HAND)$/, 46, 52, 9)
      yield* clear(46, 50, 9, 2500)
      yield* raze(/^OBLI$/, 54, 59, 3)
      yield* mop()
      move(force, home)
    }
  }

  const yard = yield* g.meet(/^MCV$/)
  yield* g.together(
    build(g, sites),
    dodge.run(),
    (function* () {
      yield* g.walk([yard], at(18, 7), { near: 0, fear: 0.05 })
      g.led.delete(yard)
    })(),
    train(g, sites),
    (function* () {
      // A gun shoots at every harvester on the way to the eastern Tiberium
      while (td.Frame < 5500 || g.men.filter((o) => nameOf(o) === 'E1').length < 8) yield
      move(home, troop)
      const gun = g.foes.find((o) => nameOf(o) === 'GUN' && cellOf(o) === at(45, 4))
      yield* go(troop, [42, 9])
      if (gun !== undefined) yield* g.press(all(troop), gun)
      move(troop, home)
    })(),
    guard(),
    strike(),
  )
}

import * as td from '../../../src/engine/all.ts'
import { factoryOf } from '../../possible.ts'
import type { Foot, General } from '../general.ts'
import type { Mine } from '../hands.ts'
import type { Script } from '../missions.ts'
import { beside, danger, passable, ways, weaponsOf } from '../paths.ts'
import { alive, apart, cellOf, isAircraft, isBuilding, isInfantry, nameOf } from '../player.ts'

const at = (x: number, y: number): number => td.XY_Cell(x, y)
const X = (o: td.ObjectClass): number => td.Cell_X(cellOf(o))
const Y = (o: td.ObjectClass): number => td.Cell_Y(cellOf(o))
const seen = (o: td.ObjectClass): boolean => td.Map.Cell(cellOf(o)).IsVisible
const nearest = (o: Mine, others: readonly Mine[]): number => others.reduce((min, other) => Math.min(min, apart(cellOf(o), cellOf(other))), 99)

/** People whom a plan leads. The heap gives the place of who died to somebody new, who is no longer one of them, so this has to look in every tick. */
class Group {
  private static readonly all: Group[] = []
  private readonly g: General
  private men: readonly Foot[]
  constructor(g: General, men: readonly Foot[]) {
    this.g = g
    this.men = men
    Group.all.push(this)
  }
  static watch(): void {
    for (const group of Group.all) group.men = group.men.filter((o) => alive(o) && group.g.mine(o))
  }
  of(names: RegExp = /./): Foot[] {
    return this.men.filter((o) => this.g.led.has(o) && alive(o) && names.test(nameOf(o)))
  }
}

/** Orders that are given again and again, but only heard when something changed: who is told anew in each tick stands still. */
class Guide {
  private readonly told = new Map<Foot, number>()
  private readonly hits = new Map<Foot, number>()
  private readonly g: General
  constructor(g: General) {
    this.g = g
  }
  /** Goes to a cell on the shortest way that keeps off Tiberium and out of the reach of towers, a few cells at a time. */
  go(man: Foot, goal: number, steps = 5): void {
    if (cellOf(man) === goal || this.g.hands.room < 10) return
    const found = ways(man, danger(this.g.foes.filter(isBuilding), man), 0.2)
    let end = goal
    for (let far = 1; far < 5 && found.cost[end] === Infinity; far++) end = beside(found, goal, far) < 0 ? goal : beside(found, goal, far)
    const way = found.to(end)
    const next = way[Math.min(way.length - 1, steps)]
    if (next === undefined || (td.Target_Legal(man.NavCom) && apart(this.told.get(man) ?? 0, next) <= 1)) return
    this.told.set(man, next)
    this.g.hands.click([man], next)
  }
  /** Goes for an enemy. Nobody can click on him before he is seen. */
  hit(man: Foot, on: Mine): void {
    const whom = on.As_Target()
    if (!seen(on)) this.go(man, cellOf(on))
    else if ((nameOf(man) === 'RMBO' ? man.Mission !== td.MISSION_SABOTAGE : man.TarCom !== whom && man.NavCom !== whom) && td.Frame - (this.hits.get(man) ?? -99) >= 30 && this.g.hands.room > 10) {
      this.hits.set(man, td.Frame)
      this.g.hands.click([man], on)
    }
  }
}

/** Whoever stands in front of a tank or a harvester is run over. This is a cell next to him where it does not drive, or -1. */
function aside(g: General, man: Foot): number {
  const car = g.foes.find((foe) => foe.What_Am_I() === td.RTTI_UNIT && (foe as td.UnitClass).Class.IsCrusher && man.Distance_Abstract(foe) < 0x240)
  if (car === undefined) return -1
  const ahead = (car as td.UnitClass).PrimaryFacing.Current() * (Math.PI / 128)
  let [best, far] = [-1, 0]
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const cell = at(X(man) + dx, Y(man) + dy)
      if (!passable(man, cell)) continue
      const middle = td.Cell_Coord(cell)
      const [x, y] = [td.Coord_X(middle) - td.Coord_X(car.Coord), td.Coord_Y(middle) - td.Coord_Y(car.Coord)]
      // How far beside its way
      const score = Math.abs(x * Math.cos(ahead) + y * Math.sin(ahead)) + Math.hypot(x, y) / 4
      if (score > far) [best, far] = [cell, score]
    }
  }
  return best
}

/** The cell two steps away that is farthest from these. */
function away(man: Foot, from: readonly Mine[]): number {
  let [best, far] = [cellOf(man), 0]
  for (const [dx, dy] of [[2, 0], [-2, 0], [0, 2], [0, -2], [2, 2], [2, -2], [-2, 2], [-2, -2]] as const) {
    const cell = at(X(man) + dx, Y(man) + dy)
    if (!passable(man, cell) || td.Map.Cell(cell).Land_Type() === td.LAND_TIBERIUM) continue
    const score = Math.min(...from.map((foe) => td.Distance(td.Cell_Coord(cell), foe.Center_Coord())))
    if (score > far) [best, far] = [cell, score]
  }
  return best
}

/** The commando goes in front, and shoots the soldiers from further away than they shoot. The others follow him, and those with rockets go for the vehicles. */
function* sneak(g: General, group: Group, names: RegExp, goal: number): Script {
  const guide = new Guide(g)
  // The farthest that he has come. The others go there, also when he steps back
  let [front, left] = [-1, Infinity]
  for (; ; yield) {
    if (td.Frame % 5 !== 0) continue
    const here = group.of(names)
    const lead = here.find((o) => nameOf(o) === 'RMBO')
    if (lead === undefined) return
    const { length } = ways(lead).to(goal)
    if (length < left) [front, left] = [cellOf(lead), length]
    for (const man of here) {
      const cell = aside(g, man)
      if (cell >= 0 && cell !== cellOf(man)) g.hands.click([man], cell)
    }
    const others = here.filter((o) => o !== lead && aside(g, o) < 0)
    // Not the harvester: who shoots at it calls half of the army
    const foes = g.foes.filter((foe) => !isAircraft(foe) && !isBuilding(foe) && foe.Is_Weapon_Equipped() && g.plan.goal(foe) && nearest(foe, here) <= 9 && seen(foe))
    const soldiers = foes.filter(isInfantry)
    const cars = foes.filter((foe) => !isInfantry(foe))
    const heavy = cars.some((foe) => nameOf(foe) !== 'JEEP')
    if (foes.length === 0 && apart(cellOf(lead), goal) <= 1 && here.every((man) => apart(cellOf(man), goal) <= 7)) return

    const rockets = others.filter((o) => nameOf(o) === 'E3')
    const rifles = others.filter((o) => nameOf(o) === 'E1')
    const free = [
      ...g.fight(rockets, cars.length > 0 ? cars : soldiers.filter((foe) => nearest(foe, rockets) <= 4), 9),
      ...g.fight(rifles, heavy ? [] : cars.length > 0 ? cars : soldiers.filter((foe) => nearest(foe, rifles) <= 3), 9),
    ]
    // He steps back from cars, which are nothing for him, and while he loads from soldiers who come too near
    const close = [
      ...cars.filter((foe) => nearest(lead, [foe]) < (nameOf(foe) === 'JEEP' ? 6 : 7)),
      ...soldiers.filter((foe) => lead.Arm > 12 && lead.Distance_Abstract(foe) < weaponsOf(foe, lead).range * 256 + 0x100),
    ]
    if (close.length > 0) g.hands.click([lead], away(lead, close))
    else if (g.fight([lead], soldiers, 8).length > 0 && cars.length === 0) {
      // He does not leave the others behind
      if (others.filter((o) => apart(cellOf(o), cellOf(lead)) <= 6).length >= others.length * 0.6) guide.go(lead, goal, 3)
    }
    for (const man of free) {
      if (heavy && nameOf(man) === 'E1') {
        if (nearest(man, cars) < 8) g.hands.click([man], away(man, cars))
      } else if (apart(cellOf(man), front) > (soldiers.length > 0 ? 4 : 2)) guide.go(man, front)
    }
  }
}

/** Those in the north go around to the lost base, take the towers at its gate, and then the refinery. True when they have it. */
function* base(g: General, group: Group): Generator<void, boolean, void> {
  const guide = new Guide(g)
  const lorry = g.foes.find((o) => nameOf(o) === 'HARV' && X(o) < 20)!
  for (const [x, y] of [[18, 12], [18, 17], [13, 20], [10, 24], [18, 26], [29, 29], [30, 34], [25, 38], [22, 43]] as const) {
    // Those with rockets are the slowest. When the tank at the ford is gone they are not needed until the gate
    yield* sneak(g, group, y > 20 ? /^(RMBO|E1)$/ : /^(RMBO|E1|E3)$/, at(x, y))
    g.hands.click(group.of(/^E6$/), at(x, y))
    if (y === 20) g.hands.click(group.of(/^E3$/), at(14, 21))
    // The harvester goes home over 26,30, 26,36 and 21,41. They let it pass and come after it
    for (const until = td.Frame + 1500; y === 34 && td.Frame < until && alive(lorry) && (Y(lorry) < 38 || X(lorry) > 26); yield) {
      if (td.Frame % 5 !== 0) continue
      // So far away that nobody shoots at it
      for (const man of group.of(/^(RMBO|E1|E6)$/)) {
        const there = at(nameOf(man) === 'RMBO' ? 32 : 30, 36)
        if (apart(cellOf(man), there) > 1) guide.go(man, there)
      }
    }
  }

  // Who takes the refinery while the harvester stands in it gets the harvester too. The soldiers draw the fire of a tower, and the commando lays his charge
  const tower = (x: number) => g.foes.find((o) => nameOf(o) === 'GTWR' && cellOf(o) === at(x, 44))
  const refinery = g.foes.find((o) => nameOf(o) === 'PROC' && X(o) < 20)!
  for (const goal of [tower(16), tower(12)]) {
    for (; goal !== undefined && alive(goal); yield) {
      if (td.Frame % 5 !== 0) continue
      const rifles = group.of(/^E1$/)
      // When they are all dead two of the engineers do it
      const bait = rifles.length > 0 ? rifles : group.of(/^E6$/).slice(1)
      for (const man of bait) nameOf(man) === 'E1' ? guide.hit(man, goal) : guide.go(man, cellOf(goal))
      const whom = td.As_Object(goal.TarCom)
      const busy = whom !== null && nameOf(whom) !== 'RMBO' && nearest(goal, [whom as Mine]) <= 5
      for (const man of group.of(/^RMBO$/)) {
        if (busy || man.Distance_Abstract(goal) < 0x200) guide.hit(man, goal)
        else guide.go(man, at(X(goal) + 5, 44), 2)
      }
      // The engineers go in while the last tower is busy
      if (rifles.length === 0) continue
      const near = busy && X(goal) === 12 && group.of(/^RMBO$/).some((man) => nearest(man, [goal]) <= 3)
      for (const man of group.of(/^E6$/)) {
        const there = at(X(goal) + 5, 44)
        if (near) guide.hit(man, refinery)
        else if (apart(cellOf(man), there) > 1) guide.go(man, there)
      }
    }
  }
  while (!g.mine(refinery) && group.of(/^E6$/).length > 0) {
    if (td.Frame % 5 === 0) for (const man of group.of(/^E6$/)) guide.hit(man, refinery)
    yield
  }
  if (!g.mine(refinery)) return false
  // The other engineers go on to the power plant and the laboratory, and the commando to the gate
  for (const [i, man] of group.of(/^E6$/).entries()) {
    const prey = ['NUKE', 'MISS'].flatMap((name) => g.foes.filter((o) => nameOf(o) === name && X(o) < 20))
    if (prey.length > 0) guide.hit(man, prey[i % prey.length]!)
  }
  for (const man of group.of(/^RMBO$/)) guide.go(man, at(12, 41))
  return true
}

/**
 * The engineers take what the enemy has built there, the commando guards the gate, and the general does the rest. Nobody shoots at those buildings: that would call
 * half of the army.
 */
function* settle(g: General, group: Group): Script {
  const guide = new Guide(g)
  for (; ; yield) {
    if (td.Frame % 10 !== 0) continue
    for (const man of group.of(/^E[13]$/)) {
      if (X(man) < 13 && Y(man) > 32) g.led.delete(man)
      else if (X(man) < 27 && Y(man) > 32) guide.go(man, at(10, 41))
    }
    const prey = g.foes.filter((o) => /^(NUKE|MISS)$/.test(nameOf(o)) && X(o) < 20)
    for (const [i, man] of group.of(/^E6$/).entries()) if (prey.length > 0) guide.hit(man, prey[i % prey.length]!)
    for (const man of group.of(/^RMBO$/)) {
      const soldiers = g.foes.filter((foe) => isInfantry(foe) && g.plan.goal(foe) && seen(foe) && nearest(man, [foe]) <= 8 && apart(cellOf(foe), at(14, 41)) <= 8)
      if (soldiers.length > 0) g.fight([man], soldiers, 8)
      else if (apart(cellOf(man), at(12, 41)) > 1) guide.go(man, at(12, 41))
    }
  }
}

const TOWER = /^[AG]TWR$/
/** When the whole army goes for GDI's base. Until then it grows. */
const LAST = 30000

type Thing = 'building' | 'unit' | 'infantry'
const KIND: Record<Thing, number> = { building: td.RTTI_BUILDINGTYPE, unit: td.RTTI_UNITTYPE, infantry: td.RTTI_INFANTRYTYPE }

/** What is bought: first what brings money, then what holds the gate, and only then an army. With little money one thing after the other, or nothing gets ready. */
function* grow(g: General): Script {
  const { goal } = g.plan
  // The field outside the gate, as long as it lasts, and then those in the east
  const near = (cell: number) => td.Cell_X(cell) < 37 && td.Cell_Y(cell) >= 38
  const wide = (cell: number) => td.Cell_X(cell) < 51 && td.Cell_Y(cell) >= 24
  const field = () => Array.from({ length: td.MAP_CELL_TOTAL }, (_, cell) => cell).filter((cell) => near(cell) && td.Map.In_Radar(cell) && td.Map.Cell(cell).Land_Type() === td.LAND_TIBERIUM).length
  Object.assign(g.plan, {
    order: [td.STRUCT_REFINERY, td.STRUCT_REFINERY, td.STRUCT_HAND, td.STRUCT_AIRSTRIP],
    ore: near,
    attack: false,
    train: false,
    // Whoever goes for the gunboat runs into the river. While the army grows it only beats those who are out of the reach of their towers, and leaves the harvester alone
    goal: (foe: Mine) => nameOf(foe) !== 'BOAT' && goal(foe) && (td.Frame > LAST || (!isBuilding(foe) && nameOf(foe) !== 'HARV' && g.foes.every((o) => !TOWER.test(nameOf(o)) || apart(cellOf(o), cellOf(foe)) > 7))),
    spare: (foe: Mine) => nameOf(foe) === 'BOAT',
  })
  while (!g.buildings.some((b) => nameOf(b) === 'AFLD')) yield
  g.plan.order = []
  const busy = () => Object.values(KIND).filter((rtti) => factoryOf(rtti) !== null).length
  for (; ; yield) {
    if (td.Frame % 10 !== 0) continue
    const money = g.house.Available_Money()
    // Two planes come at 12600 and destroy the yard. Half of its price is better than nothing
    const yard = g.buildings.find((b) => nameOf(b) === 'FACT')
    if (yard !== undefined && td.Frame > 12500) g.hands.give('SELL', yard.As_Target())
    Object.assign(g.plan, { wave: 16, attack: td.Frame > 17000 && td.Frame < LAST })
    if (td.Frame % 500 === 0) g.plan.ore = field() > 30 ? near : wide
    if (busy() > (money > 3500 ? 2 : money > 2500 ? 1 : 0)) continue
    const men = (name: RegExp) => g.men.filter((o) => name.test(nameOf(o))).length
    const lorries = td.Units.ActivePointers.filter((o) => g.mine(o) && nameOf(o) === 'HARV').length
    const { Power, Drain } = g.house
    const wishes: [boolean, Thing, number][] = [
      [lorries < 4, 'unit', td.UNIT_HARVESTER],
      [men(/^E[13]$/) < 14, 'infantry', td.INFANTRY_E1],
      [Power < Drain + 40, 'building', td.STRUCT_POWER],
      [men(/^ARTY$/) < 6, 'unit', td.UNIT_ARTY],
      [men(/^LTNK$/) < 4, 'unit', td.UNIT_LTANK],
      [men(/^E[13]$/) < 30, 'infantry', td.Frame % 300 < 150 ? td.INFANTRY_E3 : td.INFANTRY_E1],
      [men(/^ARTY$/) < 11, 'unit', td.UNIT_ARTY],
      [men(/^LTNK$/) < 30, 'unit', td.UNIT_LTANK],
    ]
    for (const [wanted, thing, type] of wishes) {
      if (!wanted || factoryOf(KIND[thing]) !== null || !g.offers(KIND[thing]).includes(type)) continue
      g.hands.give('PRODUCE', KIND[thing], type)
      break
    }
  }
}

/**
 * Where the harvesters go: to the nearest field that is wanted, out of the reach of the enemy's guns, and of the gunboat's too, which passes by the gate. Those on the way to another place are
 * called back, and those who have stood in each other's way for long go somewhere else.
 */
function* dig(g: General): Script {
  const stood = new Map<Foot, readonly [number, number]>()
  for (; ; yield) {
    const lorries = (g.men as Foot[]).filter((o) => nameOf(o) === 'HARV')
    for (const lorry of lorries) g.led.add(lorry)
    if (td.Frame % 30 !== 3 || lorries.length === 0) continue
    const guns = danger(g.foes, lorries[0]!)
    const fields = g.ore.filter((cell) => g.plan.ore(cell))
    for (const lorry of lorries) {
      const [place, since] = stood.get(lorry) ?? [-1, 0]
      if (place !== lorry.Coord) stood.set(lorry, [lorry.Coord, td.Frame])
      if (lorry.In_Radio_Contact()) continue
      const jammed = place === lorry.Coord && td.Frame - since > 300 && td.Target_Legal(lorry.NavCom)
      if (jammed) stood.delete(lorry)
      const lost = lorry.Mission === td.MISSION_GUARD && !td.Target_Legal(lorry.NavCom) && !td.Target_Legal(lorry.TarCom)
      const goal = td.Is_Target_Cell(lorry.NavCom) ? td.As_Cell(lorry.NavCom) : cellOf(lorry)
      const astray = lorry.Mission === td.MISSION_HARVEST && (guns[goal]! > 0 || (goal !== cellOf(lorry) && !g.plan.ore(goal)))
      if (!jammed && !lost && !astray) continue
      const { cost } = ways(lorry, guns, 1)
      const fit = (cell: number) => cost[cell]! < Infinity && !(jammed && apart(cell, cellOf(lorry)) < 5) && (!astray || (guns[cell] === 0 && cost[cell]! < 50))
      const [ore] = fields.filter(fit).sort((a, b) => cost[a]! - cost[b]!)
      const refinery = g.buildings.find((b) => nameOf(b) === 'PROC')
      if (ore !== undefined) g.hands.click([lorry], ore)
      else if (astray && refinery !== undefined) g.hands.click([lorry], refinery)
    }
  }
}

/** Every 12600 ticks two planes come from the east for the yard. Rockets hit planes: the soldiers who have them stand in their way then. */
function* flak(g: General): Script {
  const guide = new Guide(g)
  const posts = [[14, 35], [10, 35], [15, 34], [9, 37], [14, 37], [8, 37], [16, 35], [10, 34], [15, 36], [12, 38]].map(([x, y]) => at(x!, y!))
  for (; ; yield) {
    const time = td.Frame % 12600
    if (td.Frame < 12000 || td.Frame % 10 !== 0 || (time > 700 && time < 12100)) continue
    const men = (g.men as Foot[]).filter((o) => nameOf(o) === 'E3' && X(o) < 18 && Y(o) > 32 && Y(o) < 46).slice(0, posts.length)
    for (const [i, man] of men.entries()) {
      if (time > 650 && time < 12100) g.led.delete(man)
      else {
        g.led.add(man)
        if (cellOf(man) !== posts[i] && g.foes.every((foe) => !isAircraft(foe) || nearest(man, [foe]) > 9)) guide.go(man, posts[i]!)
      }
    }
  }
}

/** Leads a troop together to a cell. It fights whoever comes near, and keeps out of the reach of towers. */
function* move(g: General, troop: () => Foot[], goal: number, near = 5): Script {
  const told = new Map<Foot, number>()
  for (; ; yield) {
    if (td.Frame % 15 !== 0) continue
    const men = troop()
    if (men.length === 0) return
    const around = (man: Foot) => men.filter((other) => apart(cellOf(man), cellOf(other)) < 7).length
    if (men.filter((man) => apart(cellOf(man), goal) <= near).length >= men.length * 0.8) return
    const foes = g.foes.filter((foe) => !isBuilding(foe) && nameOf(foe) !== 'HARV' && nameOf(foe) !== 'BOAT')
    const free = g.fight(men, foes, 7)
    // A soldier's way keeps off Tiberium
    const feet = men.some(isInfantry) ? men.filter(isInfantry) : men
    const middle = (feet as Foot[]).reduce((best, man) => (around(man) > around(best) ? man : best))
    const way = ways(middle, danger(g.foes.filter(isBuilding), middle), 0.3).to(goal)
    const next = way[Math.min(way.length - 1, around(middle) >= men.length * 0.7 ? 8 : 2)] ?? goal
    for (const man of free) {
      if (apart(cellOf(man), next) <= 2 || (td.Target_Legal(man.NavCom) && apart(told.get(man) ?? 0, next) <= 3) || g.hands.room < 10) continue
      told.set(man, next)
      g.hands.click([man], at(td.Bound(td.Cell_X(next) + g.dice.below(3) - 1, 2, 61), td.Cell_Y(next) + g.dice.below(3) - 1))
    }
  }
}

/**
 * An army goes to the west wall of GDI's base. From 33,5 the guns reach two of the three power plants, the yard, the radar and the barracks, and no tower reaches them there. Without power the
 * strong towers are silent, without the yard nothing is built again, and without the radar no planes come. Then it goes in by the south gate.
 */
function* column(g: General, army: Group): Script {
  const guide = new Guide(g)
  for (const [x, y] of [[26, 34], [29, 26], [31, 17]] as const) {
    yield* move(g, () => army.of(), at(x, y))
    if (army.of().length === 0) return
  }
  const gdi = td.HouseClass.As_Pointer(td.HOUSE_GOOD)!
  // Who is shot at, from where, and where the others stand meanwhile. The strong towers only when they have no power
  const list: (readonly [RegExp, number, number, number, number])[] = [
    [/^(HTNK|MTNK|APC|JEEP)$/, 30, 12, 31, 14], [/^NUKE$/, 33, 5, 33, 7], [/^FACT$/, 33, 4, 33, 7], [/^HQ$/, 33, 4, 33, 7], [/^PYLE$/, 34, 5, 33, 7], [/^ATWR$/, 33, 9, 32, 12], [/^GTWR$/, 34, 14, 32, 15],
  ]
  const reach = (o: Mine) => (nameOf(o) === 'GTWR' ? 5 : 7)
  const covered = (o: Mine) => g.foes.some((tower) => TOWER.test(nameOf(tower)) && apart(cellOf(tower), cellOf(o)) <= reach(tower))
  for (; army.of().length > 0; yield) {
    if (td.Frame % 5 !== 0) continue
    const men = army.of()
    const guns = army.of(/^ARTY$/)
    const enemies = g.foes.filter((foe) => nameOf(foe) !== 'BOAT' && nameOf(foe) !== 'ORCA')
    const silent = gdi.Power < gdi.Drain
    const next = list.flatMap(([names, x, y, u, v]) => enemies.filter((o) => names.test(nameOf(o)) && X(o) < 41 && X(o) > 34 && Y(o) < 16 && (nameOf(o) !== 'ATWR' || silent)).map((o) => ({ o, post: at(x, y), camp: at(u, v) })))[0]
    if (next === undefined || guns.length === 0) {
      if (td.Frame % 15 === 0) g.march(men, enemies, enemies.filter((o) => silent || nameOf(o) !== 'ATWR'))
      continue
    }
    // Nobody runs after an enemy to where a tower reaches
    const near = enemies.filter((foe) => !isBuilding(foe) && foe.Is_Weapon_Equipped() && nearest(foe, men) <= 7 && seen(foe) && (!covered(foe) || men.some((man) => man.In_Range_Object_Int(foe, 0))))
    const others = men.filter((o) => !guns.includes(o))
    const free = others.filter((man) => g.fight([man], near.filter((foe) => !covered(foe) || man.In_Range_Object_Int(foe, 0)), 7).length > 0)
    for (const man of free) if (apart(cellOf(man), next.camp) > 2) guide.go(man, next.camp, 4)
    for (const gun of g.fight(guns, near, 6)) {
      if (apart(cellOf(gun), next.post) > 2 && gun.TarCom !== next.o.As_Target()) guide.go(gun, next.post, 4)
      else guide.hit(gun, next.o)
    }
  }
}

/** The whole army goes at once, and whoever is made later follows in smaller columns. */
function* assault(g: General): Script {
  const reserve = () => (g.men as Foot[]).filter((o) => o.Is_Weapon_Equipped() && !g.led.has(o) && Y(o) < 48 && nameOf(o) !== 'RMBO')
  const columns: Script[] = []
  for (; ; yield) {
    const fighters = reserve()
    if (td.Frame > LAST && td.Frame % 10 === 0 && fighters.length >= (columns.length === 0 ? 1 : 10)) {
      for (const man of fighters) g.led.add(man)
      columns.push(column(g, new Group(g, fighters)))
    }
    for (const one of columns) one.next()
  }
}

/** Those with rockets wait north of the river until the base is taken: whom they shoot on their way calls the others. */
function* rear(g: General, group: Group): Script {
  const guide = new Guide(g)
  while (td.Frame < 3050) yield
  for (; group.of(/^E3$/).some((man) => X(man) >= 25 || Y(man) < 38); yield) {
    if (td.Frame % 5 === 0) for (const man of group.of(/^E3$/)) if (X(man) >= 25 || Y(man) < 38) guide.go(man, at(22, 41), 2)
  }
}

/**
 * Artillery against a tank that holds its place: from between five and six cells it hits, and is not hit. One of the two goes nearer first, since nobody can aim at
 * what he has not seen. The others keep soldiers away, and come out when the tank does. Those with rifles never go near it: it runs them over.
 */
function* siege(g: General, group: Group, target: Mine, posts: readonly number[], camp: number): Script {
  const guide = new Guide(g)
  const home = cellOf(target)
  for (; alive(target); yield) {
    if (td.Frame % 5 !== 0) continue
    const guns = group.of(/^ARTY$/)
    const rest = group.of(/^E/)
    if (guns.length + rest.length === 0) return
    // Not the gunboat, and nobody behind rocks
    const { cost } = ways((guns[0] ?? rest[0])!)
    const near = g.foes.filter((foe) => foe !== target && !isBuilding(foe) && !isAircraft(foe) && foe.Is_Weapon_Equipped() && g.plan.goal(foe) && nearest(foe, [...guns, ...rest]) <= 6 && seen(foe) && cost[cellOf(foe)]! < Infinity)
    // The gun of a medium tank does little to soldiers, the rockets of a heavy one much
    const out = cellOf(target) !== home || guns.length === 0 || nameOf(target) === 'MTNK' || target.Strength < 200
    for (const man of g.fight(rest, near, 6)) {
      if (out && nameOf(man) === 'E3' && seen(target)) guide.hit(man, target)
      else if (nameOf(man) === 'E1' && seen(target) && nearest(man, [target]) < 5) g.hands.click([man], away(man, [target]))
      else if (apart(cellOf(man), camp) > 1) guide.go(man, camp, 3)
    }
    const ready = [...guns, ...rest].every((man) => apart(cellOf(man), camp) <= 5)
    for (const [i, gun] of g.fight(guns, near, 6).entries()) {
      if (out && cellOf(target) !== home && seen(target)) guide.hit(gun, target)
      else if (!seen(target)) guide.go(gun, i === 0 && ready ? home : camp, 2)
      else if (cellOf(gun) !== posts[i] && gun.TarCom !== target.As_Target()) guide.go(gun, posts[i]!, 3)
      else guide.hit(gun, target)
    }
  }
}

/** Those in the south east clear the way to the crate in the village. */
function* village(g: General, group: Group): Script {
  // Until then the gunboat looks for somebody to aim at, and whom it finds it keeps
  while (td.Frame < 1850) yield
  const near = g.foes.find((o) => cellOf(o) === at(43, 60))
  if (near !== undefined) yield* siege(g, group, near, [at(48, 59), at(47, 57)], at(50, 58))
  yield* onward(g, group)
}

/** The tank at the ford is the last one before the village. */
function* onward(g: General, group: Group): Script {
  const far = g.foes.find((o) => nameOf(o) === 'HTNK' && Y(o) > 48)
  if (far !== undefined) yield* siege(g, group, far, [at(36, 58), at(37, 57)], at(39, 59))
  yield* crate(g, group)
}

function* crate(g: General, group: Group): Script {
  const guide = new Guide(g)
  const there = at(11, 53)
  for (; td.Map.Cell(there).Overlay !== td.OVERLAY_NONE; yield) {
    const runner = group.of(/^E1$/)[0] ?? group.of(/^E/)[0] ?? group.of()[0]
    if (runner === undefined) return
    if (td.Frame % 5 !== 0) continue
    // It lies under a house
    const house = td.Map.Cell(there).Cell_Building()
    if (house === null) guide.go(runner, there, 8)
    else for (const man of group.of(/^(ARTY|E3)$/)) guide.hit(man, house)
  }
  // Whoever is left south of the river, when everything else is done
  for (; ; yield) {
    if (td.Frame % 15 !== 0 || g.foes.some((o) => isBuilding(o) && o.Owner() === td.HOUSE_GOOD)) continue
    const foes = g.foes.filter((o) => Y(o) > 48 && g.plan.goal(o))
    if (foes.length > 0) g.march(group.of(), foes, foes)
  }
}

/** The people north and south of the river. The gunboat on it aims at the gun at 58,56 as long as that stands, and at nobody else, so nobody leads that one. */
function sides(g: General, river: number): [Group, Group] {
  const all = g.take(/./)
  for (const man of all) if (nameOf(man) === 'HARV') g.led.delete(man)
  return [new Group(g, all.filter((o) => Y(o) < river && nameOf(o) !== 'HARV')), new Group(g, all.filter((o) => Y(o) >= river && cellOf(o) !== at(58, 56)))]
}

/**
 * Nod has lost a base to GDI, and has two small troops on the two sides of a river. The commando leads those in the north around to the gate of the base and blows up its two towers, and engineers
 * take the refinery while GDI's harvester stands in it. Those in the south fetch the money that lies under a house. With that the base lives, beats who comes, and sends its army to the west wall
 * of GDI's base from tick 30000 on.
 *
 * judge/orders/SCB11EB-won.txt is what it does with seed 1 of the general and difficulty 1, with the general as he was in fede5a8. The war after the base is an even one, and each change of the
 * general lets it end otherwise: as he is now, the base falls with each of the seeds 1 to 8, but none of them wins.
 */
export default function* (g: General): Script {
  yield* g.wait(4)
  let [north, south] = sides(g, 30)
  const way = base(g, north)
  const others = [rear(g, north), village(g, south)]
  let taken = false
  for (let since = Infinity; td.Frame < since + 5; yield) {
    Group.watch()
    if (!taken) {
      const step = way.next()
      if (step.done) [taken, since] = [step.value, step.value ? td.Frame : since]
    }
    for (const plan of others) plan.next()
  }
  // With a base everything begins anew, also for those who were somewhere else
  g.led.clear()
  ;[north, south] = sides(g, 48)
  const plans = [settle(g, north), onward(g, south), grow(g), dig(g), flak(g), assault(g)]
  for (; ; yield) {
    Group.watch()
    for (const plan of plans) plan.next()
  }
}

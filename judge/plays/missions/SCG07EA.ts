import * as td from '../../../src/engine/all.ts'
import { factoryOf } from '../../possible.ts'
import type { Foot, General } from '../general.ts'
import type { Mine } from '../hands.ts'
import type { Script } from '../missions.ts'
import { danger, passable, ways, weaponsOf } from '../paths.ts'
import { alive, apart, cellOf, isAircraft, isBuilding, isInfantry, nameOf } from '../player.ts'

const { STRUCT_CONST: YARD, STRUCT_BARRACKS: BARRACKS, STRUCT_POWER: PLANT, STRUCT_REFINERY: REFINERY, STRUCT_WEAP: FACTORY } = td
const FIGHTERS = /^(E\d|JEEP|MTNK)$/

const BEACH = td.XY_Cell(9, 45)
/** Between the buildings, on the side from which the enemy comes. */
const POST = td.XY_Cell(14, 21)
/** Through the ford and south of the hills to the gate of Nod's base. */
const WAY = [td.XY_Cell(28, 37), td.XY_Cell(37, 30), td.XY_Cell(45, 27)]
/** What Nod makes his army with, and what he would build that again with. */
const SOURCES = ['HAND', 'FACT', 'AFLD', 'PROC']

/** So many tanks begin, and so many follow together. */
const TANKS = { first: 9, more: 2 }
/** With less strength a tank stays at home. */
const WEAK = 100
/** So many soldiers guard the base. */
const GUARDS = 15

const far = (a: Mine, b: Mine): number => a.Distance_Abstract(b) / 256
const nearest = <T extends Mine>(to: Mine, list: readonly T[]): T | undefined => (list.length === 0 ? undefined : list.reduce((a, b) => (far(to, b) < far(to, a) ? b : a)))
const onGround = (foe: Mine): boolean => !isBuilding(foe) && !isAircraft(foe)
const isTank = (man: Mine): boolean => nameOf(man) === 'MTNK'
/** The one with the most others around him. */
const middleOf = (group: readonly Foot[]): Foot => {
  const around = (man: Foot) => group.filter((other) => far(man, other) < 5).length
  return group.reduce((a, b) => (around(b) > around(a) ? b : a))
}

/** Sends somebody to a cell, if he is not on his way to it or near it. */
function send(g: General, man: Foot, cell: number, slack: number): void {
  if (!(td.Target_Legal(man.NavCom) && apart(td.As_Cell(man.NavCom), cell) <= slack) && g.hands.room > 10) g.hands.click([man], cell)
}

/** Four flamethrowers, two buggies and a tank hunt the first squad before its own tanks land. Whoever shoots farther than the enemy keeps away from him. */
function* land(g: General): Script {
  for (; td.Frame < 1500; yield) {
    g.take(FIGHTERS)
    if (td.Frame % 5 !== 0) continue
    const squad = ([...g.led] as Foot[]).filter(alive)
    for (const man of squad) {
      const near = g.foes.filter((foe) => onGround(foe) && apart(cellOf(man), cellOf(foe)) < 9)
      const foe = nearest(man, near)
      if (foe === undefined || (squad.every(isInfantry) && far(man, foe) > weaponsOf(man, foe).range + 0.3)) {
        if (apart(cellOf(man), BEACH) > 2) send(g, man, BEACH, 0)
        continue
      }
      const his = weaponsOf(foe, man).range
      if (his + 0.4 < weaponsOf(man, foe).range && far(man, foe) < his + 0.9) flee(g, man, near)
      else if (man.TarCom !== foe.As_Target()) g.hands.click([man], foe)
    }
  }
}

function flee(g: General, man: Foot, foes: readonly Mine[]): void {
  const here = cellOf(man)
  const { cost } = ways(man)
  const worth = (cell: number) => Math.min(...foes.map(cellOf).map((foe) => Math.hypot(td.Cell_X(cell) - td.Cell_X(foe), td.Cell_Y(cell) - td.Cell_Y(foe)))) - cost[cell]! * 0.2
  const cells = Array.from({ length: 81 }, (_, i) => here + td.MAP_CELL_W * (Math.floor(i / 9) - 4) + (i % 9) - 4).filter((cell) => passable(man, cell) && cost[cell]! < 7)
  const best = cells.reduce((a, b) => (worth(b) > worth(a) ? b : a), here)
  if (best !== here) send(g, man, best, 1)
}

/** Tanks drive over soldiers, and everybody shoots at the rest. Says who has nobody. */
function fight(g: General, men: readonly Foot[], foes: readonly Mine[], reach: number): Foot[] {
  return g.fight([...g.crush(men.filter(isTank), foes, reach), ...men.filter((man) => !isTank(man))], foes, reach)
}

/** Those at home go for whoever comes near a building or a harvester. While nobody does, the tanks clear the west, where the northern Tiberium is, of the enemies who stand about there. */
function guard(g: General, men: readonly Foot[]): void {
  const own = [POST, ...g.buildings.map(cellOf), ...g.men.filter((o) => nameOf(o) === 'HARV').map(cellOf)]
  const foes = g.foes.filter(onGround)
  const threats = foes.filter((foe) => own.some((cell) => apart(cell, cellOf(foe)) < 8))
  let free = fight(g, men, threats, 30)
  const tanks = threats.length > 0 ? [] : men.filter((man) => isTank(man) && man.Strength >= WEAK)
  const prey = foes.filter((foe) => td.Cell_X(cellOf(foe)) < 22 && td.Cell_Y(cellOf(foe)) >= 8 && td.Cell_Y(cellOf(foe)) < 36)
  const next = tanks.length === 0 ? undefined : nearest(tanks[0]!, prey)
  if (next !== undefined) {
    for (const tank of fight(g, tanks, prey, 7)) send(g, tank, cellOf(next), 3)
    free = free.filter((man) => !tanks.includes(man))
  }
  for (const man of free) if (apart(cellOf(man), POST) > 3 && !td.Target_Legal(man.NavCom)) g.hands.click([man], POST)
}

/** The general trains soldiers only from what is left over, and here the base cannot do without them. */
function recruit(g: General, guards: number): void {
  if (guards >= GUARDS || g.count(BARRACKS) === 0 || factoryOf(td.RTTI_INFANTRYTYPE) !== null || g.house.Available_Money() < 60) return
  g.hands.give('PRODUCE', td.RTTI_INFANTRYTYPE, g.dice.chance(60) ? td.INFANTRY_E2 : td.INFANTRY_E1)
}

/** Leads tanks from place to place, and waits at each for the last one. Then into the base. */
function* assault(g: General, crew: readonly Foot[], order: string[]): Script {
  for (const place of WAY) {
    for (const since = td.Frame; td.Frame < since + 3000 && crew.some(alive); yield) {
      if (td.Frame % 10 !== 0) continue
      const tanks = crew.filter(alive)
      if (tanks.filter((tank) => apart(cellOf(tank), place) <= 4).length >= tanks.length * 0.8) break
      const middle = middleOf(tanks)
      const free = g.fight(tanks, g.foes.filter((foe) => onGround(foe) && apart(cellOf(foe), cellOf(middle)) < 10), 6)
      const way = ways(middle, danger(g.foes.filter(isBuilding), middle), 0.1).to(place)
      const together = tanks.filter((tank) => far(tank, middle) < 5).length >= tanks.length * 0.7
      const step = way[Math.min(way.length - 1, together ? 8 : 1)] ?? place
      for (const tank of free) if (apart(cellOf(tank), step) > 2) send(g, tank, step, 2)
    }
  }
  for (; crew.some(alive); yield) if (td.Frame % 10 === 0) raze(g, crew.filter(alive), order)
}

/** Six of ten tanks break down the building that counts the most, and the others keep Nod's army away from them. Whoever has a soldier near him drives over him. */
function raze(g: General, tanks: readonly Foot[], order: string[]): void {
  const foes = g.foes.filter((foe) => !isAircraft(foe) && g.plan.goal(foe))
  if (foes.length === 0) return
  // When the barracks are down, the yard comes before those that it builds anew
  if (order[0] === 'HAND' && !foes.some((foe) => nameOf(foe) === 'HAND')) order.push(order.shift()!)
  const middle = middleOf(tanks)
  const rank = (foe: Mine) => (order.includes(nameOf(foe)) ? 40 * (order.length - order.indexOf(nameOf(foe))) : 0) - far(middle, foe) - (isBuilding(foe) ? 0 : 1000)
  const goal = foes.reduce((a, b) => (rank(b) > rank(a) ? b : a))
  const guns = foes.filter((foe) => foe.Is_Weapon_Equipped() && !isInfantry(foe) && nameOf(foe) !== 'SAM')
  const taken = new Set<number>()
  let wreckers = Math.floor(tanks.length * 0.6)
  for (const tank of [...tanks].sort((a, b) => far(a, goal) - far(b, goal))) {
    if (g.hands.room < 10) return
    const soldier = nearest(tank, foes.filter((foe) => isInfantry(foe) && far(tank, foe) < 3 && !taken.has(cellOf(foe)) && passable(tank, cellOf(foe))))
    if (soldier !== undefined) {
      taken.add(cellOf(soldier))
      send(g, tank, cellOf(soldier), 0)
      continue
    }
    const target = far(tank, goal) < 9 && wreckers-- > 0 ? goal : (nearest(tank, guns.filter((foe) => far(tank, foe) < 6)) ?? goal)
    if (tank.TarCom !== target.As_Target()) g.hands.click([tank], target)
  }
}

/**
 * Nod's soldiers burn every crowd of ours at his barracks, but they do not run away from tanks. So the base holds out between the two fields of Tiberium, one refinery at each, until nine
 * tanks are there. They drive over the soldiers at the gate and break down first what makes new ones. Those that are built meanwhile follow in pairs, and in the end everybody goes.
 */
export default function* (g: General): Script {
  const { plan } = g
  Object.assign(plan, { attack: false, heal: false, infantry: 0, crowd: 0, artillery: 0, harvesters: 2, order: [PLANT, BARRACKS, REFINERY, REFINERY, PLANT, FACTORY] })
  plan.near = { [YARD]: td.XY_Cell(11, 21), [PLANT]: td.XY_Cell(8, 18), [BARRACKS]: td.XY_Cell(13, 17), [REFINERY]: td.XY_Cell(8, 27), [FACTORY]: td.XY_Cell(12, 26) }
  // Also the technicians who leave a building that he sold
  plan.goal = (foe) => foe.House.Class.House === td.HOUSE_BAD
  yield* land(g)
  const away = new Set<Foot>()
  const waves: Script[] = []
  const order = [...SOURCES]
  for (; g.foes.some((foe) => SOURCES.includes(nameOf(foe))); yield) {
    for (const wave of waves) wave.next()
    if (g.count(PLANT) > 0) plan.near[PLANT] = td.XY_Cell(13, 23)
    if (g.count(REFINERY) > 0) plan.near[REFINERY] = td.XY_Cell(9, 6)
    if (td.Frame % 10 !== 0) continue
    g.take(FIGHTERS)
    const home = ([...g.led] as Foot[]).filter((man) => alive(man) && !away.has(man))
    const ready = home.filter((man) => isTank(man) && man.Strength > WEAK)
    if (ready.length >= (waves.length === 0 ? TANKS.first : TANKS.more)) {
      for (const tank of ready) away.add(tank)
      waves.push(assault(g, ready, order))
    }
    const guards = home.filter((man) => !away.has(man))
    guard(g, guards)
    recruit(g, guards.filter(isInfantry).length)
  }
  // Nobody new comes any more, and the general goes with all he has
  g.led.clear()
  Object.assign(plan, { attack: true, wave: 1 })
}

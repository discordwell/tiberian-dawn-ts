import * as td from '../../../src/engine/all.ts'
import { factoryOf } from '../../possible.ts'
import type { Foot, General } from '../general.ts'
import type { Mine } from '../hands.ts'
import type { Script } from '../missions.ts'
import { alive, apart, cellOf, isBuilding, nameOf } from '../player.ts'

const at = td.XY_Cell
/** Beside the Tiberium in front of the base. All of Nod's ways lead by. */
const HOME = at(15, 44)
/** The two turrets nearest to the base. The people of the start take them before the first attack. */
const NEAR = [at(14, 31), at(11, 24)]
/** The turrets between the bases. Behind the last two lies the only other field that harvesters can reach. */
const OUTPOSTS = [at(24, 38), at(30, 28), at(21, 24), at(16, 14), at(8, 9)]
/** To the gate, and no nearer than its turrets and the obelisk reach. */
const WAY = [at(21, 36), at(27, 30), at(29, 22), at(35, 20)]
/** What makes soldiers, and what makes buildings. */
const [HAND, YARD] = [at(53, 10), at(58, 13)]
/** The obelisk, the two turrets of the gate, and then those that replace what is lost. */
const FIRST = [at(45, 12), at(43, 17), at(40, 12), HAND, YARD]
const THEN = [at(51, 14), at(55, 14), at(53, 14), at(56, 10), at(58, 10), at(56, 7), at(58, 7), at(50, 10)]
const WHOLE = 10

const health = (man: Foot): number => man.Strength / man.Class_Of().MaxStrength

/**
 * Nod has to lose everything. He has 10000 credits and an obelisk behind the only gate, but he sits still until somebody comes near it. The Tiberium around the base pays for ten tanks and is gone
 * at tick 14000. So the construction yard is sold for three more once the base stands. The tanks take the turrets between the bases, where a part of Nod's vehicles comes out to them, and are
 * repaired. Then they go through the gate together, and shoot at nothing else until the obelisk, the Hand of Nod and his yard are gone.
 */
export default function* (g: General): Script {
  const { hands, plan } = g
  const enemy = plan.goal
  let west = false
  Object.assign(plan, { attack: false, harvesters: 2, infantry: 0, crowd: 0 })
  plan.order = [td.STRUCT_CONST, td.STRUCT_POWER, td.STRUCT_REFINERY, td.STRUCT_REFINERY, td.STRUCT_WEAP, td.STRUCT_BARRACKS, td.STRUCT_POWER, td.STRUCT_REPAIR]
  plan.ore = (cell) => td.Cell_Y(cell) > 34 || (west && td.Cell_X(cell) < 14 && td.Cell_Y(cell) > 14)

  const group = new Set<Foot>()
  const patients = new Set<Foot>()
  let phase: 'start' | 'home' | 'outposts' | 'way' | 'storm' = 'start'
  let leg = 0
  let since = 0
  const go = (man: Foot, cell: number, wide: number) => hands.click([man], cell + (td.Frame % wide) - (wide >> 1) + td.MAP_CELL_W * ((Math.floor(td.Frame / wide) % wide) - (wide >> 1)))
  const shoot = (who: readonly Foot[], goal: Mine) => {
    for (const man of who) if (man.TarCom !== goal.As_Target() && (!td.Target_Legal(man.NavCom) || td.Frame % 60 === 2)) hands.click([man], goal)
  }

  for (; ; yield) {
    g.take(/^(MTNK|JEEP|E[123])$/)
    if (td.Frame % 15 !== 2) continue
    const army = ([...g.led] as Foot[]).filter(alive)
    const tanks = army.filter((o) => nameOf(o) === 'MTNK')
    const foes = g.foes.filter(enemy)
    const moving = foes.filter((foe) => !isBuilding(foe))
    const standing = (cells: readonly number[]) => cells.map((cell) => foes.find((foe) => isBuilding(foe) && cellOf(foe) === cell)).find((foe) => foe !== undefined)
    const [yard, shop] = [td.STRUCT_CONST, td.STRUCT_REPAIR].map((type) => g.buildings.find((b) => b.Class.Type === type))
    for (const man of group) if (!alive(man)) group.delete(man)

    // Not before the gun is dead that comes from the south at tick 6300 and shoots at a power plant
    const stands = plan.order.every((type) => g.count(type) >= plan.order!.filter((o) => o === type).length)
    if (td.Frame > 7000 && yard && stands && factoryOf(td.RTTI_BUILDINGTYPE) === null) hands.give('SELL', yard.As_Target())
    if (army.filter((o) => nameOf(o) === 'E1').length < 4 && factoryOf(td.RTTI_INFANTRYTYPE) === null) hands.give('PRODUCE', td.RTTI_INFANTRYTYPE, td.INFANTRY_E1)

    // Damaged tanks go to the workshop, one after the other: who asks for it while somebody is inside only stands about
    for (const man of patients) if (!alive(man) || !shop || health(man) > 0.97) patients.delete(man)
    if (shop) for (const man of tanks) if (health(man) < (!group.has(man) ? 0.9 : phase === 'outposts' ? 0.45 : 0)) patients.add(man)
    for (const man of patients) {
      group.delete(man)
      if (man.In_Radio_Contact()) continue
      if (apart(cellOf(man), cellOf(shop!)) > 6) {
        if (!td.Target_Legal(man.NavCom)) go(man, HOME, 5)
      } else if (!shop!.In_Radio_Contact() && ![...patients].some((o) => o.NavCom === shop!.As_Target())) hands.click([man], shop!)
    }
    // To repair one is cheaper than to make one
    plan.train = ![...patients].some((man) => man.In_Radio_Contact())

    const home = army.filter((o) => !group.has(o) && !patients.has(o))
    const own = [...g.buildings, ...(phase === 'start' ? g.men.filter((o) => nameOf(o) === 'HARV') : [])].map(cellOf)
    const threats = moving.filter((foe) => own.some((cell) => apart(cell, cellOf(foe)) < 9))
    if (phase === 'start') {
      const gun = standing(NEAR)
      if (gun === undefined || td.Frame > 1500) phase = 'home'
      else if (threats.length > 0) g.fight(home, threats, 30)
      else g.march(home, foes, [gun])
      continue
    }
    for (const man of g.fight(home, threats, 18)) if (apart(cellOf(man), HOME) > 4 && !td.Target_Legal(man.NavCom)) go(man, HOME, 3)

    west ||= standing([...NEAR, ...OUTPOSTS]) === undefined
    if (west) plan.harvesters = 3
    const ready = home.filter((o) => nameOf(o) === 'MTNK')
    const outpost = standing(OUTPOSTS)
    const beaten = !standing([HAND]) || !standing([YARD])
    if (phase === 'home') {
      const enough = outpost ? ready.length >= 9 : beaten ? ready.length >= 4 : ready.length >= WHOLE && (patients.size === 0 || (td.Frame - since > 4000 && ready.length >= WHOLE + 2))
      if (enough) {
        for (const man of ready) group.add(man)
        ;[phase, leg, since] = [outpost ? 'outposts' : 'way', 0, td.Frame]
      }
    }
    const men = [...group]
    if (men.length === 0) phase = 'home'
    const outside = moving.filter((foe) => td.Cell_X(cellOf(foe)) < 39 || td.Cell_Y(cellOf(foe)) > 18)
    if (phase === 'outposts') {
      if (outpost && men.length >= 3) shoot(g.fight(men, outside, 6), outpost)
      else {
        group.clear()
        ;[phase, since] = ['home', td.Frame]
      }
    }
    if (phase === 'way') {
      const [goal, last] = [WAY[leg]!, leg === WAY.length - 1]
      for (const man of g.fight(men, outside, 6)) if (apart(cellOf(man), goal) > 2 && (!td.Target_Legal(man.NavCom) || apart(td.As_Cell(man.NavCom), goal) > 2)) go(man, goal, 3)
      const there = men.filter((man) => apart(cellOf(man), goal) <= (last ? 5 : 4)).length
      if (there >= men.length * (last ? 0.9 : 0.6) || td.Frame - since > 1500) {
        since = td.Frame
        if (last) phase = 'storm'
        else leg++
      }
    }
    if (phase === 'storm') {
      // Who was made or repaired since then follows
      for (const man of ready) group.add(man)
      const first = standing(FIRST)
      const goal = first ?? standing(THEN)
      if (goal === undefined) break
      shoot(first ? men : g.fight(men, moving, 5), goal)
    }
  }
  // The general finds what is left
  g.led.clear()
  Object.assign(plan, { attack: true, train: true, wave: 1 })
}

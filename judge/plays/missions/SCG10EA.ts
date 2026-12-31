// Everything of Nod has to go. His soldiers come only when a trigger calls them, so there is time: the base stands between the fields in the north, two guns beside them fall first, and the money
// becomes tanks. His base has endless money, and his yard builds again whatever falls, the obelisk within 1800 ticks. But the yard stands beside a pass that leads around the base in the east, and
// tanks shoot at it from there over cliff and wall. So eighteen tanks go at once, most of them for the obelisk and six for the yard, and then his base becomes smaller with each attack.
// The kept play is that of `-player 6`. Other seeds win too, later.

import * as td from '../../../src/engine/all.ts'
import { factoryOf } from '../../possible.ts'
import type { Foot, General, Script } from '../general.ts'
import type { Mine } from '../hands.ts'
import { danger, ways } from '../paths.ts'
import { alive, apart, cellOf, isBuilding, isInfantry, nameOf } from '../player.ts'

/** Leads some people against one gun after another. */
function* clear(g: General, men: readonly Foot[], cells: readonly number[]): Script {
  for (const cell of cells) {
    const gun = g.foes.find((foe) => cellOf(foe) === cell)
    if (gun === undefined) continue
    yield* g.walk(men.filter((o) => alive(o) && nameOf(o) === 'E2').concat(men.filter(alive)), cell, { near: 7, fear: 0 })
    // Its shells do little to soldiers, so they go first
    const soldiers = men.filter(isInfantry)
    yield* g.press(soldiers, gun, () => soldiers.some((o) => alive(o) && o.In_Range_Object_Int(gun, 0)))
    yield* g.press(men, gun)
  }
  for (const man of men) g.led.delete(man)
}

/** The pass east of the enemy's base, from where tanks shoot over his wall. */
const PASS = [57, 58, 59, 60].flatMap((x) => Array.from({ length: 18 }, (_, i) => td.XY_Cell(x, 43 + i)))

/** Drives each one to a cell of his own in the pass, around the guns, and lets them shoot at a building from there. */
function* shell(g: General, men: readonly Foot[], on: Mine): Script {
  const from = PASS.toSorted((a, b) => td.Distance_Cell(a, cellOf(on)) - td.Distance_Cell(b, cellOf(on)))
  while (alive(on) && men.some(alive)) {
    const close = g.foes.filter((foe) => !isBuilding(foe) && foe.Is_Weapon_Equipped())
    for (const [i, man] of g.fight(men.filter(alive), close, PASS.includes(cellOf(men.find(alive)!)) ? 5 : 0).entries()) {
      if (man.In_Range_Object_Int(on, 0)) {
        if (man.TarCom !== on.As_Target()) g.hands.click([man], on)
      } else if (!td.Target_Legal(man.NavCom) || apart(td.As_Cell(man.NavCom), cellOf(man)) < 4) {
        const way = ways(man, danger(g.foes.filter(isBuilding), man), 0.2).to(from[i]!)
        if (way.length > 0) g.hands.click([man], way[Math.min(12, way.length - 1)]!)
      }
    }
    yield* g.wait(15)
  }
}

/** Where harvesters live: not on the field before the enemy's base, nor where his soldiers walk up and down. */
const safe = (cell: number): boolean => td.Cell_X(cell) < 24 || td.Cell_Y(cell) < 30

/** Keeps the harvesters on the safe fields, and trains some soldiers beside the tanks. */
function* supply(g: General): Script {
  for (;;) {
    for (const man of g.men as Foot[]) {
      if (nameOf(man) !== 'HARV' || man.In_Radio_Contact() || safe(td.Target_Legal(man.NavCom) ? td.As_Cell(man.NavCom) : cellOf(man))) continue
      const guns = danger(g.foes.filter(isBuilding), man)
      const { cost } = ways(man, guns, 5)
      let best = -1
      for (let cell = 0; cell < td.MAP_CELL_TOTAL; cell++) if (cost[cell]! < (best < 0 ? Infinity : cost[best]!) && safe(cell) && guns[cell] === 0 && td.Map.Cell(cell).Land_Type() === td.LAND_TIBERIUM) best = cell
      if (best >= 0) g.hands.click([man], best)
    }
    if (g.house.Available_Money() > 100 && g.count(td.STRUCT_REPAIR) > 0 && g.men.filter(isInfantry).length < 8 && factoryOf(td.RTTI_INFANTRYTYPE) === null) g.hands.give('PRODUCE', td.RTTI_INFANTRYTYPE, td.INFANTRY_E1)
    yield* g.wait(20)
  }
}

/** Waits for so many tanks, and sends each one that is damaged to the workshop, until nearly all are whole or there is no money for it. */
function* mend(g: General, number: number): Script {
  for (let poor = 0; ; ) {
    poor = g.house.Available_Money() < 20 ? poor + 1 : 0
    const tanks = g.men.filter((o) => nameOf(o) === 'MTNK') as Foot[]
    const shop = g.buildings.find((b) => b.Class.Type === td.STRUCT_REPAIR)
    const damaged = tanks.filter((o) => o.Strength < o.Class_Of().MaxStrength * 0.9).sort((a, b) => Number(g.led.has(b)) - Number(g.led.has(a)))
    if (tanks.length >= number && (damaged.length < 3 || poor > 100) || poor > 500) return
    for (const man of g.led) if (!damaged.slice(0, 2).includes(man as Foot)) g.led.delete(man)
    if (shop !== undefined) for (const man of damaged.slice(0, 2)) {
      g.led.add(man)
      if (!man.In_Radio_Contact() && !td.Target_Legal(man.NavCom)) g.hands.click([man], shop)
    }
    yield* g.wait(20)
  }
}

/** Everybody waits at a cell until the army is there. Then most go for the obelisk at once: it kills with each shot, but it needs time between two of them. A few drive past it to the yard. */
function* storm(g: General, from: number): Script {
  const army = g.take(/^(E1|E2|MTNK)$/)
  const late = () => army.filter((o) => alive(o) && apart(cellOf(o), from) > 5)
  for (let i = 0; i < 4000 && late().length > army.length * 0.15; i++) {
    if (i % 100 === 0) for (const man of late()) g.hands.click([man], from)
    yield
  }
  const [tower, yard] = [/^OBLI$/, /^FACT$/].map((name) => g.foes.find((o) => name.test(nameOf(o))))
  const few = yard === undefined ? [] : army.filter((o) => alive(o) && !isInfantry(o)).sort((a, b) => b.Strength - a.Strength).slice(0, 6)
  const most = army.filter((o) => !few.includes(o))
  const attack = function* (): Script {
    for (let i = 0; tower !== undefined && alive(tower) && most.some(alive); i++) {
      // The slow soldiers first
      if (i % 30 === 0) for (const man of most) if (alive(man) && (i > 90 || isInfantry(man)) && !td.Target_Legal(man.TarCom)) g.hands.click([man], tower)
      yield
    }
    for (const man of most) g.led.delete(man)
  }
  const pass = function* (): Script {
    yield* g.wait(300)
    if (yard !== undefined) yield* shell(g, few, yard)
    for (const man of few) g.led.delete(man)
  }
  yield* g.together(attack(), pass())
}

/** What the general does until the enemy is beaten. */
function* war(g: General): Script {
  const { plan } = g
  const { goal } = plan
  const { STRUCT_POWER: NUKE, STRUCT_REFINERY: PROC, STRUCT_WEAP: WEAP, STRUCT_REPAIR: FIX, STRUCT_BARRACKS: PYLE } = td
  Object.assign(plan, { crush: false, attack: false, harvesters: 3, infantry: 0, wave: 12, rally: td.XY_Cell(45, 16), order: [NUKE, PROC, PROC, WEAP, NUKE, PYLE] })
  Object.assign(plan.near, { [td.STRUCT_CONST]: td.XY_Cell(45, 14), [PROC]: td.XY_Cell(50, 14), [WEAP]: td.XY_Cell(48, 18), [NUKE]: td.XY_Cell(41, 16) })
  // The outposts before the base
  const outside = (foe: Mine) => goal(foe) && td.Cell_Y(cellOf(foe)) < 44
  plan.goal = outside
  const tanks = () => g.men.filter((o) => nameOf(o) === 'MTNK').length
  yield* clear(g, g.take(/^(E1|E2|MTNK|JEEP)$/), [td.XY_Cell(55, 16), td.XY_Cell(48, 22)])
  plan.rally = td.XY_Cell(51, 19)
  while (g.count(PYLE) === 0) yield
  while (tanks() < 9) yield
  plan.order = [NUKE, PROC, PROC, WEAP, NUKE, PYLE, NUKE, FIX]
  yield* clear(g, g.take(/^(E1|E2|MTNK)$/), [td.XY_Cell(58, 27), td.XY_Cell(48, 31)])
  while (tanks() < 14 || g.count(FIX) === 0) yield
  Object.assign(plan, { crush: true, attack: true })
  while (g.foes.some((foe) => isBuilding(foe) && outside(foe))) yield
  yield* g.wait(3000)
  Object.assign(plan, { attack: false, rally: td.XY_Cell(46, 19) })
  // Without the yard nothing comes back
  for (let number = 18; g.foes.some((foe) => /^(FACT|OBLI)$/.test(nameOf(foe))); number = 10) {
    yield* mend(g, number)
    yield* storm(g, td.XY_Cell(30, 41))
  }
  // Whatever is near until his guns are gone, then where he gets soldiers and tanks, then the rest. With few tanks they go home and wait for others
  for (const [aim, end] of [[/./, /^GUN$/], [/^HAND$/, /^HAND$/], [/^AFLD$/, /^AFLD$/], [/./, /./]] as const) {
    const left = () => g.foes.some((foe) => isBuilding(foe) && goal(foe) && end.test(nameOf(foe)))
    while (left()) {
      if (tanks() < 5) {
        Object.assign(plan, { attack: false, goal: (foe: Mine) => goal(foe) && !isBuilding(foe) })
        g.take(/^(E1|E2|MTNK)$/)
        yield* g.wait(20)
        g.led.clear()
        yield* mend(g, 9)
      }
      Object.assign(plan, { attack: true, wave: 1, goal: (foe: Mine) => goal(foe) && (aim.test(nameOf(foe)) || !isBuilding(foe)) })
      while (left() && tanks() > 4) yield
    }
  }
}

export default function* (g: General): Script {
  yield* g.together(war(g), supply(g))
}

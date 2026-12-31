import * as td from '../../../src/engine/all.ts'
import { factoryOf } from '../../possible.ts'
import type { Foot, General } from '../general.ts'
import type { Script } from '../missions.ts'
import { alive, apart, cellOf, nameOf, onMap } from '../player.ts'

const FIGHTERS = /^(E1|E2|JEEP|MTNK)$/

/** A crowd goes to a place, shoots at whoever comes near, and waits there for its last man. */
function* gather(g: General, crowd: readonly Foot[], x: number, y: number): Script {
  const cell = td.XY_Cell(x, y)
  for (let t = 0; t < 150; t++) {
    const men = crowd.filter(alive)
    const free = g.fight(men, g.foes.filter((foe) => foe.Is_Weapon_Equipped() && nameOf(foe) !== 'SAM'), 7)
    for (const man of free) {
      const there = td.Target_Legal(man.NavCom) ? td.As_Cell(man.NavCom) : cellOf(man)
      if (apart(there, cell) > 2) g.hands.click([man], onMap(x + g.dice.below(5) - 2, y + g.dice.below(5) - 2))
    }
    if (free.length >= men.length * 0.8 && men.filter((man) => apart(cellOf(man), cell) <= 4).length >= men.length * 0.85) break
    yield* g.wait(10)
  }
}

/**
 * His people land far away from their ruined base, and until somebody is there the mission is lost with the last of them. The base has no yard, and its works make neither tanks nor
 * harvesters. So he sells them, and takes the enemy's yard, airstrip and barracks with engineers, behind a crowd of soldiers.
 */
export default function* (g: General): Script {
  const { hands, plan } = g
  Object.assign(plan, { attack: false, train: false, repair: false })
  const [cars, men] = [g.take(/^(MTNK|JEEP)$/), g.take(/^E\d$/)]
  const [carrier] = g.take(/^APC$/) as [Foot]
  // The enemy hunts them. Together, where they stand, they beat all who come
  for (let t = 0; t < 120; t++) {
    g.fight([...cars, carrier, ...men].filter(alive), g.foes, 6)
    yield* g.wait(10)
  }
  const riders = [...men].sort((a, b) => nameOf(b).localeCompare(nameOf(a))).slice(0, 5)
  yield* g.press(riders, carrier)
  const others = [...cars, carrier, ...men.filter((man) => !riders.includes(man))]
  for (const [x, y] of [[12, 21], [12, 30], [11, 41], [11, 50], [17, 56], [29, 56]] as const) yield* g.walk(others, td.XY_Cell(x, y), { near: 2, fear: 0.05 })
  yield* g.walk([carrier], td.XY_Cell(32, 57))
  hands.click([carrier], carrier)
  while (carrier.Cargo.How_Many() > 0 || g.buildings.length < 5) yield
  for (const man of [...cars, ...men]) g.led.delete(man)

  const sell = (name: string, most = 9) => {
    for (const b of g.buildings.filter((o) => nameOf(o) === name).slice(0, most)) hands.give('SELL', b.As_Target())
  }
  sell('WEAP')
  sell('SILO')
  sell('NUKE', 1)
  const engineers: Foot[] = []
  const army = () => g.men.filter((o) => FIGHTERS.test(nameOf(o)))
  while (engineers.length < 4 || army().length < 30) {
    const engineer = engineers.length < 4 && army().length >= 12 + 6 * engineers.length
    if (factoryOf(td.RTTI_INFANTRYTYPE) === null) hands.give('PRODUCE', td.RTTI_INFANTRYTYPE, engineer ? td.INFANTRY_E7 : g.dice.chance(25) ? td.INFANTRY_E2 : td.INFANTRY_E1)
    engineers.push(...g.take(/^E6$/))
    yield* g.wait(10)
  }
  plan.train = true
  yield* g.press(engineers, carrier)
  const crowd = g.take(FIGHTERS)
  // Before the ford, behind it, out of reach of the guns at the gate, and inside
  let last = cellOf(carrier)
  for (const [x, y] of [[50, 51], [53, 43], [48, 35], [48, 25]] as const) {
    yield* g.together(gather(g, crowd, x, y), g.walk([carrier], last, { near: 2, shoot: false }))
    last = td.XY_Cell(x, y)
  }
  yield* g.walk([carrier], last, { near: 2, shoot: false })
  for (const man of crowd) g.led.delete(man)
  Object.assign(plan, { attack: true, repair: true, wave: 12, infantry: 40, crowd: 45 })
  hands.click([carrier], carrier)
  const goals = ['FACT', 'AFLD', 'HAND', 'PROC'].map((name) => g.find(new RegExp(`^${name}$`)))
  yield* g.together(...engineers.map(function* (man, i) {
    const goal = goals[i]
    while (carrier.Cargo.How_Many() > 0 && !alive(man)) yield
    if (!alive(man) || goal === undefined) return
    yield* g.walk([man], cellOf(goal), { near: 2, shoot: false, until: () => !alive(goal) })
    yield* g.press([man], goal)
    if (i === 0) sell('FACT')
  }))
  g.led.delete(carrier)
}

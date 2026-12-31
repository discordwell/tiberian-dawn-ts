import * as td from '../../../src/engine/all.ts'
import type { Foot, General } from '../general.ts'
import type { Script } from '../missions.ts'
import { beside, danger, ways } from '../paths.ts'
import { alive, apart, cellOf, HARMLESS, isBuilding, nameOf } from '../player.ts'

const TANKS = 10
const HOME = td.XY_Cell(15, 27)
const WEST_GATE = td.XY_Cell(39, 44)
/** Behind the north gate, where the village begins. */
const VILLAGE = td.XY_Cell(48, 31)

/** The villagers have to die. GDI does not, but the only way to the village leads through its base: in at the west gate, out at the north gate. */
export default function* (g: General): Script {
  // The first people stay at home, where GDI attacks all the time. Every refinery brings a harvester
  Object.assign(g.plan, { attack: false, guns: 0, infantry: 16, refineries: 3, goal: (foe) => !HARMLESS.test(nameOf(foe)) } satisfies Partial<General['plan']>)
  g.plan.order = [td.STRUCT_POWER, td.STRUCT_REFINERY, td.STRUCT_REFINERY, td.STRUCT_HAND, td.STRUCT_POWER, td.STRUCT_AIRSTRIP, td.STRUCT_REFINERY]
  for (;;) {
    while (g.men.filter((o) => nameOf(o) === 'LTNK').length < TANKS) yield
    const tanks = g.take(/^LTNK$/)
    yield* advance(g, tanks, HOME)
    yield* advance(g, tanks, WEST_GATE)
    yield* storm(g, tanks)
  }
}

/** Those who live. The heap gives the place of a dead one to somebody new, of whatever house. */
const living = (g: General, tanks: readonly Foot[]): Foot[] => tanks.filter((man) => alive(man) && g.led.has(man) && g.mine(man))
const goesTo = (man: Foot, cell: number): boolean => td.Target_Legal(man.NavCom) && apart(td.As_Cell(man.NavCom), cell) <= 2

/** Leads the tanks to a cell, all together, and lets them fight whoever is near the way. */
function* advance(g: General, tanks: readonly Foot[], cell: number): Script {
  for (let men = living(g, tanks); men.length > 0; men = living(g, tanks)) {
    if (td.Frame % 15 === 0) {
      const around = (man: Foot) => men.filter((other) => apart(cellOf(man), cellOf(other)) < 6).length
      const middle = men.reduce((best, man) => (around(man) > around(best) ? man : best))
      const together = around(middle) >= men.length * 0.8
      if (together && apart(cellOf(middle), cell) <= 4) return
      const found = ways(middle, danger(g.foes, middle), 0.1)
      // Nobody drives after somebody who stands behind a river
      const near = (foe: td.TechnoClass) => !isBuilding(foe) && apart(cellOf(foe), cellOf(middle)) < 9 && found.cost[beside(found, cellOf(foe), 2)]! < 12
      const free = g.fight(men, g.foes.filter((foe) => foe.Is_Weapon_Equipped() && (near(foe) || men.some((man) => man.In_Range_Object_Int(foe, 0)))), 8)
      const way = found.to(beside(found, cell, 1))
      const next = way[Math.min(way.length - 1, together ? 7 : 1)] ?? cellOf(middle)
      for (const man of free) if (apart(cellOf(man), next) > 2 && !goesTo(man, next)) g.hands.click([man], next)
    }
    yield
  }
}

/** Drives the tanks through the base without a stop, and each one that gets to the village after a villager of his own. */
function* storm(g: General, tanks: readonly Foot[]): Script {
  const through = new Set<Foot>()
  for (let men = living(g, tanks); men.length > 0; men = living(g, tanks)) {
    if (td.Frame % 15 === 0) {
      const villagers = g.foes.filter((foe) => /^C\d+$/.test(nameOf(foe)))
      const hunted = new Set(men.map((man) => man.TarCom))
      for (const man of men) {
        if (td.Cell_Y(cellOf(man)) <= td.Cell_Y(VILLAGE) + 1) through.add(man)
        if (!through.has(man)) {
          if (!goesTo(man, VILLAGE)) g.hands.click([man], VILLAGE)
          continue
        }
        if (villagers.some((one) => one.As_Target() === man.TarCom)) continue
        const { cost } = ways(man)
        const [one] = villagers.filter((o) => villagers.length < men.length || !hunted.has(o.As_Target())).sort((a, b) => cost[cellOf(a)]! - cost[cellOf(b)]!)
        if (one === undefined) continue
        hunted.add(one.As_Target())
        g.hands.click([man], one)
      }
    }
    yield
  }
}

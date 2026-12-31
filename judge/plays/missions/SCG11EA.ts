import * as td from '../../../src/engine/all.ts'
import type { Foot, General } from '../general.ts'
import type { Script } from '../missions.ts'
import { alive, apart, cellOf, isBuilding, isInfantry, nameOf } from '../player.ts'

const at = (x: number, y: number): number => td.XY_Cell(x, y)

/**
 * Delphi stands on a ledge that only a helicopter reaches, and it comes when somebody sets foot on the land between him and the wall in the east of the enemy's base. The only way there leads
 * through that base. Its obelisk and its turrets do little to soldiers, so some forty of them run through it, from the gate in the west to that wall, while the enemy has made few of his own.
 */
export default function* (g: General): Script {
  const { hands } = g
  Object.assign(g.plan, {
    attack: false,
    order: [td.STRUCT_POWER, td.STRUCT_BARRACKS],
    // Grenades break the wall, rifles are better against soldiers
    soldiers: ['E2', 'E1'],
    crowd: 60,
    spare: (foe: td.TechnoClass) => nameOf(foe) === 'SAM',
  })
  const [delphi] = g.take(/^DELPHI$/) as [Foot]
  let crew: readonly Foot[] = []
  const soldiers = () => {
    g.take(/^[EC]\d+$/)
    return (g.men as Foot[]).filter((o) => isInfantry(o) && o !== delphi && !crew.includes(o))
  }
  const near = (o: td.ObjectClass, cell: number, far: number) => apart(cellOf(o), cell) <= far

  /** They fight whoever comes near, and step aside when a tank is about to run them over. */
  function* fight(who: readonly Foot[], until: () => boolean): Script {
    while (who.some(alive) && !until()) {
      if (td.Frame % 5 === 0) g.fight(who.filter(alive), g.foes.filter((foe) => !isBuilding(foe)), 5)
      const tanks = td.Frame % 30 === 0 ? g.foes.filter((foe) => nameOf(foe) === 'LTNK') : []
      const under = who.filter((man) => alive(man) && tanks.some((tank) => man.Distance_Abstract(tank) < 0x160))
      if (under.length > 0) hands.key(under, 'SCATTER')
      yield
    }
  }

  /** Everybody goes to a place, until `share` of them are there. On the way they fight whoever is near, unless they shall run. */
  function* go(x: number, y: number, share: number, run = false): Script {
    const there = (man: Foot, far: number) => near(man, at(x, y), far)
    for (;;) {
      const who = soldiers()
      if (who.length > 0 && who.filter((man) => there(man, 3)).length >= who.length * share) return
      if (td.Frame % 10 === 0) {
        for (const man of run ? who : g.fight(who, g.foes.filter((foe) => foe.Is_Weapon_Equipped()), 5)) {
          const going = td.Target_Legal(man.NavCom) && apart(td.As_Cell(man.NavCom), at(x, y)) <= 2
          if (!going && !there(man, 1)) hands.click([man], at(x + g.dice.below(3) - 1, y + g.dice.below(3) - 1))
        }
      }
      yield
    }
  }

  /** The yard has done its work when the barracks stand, and is worth more than twenty soldiers. */
  function* sell(): Script {
    for (;;) {
      const yard = g.buildings.find((b) => nameOf(b) === 'FACT')
      if (yard !== undefined && g.count(td.STRUCT_BARRACKS) > 0 && hands.give('SELL', yard.As_Target())) return
      yield
    }
  }

  /** Four rocket soldiers stand on the helicopter's way home. Grenades are the right thing for them. */
  function* clear(): Script {
    for (const cell of [at(50, 34), at(54, 45)]) {
      const nest = () => g.foes.filter((foe) => nameOf(foe) === 'E3' && near(foe, cell, 6))
      while (crew.some(alive) && nest().length > 0) {
        if (td.Frame % 10 === 0) for (const man of g.fight(crew.filter(alive), nest(), 5)) if (!td.Target_Legal(man.NavCom) && !near(man, cell, 1)) hands.click([man], cell)
        yield
      }
    }
  }

  function* attack(): Script {
    const gather = go(28, 36, Infinity)
    while (soldiers().length < 28) yield void gather.next()
    for (const [x, y] of [[28, 25], [22, 20], [14, 17]] as const) yield* go(x, y, 0.7)
    yield* go(45, 7, 0.5, true)
    const wall = at(47, 7)
    while (td.Map.Cell(wall).Overlay !== td.OVERLAY_NONE) {
      if (td.Frame % 30 === 0) for (const man of soldiers()) if (nameOf(man) === 'E2' && man.TarCom !== td.As_Target_Cell(wall)) hands.click([man], wall, { ctrl: true })
      yield
    }
    while (g.find(/^TRAN$/) === undefined) {
      if (td.Frame % 30 === 0) for (const man of soldiers()) hands.click([man], at(49, 7))
      yield
    }
    const helicopter = yield* g.meet(/^TRAN$/)
    while (td.Target_Legal(helicopter.NavCom) || helicopter.In_Which_Layer() !== td.LAYER_GROUND) yield
    yield* g.press([delphi], helicopter)
  }

  // Two boats bring grenadiers, and a light tank drives along the beach to meet them. Behind the cliff no gun reaches them
  while (g.men.filter((o) => nameOf(o) === 'E2').length < 6) yield
  crew = g.take(/^E2$/)
  crew.forEach((man, i) => hands.click([man], [at(18, 55), at(19, 56), at(18, 56), at(19, 55), at(20, 56), at(18, 57)][i]!))
  // Whoever steps off the beach has called the construction vehicle. It drives past the tank to the open land in the middle
  const mcv = yield* g.meet(/^MCV$/)
  function* unfold(): Script {
    yield* g.walk([mcv], at(29, 39), { fear: 0, shoot: false })
    g.led.delete(mcv)
  }
  yield* g.together(unfold(), fight(crew, () => !g.foes.some((foe) => nameOf(foe) === 'LTNK' && td.Cell_Y(cellOf(foe)) > 45)))
  yield* g.together(sell(), clear(), attack())
}

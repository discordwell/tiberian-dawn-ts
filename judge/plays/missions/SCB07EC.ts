import * as td from '../../../src/engine/all.ts'
import type { Foot, General } from '../general.ts'
import type { Mine } from '../hands.ts'
import type { Script } from '../missions.ts'
import { alive, apart, cellOf, isBuilding, isInfantry, nameOf } from '../player.ts'

const X = (o: td.ObjectClass) => td.Cell_X(cellOf(o))
const Y = (o: td.ObjectClass) => td.Cell_Y(cellOf(o))
const near = (o: td.ObjectClass, x: number, y: number) => apart(cellOf(o), td.XY_Cell(x, y))
const isTank = (o: Mine) => nameOf(o) === 'LTNK'

/**
 * GDI's helicopter has to be stolen from its base, to burn the houses on the island with it. Whoever shoots at the west gate calls most of the garrison there.
 * So the vehicles in the west do that and run, and the others take the helipad through the north gate.
 */
export default function* (g: General): Script {
  g.plan.build = g.plan.train = g.plan.attack = false
  g.plan.spare = (foe) => (isBuilding(foe) && nameOf(foe) !== 'GTWR') || /^(ORCA|BOAT|HARV)$/.test(nameOf(foe))
  const engineers = g.take(/^E6$/)
  const everybody = g.take(/./)
  const west = everybody.filter((o) => X(o) <= 45)
  const tank = everybody.filter((o) => isTank(o) && !west.includes(o))
  // The flames of E4 burn his own side in the narrow pass. They stay behind
  const east = [...tank, ...everybody.filter((o) => /^E[13]$/.test(nameOf(o)))]
  const tower = (x: number, y: number) => g.foes.find((o) => nameOf(o) === 'GTWR' && near(o, x, y) === 0)!
  const inside = () => g.foes.filter((o) => !isBuilding(o) && nameOf(o) !== 'ORCA' && X(o) > 49 && Y(o) > 47)
  let provoked = Infinity

  /** Tanks run over the soldiers for whom `which` holds, until none is left. */
  function* crush(tanks: readonly Foot[], which: (foe: Mine) => boolean): Script {
    for (let i = 0; i < 900 && tanks.some(alive); i++) {
      if (td.Frame % 3 === 0) {
        const prey = g.foes.filter((o) => isInfantry(o) && which(o))
        if (prey.length === 0) return
        for (const tank of tanks.filter(alive)) {
          const foe = prey.reduce((best, o) => (tank.Distance_Abstract(o) < tank.Distance_Abstract(best) ? o : best))
          if (tank.NavCom !== td.As_Target_Cell(cellOf(foe))) g.hands.click([tank], cellOf(foe))
        }
      }
      yield
    }
  }
  /** All shoot at one, until `until`. */
  function* shoot(group: readonly Foot[], foe: Mine, until = () => !alive(foe)): Script {
    for (let i = 0; i < 900 && !until() && group.some(alive); i++) {
      if (td.Frame % 5 === 0) for (const man of group.filter(alive)) if (man.TarCom !== foe.As_Target()) g.hands.click([man], foe)
      yield
    }
  }
  function* go(group: readonly Foot[], x: number, y: number, wait = 900): Script {
    for (let i = 0; i < wait; i++) {
      const late = group.filter((man) => alive(man) && near(man, x, y) > 3)
      if (late.length === 0) return
      if (td.Frame % 10 === 0) for (const man of late) if (!td.Target_Legal(man.NavCom)) g.hands.click([man], td.XY_Cell(x, y))
      yield
    }
  }
  /** Holds a place, or goes there, and fights who comes within `far` cells of it: tanks run over soldiers, the others shoot. Nobody is drawn away. */
  function* hold(group: readonly Foot[], x: number, y: number, far: number, until: () => boolean, wait = 9999): Script {
    for (let i = 0; i < wait && !until() && group.some(alive); i++) {
      if (td.Frame % 5 === 0) {
        for (const man of group.filter(alive)) {
          const foes = g.foes.filter((foe) => !g.plan.spare(foe) && (near(foe, x, y) <= far || man.In_Range_Object_Int(foe, 0)))
          const prey = foes.filter(isInfantry).sort((a, b) => man.Distance_Abstract(a) - man.Distance_Abstract(b))[0]
          if (isTank(man) && prey !== undefined && foes.every(isInfantry)) {
            if (man.NavCom !== td.As_Target_Cell(cellOf(prey))) g.hands.click([man], cellOf(prey))
          } else if (g.fight([man], foes, 99).length > 0 && near(man, x, y) > 2 && (!td.Target_Legal(man.NavCom) || apart(td.As_Cell(man.NavCom), td.XY_Cell(x, y)) > 2)) {
            g.hands.click([man], td.XY_Cell(x, y))
          }
        }
      }
      yield
    }
  }

  function* eastward(): Script {
    yield* crush(tank, (o) => X(o) > 47 && X(o) < 54 && Y(o) > 27 && Y(o) < 45)
    yield* go(tank, 51, 30)
    yield* hold(east, 51, 30, 5, () => provoked < Infinity)
    yield* hold([...east, ...engineers], 52, 40, 4, () => td.Frame > provoked + 1500 && inside().length < 4)
    yield* shoot(east, tower(55, 48))
    yield* crush(tank, (o) => inside().includes(o))
    yield* hold(east, 54, 50, 5, () => inside().length === 0, 600)
    const pad = g.find(/^HPAD$/)!
    yield* g.press(engineers, pad, () => g.mine(pad))
    yield* fly((yield* g.meet(/^ORCA$/)) as unknown as td.AircraftClass)
  }

  /** The rockets of the one soldier on the island hardly reach the east side of the houses. So the helicopter always comes from there. */
  function* fly(orca: td.AircraftClass): Script {
    const houses = () => td.Buildings.ActivePointers.filter((b) => alive(b) && b.Trigger?.Name.toUpperCase() === 'WIN').sort((a, b) => X(b) - X(a))
    const land = Array.from({ length: td.MAP_CELL_TOTAL }, (_, cell) => cell).filter((cell) => td.Map.Cell(cell).IsVisible && td.Map.Cell(cell).Is_Generally_Clear())
    for (; alive(orca) && houses().length > 0; yield) {
      // On the pad he waits until it is loaded
      if (td.Frame % 10 !== 0 || orca.Ammo < (orca.Altitude > 0 ? 1 : orca.Class.MaxAmmo)) continue
      const house = houses()[0]!
      if (orca.TarCom === house.As_Target() && Y(orca) < 14) continue
      const beside = land.filter((cell) => apart(cell, cellOf(house)) <= 4).reduce((best, cell) => (td.Cell_X(cell) > td.Cell_X(best) ? cell : best))
      if (apart(cellOf(orca), beside) <= 1) g.hands.click([orca], house)
      else if (orca.NavCom !== td.As_Target_Cell(beside)) g.hands.click([orca], beside)
    }
  }

  function* westward(): Script {
    const tanks = west.filter(isTank)
    const quick = west.filter((o) => !isTank(o))
    const there = (x: number, y: number) => () => west.every((o) => !alive(o) || near(o, x, y) < 4)
    yield* go(quick, 33, 24, 100)
    yield* crush(tanks, (o) => near(o, 18, 20) < 5)
    yield* crush(tanks, (o) => near(o, 21, 28) < 5)
    yield* go(west, 20, 31)
    yield* crush(tanks, (o) => near(o, 25, 37) < 5)
    yield* hold(west, 25, 35, 5, there(25, 35), 500)
    yield* hold(west, 31, 44, 5, there(31, 44), 700)
    const gate = tower(36, 51)
    const whole = gate.Strength
    yield* shoot(west.filter((o) => nameOf(o) === 'BIKE'), gate, () => gate.Strength < whole)
    provoked = td.Frame
    yield* go(west, 22, 34, 400)
    yield* hold(west, 22, 34, 5, () => false)
  }

  for (const parts = [eastward(), westward()]; ; yield) for (const part of parts) part.next()
}

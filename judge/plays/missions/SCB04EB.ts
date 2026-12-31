import * as td from '../../../src/engine/all.ts'
import type { Foot, General } from '../general.ts'
import type { Mine } from '../hands.ts'
import type { Script } from '../missions.ts'
import { beside, passable, ways, weaponsOf } from '../paths.ts'
import { apart, cellOf, isBuilding, nameOf } from '../player.ts'

const { Map: map } = td
const straight = (a: number, b: number): number => Math.hypot(td.Cell_X(a) - td.Cell_X(b), td.Cell_Y(a) - td.Cell_Y(b))

/**
 * All citizens of the other village have to die, before those of the own one do. There is no base and no money, so who is lost is gone. Buggies and bikes shoot farther than soldiers
 * and are three times as fast: they shoot, drive back while they load, and shoot again. The general leads the infantry behind them.
 */
export default function* (g: General): Script {
  g.plan.goal = (foe) => !isBuilding(foe)
  g.take(/^(BGGY|BIKE|C\d+)$/)
  for (;;) {
    const cars = g.men.filter((o) => /^(BGGY|BIKE)$/.test(nameOf(o))) as Foot[]
    if (cars.length > 0 && td.Frame % 2 === 0) skirmish(g, cars)
    yield
  }
}

function skirmish(g: General, cars: readonly Foot[]): void {
  const foes = g.foes.filter((foe) => g.plan.goal(foe))
  if (foes.length === 0) return
  const near = (foe: Mine) => cars.some((car) => straight(cellOf(car), cellOf(foe)) < 6)
  const armed = foes.filter((foe) => foe.Is_Weapon_Equipped())
  const seen = foes.filter((foe) => map.Cell(cellOf(foe)).IsVisible && near(foe))
  /** What will be left of each one after the shots that are ordered. */
  const left = new Map(seen.map((foe) => [foe, foe.Strength]))
  const around = (car: Foot) => cars.filter((other) => apart(cellOf(car), cellOf(other)) < 5).length
  const middle = cars.reduce((best, car) => (around(car) > around(best) ? car : best))
  const there = ways(middle)
  const price = (foe: Mine) => (there.cost[beside(there, cellOf(foe), 2)] ?? Infinity) + (foe.Is_Weapon_Equipped() ? 0 : 8)
  const goal = foes.reduce((best, foe) => (price(foe) < price(best) ? foe : best))
  const back = ways(goal)
  const whole = (car: Foot) => car.Strength >= car.Class_Of().MaxStrength * 0.4
  const enough = cars.filter(whole).length > 2

  for (const car of cars) {
    if (g.hands.room < 10) return
    const here = cellOf(car)
    const targets = seen.filter((foe) => left.get(foe)! > 0 && car.In_Range_Object_Int(foe, 0) && weaponsOf(car, foe).hurt > 1)
    if (targets.length > 0 && car.Arm <= 3) {
      // Who does the most harm and is the nearest to death
      const worth = (foe: Mine) => (((weaponsOf(foe, car).hurt + 5) * weaponsOf(car, foe).hurt) / (left.get(foe)! + 10)) * (foe.As_Target() === car.TarCom ? 1.5 : 1)
      const target = targets.reduce((best, foe) => (worth(foe) > worth(best) ? foe : best))
      left.set(target, left.get(target)! - weaponsOf(car, target).hurt * 0.3)
      if (car.TarCom !== target.As_Target()) g.hands.click([car], target)
    } else if (seen.length > 0 || armed.some((foe) => straight(here, cellOf(foe)) < 6)) {
      // How much reaches a cell. Who is badly hurt keeps farther away, as long as the others are enough
      const margin = enough && !whole(car) ? 2 : 0.7
      const heat = (cell: number) => armed.reduce((sum, foe) => sum + (straight(cell, cellOf(foe)) <= weaponsOf(foe, car).range + margin ? weaponsOf(foe, car).hurt : 0), 0)
      if ((targets.length > 0 && heat(here) === 0) || (td.Target_Legal(car.NavCom) && td.Frame % 10 !== 0)) continue
      const price = (cell: number) => heat(cell) + (straight(cell, cellOf(goal)) <= 3.7 ? 0 : Math.min(back.cost[cell]!, 200) * 3) + straight(cell, here) * 0.3
      let [best, least] = [here, price(here)]
      for (let i = 0; i < 49; i++) {
        const cell = here + td.MAP_CELL_W * (Math.floor(i / 7) - 3) + (i % 7) - 3
        if (passable(car, cell) && map.Cell(cell).Cell_Occupier() === null && price(cell) < least) [best, least] = [cell, price(cell)]
      }
      if (best !== here && car.NavCom !== td.As_Target_Cell(best)) g.hands.click([car], best)
    } else if (td.Frame % 10 === 0) {
      const way = there.to(beside(there, cellOf(goal), 2))
      const next = way[Math.min(way.length - 1, around(middle) >= cars.length * 0.7 ? 6 : 1)]
      if (next !== undefined && apart(here, next) > 2) g.hands.click([car], next)
    }
  }
}

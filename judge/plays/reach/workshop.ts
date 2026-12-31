// The workshop: every kind of vehicle and helicopter on its plate, a queue at its door, without money, sold with somebody on it, taken by an engineer of the enemy, and gone while somebody is on his way.
//
//   node judge/plays/generate.ts SCJ04EA -plan win -ticks 15000 -script judge/plays/reach/workshop.ts -out judge/orders/SCJ04EA-workshop.txt

import * as td from '../../../src/engine/all.ts'
import type { Foot, General, Script } from '../general.ts'
import { alive, cellOf } from '../player.ts'
import { at, building, EMPTY, lines, man, ME, trigger, team, unit, until } from './stage.ts'

const CARS = ['HTNK', 'MTNK', 'LTNK', 'STNK', 'FTNK', 'APC', 'MSAM', 'JEEP', 'BGGY', 'HARV', 'ARTY', 'MLRS', 'MHQ', 'MCV', 'BIKE']
export const change = `${EMPTY}
[${ME}] Credits=22
[Waypoints] 0=${at(47, 38)}
${lines('STRUCTURES', [
  building(ME, 'FIX', 30, 33), building(ME, 'FIX', 38, 33), building(ME, 'FIX', 46, 36), building(ME, 'FIX', 57, 20), building(ME, 'NUK2', 34, 38), building(ME, 'HPAD', 42, 40), building(ME, 'SILO', 30, 39), building(ME, 'PROC', 37, 38),
])}
${lines('INFANTRY', [man(ME, 'E1', 33, 37), man(ME, 'E1', 41, 37), man(ME, 'E1', 57, 23), man(ME, 'E1', 47, 39), man('BadGuy', 'E6', 50, 33)])}
${lines('UNITS', CARS.map((type, i) => unit(ME, type, 28 + 2 * i, 29 + (i % 2), 'Guard', 60 + i * 5)))}
${team('spy', 'BadGuy', ['E6:3'], ['Attack Base:20'])}
${trigger('SPY', 'Time', 'Create Team', 80, 'BadGuy', 'spy')}
`

export default function* (g: General): Script {
  g.plan.alone = true
  const { hands } = g
  yield* g.wait(20)
  const shops = () => g.buildings.filter((b) => b.Class.Type === td.STRUCT_REPAIR)
  const whole = (man: Foot) => !alive(man) || man.Strength === man.Class_Of().MaxStrength
  const cars = [...g.take(/^ORCA$/), ...CARS.flatMap((type) => g.take(new RegExp(`^${type}$`)))]
  // Two at each door
  for (const [i, car] of cars.slice(0, 6).entries()) hands.click([car], shops()[i % 3]!)
  yield* g.wait(900)
  for (const car of cars.slice(6)) {
    const shop = shops()[0]!
    hands.click([car], shop)
    yield* until(() => whole(car), 500)
    // Off the plate again, before he is whole or after it
    if (alive(car)) hands.click([car], cellOf(shop) + td.MAP_CELL_W * 4)
    yield* g.wait(60)
    // At last there is no money, and then there is again
    const silo = g.buildings.find((b) => b.Class.Type === td.STRUCT_STORAGE)
    if (silo && g.house.Available_Money() < 5) hands.give('SELL', silo.As_Target())
  }
  // Sold with somebody on it, and while somebody comes
  const [one, two, three] = cars.filter((car) => alive(car) && !whole(car))
  if (one) {
    hands.click([one], shops()[0]!)
    yield* until(() => one.In_Radio_Contact() && one.Coord === shops()[0]!.Docking_Coord(), 600)
    yield* g.wait(20)
    hands.give('SELL', one.As_Target())
    yield* g.wait(60)
  }
  if (two) {
    hands.click([two], shops()[0]!)
    yield* until(() => two.In_Radio_Contact(), 600)
    hands.give('SELL', shops()[0]!.As_Target())
    yield* g.wait(200)
  }
  if (three) {
    hands.click([three], shops()[0]!)
    yield* until(() => three.Coord === shops()[0]?.Docking_Coord(), 900)
    yield* g.wait(20)
    hands.give('SELL', shops()[0]!.As_Target())
  }
  yield* g.wait(600)
}

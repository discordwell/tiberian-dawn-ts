// Carriers with every load: soldiers, engineers, the commando and civilians, too many, on the move, under fire, sold, repaired, with no place to get out, and a helicopter that is shot down full.
//
//   node judge/plays/generate.ts SCJ04EA -plan win -ticks 20000 -script judge/plays/reach/passengers.ts -out judge/orders/SCJ04EA-passengers.txt

import * as td from '../../../src/engine/all.ts'
import type { Foot, General, Script } from '../general.ts'
import { alive } from '../player.ts'
import { at, building, EMPTY, lines, man, ME, team, trigger, unit, until } from './stage.ts'

const FOE = 'BadGuy'
/** Each carrier stands here with these people beside it. */
const LOADS: readonly (readonly string[])[] = [
  ['E1', 'E2', 'E3', 'E4', 'E5'], ['E6', 'RMBO', 'C1', 'C7', 'MOEBIUS'], ['E1', 'E1', 'E1', 'E1', 'E1', 'E3', 'E3'], ['E3', 'E3'], ['E5', 'E5', 'E4', 'E4', 'E2'], ['E1', 'RMBO'], ['E2', 'E2', 'E2'], ['E3', 'C5'],
]
const spot = (i: number): [number, number] => [30 + (i % 4) * 5, 15 + Math.floor(i / 4) * 20]
export const change = `${EMPTY}
[Waypoints] 26=${at(52, 38)}
${lines('INFANTRY', LOADS.flatMap((load, i) => load.map((type, k) => man(ME, type, spot(i)[0] - 1 + (k % 4), spot(i)[1] + 2 + (k >> 2), 1 + (k % 4)))))}
${lines('INFANTRY', [...[0, 1, 2, 3, 4].map((k) => man(ME, 'E1', 52, 41, k)), ...[0, 1, 2, 3, 4].map((k) => man(ME, 'E3', 53, 41, k)), ...[0, 1, 2, 3].map((k) => man(ME, 'E1', 60, 35 + k, 1))], 900)}
${lines('UNITS', [
  ...LOADS.map((_, i) => unit(ME, 'APC', ...spot(i), 'Guard', i === 6 ? 60 : 256)), unit(FOE, 'LTNK', 36, 24, 'Sleep'), unit(FOE, 'LTNK', 38, 24, 'Sleep'), unit(ME, 'HTNK', 50, 24), unit(ME, 'HTNK', 51, 24), unit(ME, 'MTNK', 54, 30),
])}
${lines('STRUCTURES', [building(ME, 'FIX', 50, 33), building(ME, 'NUK2', 54, 33), building(FOE, 'SAM', 56, 24), building(FOE, 'GUN', 37, 26), building(FOE, 'NUK2', 60, 20), building(FOE, 'PROC', 57, 16), building(ME, 'HPAD', 57, 38)])}
${team('air', ME, ['TRAN:1'], [])}
${team('air2', ME, ['TRAN:1', 'E3:2', 'E6:1'], [])}
${trigger('AIR', 'Time', 'Reinforce.', 1, ME, 'air')}
${trigger('AIR2', 'Time', 'Reinforce.', 4, ME, 'air2')}
`

export default function* (g: General): Script {
  g.plan.alone = true
  const { hands } = g
  yield* g.wait(20)
  const cars = g.take(/^APC$/)
  const crews = cars.map((car) => (g.men.filter((o) => o.What_Am_I() === td.RTTI_INFANTRY && td.Distance(o.Coord, car.Coord) < 0x480) as Foot[]))
  const loaded = (i: number) => until(() => cars[i]!.Cargo.How_Many() >= Math.min(5, crews[i]!.filter(alive).length), 500)
  const out = (i: number) => hands.click([cars[i]!], cars[i]!)
  cars.forEach((car, i) => hands.click(crews[i]!, car))
  yield* g.together(...cars.map((_, i) => loaded(i)))
  // One drives and is entered on the way, all the others get their people out
  yield* g.wait(30)
  for (const i of [0, 1, 2]) out(i)
  // Two drive into the fire
  hands.click([cars[3]!, cars[4]!], at(37, 27))
  hands.click([cars[5]!], g.buildings.find((b) => b.Class.Type === td.STRUCT_REPAIR)!)
  yield* g.wait(250)
  hands.click(crews[0]!.filter(alive), cars[0]!)
  yield* g.wait(30)
  hands.click([cars[0]!], at(45, 20))
  yield* g.wait(200)
  hands.click(crews[1]!.filter(alive), cars[2]!)
  yield* g.wait(200)
  out(2)
  // Sold full, and shot full by his own people
  hands.click([cars[6]!], at(51, 35))
  yield* until(() => !alive(cars[6]!) || !cars[6]!.NavCom, 400)
  if (cars[6]!.Can_Demolish()) hands.give('SELL', cars[6]!.As_Target())
  hands.click(g.take(/^(HTNK|MTNK)$/), cars[7]!, { ctrl: true })
  yield* g.wait(500)
  // The helicopters: one is filled and flies over the launcher, one comes back to the men who want in while it leaves
  const ships = g.take(/^TRAN$/)
  const soldiers = g.men.filter((o) => td.Distance(o.Coord, td.Cell_Coord(at(52, 41))) < 0x400 && o.What_Am_I() === td.RTTI_INFANTRY) as Foot[]
  if (ships[0]) {
    hands.click([ships[0]], at(50, 40))
    yield* until(() => (ships[0] as unknown as td.AircraftClass).Altitude === 0 && !ships[0]!.NavCom, 800)
    hands.click(soldiers.slice(0, 7), ships[0])
    yield* until(() => ships[0]!.Cargo.How_Many() >= 5, 700)
    hands.click([ships[0]], ships[0])
    yield* g.wait(120)
    hands.click(soldiers.filter(alive), ships[0])
    yield* until(() => ships[0]!.Cargo.How_Many() >= 3, 700)
    hands.click([ships[0]], at(56, 28))
    yield* g.wait(1200)
  }
  if (ships[1] && alive(ships[1])) {
    hands.click(soldiers.filter(alive), ships[1])
    yield* g.wait(20)
    hands.click([ships[1]], at(46, 40))
    yield* g.wait(400)
    hands.click([ships[1]], ships[1])
  }
  yield* g.wait(600)
}

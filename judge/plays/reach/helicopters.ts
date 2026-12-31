// Helicopters of GDI: pads that are taken, sold and missing, the workshop, a transport with soldiers, with civilians and without a place to land.
//
//   node judge/plays/generate.ts SCJ04EA -plan win -ticks 20000 -script judge/plays/reach/helicopters.ts -out judge/orders/SCJ04EA-helicopters.txt

import * as td from '../../../src/engine/all.ts'
import type { Foot, General, Script } from '../general.ts'
import { factoryOf } from '../../possible.ts'
import { alive } from '../player.ts'
import { at, build, building, EMPTY, ME, lines, man, unit, until } from './stage.ts'

export const change = `${EMPTY}
${lines('STRUCTURES', [
  building(ME, 'FACT', 30, 34), building(ME, 'NUK2', 34, 34), building(ME, 'NUK2', 37, 34), building(ME, 'PROC', 40, 34), building(ME, 'HQ', 44, 34), building(ME, 'HPAD', 30, 39),
  building(ME, 'HPAD', 33, 39), building(ME, 'FIX', 36, 38), building(ME, 'PYLE', 41, 39),
  building('BadGuy', 'NUKE', 50, 18), building('BadGuy', 'SILO', 44, 17),
])}
${lines('INFANTRY', [
  ...[0, 1, 2, 3, 4].map((spot) => man(ME, 'E1', 30, 43, spot)), man(ME, 'C1', 33, 43), man(ME, 'C7', 34, 43), man(ME, 'E6', 35, 43),
  ...[0, 1, 2, 3, 4].map((spot) => man('BadGuy', 'E1', 47, 16, spot, 'Sleep')),
])}
${lines('UNITS', [
  unit('BadGuy', 'LTNK', 47, 19, 'Sleep'), unit('BadGuy', 'BGGY', 50, 16, 'Sleep'), unit(ME, 'HARV', 44, 40, 'Harvest'),
  // The eyes of the player
  unit(ME, 'MHQ', 46, 21), unit(ME, 'MHQ', 48, 21), unit(ME, 'MHQ', 52, 20),
])}
`

const flying = (o: Foot): boolean => (o as unknown as td.AircraftClass).Altitude > 0

export default function* (g: General): Script {
  g.plan.alone = true
  const { hands } = g
  const make = (type: number, name: RegExp) => g.make(td.RTTI_AIRCRAFTTYPE, type, name)
  yield* g.wait(30)
  const pads = () => g.buildings.filter((b) => b.Class.Type === td.STRUCT_HELIPAD)
  const foe = (name: RegExp) => g.foes.find((o) => name.test(o.Class_Of().IniName))
  const shop = g.buildings.find((b) => b.Class.Type === td.STRUCT_REPAIR)!
  const first = yield* make(td.AIRCRAFT_ORCA, /^ORCA$/)
  yield* g.wait(60)
  const second = yield* make(td.AIRCRAFT_ORCA, /^ORCA$/)
  yield* g.wait(60)
  // Both pads are taken: this one comes over the edge of the map
  const third = yield* make(td.AIRCRAFT_ORCA, /^ORCA$/)
  yield* g.wait(200)
  hands.click([third], at(40, 42))
  yield* g.wait(100)
  for (const key of ['SCATTER', 'IDLE', 'GUARD'] as const) {
    hands.key([third], key)
    yield* g.wait(80)
  }
  // To a pad that is taken, to the workshop, and to one that the first one leaves
  hands.click([third], pads()[0]!)
  yield* g.wait(60)
  hands.click([third], shop)
  yield* until(() => !flying(third))
  yield* g.wait(100)
  hands.click([first, second], foe(/NUKE/) ?? at(50, 18), { ctrl: true })
  yield* g.wait(150)
  hands.click([third], pads()[0]!)
  yield* g.wait(250)
  hands.click([first, second], foe(/LTNK/) ?? at(47, 19), { ctrl: true })
  yield* until(() => first.Ammo === 0 || !alive(first), 900)
  // One pad goes while they are away
  hands.give('SELL', pads()[0]!.As_Target())
  yield* g.wait(400)
  hands.click([first, second, third].filter(alive), foe(/SILO/) ?? at(44, 17), { ctrl: true })
  yield* g.wait(400)
  if (pads().length > 0) hands.give('SELL', pads()[0]!.As_Target())
  yield* g.wait(900)
  hands.click([first, second, third].filter(alive), foe(/BGGY|LTNK/) ?? at(50, 16), { ctrl: true })
  yield* g.wait(700)
  // It takes a pad to make another one
  yield* build(g, td.STRUCT_HELIPAD)
  // The transport: it takes soldiers, puts them down, finds its landing place taken, and flies home full
  yield* until(() => factoryOf(td.RTTI_AIRCRAFTTYPE) === null)
  const ship = yield* make(td.AIRCRAFT_TRANSPORT, /^TRAN$/)
  yield* g.wait(300)
  hands.click([ship], at(33, 41))
  yield* until(() => flying(ship), 100)
  yield* until(() => !flying(ship))
  const soldiers = g.take(/^E1$/, 4)
  hands.click(soldiers, ship)
  yield* until(() => ship.Cargo.How_Many() >= 4)
  hands.click([ship], at(40, 30))
  yield* until(() => flying(ship), 100)
  hands.key([ship], 'IDLE')
  yield* g.wait(60)
  hands.click([ship], at(45, 38))
  yield* until(() => !flying(ship))
  // Somebody stands where it is to land
  const [engineer] = g.take(/^E6$/, 1)
  hands.click([ship], at(39, 41))
  yield* g.wait(20)
  if (engineer) hands.click([engineer], at(39, 41))
  yield* until(() => !flying(ship))
  hands.click([ship], ship)
  yield* g.wait(300)
  hands.click([ship], shop)
  yield* g.wait(500)
  hands.click([ship], at(33, 41))
  yield* until(() => flying(ship), 100)
  yield* until(() => !flying(ship))
  // Civilians fly away with it at once
  hands.click(g.take(/^C[17]$/, 2), ship)
  yield* g.wait(1500)
}

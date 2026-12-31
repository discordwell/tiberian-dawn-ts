// No room is left in the game's lists: soldiers, vehicles, buildings, helicopters, shots and flames. Everybody who would be one too many is not made: out of a factory, a sold house, a helicopter or over the edge.
//
//   node judge/plays/generate.ts SCJ04EA -plan win -ticks 9000 -script judge/plays/reach/crowd.ts -out judge/orders/SCJ04EA-crowd.txt

import * as td from '../../../src/engine/all.ts'
import type { Foot, General, Script } from '../general.ts'
import { factoryOf } from '../../possible.ts'
import { at, building, EMPTY, lines, man, ME, team, trigger, unit } from './stage.ts'

const FOE = 'BadGuy'
/** The cells of a block, row by row. */
const block = (x: number, y: number, w: number, n: number): [number, number][] => Array.from({ length: n }, (_, i) => [x + (i % w), y + Math.floor(i / w)])
export const change = `${EMPTY}
[Waypoints] 0=${at(36, 31)}
${lines('INFANTRY', [...block(50, 34, 10, 58).flatMap(([x, y], i) => [0, 1, 2, 3, 4].map((spot) => man(i < 40 ? FOE : ME, i % 2 ? 'E1' : 'E2', x, y, spot, 'Sleep'))), man(ME, 'E1', 33, 36), man(ME, 'E1', 40, 37), man(ME, 'E6', 37, 42)])}
${lines('UNITS', [...block(17, 14, 24, 280).map(([x, y]) => unit(x < 25 ? ME : FOE, x < 25 ? 'MSAM' : 'BGGY', x, y, 'Sleep')), ...[0, 1, 2, 3, 4, 5].map((i) => unit(ME, 'MSAM', 28 + i, 29)), unit(ME, 'APC', 46, 38)])}
${lines('STRUCTURES', [
  building(ME, 'FACT', 30, 33), building(ME, 'NUK2', 34, 33), building(ME, 'NUK2', 37, 33), building(ME, 'WEAP', 41, 33), building(ME, 'PYLE', 45, 33), building(ME, 'HPAD', 34, 38), building(ME, 'HPAD', 30, 38), building(ME, 'SILO', 38, 38), building(ME, 'TMPL', 41, 38),
  ...block(50, 14, 12, 230).map(([x, y]) => building(FOE, 'SILO', x, y)),
])}
${team('men', ME, ['LST:1', 'E1:5'], [])}
${team('cars', ME, ['MTNK:3', 'E1:4'], ['Move:0'])}
${team('fly', ME, ['ORCA:14'], [])}
${team('tran', ME, ['TRAN:1', 'E3:4'], ['Move:0', 'Unload:0'])}
${trigger('FLY', 'Time', 'Reinforce.', 5, ME, 'fly', 2)}
${trigger('MEN', 'Time', 'Reinforce.', 8, ME, 'men', 2)}
${trigger('CAR', 'Time', 'Reinforce.', 11, ME, 'cars', 2)}
${trigger('TRA', 'Time', 'Reinforce.', 13, ME, 'tran', 2)}
`

export default function* (g: General): Script {
  g.plan.alone = true
  const { hands } = g
  yield* g.wait(20)
  const guns = g.men.filter((o) => o.Class_Of().IniName === 'MSAM') as Foot[]
  hands.give('SELL', g.buildings.find((b) => b.Class.Type === td.STRUCT_STORAGE)!.As_Target())
  for (let i = 0; i < 4000; i++) {
    if (i % 40 === 0) {
      for (const rtti of [td.RTTI_INFANTRYTYPE, td.RTTI_UNITTYPE, td.RTTI_AIRCRAFTTYPE, td.RTTI_BUILDINGTYPE]) {
        const offers = g.offers(rtti)
        const factory = factoryOf(rtti)
        if (factory === null && offers.length > 0) hands.give('PRODUCE', rtti, offers[i % offers.length]!)
        else if (factory?.Has_Completed()) {
          if (rtti === td.RTTI_BUILDINGTYPE) hands.give('PLACE', td.RTTI_BUILDING, g.site(factory.Get_Object() as td.BuildingClass))
          else hands.give('PLACE', rtti, -1)
        }
      }
    }
    // Rockets fill the sky, and the flames that they leave
    if (i === 900) for (const gun of guns.slice(0, 60)) if (hands.room > 20) hands.click([gun], at(51 + (i % 7), 15), { ctrl: true })
    if (i > 900 && i % 5 === 0 && i < 1500) hands.click([guns[(i / 5) % guns.length]!], at(50 + (i % 11), 16 + (i % 9)), { ctrl: true })
    yield
  }
}

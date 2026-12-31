// No room for another vehicle or building: factories, the refinery with its harvester, the construction vehicle, boats and planes that bring some, and a chemical soldier who falls and leaves nothing behind.
//
//   node judge/plays/generate.ts SCJ04EA -plan win -ticks 9000 -script judge/plays/reach/crowded-town.ts -out judge/orders/SCJ04EA-crowded-town.txt

import * as td from '../../../src/engine/all.ts'
import type { General, Script } from '../general.ts'
import { factoryOf } from '../../possible.ts'
import { at, building, EMPTY, lines, man, ME, team, trigger, unit } from './stage.ts'

const FOE = 'BadGuy'
const block = (x: number, y: number, w: number, n: number): [number, number][] => Array.from({ length: n }, (_, i) => [x + (i % w), y + Math.floor(i / w)])
export const change = `${EMPTY}
[Waypoints] 0=${at(36, 31)}
[Waypoints] 26=${at(36, 31)}
${lines('INFANTRY', [man(ME, 'E1', 33, 36), man(ME, 'E1', 40, 37), man(ME, 'E5', 47, 40), man(ME, 'E5', 48, 40), man(ME, 'E3', 49, 41), man(ME, 'E3', 50, 41)])}
${lines('UNITS', [...block(17, 15, 10, 288).filter(([x, y]) => y < 42 || x > 21).map(([x, y], i) => unit(i % 4 ? ME : FOE, i % 5 ? 'BGGY' : 'HARV', x, y, 'Sleep')), unit(ME, 'MCV', 52, 36), unit(ME, 'MCV', 56, 36), unit(ME, 'HTNK', 47, 31)])}
${lines('STRUCTURES', [
  building(ME, 'FACT', 30, 33), building(ME, 'NUK2', 34, 33), building(ME, 'NUK2', 37, 33), building(ME, 'WEAP', 41, 33), building(ME, 'AFLD', 45, 33), building(ME, 'PYLE', 34, 38), building(ME, 'PROC', 37, 38), building(ME, 'HPAD', 41, 38),
  ...block(30, 14, 32, 284).map(([x, y]) => building('Neutral', 'V09', x, y)),
])}
${team('car', ME, ['LST:1', 'MTNK:1'], [])}
${team('cars', ME, ['MTNK:3', 'E1:4'], ['Move:0'])}
${team('plan', ME, ['C17:1', 'BGGY:2'], [])}
${team('tran', ME, ['TRAN:1', 'E3:4'], ['Move:0', 'Unload:0'])}
${trigger('LST', 'Time', 'Reinforce.', 8, ME, 'car', 2)}
${trigger('CAR', 'Time', 'Reinforce.', 11, ME, 'cars', 2)}
${trigger('PLA', 'Time', 'Reinforce.', 5, ME, 'plan', 2)}
${trigger('TRA', 'Time', 'Reinforce.', 13, ME, 'tran', 2)}
`

export default function* (g: General): Script {
  g.plan.alone = true
  const { hands } = g
  yield* g.wait(20)
  const mcvs = g.take(/^MCV$/)
  const [tank] = g.take(/^HTNK$/)
  for (let i = 0; i < 4000; i++) {
    if (i % 40 === 0) {
      for (const rtti of [td.RTTI_UNITTYPE, td.RTTI_BUILDINGTYPE, td.RTTI_INFANTRYTYPE, td.RTTI_AIRCRAFTTYPE]) {
        const offers = g.offers(rtti)
        const factory = factoryOf(rtti)
        // Refineries first: each one comes with a harvester
        const next = rtti === td.RTTI_BUILDINGTYPE && offers.includes(td.STRUCT_REFINERY) && i < 2500 ? td.STRUCT_REFINERY : offers[(i / 40) % offers.length]!
        if (factory === null && offers.length > 0) hands.give('PRODUCE', rtti, next)
        else if (factory?.Has_Completed()) {
          if (rtti === td.RTTI_BUILDINGTYPE) hands.give('PLACE', td.RTTI_BUILDING, g.site(factory.Get_Object() as td.BuildingClass))
          else hands.give('PLACE', rtti, -1)
        }
      }
    }
    if (i % 300 === 100) for (const mcv of mcvs) if (mcv.IsActive) hands.click([mcv], mcv)
    if (i === 1500 && tank) hands.click([tank], g.men.find((o) => o.Class_Of().IniName === 'E5')!, { ctrl: true })
    if (i === 2600) for (const b of g.buildings.filter((o) => o.Class.Type === td.STRUCT_REFINERY)) hands.give('SELL', b.As_Target())
    yield
  }
}

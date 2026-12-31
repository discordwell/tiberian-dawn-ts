// Harvesters lose their refinery in every way: sold, shot or taken while they come, back in, unload or wait, and while nothing is left of the field.
//
//   node judge/plays/generate.ts SCJ04EA -plan win -ticks 20000 -script judge/plays/reach/harvesters.ts -out judge/orders/SCJ04EA-harvesters.txt

import * as td from '../../../src/engine/all.ts'
import type { Foot, General, Script } from '../general.ts'
import { alive } from '../player.ts'
import { at, building, EMPTY, lines, man, ME, unit, until } from './stage.ts'

const FOE = 'BadGuy'
/** A refinery of the player's stands here, with a field below it and a harvester in it. */
const PLACES: readonly (readonly [number, number])[] = [[29, 14], [36, 14], [43, 14], [28, 33], [35, 33], [42, 33]]
const field = (x: number, y: number): string => Array.from({ length: 15 }, (_, i) => `[OVERLAY] ${at(x - 1 + (i % 5), y + 4 + Math.floor(i / 5))}=TI${1 + (i % 12)}\n`).join('')
export const change = `${EMPTY}
${lines('STRUCTURES', [
  ...PLACES.map(([x, y]) => building(ME, 'PROC', x, y)), building(FOE, 'PROC', 54, 16), building(FOE, 'PROC', 56, 33), building(FOE, 'NUKE', 60, 16), building(ME, 'NUK2', 49, 33), building(ME, 'FACT', 48, 37),
])}
${[...PLACES, [54, 16] as const, [56, 33] as const].map(([x, y]) => field(x, y)).join('')}
${lines('UNITS', [
  ...PLACES.map(([x, y]) => unit(ME, 'HARV', x + 1, y + 5)), unit(ME, 'HARV', 50, 41), unit(FOE, 'HARV', 55, 21, 'Harvest'), unit(FOE, 'HARV', 57, 38, 'Harvest'), unit(ME, 'HTNK', 39, 31), unit(ME, 'HTNK', 40, 31), unit(ME, 'HTNK', 41, 31),
])}
${lines('INFANTRY', [...PLACES.map(([x, y]) => man(ME, 'E1', x, y + 3)), man(ME, 'E1', 50, 36), man(ME, 'E6', 53, 19), man(ME, 'E6', 55, 36), man(ME, 'E6', 47, 41)])}
`

export default function* (g: General): Script {
  g.plan.alone = true
  const { hands } = g
  yield* g.wait(20)
  const harvesters = g.take(/^HARV$/) as (Foot & td.UnitClass)[]
  const tanks = g.take(/^HTNK$/)
  const spies = g.take(/^E6$/)
  const refineries = g.buildings.filter((b) => b.Class.Type === td.STRUCT_REFINERY)
  const theirs = g.foes.filter((o) => o.Class_Of().IniName === 'PROC') as td.BuildingClass[]
  for (const car of harvesters) hands.click([car], g.ore.reduce((best, cell) => (td.Distance(td.Cell_Coord(cell), car.Coord) < td.Distance(td.Cell_Coord(best), car.Coord) ? cell : best)))
  const inside = (b: td.BuildingClass) => b.Cargo.Is_Something_Attached()
  const sell = (b: td.BuildingClass) => hands.give('SELL', b.As_Target())
  /** Brings a harvester with something in it to its refinery, and does something at a moment on the way. */
  const scene = function* (i: number, moment: (car: Foot & td.UnitClass, b: td.BuildingClass) => boolean, deed: (car: Foot & td.UnitClass, b: td.BuildingClass) => void): Script {
    const [car, b] = [harvesters[i]!, refineries[i]!]
    yield* until(() => car.Tiberium > 6 + 3 * i, 3000)
    hands.click([car], b)
    yield* until(() => moment(car, b), 2000)
    deed(car, b)
    yield* g.wait(1200)
  }
  const spy = function* (man: Foot, b: td.BuildingClass, moment: () => boolean): Script {
    yield* until(moment, 5000)
    yield* g.press([man], b, () => g.mine(b))
  }
  yield* g.together(
    scene(0, (car) => car.In_Radio_Contact(), (_, b) => sell(b)),
    scene(1, (car) => car.IsTethered, (_, b) => sell(b)),
    scene(2, (_, b) => inside(b), (_, b) => sell(b)),
    scene(3, (_, b) => inside(b), (_, b) => hands.click(tanks, b, { ctrl: true })),
    scene(4, (car) => car.IsTethered, (car) => hands.click([car], at(38, 40))),
    scene(5, (_, b) => inside(b), () => hands.click([harvesters[6]!], refineries[5]!)),
    spy(spies[0]!, theirs[0]!, () => inside(theirs[0]!)),
    spy(spies[1]!, theirs[1]!, () => theirs[1]!.In_Radio_Contact() && !inside(theirs[1]!)),
  )
  // Those that are left have nowhere to go
  for (const b of g.buildings) if (b.Class.Type === td.STRUCT_REFINERY) sell(b)
  yield* g.wait(800)
  for (const car of harvesters) if (alive(car)) hands.click([car], g.ore[0]!)
  yield* g.wait(800)
}

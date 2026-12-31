// The computer keeps up its base: it builds what is on its list and builds anew what was shot, waits for whoever stands in the way, loses factories in the middle of their work, and at last has no money and sells.
//
//   node judge/plays/generate.ts SCG15EA -plan win -ticks 20000 -script judge/plays/reach/rival.ts -out judge/orders/SCG15EA-rival.txt

import type { General, Script } from '../general.ts'
import { alive } from '../player.ts'
import { at, building, EMPTY, lines, man, team, trigger, unit, until } from './stage.ts'

const [ME, FOE] = ['GoodGuy', 'BadGuy']
/** What the list of the base holds. The first ones stand already. */
const BASE: readonly (readonly [string, number, number])[] = [
  ['FACT', 34, 15], ['NUK2', 38, 15], ['PROC', 41, 14], ['HAND', 45, 15], ['AFLD', 34, 19], ['HPAD', 39, 19], ['SILO', 42, 19], ['SILO', 45, 19], ['GUN', 47, 19], ['GUN', 34, 23], ['SAM', 37, 23], ['NUKE', 48, 15], ['OBLI', 41, 22], ['HQ', 44, 22],
]
const STAND = 9
export const change = `${EMPTY}
[${FOE}] Credits=60
[Waypoints] 0=${at(30, 27)}
[Base] Count=${BASE.length}
${BASE.map(([type, x, y], i) => `[Base] ${String(i).padStart(3, '0')}=${type},${y * 0x1000000 + x * 0x100}\n`).join('')}
${trigger('GO', 'Time', 'Production', 1, FOE)}
${trigger('AUTO', 'Time', 'Autocreate', 20, FOE)}
${team('car', FOE, ['BGGY:2', 'E1:2'], ['Move:0', 'Guard:3', 'Attack Base:30'], { alone: 1, again: 1, early: 1 })}
${team('fly', FOE, ['HELI:1'], ['Attack Units:30'], { alone: 1, early: 1 })}
${lines('STRUCTURES', [...BASE.slice(0, STAND).map(([type, x, y]) => building(FOE, type, x, y)), building(ME, 'NUK2', 9, 33), building(ME, 'FACT', 11, 36), building(ME, 'HQ', 15, 35), building(ME, 'ATWR', 17, 38)])}
${lines('INFANTRY', [...[9, 13, 17].map((x) => man(ME, 'E1', x, 39)), man(ME, 'E3', 24, 30), man(ME, 'E3', 25, 30), man(ME, 'E3', 26, 30)])}
${lines('UNITS', [
  ...[0, 1, 2, 3, 4, 5].map((i) => unit(ME, 'HTNK', 22 + 2 * (i % 3), 26 + (i >> 1))), ...[0, 1, 2].map((i) => unit(ME, 'MSAM', 24 + i, 29)), unit(ME, 'JEEP', 28, 26), unit(ME, 'APC', 29, 26), unit(ME, 'JEEP', 28, 28), unit(FOE, 'HARV', 40, 24, 'Harvest'),
])}
`

export default function* (g: General): Script {
  g.plan.alone = true
  const { hands } = g
  const army = [...g.take(/^HTNK$/), ...g.take(/^MSAM$/), ...g.take(/^E3$/)]
  const cars = g.take(/^(JEEP|APC)$/)
  yield* g.wait(20)
  /** Shoots at the building that stands on this place of the list, until it is gone. */
  const raze = function* (type: string): Script {
    const foe = g.foes.find((o) => o.Class_Of().IniName === type)
    if (foe === undefined) return
    yield* until(() => {
      if (g.now % 30 === 0) hands.click(army.filter((o) => alive(o) && o.TarCom !== foe.As_Target()), foe)
      return !alive(foe)
    }, 2500)
  }
  // Cars stand where the next buildings are to be
  for (const [i, [x, y]] of [BASE[9]!, BASE[10]!, BASE[13]!].map(([, x, y]) => [x, y] as const).entries()) if (cars[i]) hands.click([cars[i]!], at(x, y))
  yield* raze('GUN')
  yield* g.wait(900)
  for (const car of cars) if (alive(car)) hands.click([car], at(28, 26))
  for (const type of ['AFLD', 'HAND', 'HPAD', 'SAM', 'SILO', 'PROC']) yield* raze(type)
  yield* g.wait(1500)
  // Now it has nothing left to pay with, and everything is hit once
  for (const type of ['OBLI', 'GUN', 'HAND', 'AFLD', 'HPAD', 'NUKE', 'HQ', 'NUK2', 'FACT']) {
    const foe = g.foes.find((o) => o.Class_Of().IniName === type)
    if (foe === undefined) continue
    hands.click(army.filter(alive), foe)
    yield* until(() => !alive(foe) || foe.Strength < foe.Class_Of().MaxStrength / 4, 900)
    hands.key(army.filter(alive), 'IDLE')
    yield* g.wait(200)
  }
  yield* g.wait(500)
}

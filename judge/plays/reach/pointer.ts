// Everybody who can be selected, alone and together, clicks on everything that can lie under the pointer, with every key held down.
//
//   node judge/plays/generate.ts SCJ04EA -plan win -ticks 20000 -script judge/plays/reach/pointer.ts -out judge/orders/SCJ04EA-pointer.txt

import * as td from '../../../src/engine/all.ts'
import type { General, Script } from '../general.ts'
import type { Keys, Mine } from '../hands.ts'
import { alive, cellOf } from '../player.ts'
import { EMPTY, ME, alone, at, building, lines, man, unit } from './stage.ts'

const FOE = 'BadGuy'
const WHO = ['E1', 'E4', 'E6', 'RMBO', 'C1', 'MOEBIUS', 'C7', 'C2', 'C3', 'C4', 'C5', 'C6', 'C8', 'C9', 'C10', 'DELPHI', 'CHAN']
const CARS = ['HTNK', 'HARV', 'MCV', 'APC', 'STNK', 'ARTY', 'MSAM', 'MHQ', 'JEEP', 'BIKE']
export const change = `${EMPTY}
[OVERLAY] ${at(48, 24)}=BRIK
[OVERLAY] ${at(47, 22)}=SBAG
[OVERLAY] ${at(50, 24)}=TI5
[OVERLAY] ${at(52, 24)}=WCRATE
[OVERLAY] ${at(54, 24)}=SCRATE
[TERRAIN] ${at(56, 22)}=T01,None
${lines('STRUCTURES', [
  building(ME, 'FACT', 30, 33), building(ME, 'NUK2', 34, 33), building(ME, 'NUK2', 37, 33), building(ME, 'PROC', 40, 33), building(ME, 'HQ', 44, 33), building(ME, 'HPAD', 30, 38), building(ME, 'FIX', 34, 37), building(ME, 'WEAP', 38, 37), building(ME, 'WEAP', 38, 41),
  building(ME, 'PYLE', 42, 38), building(ME, 'HAND', 45, 37), building(ME, 'SILO', 48, 37, 120), building(ME, 'GUN', 50, 33), building(ME, 'SAM', 46, 41), building(ME, 'ATWR', 51, 35), building(ME, 'OBLI', 52, 38), building(ME, 'EYE', 54, 34), building(ME, 'TMPL', 56, 38),
  building(FOE, 'PROC', 46, 15), building(FOE, 'EYE', 50, 15), building(FOE, 'TMPL', 53, 15), building(FOE, 'SAM', 57, 17), building(FOE, 'NUKE', 60, 16), building(FOE, 'HPAD', 42, 16), building('Neutral', 'V01', 60, 20), building('Neutral', 'MISS', 40, 20),
  building('Neutral', 'HOSP', 60, 24),
])}
${lines('INFANTRY', [...WHO.map((type, i) => man(ME, type, 42 + i, 27, i % 5)), man(FOE, 'E1', 58, 21, 0, 'Sleep'), man(FOE, 'E6', 57, 21, 0, 'Sleep'), man('Neutral', 'C4', 56, 21, 0, 'Sleep'), man(ME, 'E1', 33, 36), man(ME, 'E1', 43, 36), man(ME, 'E1', 52, 36), man(ME, 'E1', 55, 36)])}
${lines('UNITS', [...CARS.map((type, i) => unit(ME, type, 40 + 2 * i, 29)), unit(FOE, 'LTNK', 52, 20, 'Sleep'), unit(FOE, 'HARV', 49, 20, 'Sleep'), unit(FOE, 'APC', 46, 20, 'Sleep'), unit(ME, 'APC', 44, 22), unit(ME, 'HTNK', 54, 21, 'Guard', 100)])}
`
const KEYS: readonly Keys[] = [{}, { ctrl: true }, { alt: true }, { ctrl: true, alt: true }, { shift: true }]

export default function* (g: General): Script {
  alone(g)
  const { hands } = g
  yield* g.wait(20)
  const own = (names: RegExp): Mine[] => [...g.men, ...g.buildings].filter((o) => names.test(o.Class_Of().IniName))
  const groups: Mine[][] = [...WHO, ...CARS, 'ORCA'].map((type) => own(new RegExp(`^${type}$`)).slice(0, 1))
  groups.push(...['GUN', 'SAM', 'ATWR', 'OBLI', 'HQ', 'WEAP', 'PYLE', 'HAND', 'FACT', 'HPAD', 'TMPL'].map((type) => own(new RegExp(`^${type}$`)).slice(0, 1)))
  groups.push(own(/^(E1|HTNK|APC)$/), own(/^(E6|HARV)$/), own(/^(MCV|C1)$/))
  const places = [at(48, 24), at(47, 22), at(50, 24), at(52, 24), at(54, 24), at(56, 22), at(45, 25), at(45, 9), at(3, 3), at(1, 1), at(62, 45)]
  /** Together at first, one after another: whoever goes away or into something is told to stay. */
  for (const [turn, group] of groups.entries()) {
    const home = new Map(group.map((o) => [o, cellOf(o)]))
    // One civilian is like another but for his voice
    for (const keys of WHO.slice(7).includes(group[0]?.Class_Of().IniName ?? '') ? KEYS.slice(0, 1) : KEYS) {
      const goals = [...g.everybody, ...places]
      for (const [i, goal] of goals.entries()) {
        const who = group.filter(alive)
        if (who.length === 0) break
        // A mission lasts long enough to begin, for some of them
        hands.click(who, goal, keys)
        if ((i + turn) % 9 === 0) yield* g.wait(4)
        else if (hands.room < 12) yield
        hands.key(who.filter((o) => o.What_Am_I() !== td.RTTI_BUILDING), 'IDLE')
        yield
      }
    }
    for (const [o, cell] of home) if (alive(o) && o.What_Am_I() !== td.RTTI_BUILDING) hands.click([o], cell)
    yield* g.wait(20)
  }
  yield* g.wait(300)
}

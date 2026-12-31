// The computer's nuclear missiles, ion cannon and air strikes: the base of the player has no peace until nothing is left.
//
//   node judge/plays/generate.ts SCJ04EA -plan win -ticks 9000 -script judge/plays/reach/computers-weapons.ts -out judge/orders/SCJ04EA-computers-weapons.txt

import type { General, Script } from '../general.ts'
import { at, building, EMPTY, lines, man, ME, trigger, unit } from './stage.ts'

export const change = `${EMPTY}
${trigger('NUKE', 'Time', 'Nuclear Missile', 9, 'BadGuy', 'None', 2)}
${trigger('ION', 'Time', 'Ion Cannon', 5, 'GoodGuy', 'None', 2)}
${trigger('AIR', 'Player Enters', 'Airstrike', 0, 'BadGuy', 'None', 2)}
[CellTriggers] ${at(50, 20)}=AIR
[CellTriggers] ${at(50, 21)}=AIR
${lines('STRUCTURES', [
  building(ME, 'FACT', 30, 34), building(ME, 'NUK2', 34, 34), building(ME, 'NUK2', 37, 34), building(ME, 'HQ', 40, 34), building(ME, 'PROC', 44, 33), building(ME, 'WEAP', 30, 38), building(ME, 'PYLE', 34, 38),
  building(ME, 'ATWR', 40, 38), building(ME, 'SILO', 42, 38), building(ME, 'FIX', 45, 38), building(ME, 'SBAG', 37, 38), building(ME, 'SAM', 40, 30),
  building('BadGuy', 'TMPL', 54, 14), building('BadGuy', 'NUK2', 59, 14), building('BadGuy', 'OBLI', 57, 17), building('GoodGuy', 'EYE', 20, 15), building('GoodGuy', 'NUK2', 23, 15),
])}
${lines('INFANTRY', [33, 37, 41, 45].map((x) => man(ME, 'E1', x, 37)))}
${lines('UNITS', [unit(ME, 'MTNK', 36, 32), unit(ME, 'MHQ', 48, 34), unit('BadGuy', 'BGGY', 53, 18, 'Hunt'), unit('BadGuy', 'BGGY', 52, 17, 'Hunt')])}
`

export default function* (g: General): Script {
  g.plan.alone = true
  yield* g.wait(8000)
}

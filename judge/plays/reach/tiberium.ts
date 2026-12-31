// What lives and dies in Tiberium: soldiers who turn into visceroids, those who do not mind it, visceroids under fire, trees that bring forth more of it, and stealth tanks that are found.
//
//   node judge/plays/generate.ts SCJ04EA -plan win -ticks 20000 -script judge/plays/reach/tiberium.ts -out judge/orders/SCJ04EA-tiberium.txt

import type { General, Script } from '../general.ts'
import { alive } from '../player.ts'
import { alone, at, building, EMPTY, lines, man, ME, unit } from './stage.ts'

const FOE = 'BadGuy'
const field = (x: number, y: number, w: number, h: number): string => Array.from({ length: w * h }, (_, i) => `[OVERLAY] ${at(x + (i % w), y + Math.floor(i / w))}=TI${1 + (i % 12)}\n`).join('')
export const change = `${EMPTY}
${field(29, 34, 8, 6)}
${field(42, 16, 8, 5)}
[TERRAIN] ${at(39, 37)}=SPLIT2,None
[TERRAIN] ${at(52, 18)}=SPLIT3,None
${lines('INFANTRY', [
  ...['E1', 'E2', 'E3', 'E4', 'E5', 'E6', 'RMBO', 'C1', 'C7', 'E1', 'E1', 'E1', 'E1', 'E2', 'E2', 'E3'].map((type, i) => man(ME, type, 30 + (i % 6), 35 + Math.floor(i / 6), i % 5)), ...[0, 1, 2, 3, 4].map((spot) => man(FOE, 'E1', 44, 18, spot, 'Guard', 60)),
  man(FOE, 'E1', 55, 30), man(FOE, 'E3', 56, 30), man(FOE, 'E1', 58, 31),
])}
${lines('UNITS', [
  unit(ME, 'STNK', 50, 30), unit(ME, 'STNK', 50, 32), unit(ME, 'STNK', 51, 34), unit(FOE, 'STNK', 47, 25, 'Hunt'), unit(FOE, 'STNK', 46, 26, 'Guard'), unit(ME, 'HTNK', 40, 34), unit(ME, 'HTNK', 41, 34), unit('Neutral', 'VICE', 33, 32), unit('Special', 'VICE', 45, 20),
  unit(ME, 'HARV', 38, 40, 'Harvest'), unit(FOE, 'HARV', 48, 22, 'Harvest'),
])}
${lines('STRUCTURES', [building(ME, 'PROC', 40, 38), building(ME, 'NUK2', 44, 38), building(FOE, 'GUN', 57, 32), building(FOE, 'SILO', 55, 34), building(FOE, 'PROC', 54, 20), building(FOE, 'NUKE', 58, 26)])}
`

export default function* (g: General): Script {
  alone(g)
  const { hands } = g
  yield* g.wait(20)
  const ghosts = g.take(/^STNK$/)
  const tanks = g.take(/^HTNK$/)
  const men = g.take(/^(E\d|RMBO|C\d)$/)
  // They walk about in it until they fall
  for (let i = 0; i < 40; i++) {
    for (const man of men) if (alive(man)) hands.click([man], at(29 + ((i * 3 + man.Coord) >>> 0) % 8, 34 + (i % 6)))
    // The stealth tanks pass by a soldier, and then they shoot
    if (i === 2) hands.click([ghosts[0]!], at(56, 31))
    if (i === 4) hands.click([ghosts[1]!], at(54, 33))
    if (i === 8) for (const ghost of ghosts) if (alive(ghost)) hands.click([ghost], g.find(/^SILO$/) ?? at(55, 34))
    if (i === 14) for (const ghost of ghosts) if (alive(ghost)) hands.click([ghost], at(50, 36))
    if (i === 20 && ghosts[2] && alive(ghosts[2])) hands.click([ghosts[2]], ghosts[2])
    const monster = g.everybody.find((o) => o.Class_Of().IniName === 'VICE')
    if (i > 12 && monster) hands.click(tanks.filter((o) => alive(o) && o.TarCom !== monster.As_Target()), monster)
    yield* g.wait(100)
  }
}

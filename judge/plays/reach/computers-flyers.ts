// The helicopters of the computer: they shoot until they are empty, come home to a pad, or find none, go to the workshop, and carry engineers and soldiers to a place that is taken.
//
//   node judge/plays/generate.ts SCJ04EA -plan win -ticks 20000 -script judge/plays/reach/computers-flyers.ts -out judge/orders/SCJ04EA-computers-flyers.txt

import type { General, Script } from '../general.ts'
import { at, building, EMPTY, lines, man, ME, team, trigger, unit } from './stage.ts'

const FOE = 'BadGuy'
export const change = `${EMPTY}
[Waypoints] 0=${at(36, 28)}
[Waypoints] 1=${at(33, 36)}
[Waypoints] 26=${at(33, 36)}
${trigger('GO', 'Time', 'Production', 1, FOE)}
${team('hel', FOE, ['HELI:2'], ['Attack Units:20', 'Move:0', 'Guard:3', 'Loop:0'])}
${team('hel2', FOE, ['ORCA:1'], [])}
${team('men', FOE, ['TRAN:1', 'E3:3'], ['Move:1', 'Unload:1', 'Attack Base:20'])}
${team('spy', FOE, ['TRAN:1', 'E6:3'], [])}
${team('two', FOE, ['TRAN:2', 'E1:2'], ['Move:0', 'Unload:0', 'Retreat:5'])}
${trigger('HEL', 'Time', 'Reinforce.', 10, FOE, 'hel')}
${trigger('HEL2', 'Time', 'Reinforce.', 14, FOE, 'hel2', 2)}
${trigger('MEN', 'Time', 'Reinforce.', 25, FOE, 'men')}
${trigger('SPY', 'Time', 'Reinforce.', 35, FOE, 'spy')}
${trigger('TWO', 'Time', 'Reinforce.', 45, FOE, 'two')}
${trigger('MAK', 'Time', 'Create Team', 20, FOE, 'hel', 2)}
${lines('STRUCTURES', [
  building(FOE, 'NUK2', 50, 15), building(FOE, 'NUK2', 53, 15), building(FOE, 'HPAD', 56, 15), building(FOE, 'HPAD', 59, 15), building(FOE, 'FIX', 52, 18), building(FOE, 'SILO', 56, 18), building(FOE, 'PROC', 58, 19),
  building(ME, 'NUK2', 30, 33), building(ME, 'FACT', 32, 38), building(ME, 'HAND', 37, 37), building(ME, 'SAM', 41, 40),
])}
${lines('INFANTRY', [man(ME, 'E1', 31, 36), man(ME, 'E3', 33, 36), man(ME, 'E3', 40, 38), man(ME, 'E1', 35, 36), man('Neutral', 'C1', 36, 28)])}
${lines('UNITS', [unit(ME, 'HTNK', 35, 31), unit(ME, 'MSAM', 38, 34, 'Guard', 120), unit(ME, 'HTNK', 56, 28), unit(ME, 'HTNK', 57, 28)])}
`

export default function* (g: General): Script {
  g.plan.alone = true
  yield* g.wait(5000)
  // Then the pads go
  const tanks = g.take(/^HTNK$/)
  for (;;) {
    const pad = g.foes.find((o) => o.Class_Of().IniName === 'HPAD')
    if (pad === undefined || g.now > 9000 || tanks.every((o) => !o.IsActive)) break
    if (g.now % 60 === 0) g.hands.click(tanks.filter((o) => o.IsActive && o.TarCom !== pad.As_Target()), pad)
    yield
  }
  yield* g.wait(3000)
}

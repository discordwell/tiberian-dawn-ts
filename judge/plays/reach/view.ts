// Reinforcements by air in a mission that names no place for them: they come to where the player looks. So he has to look somewhere, and both sides at the same:
//
//   node judge/plays/generate.ts SCJ04EA -plan win -ticks 9000 -script judge/plays/reach/view.ts -out judge/orders/SCJ04EA-view.txt
//   node judge/run.ts judge/orders/SCJ04EA-view.txt --clicker 1

import type { General, Script } from '../general.ts'
import { alone, at, building, EMPTY, lines, man, ME, team, trigger, unit } from './stage.ts'

export const change = `${EMPTY}
[MAP] TacticalPos=${at(29, 31)}
[${ME}] Edge=Visible
[GoodGuy] Edge=Visible
[BadGuy] Edge=Ocean
[Waypoints] 26=0
${team('air', ME, ['TRAN:1', 'E1:3'], [])}
${team('men', ME, ['E1:2', 'JEEP:1'], [])}
${team('foe', 'GoodGuy', ['E3:2'], ['Attack Units:10'])}
${team('sea', 'BadGuy', ['BGGY:1'], ['Attack Units:10'])}
${trigger('AIR', 'Time', 'Reinforce.', 4, ME, 'air', 2)}
${trigger('MEN', 'Time', 'Reinforce.', 6, ME, 'men', 2)}
${trigger('FOE', 'Time', 'Reinforce.', 9, 'GoodGuy', 'foe', 2)}
${trigger('SEA', 'Time', 'Reinforce.', 13, 'BadGuy', 'sea', 2)}
${trigger('BOMB', 'Time', 'Airstrike', 5, ME, 'None', 2)}
${lines('STRUCTURES', [building(ME, 'FACT', 30, 33), building(ME, 'NUK2', 34, 33), building(ME, 'NUK2', 37, 33), building(ME, 'HQ', 40, 33), building(ME, 'EYE', 43, 33)])}
${lines('INFANTRY', [man(ME, 'E1', 33, 36), man(ME, 'E1', 41, 36)])}
${lines('UNITS', [unit(ME, 'HTNK', 36, 31), unit(ME, 'JEEP', 38, 31)])}
`

export default function* (g: General): Script {
  alone(g)
  yield* g.wait(3000)
}

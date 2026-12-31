// Nod shoots the technology centre of its tenth mission to pieces, and the scientist runs out of it.
//
//   node judge/plays/generate.ts SCB10EA -plan win -ticks 9000 -script judge/plays/reach/prison.ts -out judge/orders/SCB10EA-prison.txt

import type { General, Script } from '../general.ts'
import { alive } from '../player.ts'
import { alone, building, EMPTY, lines, man, trigger, unit, until } from './stage.ts'

const [ME, FOE] = ['BadGuy', 'GoodGuy']
export const change = `${EMPTY}
${trigger('CHAN', 'Destroyed', 'Win', 0, FOE)}
${lines('STRUCTURES', [building(FOE, 'MISS', 28, 25), building(FOE, 'MISS', 34, 19), building(ME, 'HAND', 24, 19), building(ME, 'NUKE', 27, 19)])}
${lines('INFANTRY', [man(ME, 'E1', 26, 20), man(ME, 'E3', 30, 20), man(ME, 'E3', 31, 20)])}
${lines('UNITS', [unit(ME, 'FTNK', 32, 21), unit(ME, 'LTNK', 33, 22), unit(ME, 'LTNK', 34, 22), unit(ME, 'ARTY', 31, 21)])}
`

export default function* (g: General): Script {
  alone(g)
  yield* g.wait(20)
  const army = g.take(/^(FTNK|LTNK|ARTY|E3)$/)
  for (const name of [/^MISS$/, /^CHAN$/, /^MISS$/, /^CHAN$/]) {
    const goal = g.find(name)
    if (goal === undefined) continue
    yield* until(() => {
      if (g.now % 40 === 0) g.hands.click(army.filter((o) => alive(o) && o.TarCom !== goal.As_Target()), goal, { ctrl: true })
      return !alive(goal)
    }, 2500)
    yield* g.wait(60)
  }
}

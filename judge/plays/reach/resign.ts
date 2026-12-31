// The player gives up a skirmish (the key R): everything that he has blows up, and his flag is taken away.
//
//   node judge/plays/generate.ts SCM01EA -skirmish "0 1 9999 1 0 1 12 7 2 1" -plan win -ticks 9000 -script judge/plays/reach/resign.ts -out judge/orders/SCM01EA-resign.txt

import type { General, Script } from '../general.ts'

export default function* (g: General): Script {
  g.hands.raw = true
  Object.assign(g.plan, { attack: false })
  yield* g.wait(4000)
  g.hands.give('DESTRUCT')
  yield* g.wait(500)
}

import * as td from '../../../src/engine/all.ts'
import type { Foot, General } from '../general.ts'
import type { Script } from '../missions.ts'
import { alive, apart, cellOf, nameOf } from '../player.ts'

/** The stolen crate lies in a fence behind the enemy's base, open to the north. Who gets to its cell has won. */
const CRATE = td.XY_Cell(25, 58)
/** Where there is room around a carrier for those who get in. */
const STOPS = [td.XY_Cell(16, 52), td.XY_Cell(9, 52)]

/** There is no base. The carriers take the soldiers aboard and drive around the guns: north, east, and along the coast into the base. */
export default function* (g: General): Script {
  g.plan.attack = false
  // The first buggies come at once. They are met here, where everybody stands together
  yield* g.wait(900)
  for (const [i, car] of g.take(/^APC$/).entries()) {
    yield* g.walk([car], STOPS[i]!, { near: 0 })
    const late = td.Frame + 600
    yield* g.press(g.take(/^E[12]$/, 4), car, () => td.Frame > late || !alive(car))
  }
  for (;;) {
    // Who gets out of a burning carrier goes on by foot, and so does whoever is sent later
    g.take(/^(APC|JEEP|E[12])$/)
    const group = ([...g.led].filter(alive) as Foot[]).sort((a, b) => Number(nameOf(b) === 'APC') - Number(nameOf(a) === 'APC') || apart(cellOf(a), CRATE) - apart(cellOf(b), CRATE))
    if (group.length > 0) yield* g.walk(group, CRATE, { near: 0, fear: 1, shoot: false })
    yield
  }
}

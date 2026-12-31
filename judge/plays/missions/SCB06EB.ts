import * as td from '../../../src/engine/all.ts'
import type { Foot, General } from '../general.ts'
import type { Script } from '../missions.ts'
import { alive, apart, cellOf } from '../player.ts'

/** Along the west side, over the ford, and through the west gate of the base to the east side of the fence. */
const WAY = [[17, 30], [20, 45], [36, 43], [26, 36], [27, 28], [33, 25], [40, 23], [48, 25], [50, 27]] as const
const CRATE = td.XY_Cell(47, 27)
const FENCE = td.XY_Cell(48, 27)
const MEETING = td.XY_Cell(57, 52)

/** The detonator lies in a crate behind a fence in the middle of the base, and has to come to the meeting place in the south-east. While the army fights, the bikes fetch it. */
export default function* (g: General): Script {
  const bikes = g.take(/^BIKE$/)
  const left = () => bikes.filter(alive)
  const there = (cell: number) => td.Map.Cell(cell).Overlay !== td.OVERLAY_NONE
  const nearest = (cell: number) => left().reduce((best: Foot, bike) => (apart(cellOf(bike), cell) < apart(cellOf(best), cell) ? bike : best))

  for (const [x, y] of WAY) if (left().length > 0) yield* g.walk(left(), td.XY_Cell(x, y), { near: 2, shoot: false })
  for (; left().length > 0 && there(FENCE); yield) if (td.Frame % 10 === 0) for (const bike of left()) if (!td.Target_Legal(bike.TarCom)) g.hands.click([bike], FENCE)
  for (; left().length > 0 && there(CRATE); yield) if (td.Frame % 10 === 0) g.hands.click([nearest(CRATE)], CRATE)
  // From here on the whole base hunts them
  while (left().length > 0) {
    yield* g.walk(left(), MEETING, { near: 0, fear: 0.02, shoot: false })
    yield
  }
}

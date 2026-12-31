// A skirmish in which the player only runs after crates. When one is taken the next one appears, so that he finds every surprise that is in them.
//
//   node judge/plays/generate.ts SCM01EA -skirmish "0 1 9999 1 0 1 50 7 1" -plan win -ticks 9000 -script judge/plays/reach/crates.ts -out judge/orders/SCM01EA-crates.txt

import * as td from '../../../src/engine/all.ts'
import type { Foot, General, Script } from '../general.ts'
import { weapon } from '../../possible.ts'
import { alive, apart, cellOf } from '../player.ts'
import { alone } from './stage.ts'

const crate = (cell: number): boolean => {
  const { Overlay } = td.Map.Cell(cell)
  return Overlay !== td.OVERLAY_NONE && td.OverlayTypeClass.As_Reference(Overlay).IsCrate
}

/** The cells with a crate. */
export const crates = (): number[] => [...Array(td.MAP_CELL_TOTAL).keys()].filter((cell) => td.Map.In_Radar(cell) && crate(cell))

export default function* (g: General): Script {
  alone(g)
  yield* g.wait(10)
  for (;;) {
    // What he finds he uses
    for (const id of [td.SPC_ION_CANNON, td.SPC_NUCLEAR_BOMB, td.SPC_AIR_STRIKE]) {
      const goal = g.foes[td.Frame % Math.max(1, g.foes.length)]
      if (goal && weapon(id)!.Is_Ready()) g.hands.give('SPECIAL_PLACE', id, cellOf(goal))
    }
    if (td.Frame % 20 === 0) {
      const men = (g.men as Foot[]).filter((o) => alive(o) && o.What_Am_I() !== td.RTTI_AIRCRAFT && o.Class_Of().IniName !== 'MCV')
      const sent = new Set(men.map((man) => (td.Is_Target_Cell(man.NavCom) ? td.As_Cell(man.NavCom) : -1)))
      for (const cell of crates()) {
        const [next] = men.filter((man) => !man.NavCom).sort((a, b) => apart(cellOf(a), cell) - apart(cellOf(b), cell))
        if (next !== undefined && !sent.has(cell)) g.hands.click([next], cell)
      }
    }
    yield
  }
}

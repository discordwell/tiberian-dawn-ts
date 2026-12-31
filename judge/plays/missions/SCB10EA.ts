import * as td from '../../../src/engine/all.ts'
import type { Foot, General } from '../general.ts'
import type { Mine } from '../hands.ts'
import type { Script } from '../missions.ts'
import { danger, ways } from '../paths.ts'
import { alive, apart, cellOf, isInfantry } from '../player.ts'

/** Who comes here gets smoke on the island, which shows the ground around it. Three cells before, a helicopter was called, and it lands here. */
const FLARE = td.XY_Cell(41, 40)
/** The corner of the island that the smoke shows and nobody guards. */
const SHORE = td.XY_Cell(28, 45)

const AROUND = [-1, 0, 1].flatMap((y) => [-1, 0, 1].map((x) => td.MAP_CELL_W * y + x))
const inside = (o: Mine, x0: number, y0: number, x1: number, y1: number): boolean => {
  const [x, y] = [td.Cell_X(cellOf(o)), td.Cell_Y(cellOf(o))]
  return x >= x0 && x <= x1 && y >= y0 && y <= y1
}
const idle = (man: Foot): boolean => !td.Target_Legal(man.NavCom) && !td.Target_Legal(man.TarCom)
const landed = (bird: Foot): boolean => bird.In_Which_Layer() === td.LAYER_GROUND

/**
 * Doctor Chan has to die, and only the commando can: on an island where nobody can walk to. The army clears the west bank and the north. Then a buggy, which stayed behind with the commando
 * until now, drives through to the place that calls the helicopter and shows the island. The helicopter fetches the commando from the west bank.
 */
export default function* (g: General): Script {
  g.plan.goal = (foe) => foe.Is_Weapon_Equipped() && (inside(foe, 0, 0, 12, 48) || inside(foe, 0, 0, 48, 16) || inside(foe, 38, 34, 46, 46))
  // The base beyond the river
  g.plan.spare = (foe) => inside(foe, 13, 11, 34, 47)
  const commando = g.take(/^RMBO$/, 1)[0]!
  let runner = g.take(/^BGGY$/, 1)[0]!
  let [running, waiting] = [false, true]

  /** The one of the army with the most others around him. */
  const middle = (): Mine | undefined => {
    const army = g.men.filter((o) => !g.led.has(o))
    const around = (man: Mine) => army.filter((other) => apart(cellOf(man), cellOf(other)) < 7).length
    return army.reduce<Mine | undefined>((best, man) => (best === undefined || around(man) > around(best) ? man : best), undefined)
  }
  /** Goes out of the reach of all who could hit him. True while he is at it. */
  const flee = (man: Foot): boolean => {
    const guns = danger(g.foes, man)
    if (guns[cellOf(man)] === 0) return td.Target_Legal(man.NavCom)
    const { cost } = ways(man, guns, 1)
    let best = -1
    for (let cell = 0; cell < td.MAP_CELL_TOTAL; cell++) if (guns[cell] === 0 && cost[cell]! < (best < 0 ? Infinity : cost[best]!)) best = cell
    if (best >= 0 && (!td.Target_Legal(man.NavCom) || guns[td.As_Cell(man.NavCom)]! > 0)) g.hands.click([man], best)
    return best >= 0
  }
  /** The commando shoots farther than any soldier. True when somebody is in his reach. */
  const snipe = (): boolean => g.fight([commando], g.foes.filter((foe) => isInfantry(foe) && foe.Is_Weapon_Equipped() && commando.In_Range_Object_Int(foe, 0)), 7).length === 0
  /** The nearest place to the commando where a helicopter has room and he can get to its door. */
  const meadow = (): number => {
    const { cost } = ways(commando)
    let best = cellOf(commando)
    for (let cell = td.MAP_CELL_W + 1; cell < td.MAP_CELL_TOTAL - td.MAP_CELL_W - 1; cell++) {
      if (cost[cell]! < 2 || (cost[best]! > 0 && cost[cell]! >= cost[best]!)) continue
      if (AROUND.every((offset) => cost[cell + offset]! < Infinity)) best = cell
    }
    return best
  }
  /** Stays behind the army while it clears the bank. */
  const follow = (man: Foot): void => {
    const first = middle()
    if (first === undefined || !inside(first, 0, 11, 12, 48) || apart(cellOf(first), cellOf(man)) <= 5 || !idle(man)) return
    const way = ways(man, danger(g.foes, man), 1).to(cellOf(first))
    if (way.length > 4) g.hands.click([man], way[Math.min(5, way.length - 4)]!)
  }

  const hide = function* (): Script {
    for (; alive(commando); yield) {
      if (td.Frame % 5 !== 0) continue
      if (waiting && !flee(commando) && !snipe()) follow(commando)
      if (!running && alive(runner) && !flee(runner)) follow(runner)
    }
  }
  const run = function* (): Script {
    for (let first = middle(); first !== undefined && !inside(first, 39, 9, 47, 40) && g.men.length > 6; first = middle()) yield
    running = true
    while (!td.Map.Cell(SHORE).IsVisible) {
      if (!alive(runner)) runner = g.take(/^(BGGY|LTNK|FTNK|ARTY|E\d)$/, 1)[0] ?? runner
      yield* g.walk([runner], FLARE, { near: 0, fear: 0.5, shoot: false })
      yield* g.wait(20)
    }
    // The rockets here are for the helicopter, and nobody can click on it before it has landed
    for (; alive(runner); yield) if (td.Frame % 5 === 0) g.fight([runner], g.foes.filter((foe) => isInfantry(foe) && inside(foe, 38, 34, 46, 46)), 9)
  }
  const lift = function* (): Script {
    const bird = yield* g.meet(/^TRAN$/)
    for (; alive(commando) && alive(bird); yield) {
      waiting = apart(cellOf(bird), cellOf(commando)) > 3
      if (td.Frame % 15 !== 0) continue
      if (!waiting && landed(bird)) g.hands.click([commando], bird)
      else if (waiting && !td.Target_Legal(bird.NavCom)) g.hands.click([bird], meadow())
    }
    for (; alive(bird) && !(landed(bird) && apart(cellOf(bird), SHORE) < 2); yield) if (td.Frame % 15 === 0 && !td.Target_Legal(bird.NavCom)) g.hands.click([bird], SHORE)
    yield* g.press([bird], bird, () => bird.Cargo.How_Many() === 0)
  }
  const others = g.together(hide(), run())
  for (const _ of lift()) {
    others.next()
    yield
  }

  for (; alive(commando); yield) {
    const doctor = g.find(/^CHAN$/)
    if (doctor === undefined || td.Frame % 5 !== 0) continue
    if (commando.In_Range_Object_Int(doctor, 0)) g.fight([commando], [doctor], 7)
    else if (!snipe() && td.Frame % 30 === 0) g.hands.click([commando], doctor)
  }
}

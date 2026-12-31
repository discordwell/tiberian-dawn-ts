import * as td from '../../../src/engine/all.ts'
import type { Foot, General } from '../general.ts'
import type { Script } from '../missions.ts'
import { ways } from '../paths.ts'
import { alive, apart, cellOf, nameOf } from '../player.ts'

const at = td.XY_Cell
type Posts = Record<string, readonly number[]>
/** Under the cliff on which three guns stand. Who is not named waits out of their reach. */
const CLIFF: Posts = { HTNK: [at(27, 50)], MTNK: [at(26, 51), at(27, 49)], MSAM: [at(25, 52), at(24, 52)] }
const REAR = at(14, 53)
/** At the southern end of the only way to the north, a lane of three cells. The tanks stand in the open, and whoever comes out of the lane meets them alone. */
const MOUTH: Posts = {
  HTNK: [at(30, 48)], MTNK: [at(28, 49), at(28, 48)], MSAM: [at(26, 51), at(27, 50)], APC: [at(26, 52), at(25, 52)], JEEP: [at(25, 54), at(24, 53)], E1: [at(25, 53)], E2: [at(24, 54)],
}
/** How many steps each one is behind the first on the march. */
const BEHIND: Record<string, number> = { HTNK: 0, MTNK: 0, MSAM: 2, APC: 3, JEEP: 4, E1: 4, E2: 5 }

/**
 * Nobody new comes to help, but eighteen vehicles of the enemy do, and their way sets off one pair after the other. So a jeep wakes them and drives back, and all wait for them at the end of the lane.
 * Those who do not come stand about in twos at the end. The whole troop goes from one pair to the next and does not part.
 */
export default function* (g: General): Script {
  g.plan.attack = false
  const men = (names = /./): Foot[] => (g.men as Foot[]).filter((o) => names.test(nameOf(o)))
  const guns = g.foes.filter((foe) => nameOf(foe) === 'ARTY' && td.Cell_Y(cellOf(foe)) > 40)

  /** Lets them shoot at who is in reach, without going after him. Says who has nobody. */
  const shoot = (who: readonly Foot[]): Foot[] => who.filter((man) => g.fight([man], g.foes.filter((foe) => man.In_Range_Object_Int(foe, 0)), 9).length > 0)
  const steps = new Map<Foot, { step: number; from: number; since: number }>()
  /** A few cells at a time, and again when somebody stood in the way. */
  const go = (man: Foot, cell: number): void => {
    const last = steps.get(man)
    const from = cellOf(man)
    if (last?.from !== from) steps.set(man, { step: last?.step ?? -1, from, since: td.Frame })
    const stuck = last?.from === from && td.Frame - last.since > 40
    if (apart(from, cell) <= 1 || man.IsDriving || (td.Target_Legal(man.NavCom) && !stuck && td.Frame % 20 !== 0)) return
    const step = ways(man).to(cell).slice(0, 6).at(-1)
    if (step === undefined || (td.Target_Legal(man.NavCom) && !stuck && last?.step === step)) return
    steps.set(man, { step, from, since: td.Frame })
    g.hands.click([man], step)
  }
  /** Everybody to his place, shooting on the way. */
  function* hold(place: (man: Foot) => number, until: () => boolean): Script {
    for (; !until(); yield) if (td.Frame % 5 === 0) for (const man of shoot(men())) go(man, place(man))
  }
  const posted = (posts: Posts) => (man: Foot) => {
    const own = posts[nameOf(man)] ?? [REAR]
    return own[men().filter((o) => nameOf(o) === nameOf(man)).indexOf(man) % own.length]!
  }

  yield* hold(posted(CLIFF), () => !guns.some(alive))
  const [jeep] = men(/^JEEP$/)
  const drive = (cell: number, posts: Posts) => hold((man) => (man === jeep ? cell : posted(posts)(man)), () => !alive(jeep!) || apart(cellOf(jeep!), cell) <= 1)
  yield* drive(at(30, 48), CLIFF)
  yield* drive(at(31, 40), MOUTH)
  const end = td.Frame + 5800
  yield* hold(posted(MOUTH), () => td.Frame > end)

  // Where the first ones went all others follow
  const trail = [at(26, 52), at(26, 51), at(27, 50), at(28, 49), at(29, 48)]
  const place = (man: Foot) => trail[Math.max(0, trail.length - 1 - BEHIND[nameOf(man)]!)]!
  const late = (man: Foot) => apart(cellOf(man), place(man)) > 2
  let rest = 0
  for (let since = td.Frame; men().length > 0; yield) {
    if (td.Frame % 5 !== 0) continue
    const all = men()
    const free = shoot(all)
    for (const man of free) go(man, place(man))
    // With the last gun two tanks come that nobody sees. They are easier to meet standing
    if (g.foes.some((foe) => nameOf(foe) === 'ARTY')) rest = td.Frame + 1500
    else if (td.Frame < rest) continue
    if (free.length < all.length || (td.Frame - since < 200 && all.filter(late).length > all.length * 0.15)) continue
    since = td.Frame
    const front = trail.at(-1)!
    const [car] = men(/^[A-Z]{3}/).sort((a, b) => apart(cellOf(a), front) - apart(cellOf(b), front))
    if (car === undefined) return
    const { cost, to } = ways(car)
    const [goal] = g.foes.map(cellOf).filter((cell) => cost[cell]! < Infinity).sort((a, b) => cost[a]! - cost[b]!)
    if (goal === undefined) continue
    const way = to(goal)
    const next = way.findLastIndex((cell) => apart(cell, front) <= 1) + 1
    trail.push(...way.slice(next, next + 2))
  }
}

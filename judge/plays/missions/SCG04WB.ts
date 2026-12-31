import * as td from '../../../src/engine/all.ts'
import type { Foot, General } from '../general.ts'
import type { Script } from '../missions.ts'
import { ways } from '../paths.ts'
import { alive, apart, cellOf } from '../player.ts'

/** Who has less strength stays behind while the others fight. */
const WOUNDED = { soldier: 15, carrier: 45 }

const near = (group: readonly Foot[], cell: number, far: number): Foot[] => group.filter((man) => apart(cellOf(man), cell) <= far)
/** The one with the most others around him. */
const middle = (group: readonly Foot[]): Foot => group.reduce((best, man) => (near(group, cellOf(man), 3).length > near(group, cellOf(best), 3).length ? man : best))

/**
 * No base, and nobody new until the village is found. So all stay together, soldiers in front, and the carriers drive over the enemy's soldiers. First everybody north of the river has to go.
 * Then the jeep runs through the ford into the village, which calls both sides' reinforcements, and comes back with ours, while the others hold the ford.
 */
export default function* (g: General): Script {
  g.plan.attack = false
  let [soldiers, carriers, jeeps]: [Foot[], Foot[], Foot[]] = [[], [], []]
  let scout: Foot | undefined
  /** Who does not come after the others, and is not waited for. */
  const late = new Set<Foot>()
  let [waited, stood, last] = [0, 0, -1]

  /** Sends them to a cell, if they are not near it or on the way there. */
  const go = (group: readonly Foot[], cell: number, slack: number): void => {
    for (const man of group) if (apart(cellOf(man), cell) > slack && !(td.Target_Legal(man.NavCom) && apart(td.As_Cell(man.NavCom), cell) <= slack)) g.hands.click([man], cell)
  }
  /** Leads everybody together to a cell, and ends when no enemy is left within `clear` cells of it. */
  function* sweep(goal: number, clear: number, until = () => false): Script {
    for (; ; yield) {
      if (td.Frame % 3 !== 0) continue
      soldiers = [...soldiers, ...g.take(/^E\d$/)].filter(alive)
      carriers = [...carriers, ...g.take(/^APC$/)].filter(alive)
      jeeps = [...jeeps, ...g.take(/^JEEP$/)].filter((car) => alive(car) && car !== scout)
      const all = [...soldiers, ...carriers, ...jeeps]
      if (all.length === 0) return
      const group = soldiers.length > 0 ? soldiers : all
      const prompt = group.filter((man) => !late.has(man))
      const leader = middle(prompt.length > 0 ? prompt : group)
      const home = cellOf(leader)
      if (until() || (apart(home, goal) <= 2 && !g.foes.some((foe) => apart(cellOf(foe), goal) < clear))) return
      const found = ways(leader)
      // Not those on a hill to which no short way leads
      const foes = g.foes.filter((foe) => found.cost[cellOf(foe)]! < 16 && (apart(home, cellOf(foe)) < 8 || near(soldiers, cellOf(foe), 5).length > 0))
      const still = g.crush(carriers.filter((car) => car.Strength >= WOUNDED.carrier), foes, 20)
      const cars = [...jeeps, ...carriers.filter((car) => car.Strength < WOUNDED.carrier)]
      const front = soldiers.length > 0 ? soldiers : [...cars, ...still]
      const whole = foes.length === 0 ? front : front.filter((man) => man.Strength > WOUNDED.soldier)
      const fighters = whole.length > 0 ? whole : front
      const free = g.fight(fighters, foes, 7)
      const calm = free.length === fighters.length
      // On when all are together again, but for those who do not come for a long time
      const missing = all.filter((man) => apart(cellOf(man), home) > 3)
      for (const man of late) if (!missing.includes(man)) late.delete(man)
      waited = missing.every((man) => late.has(man)) ? 0 : waited + 3
      if (waited > 200) for (const man of missing) late.add(man)
      const way = found.to(goal)
      const next = calm && waited === 0 ? (way[Math.min(way.length - 1, 6)] ?? goal) : home
      // They stand in each other's way at a ford
      stood = calm && home === last && apart(home, goal) > 2 ? stood + 3 : 0
      last = home
      if (stood > 300) {
        stood = 0
        g.hands.key(all, 'SCATTER')
        continue
      }
      if (front === soldiers) go([...still, ...g.fight(cars, foes, 5)], home, 2)
      go(free, next, 1)
    }
  }

  for (const [x, y, clear] of [[28, 16, 12], [24, 27, 5], [36, 35, 5], [50, 29, 5], [53, 32, 6], [44, 20, 6], [51, 23, 6], [46, 41, 1]] as const) yield* sweep(td.XY_Cell(x, y), clear)

  scout = jeeps.find(alive) ?? carriers.find(alive)
  const visit = function* (car: Foot): Script {
    for (const cell of [td.XY_Cell(33, 51), td.XY_Cell(29, 47)]) yield* g.walk([car], cell, { shoot: false, near: 0, fear: 0 })
    yield* g.wait(300)
    if (alive(car)) jeeps.push(car)
    scout = undefined
  }
  if (scout !== undefined) yield* g.together(visit(scout), sweep(td.XY_Cell(44, 45), 0, () => scout === undefined))

  for (; ; yield) {
    const all = [...soldiers, ...carriers, ...jeeps].filter(alive)
    if (all.length === 0) continue
    const here = cellOf(middle(all))
    const [foe] = g.foes.sort((a, b) => apart(cellOf(a), here) - apart(cellOf(b), here))
    const since = td.Frame
    if (foe !== undefined) yield* sweep(cellOf(foe), 2, () => !alive(foe) || td.Frame > since + 150)
  }
}

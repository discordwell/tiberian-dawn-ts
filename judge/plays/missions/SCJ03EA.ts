import * as td from '../../../src/engine/all.ts'
import type { Foot, General } from '../general.ts'
import type { Mine } from '../hands.ts'
import type { Script } from '../missions.ts'
import { passable, ways } from '../paths.ts'
import { alive, apart, cellOf, isInfantry, nameOf } from '../player.ts'

const SIDE = td.MAP_CELL_W
/** Whoever enters one of these calls another dinosaur. The first two lie on the only ways to the enemy, and beside them is where the others wait for what comes. */
const FORDS = [[td.XY_Cell(38, 41), td.XY_Cell(34, 41)], [td.XY_Cell(45, 26), td.XY_Cell(44, 30)]] as const
const OTHERS = [td.XY_Cell(32, 27), td.XY_Cell(29, 23)]
/** How near a rocket has to be, with some room for where in the cell somebody stands. */
const REACH = 0x3A0

const isSlow = (foe: Mine) => /^(TREX|TRIC|STEG)$/.test(nameOf(foe))
const asleep = (foe: Mine) => foe.Mission === td.MISSION_GUARD_AREA && !td.Target_Legal((foe as Foot).NavCom) && !td.Target_Legal(foe.TarCom)
const seen = (foe: Mine) => td.Map.Cell(cellOf(foe)).IsVisible
const goal = (man: Foot) => (td.Target_Legal(man.NavCom) ? td.As_Cell(man.NavCom) : -1)
const from = (foe: Mine, cell: number) => td.Distance(td.Cell_Coord(cell), foe.Center_Coord())
const inReach = (man: Foot, foe: Mine) => man.Distance_Abstract(foe) <= man.Weapon_Range(0)

/**
 * No base and no money: 18 soldiers and 8 cars against 20 dinosaurs, of whom a raptor kills a soldier with one bite. But one that sleeps only notices who comes within two cells of it,
 * a rocket flies four, and six rockets are all that a raptor can take. So the soldiers with rockets take their places around one raptor after the other, a car uncovers it, and all shoot
 * at once. A slow one is led around by the cars, who shoot between two steps.
 */
export default function* (g: General): Script {
  Object.assign(g.plan, { attack: false, train: false, build: false, repair: false })
  const { hands } = g
  const shut = new Set<number>([...FORDS.map(([ford]) => ford), ...OTHERS])
  const cells = Array.from({ length: td.MAP_CELL_TOTAL }, (_, cell) => cell).filter((cell) => td.Map.In_Radar(cell))
  const led: Foot[] = []
  const men = (names = /./) => {
    led.push(...g.take(/./))
    return led.filter((man) => alive(man) && names.test(nameOf(man)))
  }
  const cars = () => men().filter((man) => !isInfantry(man)).sort((a, b) => b.Strength - a.Strength)
  /** Who shoots at the sleeping ones: rockets, and when there are none any more, whoever shoots far. The woods in the north are too narrow for bikes. */
  const rockets = () => {
    const best = men(shut.has(FORDS[0][0]) ? /^E3$/ : /^(E3|BIKE)$/)
    return best.length > 0 ? best : men(/^(E2|BIKE|JEEP|BGGY)$/)
  }

  /** What it costs to enter a cell where a sleeping one notices somebody, or that calls another one. */
  const fears = (but?: Mine): Float32Array => {
    const field = new Float32Array(td.MAP_CELL_TOTAL)
    for (const foe of g.foes) if (foe !== but) for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) field[cellOf(foe) + SIDE * y + x] = 50
    for (const cell of shut) field[cell] = 1000
    return field
  }

  // ---- Everybody has his place, and goes there step by step

  const places = new Map<Foot, number>()
  const stood = new Map<Foot, readonly [number, number]>()
  const asked = new Map<Foot, number>()

  function step(man: Foot, cell: number, field: Float32Array, stride = 4): void {
    if (cellOf(man) === cell) return
    const [place, since] = stood.get(man) ?? [-1, 0]
    if (place !== man.Coord) stood.set(man, [man.Coord, td.Frame])
    else if (td.Frame - since > 90) {
      // In a jam somebody has to give way
      stood.delete(man)
      const free = cells.filter((other) => apart(other, cellOf(man)) === 1 && passable(man, other) && field[other] === 0)
      if (free.length > 0) hands.click([man], g.dice.pick(free))
      return
    }
    if (goal(man) === cell || (goal(man) >= 0 && apart(goal(man), cellOf(man)) > 1) || (asked.get(man) ?? 0) > td.Frame) return
    asked.set(man, td.Frame + 12)
    const way = ways(man, field, 1).to(cell)
    // The game chooses the way to where he clicks, and near a ford that has to be the next cell
    const next = way[Math.min([...shut].some((ford) => apart(ford, cellOf(man)) < 4) ? 1 : stride, way.length) - 1]
    if (next !== undefined) hands.click([man], next)
  }

  /** Gives each of these a place in one of the cells, three soldiers or one car in each. */
  function settle(who: readonly Foot[], where: readonly number[]): void {
    const load = (man: Foot) => (isInfantry(man) ? 1 : 3)
    for (const man of who) {
      const cell = where.find((other) => [...places].reduce((sum, [one, at]) => sum + (at === other ? load(one) : 0), load(man)) <= 3)
      if (cell !== undefined) places.set(man, cell)
    }
  }
  const go = (field: Float32Array, but?: Foot) => {
    for (const [man, cell] of places) if (alive(man) && man !== but) step(man, cell, field)
  }

  // ---- The fight

  const shoot = (who: readonly Foot[], foe: Mine) => {
    for (const man of who) if (man.TarCom !== foe.As_Target() && hands.room > 8) hands.click([man], foe)
  }

  /** Shoots at a slow one, and keeps out of its reach until the weapon is loaded again. */
  function kite(man: Foot, foe: Mine, field: Float32Array): void {
    const far = man.Distance_Abstract(foe)
    if (/^(E3|BIKE|JEEP|BGGY)$/.test(nameOf(man)) && seen(foe) && man.Arm === 0 && far >= 0x240) {
      if (inReach(man, foe) || !isInfantry(man)) shoot([man], foe)
      return
    }
    if (td.Frame % 6 !== 0 || far > (isInfantry(man) ? 0x240 : 0x300) || (goal(man) >= 0 && from(foe, goal(man)) > 0x400)) return
    const danger = field.slice()
    for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) danger[cellOf(foe) + SIDE * y + x]! += 20
    const { cost } = ways(man, danger, 1)
    const worth = (cell: number) => Math.min(from(foe, cell) / 256, 6) - cost[cell]! * 0.4
    const free = cells.filter((cell) => cost[cell]! <= 14 && danger[cell] === 0 && td.Map.Cell(cell).Cell_Unit() === null)
    if (free.length > 0) hands.click([man], free.reduce((best, cell) => (worth(cell) > worth(best) ? cell : best)))
  }

  /** Whoever can shoots at those who are awake. False when there is none. */
  function defend(): boolean {
    const awake = g.foes.filter((foe) => !asleep(foe) && (isSlow(foe) || men().some((man) => apart(cellOf(man), cellOf(foe)) < 9)))
    if (awake.length === 0) return false
    const field = fears()
    for (const man of men()) {
      const by = awake.sort((a, b) => man.Distance_Abstract(a) - man.Distance_Abstract(b))
      const near = by.find((foe) => seen(foe) && inReach(man, foe))
      const slow = by.find(isSlow)
      if (near !== undefined && !isSlow(near)) shoot([man], near)
      else if (slow !== undefined) kite(man, slow, field)
    }
    return true
  }

  /** Where those with rockets stand to shoot at a sleeping one, the nearest cell first. */
  function around(foe: Mine, field: Float32Array): { cells: number[]; cost: number } {
    const { cost } = ways(rockets()[0] ?? men()[0]!, field, 1)
    const good = cells.filter((cell) => cost[cell]! < 200 && field[cell] === 0 && from(foe, cell) <= REACH).sort((a, b) => cost[a]! - cost[b]!)
    return { cells: good.filter((cell) => apart(cell, good[0]!) < 4), cost: good.length > 0 ? cost[good[0]!]! : Infinity }
  }

  function* kill(foe: Mine): Script {
    const began = td.Frame
    let scout: Foot | undefined
    let crew: Foot[] = []
    for (; alive(foe) && td.Frame < began + 2500; yield) {
      if (td.Frame % 3 !== 0 || defend()) continue
      const field = fears()
      if (td.Frame % 60 === 0 || places.size === 0) {
        places.clear()
        const { cells: near } = around(foe, field)
        // Grenades do not fly so far. They finish what a rocket that went astray has left
        settle(men(/^E2$/).slice(0, 3), near.length > 2 ? near.filter((cell) => from(foe, cell) <= 0x300) : [])
        settle(rockets(), near)
        crew = [...places.keys()]
        // The others leave the way free
        const rear = shut.has(FORDS[0][0]) ? td.XY_Cell(24, 29) : td.XY_Cell(30, 41)
        const room = cells.filter((cell) => apart(cell, rear) < 5 && td.Cell_Y(cell) !== 41 && passable(cars()[0] ?? men()[0]!, cell))
        settle(men().filter((man) => !places.has(man)), room.sort((a, b) => apart(a, rear) - apart(b, rear)))
      }
      go(field, scout)
      const ready = crew.filter((man) => alive(man) && inReach(man, foe) && !man.IsDriving && man.Arm === 0)
      const [need, waited] = [Math.min(crew.length, 9), td.Frame - began]
      if (ready.length === 0 || ready.length < (waited > 1500 ? Math.min(need, 3) : waited > 700 ? need * 0.7 : need)) continue
      if (seen(foe)) {
        shoot(men().filter((man) => inReach(man, foe)), foe)
        scout = undefined
        yield* g.wait(20)
        continue
      }
      if (scout === undefined || !alive(scout)) scout = cars()[0]
      if (scout === undefined || goal(scout) >= 0) continue
      const other = fears(foe)
      const { cost } = ways(scout, other, 1)
      const near = cells.filter((cell) => cost[cell]! < Infinity && other[cell] === 0 && Math.hypot(td.Cell_X(cell) - td.Cell_X(cellOf(foe)), td.Cell_Y(cell) - td.Cell_Y(cellOf(foe))) < 2.3)
      if (near.length > 0) step(scout, near.reduce((best, cell) => (cost[cell]! < cost[best]! ? cell : best)), other, 20)
    }
  }

  /** A car steps on a ford and comes back, while the others wait for whom that calls. */
  function* call(ford: number, post: number): Script {
    const { cost } = ways(rockets()[0] ?? men()[0]!, fears(), 1)
    places.clear()
    settle([...new Set([...rockets(), ...cars()])], cells.filter((cell) => apart(cell, post) < 6 && cost[cell]! < 300).sort((a, b) => apart(a, post) - apart(b, post)))
    const late = () => [...places].filter(([man, cell]) => alive(man) && apart(cellOf(man), cell) > 1).length
    for (let t = 0; t < 2000 && late() > places.size * 0.2; t++, yield) if (td.Frame % 5 === 0 && !defend()) go(fears())
    shut.delete(ford)
    const before = g.foes.length
    for (let t = 0; t < 1500 && g.foes.length <= before; t++, yield) {
      const car = cars().find((man) => nameOf(man) !== 'BIKE') ?? men()[0]
      if (td.Frame % 5 === 0 && !defend() && car !== undefined) step(car, ford, fears())
    }
    for (let t = 0; t < 200; t++, yield) if (td.Frame % 5 === 0 && !defend()) go(fears())
  }

  const tried = new Map<Mine, number>()
  for (let patience = 0; ; yield) {
    if (defend() || (td.Frame < patience && !g.foes.every(asleep)) || men().length === 0) continue
    const field = fears()
    const price = (foe: Mine) => {
      const { cells: room, cost } = around(foe, field)
      return cost + (isSlow(foe) ? 300 : 0) + (room.length < Math.min(rockets().length, 6) / 3 ? 50 : 0) + (tried.get(foe) ?? 0) * 100
    }
    const [next] = g.foes.filter(asleep).map((foe) => [foe, price(foe)] as const).filter(([, cost]) => cost < Infinity).sort((a, b) => a[1] - b[1])
    const ford = FORDS.find(([cell]) => shut.has(cell))
    if (next !== undefined) {
      tried.set(next[0], (tried.get(next[0]) ?? 0) + 1)
      yield* kill(next[0])
      patience = td.Frame + 1500
    } else if (ford !== undefined) {
      yield* call(...ford)
      patience = td.Frame + 2500
    }
  }
}

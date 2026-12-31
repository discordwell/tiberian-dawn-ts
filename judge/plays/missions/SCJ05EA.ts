import * as td from '../../../src/engine/all.ts'
import type { Foot, General } from '../general.ts'
import type { Mine } from '../hands.ts'
import type { Script } from '../missions.ts'
import { danger, ways, weaponsOf } from '../paths.ts'
import { alive, apart, cellOf, isBuilding, nameOf } from '../player.ts'

const at = td.XY_Cell
/** Where the dinosaurs gather, out of the reach of every gun. */
const STAGE = at(43, 23)
/** Whoever enters one of these cells brings more of them: six raptors, three triceratops, a tyrannosaur, and 23 at once in the gate of the base. */
const [SOUTH, NORTH, EAST, GATE] = [at(21, 57), at(43, 17), at(60, 30), at(44, 44)]
/** Behind the gate, and in front of the guns. */
const [YARD, FIELD] = [at(50, 47), at(43, 34)]
/** When the raptors break into the base. By then the others have come to the field. */
const RAID = 4150

const isRaptor = (o: Mine): boolean => nameOf(o) === 'RAPT'
const isObelisk = (o: Mine): boolean => nameOf(o) === 'OBLI'
/** Who makes new enemies. */
const isFactory = (o: Mine): boolean => /^(HAND|AFLD)$/.test(nameOf(o))
const inYard = (o: Mine): boolean => td.Cell_X(cellOf(o)) > 45 && td.Cell_Y(cellOf(o)) > 42
const seen = (o: Mine): boolean => td.Map.Cell(cellOf(o)).IsVisible

/** The cells on the straight line from one cell to another. */
function line(from: number, to: number): number[] {
  const [x, y, far] = [td.Cell_X(from), td.Cell_Y(from), apart(from, to)]
  return Array.from({ length: far }, (_, i) => at(Math.round(x + ((td.Cell_X(to) - x) * (i + 1)) / far), Math.round(y + ((td.Cell_Y(to) - y) * (i + 1)) / far)))
}

/** A wall that has to go before he can bite somebody who stands behind it, or -1. */
function wallBefore(cost: Float32Array, foe: Mine): number {
  const around = (cell: number) => [-1, 0, 1].flatMap((y) => [-1, 0, 1].map((x) => cell + td.MAP_CELL_W * y + x))
  const beside = around(cellOf(foe))
  if (!/^(GUN|GTWR)$/.test(nameOf(foe)) || beside.some((cell) => cost[cell]! < Infinity)) return -1
  return beside.find((cell) => td.Map.Cell(cell).Land_Type() === td.LAND_WALL && around(cell).some((next) => cost[next]! < Infinity)) ?? -1
}

/**
 * Dinosaurs against a whole base. Raptors run three times as fast as the others and bite a power plant down in six bites, but one shot of an obelisk kills them. So nobody goes near those while
 * they have power. First the raptors kill the hidden tanks and fetch all the help that there is. Then all raptors run through the gate at once and tear down what makes new enemies and the power
 * plants, while the big ones, whom only tanks and turrets really hurt, come from the north.
 */
export default function* (g: General): Script {
  const { hands } = g
  /** Raptors on an errand of their own. */
  const away = new Set<Foot>()
  const mine = (): Foot[] => {
    g.take(/./)
    return g.men as Foot[]
  }
  const pack = () => mine().filter((o) => isRaptor(o) && !away.has(o))
  const herd = () => mine().filter((o) => !isRaptor(o))
  const foes = () => g.foes.filter((foe) => g.plan.goal(foe))
  const obelisks = () => foes().filter((o) => isObelisk(o) && o.House!.Power >= o.House!.Drain)
  const under = (cell: number, guns: readonly Mine[]) => guns.some((o) => Math.hypot(td.Cell_X(cell) - td.Cell_X(cellOf(o)), td.Cell_Y(cell) - td.Cell_Y(cellOf(o))) < 8)

  function worth(foe: Mine, man: Foot): number {
    if (isFactory(foe)) return 20
    if (nameOf(foe) === 'NUK2') return obelisks().length > 0 ? 5 : 0.6
    return nameOf(foe) === 'E1' ? 0.05 : 0.3 + weaponsOf(foe, man).hurt / 100
  }

  /** Shares the enemies out: each one bites whom he can soon kill, and those who hurt most come first. Says who has nobody. */
  function strike(group: readonly Foot[], targets: readonly Mine[]): Foot[] {
    const jobs = group.flatMap((man) => {
      const { cost } = ways(man)
      const speed = isRaptor(man) ? 15 : nameOf(man) === 'TREX' ? 32 : 73
      const { Attack, Fires } = td.Weapons[man.Techno_Type_Class().Primary]!
      return targets.flatMap((foe) => {
        const bite = (Attack * td.Warheads[td.BulletTypeClass.As_Reference(Fires).Warhead]!.Modifier[foe.Class_Of().Armor]!) / 256
        let way = Infinity
        for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) way = Math.min(way, cost[cellOf(foe) + td.MAP_CELL_W * y + x] ?? Infinity)
        const price = ((way * speed + (foe.Strength / bite) * 5) / worth(foe, man)) * (man.TarCom === foe.As_Target() ? 0.6 : 1)
        return way < Infinity ? [{ man, foe, bite, price, wall: wallBefore(cost, foe) }] : []
      })
    })
    const left = new Map(targets.map((foe) => [foe, foe.Strength]))
    const busy = new Set<Foot>()
    for (const { man, foe, bite, wall } of jobs.sort((a, b) => a.price - b.price)) {
      if (busy.has(man) || left.get(foe)! <= 0) continue
      busy.add(man)
      left.set(foe, left.get(foe)! - bite * (isBuilding(foe) ? 1 : 3))
      const target = wall < 0 ? foe.As_Target() : td.As_Target_Cell(wall)
      // Who is cloaked shows himself to somebody beside him
      if (man.TarCom !== target && hands.room >= 6) hands.click([man], wall >= 0 ? wall : foe.Cloak === td.CLOAKED && seen(foe) ? cellOf(foe) : foe)
    }
    return group.filter((man) => !busy.has(man))
  }

  /** Sends them to a cell, never under an obelisk. Who is `careful` goes around the other guns too. True when most are there: there is not room for all. */
  function go(group: readonly Foot[], cell: number, near: number, careful = false): boolean {
    const far = group.filter((man) => apart(cellOf(man), cell) > near)
    const guns = obelisks()
    for (const man of far) {
      const goal = td.Target_Legal(man.NavCom) ? td.As_Cell(man.NavCom) : cellOf(man)
      if (hands.room < 6 || (apart(goal, cellOf(man)) >= 3 && apart(goal, cell) < apart(cellOf(man), cell))) continue
      const fear = danger(foes().filter((o) => !isObelisk(o)), man).map((hurt, place) => hurt * (careful ? 1 : 0.02) + (guns.length > 0 && under(place, guns) ? 100 : 0))
      const way = ways(man, fear, 1).to(cell)
      let step = Math.min(9, way.length - 1)
      while (step > 1 && line(cellOf(man), way[step]!).some((place) => under(place, guns))) step--
      if (step >= 0) hands.click([man], way[step]!)
    }
    return far.length <= group.length / 4
  }

  /** The pack runs to a cell and kills the vehicles in the north that are near its way. */
  function* sweep(cell: number, until?: () => boolean, near = 3): Script {
    for (; pack().length > 0 && !until?.(); yield) {
      if (td.Frame % 10 !== 0) continue
      const men = pack()
      const free = strike(men, foes().filter((foe) => !isBuilding(foe) && td.Cell_Y(cellOf(foe)) < 32 && men.some((man) => apart(cellOf(man), cellOf(foe)) <= 8)))
      if (go(free, cell, near) && free.length === men.length && until === undefined) return
    }
  }

  /** One raptor runs there alone, and comes back to the pack. */
  function* visit(man: Foot, cell: number): Script {
    away.add(man)
    for (; alive(man) && cellOf(man) !== cell && td.Frame < RAID; yield) if (td.Frame % 10 === 0) go([man], cell, 0, true)
    away.delete(man)
  }

  function* gather(): Script {
    for (const cell of [at(20, 29), at(28, 20), at(36, 18)]) yield* sweep(cell)
    yield* sweep(NORTH, () => pack().some((o) => cellOf(o) === NORTH), 0)
    yield* sweep(at(43, 25), () => !foes().some((o) => nameOf(o) === 'STNK'))
    const [first, second] = pack().sort((a, b) => b.Strength - a.Strength) as [Foot, Foot]
    yield* g.together(visit(first, GATE), visit(second, EAST), sweep(STAGE, () => td.Frame >= RAID))
  }

  function* raid(): Script {
    yield* g.together(visit(pack()[8]!, SOUTH), gather())
    for (; ; yield) {
      if (td.Frame % 10 !== 0) continue
      const guns = obelisks()
      const first = guns.length > 0 || foes().some(isFactory)
      const ready = pack().filter((o) => !first || inYard(o))
      const free = strike(ready, foes().filter((foe) => !under(cellOf(foe), guns) && (!first || inYard(foe))))
      go([...free, ...pack().filter((o) => !ready.includes(o))], YARD, 3)
    }
  }

  function* follow(): Script {
    for (; ; yield) {
      if (td.Frame < 200 || td.Frame % 20 !== 5) continue
      const [men, guns] = [herd(), obelisks()]
      const near = foes().filter((foe) => guns.length === 0 || (!isBuilding(foe) && !under(cellOf(foe), guns) && men.some((man) => apart(cellOf(man), cellOf(foe)) <= 5)))
      go(strike(men, near), guns.length === 0 ? YARD : td.Frame < RAID ? STAGE : FIELD, 4)
    }
  }

  yield* g.together(raid(), follow())
}

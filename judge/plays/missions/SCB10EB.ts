import * as td from '../../../src/engine/all.ts'
import type { Foot, General } from '../general.ts'
import type { Mine } from '../hands.ts'
import type { Script } from '../missions.ts'
import { ways } from '../paths.ts'
import { alive, apart, cellOf, isBuilding, isInfantry, nameOf } from '../player.ts'

/** The only way from the hill to the enemy's base leads all around the map. */
const TURN = td.XY_Cell(57, 20)
const WAY = [td.XY_Cell(44, 28), td.XY_Cell(55, 30), td.XY_Cell(58, 24), TURN, td.XY_Cell(50, 14), td.XY_Cell(30, 13), td.XY_Cell(22, 19), td.XY_Cell(16, 30), td.XY_Cell(9, 36)]
/** Through the hole in the western wall, where no tower stands. */
const GATE = [td.XY_Cell(8, 42), td.XY_Cell(12, 46), td.XY_Cell(16, 48), td.XY_Cell(21, 48)]

const far = (a: Mine, b: Mine): number => a.Distance_Abstract(b) / 256
/** The nearest one, but he stays with the one he aims at. */
const nearest = (man: Foot, foes: readonly Mine[]): Mine => {
  const cost = (foe: Mine) => far(man, foe) - (man.TarCom === foe.As_Target() ? 1.5 : 0)
  return foes.reduce((best, foe) => (cost(foe) < cost(best) ? foe : best))
}
const seen = (foe: Mine): boolean => td.Map.Cell(cellOf(foe)).IsVisible
const asleep = (foe: Mine): boolean => (foe as Foot).Mission === td.MISSION_SLEEP

/**
 * Three heavy tanks sleep in the enemy's base. They and the factory that made them have to be destroyed, by eight rocket soldiers, a gun on wheels and a commando, without a base or money. So
 * nobody may die on the way: the commando shoots the soldiers, and steps back while he loads, the rockets take the vehicles, and all of them stay behind a fourth heavy tank on its round.
 */
export default function* (g: General): Script {
  g.plan.attack = false
  const troop = [...g.take(/^ARTY$/), ...g.take(/^E3$/)]
  const commando = yield* g.meet(/^RMBO$/)
  troop.push(commando)
  // The heap gives the place of a dead man to somebody new
  const men = (names = /./): Foot[] => troop.filter((o) => alive(o) && g.mine(o) && names.test(nameOf(o)))
  const patrol = g.foes.find((foe) => nameOf(foe) === 'HTNK' && !asleep(foe))!
  const go = (man: Foot, cell: number): void => {
    if (!td.Target_Legal(man.NavCom) || apart(td.As_Cell(man.NavCom), cell) > 2) g.hands.click([man], cell)
  }
  const aim = (man: Foot, foe: Mine): void => {
    if (man.TarCom === foe.As_Target()) return
    if (seen(foe)) g.hands.click([man], foe)
    else if (!td.Target_Legal(man.NavCom)) g.hands.click([man], ways(man).to(cellOf(foe))[2] ?? cellOf(foe))
  }
  const stop = (man: Foot): void => {
    if (td.Target_Legal(man.NavCom)) g.hands.click([man], cellOf(man))
  }
  const shoot = function* (who: RegExp, foe: Mine): Script {
    for (; alive(foe) && men(who).length > 0; yield) if (td.Frame % 15 === 0) for (const man of men(who)) aim(man, foe)
  }

  /** The commando shoots soldiers from as far as he can. */
  const snipe = (man: Foot, foes: readonly Mine[], rear: number): void => {
    const soldiers = foes.filter(isInfantry)
    const close = soldiers.length > 0 && man.Arm > 6 && far(man, nearest(man, soldiers)) < 4.8
    if (close || foes.some((foe) => !isInfantry(foe) && far(man, foe) < 4.5)) {
      const way = ways(man).to(rear)
      if (way.length > 0 && td.Frame % 10 === 0) g.hands.click([man], way[Math.min(way.length - 1, 2)]!)
    } else if (soldiers.length > 0) aim(man, nearest(man, soldiers))
  }

  /** All of them go there together. When somebody is in the way the commando goes ahead, and the others wait a few cells behind him. */
  const advance = function* (cell: number): Script {
    const rear = cellOf(men()[0] ?? commando)
    for (; men().length > 0; yield) {
      if (td.Frame % 5 !== 0) continue
      const all = men()
      const [first] = all as [Foot]
      const { cost, to } = ways(first)
      const reach = (foe: Mine) => Math.min(...[0, 1, -1, td.MAP_CELL_W, -td.MAP_CELL_W].map((step) => cost[cellOf(foe) + step]!))
      const hits = (man: Foot, foe: Mine) => man.In_Range_Object_Int(foe, 0) && seen(foe) && (reach(foe) < 40 || !isInfantry(foe))
      const foes = g.foes.filter((foe) => !isBuilding(foe) && foe.Is_Weapon_Equipped() && !asleep(foe)
        && (foe === patrol ? all.some((man) => apart(cellOf(man), cellOf(foe)) < 6) : reach(foe) < 12 || all.some((man) => hits(man, foe))))
      if (foes.length > 0) {
        const [scout] = men(/^RMBO$/)
        const back = scout === undefined ? [] : ways(scout).to(rear)
        const post = back[Math.min(back.length - 1, 2)] ?? cellOf(scout ?? first)
        for (const man of all) {
          if (man === scout) {
            snipe(man, foes, rear)
            continue
          }
          const mine = foes.filter((foe) => hits(man, foe) || (scout === undefined && man === first) || (!isInfantry(foe) && apart(cellOf(man), cellOf(foe)) < 6))
          if (mine.length > 0) aim(man, nearest(man, mine))
          else if (td.Frame % 15 === 0 && apart(cellOf(man), post) <= 1) stop(man)
          else if (td.Frame % 15 === 0) go(man, post)
        }
      } else if (td.Frame % 15 === 0) {
        if (alive(patrol) && all.some((man) => apart(cellOf(man), cellOf(patrol)) < 9)) {
          all.forEach(stop)
          continue
        }
        const together = all.every((man) => apart(cellOf(man), cellOf(first)) <= 3)
        if (together && apart(cellOf(first), cell) <= 2) return
        const way = to(cell)
        const next = way[Math.min(way.length - 1, together ? 6 : 3)] ?? cell
        for (const man of all) if (apart(cellOf(man), next) > 1) go(man, next)
      }
    }
  }

  /** A tank sleeps on while it is shot at, but drives over a soldier who shoots from nearer than two cells. */
  const execute = function* (tank: Mine): Script {
    for (; alive(tank) && men().length > 0; yield) {
      if (td.Frame % 15 !== 0) continue
      const others = g.foes.filter((foe) => nameOf(foe) === 'HTNK' && asleep(foe))
      men().forEach((man, i) => {
        const safe = (cell: number) => others.every((foe) => apart(cell, cellOf(foe)) >= 2)
        if (!asleep(tank) || (safe(cellOf(man)) && man.In_Range_Object_Int(tank, 0))) return aim(man, tank)
        const { cost } = ways(man)
        const range = nameOf(man) === 'ARTY' ? 5.5 : 3.5
        const posts = Array.from({ length: td.MAP_CELL_TOTAL }, (_, cell) => cell).filter((cell) => cost[cell]! < 40 && safe(cell) && td.Distance(td.Cell_Coord(cell), tank.Center_Coord()) / 256 <= range)
        const post = posts.sort((a, b) => cost[a]! - cost[b]!)[i % 3]
        if (post !== undefined && (td.Target_Legal(man.TarCom) || !td.Target_Legal(man.NavCom))) g.hands.click([man], post)
      })
    }
  }

  const hill = td.XY_Cell(36, 28)
  for (const man of men()) g.hands.click([man], man === commando ? td.XY_Cell(35, 28) : hill)
  while (men(/^E3$/).some((man) => apart(cellOf(man), hill) > 2)) yield
  for (const tank of g.foes.filter((foe) => nameOf(foe) === 'MTNK')) yield* shoot(/^(ARTY|E3)$/, tank)
  for (const cell of WAY) {
    yield* advance(cell)
    // The patrol comes near here before it turns back
    if (cell === TURN) for (const back of [false, true]) while (alive(patrol) && (back ? td.Cell_X(cellOf(patrol)) >= 42 : td.Cell_X(cellOf(patrol)) <= 51)) yield
  }
  for (const cell of GATE) yield* advance(cell)
  for (const tank of g.foes.filter((foe) => nameOf(foe) === 'HTNK' && asleep(foe)).sort((a, b) => td.Cell_X(cellOf(a)) - td.Cell_X(cellOf(b)))) yield* execute(tank)
  // Soldiers guard the factory
  yield* advance(td.XY_Cell(31, 49))
  yield* shoot(/./, g.find(/^WEAP$/)!)
}

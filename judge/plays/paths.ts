// Ways over the map for the players of judge/plays: the shortest one, or one that keeps out of the reach of the enemy's guns.

import * as td from '../../src/engine/all.ts'
import type { Mine } from './hands.ts'
import { cellOf, isAircraft, isBuilding, isInfantry, nameOf } from './player.ts'

const { Map: map } = td
const SIDE = td.MAP_CELL_W
const STEPS: readonly (readonly [number, number])[] = [[1, 1], [-1, 1], [SIDE, 1], [-SIDE, 1], [SIDE + 1, 1.42], [SIDE - 1, 1.42], [1 - SIDE, 1.42], [-SIDE - 1, 1.42]]

/** The strongest and the farthest that its weapons do to somebody: damage per 100 ticks, and cells. */
export function weaponsOf(who: Mine, against: Mine): { hurt: number; range: number } {
  const { Primary, Secondary } = who.Techno_Type_Class()
  let [hurt, range] = [0, 0]
  for (const id of [Primary, Secondary]) {
    // A SAM site shoots only at what flies
    if (id === td.WEAPON_NONE || (id === td.WEAPON_NIKE && !(isAircraft(against) && against.Altitude > 0))) continue
    const { Attack, ROF, Range, Fires } = td.Weapons[id]!
    const bullet = td.BulletTypeClass.As_Reference(Fires)
    if (isAircraft(against) && against.Altitude > 0 && !bullet.IsAntiAircraft) continue
    const effect = td.Warheads[bullet.Warhead]!.Modifier[against.Class_Of().Armor]! / 256
    hurt = Math.max(hurt, (Attack * effect * 100) / Math.max(20, ROF))
    range = Math.max(range, Range / 256)
  }
  return { hurt, range }
}

/** How many cells somebody has to walk until his weapon reaches an enemy. */
export const cellsTo = (man: Mine, foe: Mine): number => Math.max(0, man.Distance_Abstract(foe) / 256 - weaponsOf(man, foe).range)

/** For each cell, how much damage per 100 ticks reaches it, from everybody in `foes`. */
export function danger(foes: readonly Mine[], against: Mine): Float32Array {
  const field = new Float32Array(SIDE * SIDE)
  for (const foe of foes) {
    const { hurt, range: reach } = weaponsOf(foe, against)
    if (hurt < 1) continue
    const range = reach + (isBuilding(foe) ? 0 : 1.5)
    const [cx, cy, far] = [td.Cell_X(cellOf(foe)), td.Cell_Y(cellOf(foe)), Math.ceil(range)]
    for (let y = Math.max(0, cy - far); y <= Math.min(SIDE - 1, cy + far); y++) {
      for (let x = Math.max(0, cx - far); x <= Math.min(SIDE - 1, cx + far); x++) if (Math.hypot(x - cx, y - cy) <= range + 0.5) field[y * SIDE + x]! += hurt
    }
  }
  return field
}

/** Whether somebody can ever drive or walk there: soldiers and vehicles that stand in the way do not count, buildings and trees do. */
export function passable(who: Mine, cell: number): boolean {
  if (!map.In_Radar(cell)) return false
  if (isAircraft(who)) return true
  const at = map.Cell(cell)
  const speed = isInfantry(who) ? td.SPEED_FOOT : (who as td.UnitClass).Class.Speed
  return td.Ground[at.Land_Type()]!.Cost[speed]! > 0 && at.Cell_Building() === null && at.Cell_Terrain() === null
}

export interface Ways {
  /** What it costs to go to a cell, Infinity where no way leads. */
  readonly cost: Float32Array
  /** The way there, without the cell where it begins. */
  to(cell: number): number[]
}

/** All ways of an object from where it stands, or from another cell. One point of danger counts as `fear` cells. */
export function ways(who: Mine, dangers: Float32Array | null = null, fear = 0.2, start = cellOf(who)): Ways {
  const cost = new Float32Array(SIDE * SIDE).fill(Infinity)
  const from = new Int32Array(SIDE * SIDE).fill(-1)
  // The cells to look at next, by what it costs to get there
  const edge: number[][] = [[start]]
  cost[start] = 0
  // Tiberium takes strength from every soldier but the one in the suit
  const poisoned = isInfantry(who) && nameOf(who) !== 'E5'
  for (let price = 0; price < edge.length; price++) {
    for (const cell of edge[price] ?? []) {
      if (Math.floor(4 * cost[cell]!) < price) continue
      for (const [step, length] of STEPS) {
        const next = cell + step
        const poison = poisoned && map.In_Radar(next) && map.Cell(next).Land_Type() === td.LAND_TIBERIUM ? 4 : 0
        const now = Math.fround(cost[cell]! + length * (1 + poison + (dangers?.[next] ?? 0) * fear))
        if (!(now < cost[next]!) || !passable(who, next)) continue
        cost[next] = now
        from[next] = cell
        ;(edge[Math.floor(4 * now)] ??= []).push(next)
      }
    }
  }
  return {
    cost,
    to: (cell) => {
      const way: number[] = []
      for (let at = cell; at !== start && at >= 0; at = from[at]!) way.push(at)
      return way.reverse()
    },
  }
}

/** The cell nearest to the way's beginning from which `cell` is no further than `far`, or -1 when no way leads there. */
export function beside({ cost }: Ways, cell: number, far: number): number {
  let best = -1
  const [cx, cy] = [td.Cell_X(cell), td.Cell_Y(cell)]
  for (let y = Math.max(0, cy - far); y <= Math.min(SIDE - 1, cy + far); y++) {
    for (let x = Math.max(0, cx - far); x <= Math.min(SIDE - 1, cx + far); x++) if (cost[y * SIDE + x]! < (best < 0 ? Infinity : cost[best]!)) best = y * SIDE + x
  }
  return best
}

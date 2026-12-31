// What every player of judge/plays sees of the game.

import * as td from '../../src/engine/all.ts'
import { nameOf } from '../possible.ts'
import { Dice } from './dice.ts'
import type { Hands, Mine } from './hands.ts'

const { G, Map: map } = td

export { nameOf }
export const alive = (o: td.ObjectClass): boolean => o.IsActive && !o.IsInLimbo && o.Strength > 0
export const all = <T extends td.ObjectClass>(heap: td.TFixedIHeapClass<T>): T[] => heap.ActivePointers.filter(alive)
export const cellOf = (o: td.ObjectClass): number => td.Coord_Cell(o.Center_Coord())
export const xOf = (o: td.ObjectClass): number => td.Cell_X(cellOf(o))
export const yOf = (o: td.ObjectClass): number => td.Cell_Y(cellOf(o))
export const at = (x: number, y: number): number => td.XY_Cell(x, y)
export const seen = (o: td.ObjectClass): boolean => map.Cell(cellOf(o)).IsVisible
/** Goes nowhere and aims at nobody. */
export const idle = (man: td.TechnoClass & { readonly NavCom: number }): boolean => !td.Target_Legal(man.NavCom) && !td.Target_Legal(man.TarCom)
export const isBuilding = (o: td.ObjectClass): o is td.BuildingClass => o.What_Am_I() === td.RTTI_BUILDING
export const isInfantry = (o: td.ObjectClass): o is td.InfantryClass => o.What_Am_I() === td.RTTI_INFANTRY
export const isAircraft = (o: td.ObjectClass): o is td.AircraftClass => o.What_Am_I() === td.RTTI_AIRCRAFT
/** In cells: the longer side and half of the shorter. */
export const distance = (a: td.ObjectClass, b: td.ObjectClass): number => a.Distance_Abstract(b) / 256
/** How many cells apart, by the longer side. */
export const apart = (a: number, b: number): number => Math.max(Math.abs(td.Cell_X(a) - td.Cell_X(b)), Math.abs(td.Cell_Y(a) - td.Cell_Y(b)))
/** The cell on the map that is nearest to this place. */
export const onMap = (x: number, y: number): number =>
  td.XY_Cell(td.Bound(x, map.MapCellX, map.MapCellX + map.MapCellWidth - 1), td.Bound(y, map.MapCellY, map.MapCellY + map.MapCellHeight - 1))

/** The names of what is no enemy worth a shot: the houses of villagers and fences. */
export const HARMLESS = /^(V\d\d|ARCO|SBAG|CYCL|BRIK|BARB|WOOD)$/

export class Player {
  readonly hands: Hands
  readonly dice: Dice

  constructor(hands: Hands, seed: number) {
    this.hands = hands
    this.dice = new Dice(seed)
  }

  /** Once per tick, where the game reads its input. */
  think(): void {}

  get house(): td.HouseClass {
    return G.PlayerPtr!
  }
  mine(o: td.TechnoClass): boolean {
    return o.House === G.PlayerPtr
  }
  /** So many ticks of this mission are over. */
  get now(): number {
    return this.hands.now - this.hands.began
  }
  /** Nobody can click on a building that he has not found yet. */
  get buildings(): td.BuildingClass[] {
    return all(td.Buildings).filter((b) => this.mine(b) && b.IsDiscoveredByPlayer)
  }
  /** Everything of his that moves. Who comes over the edge of the map cannot be clicked on yet, nor what brings him. */
  get men(): Mine[] {
    return ([...all(td.Infantry), ...all(td.Units), ...all(td.Aircraft)] as Mine[]).filter((o) => this.mine(o) && !o.IsALoaner && map.In_Radar(cellOf(o)))
  }
  get everybody(): Mine[] {
    return ([...all(td.Buildings), ...all(td.Units), ...all(td.Infantry), ...all(td.Aircraft)] as Mine[]).filter((o) => map.In_Radar(cellOf(o)))
  }
  get foes(): Mine[] {
    return this.everybody.filter((o) => !this.house.Is_Ally_Object(o))
  }
  /** What the sidebar offers of a kind, by the numbers of its types. */
  offers(rtti: number): number[] {
    if (!map.IsSidebarActive) return []
    return map.Column.flatMap((strip) => strip.Buildables.slice(0, strip.BuildableCount)).filter((icon) => icon.BuildableType === rtti).map((icon) => icon.BuildableID)
  }
}

// For missions that a play changes until nothing is left of them but the map: see ../../changed.ts.

import * as td from '../../../src/engine/all.ts'
import { factoryOf } from '../../possible.ts'
import type { General, Script } from '../general.ts'

export const at = (x: number, y: number): number => td.XY_Cell(x, y)

/** The player's house in a mission with dinosaurs. It can build whatever the game has. */
export const ME = 'Multi4'

/** Nobody on the map, no trigger, no team and no tree, and money for all. */
export const EMPTY = `
[UNITS]
[INFANTRY]
[STRUCTURES]
[TERRAIN]
[TRIGGERS]
[CellTriggers]
[TeamTypes]
[Base]
[SMUDGE]
[GoodGuy] Credits=100
[BadGuy] Credits=100
[Multi4] Credits=200
`
/** Lines of a section, with numbers for names from `from` on. */
export const lines = (section: string, values: readonly string[], from = 0): string => values.map((value, i) => `[${section}] ${String(from + i).padStart(3, '0')}=${value}\n`).join('')

export const building = (house: string, type: string, x: number, y: number, strength = 256, trigger = 'None'): string => `${house},${type},${strength},${at(x, y)},0,${trigger}`
export const unit = (house: string, type: string, x: number, y: number, mission = 'Guard', strength = 256, trigger = 'None', facing = 0): string => `${house},${type},${strength},${at(x, y)},${facing},${mission},${trigger}`
/** `spot` is 0 for the middle of the cell, and 1 to 4 for its corners. */
export const man = (house: string, type: string, x: number, y: number, spot = 0, mission = 'Guard', strength = 256, trigger = 'None'): string => `${house},${type},${strength},${at(x, y)},${spot},${mission},0,${trigger}`

/** Makes a building and puts it on this cell, or where the general would. */
export function* build(g: General, type: number, cell?: number): Script {
  while (factoryOf(td.RTTI_BUILDINGTYPE) === null) {
    g.hands.give('PRODUCE', td.RTTI_BUILDINGTYPE, type)
    yield* g.wait(10)
  }
  const factory = factoryOf(td.RTTI_BUILDINGTYPE)!
  while (!factory.Has_Completed()) yield
  g.hands.give('PLACE', td.RTTI_BUILDING, cell ?? g.site(factory.Get_Object() as td.BuildingClass))
  yield* g.wait(10)
}

/** Waits for something to happen, but not for ever. */
export function* until(what: () => boolean, most = 1500): Script {
  for (let i = 0; i < most && !what(); i++) yield
}

/** `kind` and `action` by their names in TriggerClass. Its time counts in tenths of a minute, and `again` is 2 for one that comes back. */
export const trigger = (name: string, kind: string, action: string, data: number, house: string, team = 'None', again = 0): string => `[TRIGGERS] ${name}=${kind},${action},${data},${house},${team},${again}\n`

/** A team by its people, such as `E1:2`, and what it does, such as `Move:0`. */
export const team = (name: string, house: string, people: readonly string[], orders: readonly string[], { alone = 0, most = 2, first = 0, again = 0, early = 0 } = {}): string =>
  `[TeamTypes] ${name}=${house},1,0,0,${alone},0,7,${most},${first},0,${people.length},${people.join(',')},${[orders.length, ...orders].join(',')},${again},${early}\n`

/** The script does everything by itself, and both sides find out what its clicks order. */
export function alone(g: General): void {
  g.plan.alone = true
  g.hands.raw = true
}

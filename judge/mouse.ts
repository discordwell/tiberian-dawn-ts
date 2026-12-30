// What a person can do with the mouse in the original: whom he can select, and what a click on the field (TacticalClass::Action) or on the radar map
// (RTacticalClass::Action) finds. The players in plays/ click with it, and possible.ts asks it about the orders of a file.

import * as td from '../src/engine/all.ts'

const { CurrentObject, G, Map: map, OutList, RandomState } = td

export interface Click {
  /** The place on the map under the pointer, or only its cell on the radar map. */
  readonly coord: number
  /** What lies there, or null for the ground. */
  readonly object: td.ObjectClass | null
  /** On the radar map, which knows fewer actions. */
  readonly radar: boolean
}

/** The pixels of a cell in leptons from its corner: its middle, its corners, and then outward from the middle. */
const PIXELS = (() => {
  const row = Array.from({ length: 24 }, (_, i) => Math.floor((i * 256) / 24))
  const all = row.flatMap((y) => row.map((x) => ({ at: (y << 16) | x, far: Math.max(Math.abs(x - 128), Math.abs(y - 128)), corner: x % 245 === 0 && y % 245 === 0 })))
  return all.sort((a, b) => Number(b.far === 0) - Number(a.far === 0) || Number(b.corner) - Number(a.corner) || a.far - b.far).map(({ at }) => at)
})()

const W = td.MAP_CELL_W
/** A cell and those around it. */
export const BESIDE = [0, -1, 1, -W, W, -W - 1, 1 - W, W - 1, W + 1]

/** Every different click that a cell offers. */
export function* clicks(cell: number): Generator<Click, undefined> {
  if (!map.In_Radar(cell)) return
  const { IsVisible } = map.Cell(cell)
  const middle = td.Cell_Coord(cell)
  const corner = middle & 0xff00ff00
  const found = new Set<td.ObjectClass | null>()
  const somebody = BESIDE.some((offset) => map.In_Radar(cell + offset) && map.Cell(cell + offset).Cell_Occupier())
  for (const at of IsVisible && somebody ? PIXELS : [0x800080]) {
    const object = IsVisible ? map.Close_Object(corner | at) : null
    if (!found.has(object)) yield { coord: corner | at, object, radar: false }
    found.add(object)
  }
  if (map.IsRadarActive) yield { coord: middle, object: IsVisible ? map.Cell_Object(cell, 12, 12) : null, radar: true }
}

/** The cells that a building stands on. */
export const ground = (b: td.ObjectClass): number[] => {
  const cells: number[] = []
  for (const offset of b.Occupy_List_Bool() ?? []) {
    if (offset === td.REFRESH_EOL) break
    cells.push(td.Coord_Cell(b.Coord) + offset)
  }
  return cells
}

/** The clicks on an object. There is none while the pointer cannot find it: it looks only for what stands in a cell, so nobody can click on an aircraft in the air. */
export function* clicksOn(o: td.ObjectClass): Generator<Click, undefined> {
  if (!o.IsActive || o.IsInLimbo) return
  const own = o.What_Am_I() === td.RTTI_BUILDING ? ground(o) : [td.Coord_Cell(o.Center_Coord())]
  // A little beside it is near enough
  for (const cell of new Set([...own, ...own.flatMap((cell) => BESIDE.map((offset) => cell + offset))])) for (const click of clicks(cell)) if (click.object === o) yield click
}

/** Whether the pointer finds it on the field. */
export function inReach(o: td.ObjectClass): boolean {
  for (const { radar } of clicksOn(o)) if (!radar) return true
  return false
}

/** Whether the player can get hold of it: by a click, in a frame that he draws (Select_These), with the key N (Next_Object), or with the number of its group. */
export function selectable(o: td.ObjectClass): boolean {
  if (!o.IsActive || o.IsInLimbo || !o.Is_Techno() || !o.Class_Of().IsSelectable) return false
  const { House, IsALoaner, IsDiscoveredByPlayer } = o as td.TechnoClass
  if (House !== G.PlayerPtr || (IsALoaner && o.Can_Player_Move())) return false
  const building = o.What_Am_I() === td.RTTI_BUILDING
  if (!building && (o as td.FootClass).Group < 9) return true
  const framed = !building && map.In_Radar(td.Coord_Cell(o.Center_Coord()))
  return ((framed || IsDiscoveredByPlayer) && td.DisplayClass.Layer[td.LAYER_GROUND]!.Objects.includes(o)) || inReach(o)
}

const RADAR: readonly number[] = [td.ACTION_MOVE, td.ACTION_NOMOVE, td.ACTION_ATTACK, td.ACTION_ENTER, td.ACTION_CAPTURE, td.ACTION_SABOTAGE]

/** Clicks with what is selected. The orders that come of it are in OutList. The rest of the game stays as it was, since a file holds only the orders. */
export function press({ coord, object, radar }: Click): void {
  const first = CurrentObject[0]
  if (first === undefined) return
  const cell = td.Coord_Cell(coord)
  const kept = [RandomState.SimRandIndex, object?.Is_Techno() ? (object as td.TechnoClass).LastMessage : 0] as const
  const heard = object as td.TechnoClass | null
  const from = OutList.Count
  let action = object ? first.What_Action_Object(object) : first.What_Action_Cell(cell)
  if (radar && !RADAR.includes(action)) [action, object] = [td.ACTION_NOMOVE, null]
  if (action !== td.ACTION_SELECT && action !== td.ACTION_TOGGLE_SELECT && action !== td.ACTION_NONE) map.Mouse_Left_Release(cell, 0, 0, object, action, radar)
  // The mark on the ground appears under the pointer, and beside the map for one on the radar map
  for (const { Type, Data } of OutList.Array.slice(from)) if (Type === td.EventClass_ANIMATION) Data.AnimWhere = radar ? 0 : coord
  RandomState.SimRandIndex = kept[0]
  if (heard?.Is_Techno()) heard.LastMessage = kept[1]
}

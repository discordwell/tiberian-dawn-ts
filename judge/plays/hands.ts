// The mouse and the keyboard of a player who watches the port play. What he does goes into the game as in the original, through a click on the map
// (../mouse.ts) or an order of the sidebar or a key, and is written down as the lines of a file of orders.

import * as td from '../../src/engine/all.ts'
import { Give_Order } from '../../src/engine/index.ts'
import { clicks, clicksOn, press, selectable, type Click } from '../mouse.ts'
import { holding, impossible } from '../possible.ts'

const { CurrentObject, Map: map, OutList } = td

/** An object with a house. All but buildings can be moved. */
export type Mine = td.TechnoClass

const KINDS: Record<number, string> = {
  [td.KIND_AIRCRAFT]: 'AIRCRAFT', [td.KIND_BUILDING]: 'BUILDING', [td.KIND_CELL]: 'CELL', [td.KIND_INFANTRY]: 'INFANTRY', [td.KIND_TERRAIN]: 'TERRAIN', [td.KIND_UNIT]: 'UNIT',
}
/** A target as an order names it. */
const word = (target: number): string => (KINDS[td.Target_Kind(target)] ? `${KINDS[td.Target_Kind(target)]}:${td.Target_Value(target)}` : String(target))

/** The line of an order file, without its tick, for an event that the game made of a click. */
function lineOf({ Type, Data: d }: td.EventClass): string {
  switch (Type) {
    case td.EventClass_MEGAMISSION: return `MEGAMISSION ${word(d.Whom)} ${d.Mission} ${word(d.Target)} ${word(d.Destination)}`
    case td.EventClass_PRIMARY: return `PRIMARY ${word(d.Whom)}`
    case td.EventClass_ANIMATION: return `ANIMATION ${d.AnimWhat} ${d.AnimOwner} ${d.AnimWhere}`
    default: throw new Error(`no line for event ${Type}`)
  }
}

/** A click on the ground of a cell. There is none where somebody covers it whole. */
function ground(cell: number): Click | undefined {
  for (const click of clicks(cell)) if (click.object === null) return click
  return undefined
}

export interface Keys {
  ctrl?: boolean
  alt?: boolean
  shift?: boolean
}

export class Hands {
  readonly lines: string[] = []
  /** The tick of the run. Frame is another one behind a game that was loaded. */
  now = 0
  /** The tick in which the mission began. In a campaign the ticks go on from one mission to the next. */
  began = 0
  /** Whether a click to move also shows its mark on the ground. It is an animation of the game and takes a place in its heap. */
  marks = true
  /** Whether a click goes into the file as it is, so that both sides make their orders of it, or as the orders that the port makes of it. */
  raw = false
  /** Orders that still fit into this tick. */
  get room(): number {
    return OutList.Size - OutList.Count
  }

  private write(line: string): void {
    this.lines.push(`${this.now} ${line}`)
  }

  /** An order that needs no click on the map. Targets are TARGET numbers. What nobody could order does not happen: then it returns false. */
  give(type: string, ...values: number[]): boolean {
    if (this.room < 1) return false
    if (/^(SELL|REPAIR|SPECIAL_PLACE|PLACE)$/.test(type) && CurrentObject.length > 0) this.give('UNSELECT')
    if (impossible(type, values) !== null) return false
    const targets = /^(MEGAMISSION|IDLE|SCATTER|PRIMARY|REPAIR|SELL|SELECT)$/.test(type)
    this.write(`${type} ${values.map((value, i) => (targets && i !== 1 ? word(value) : value)).join(' ')}`.trim())
    Give_Order(type, values)
    return true
  }

  /** Selects these and nothing else, as far as he can get hold of them. They stay selected. */
  select(whom: readonly Mine[]): void {
    const those = whom.filter((o) => o.IsSelected || selectable(o))
    if (those.length === CurrentObject.length && those.every((o) => o.IsSelected)) return
    if (CurrentObject.length > 0) this.give('UNSELECT')
    for (const object of those) this.give('SELECT', object.As_Target())
  }

  /**
   * Selects these, and clicks on an object if the pointer finds it, or on the ground of a cell when `on` is a number. Under the shroud a click goes to the ground. For a building it is enough
   * that one of its cells is seen.
   */
  click(whom: readonly Mine[], on: td.ObjectClass | number, keys: Keys = {}): void {
    const at = typeof on === 'number' ? on : td.Coord_Cell(on.Center_Coord())
    const where = (typeof on === 'number' ? undefined : clicksOn(on).next().value) ?? (typeof on === 'number' || !map.Cell(at).IsVisible ? ground(at) : undefined)
    if (where === undefined) return
    this.select(whom)
    if (this.raw && !where.radar) return void this.give('CLICK', where.coord, (keys.ctrl ? 1 : 0) | (keys.alt ? 2 : 0) | (keys.shift ? 4 : 0))
    const from = OutList.Count
    holding([keys.ctrl ? [td.KN_LCTRL] : [], keys.alt ? [td.KN_LALT] : [], keys.shift ? [td.KN_LSHIFT] : []].flat(), () => press(where))
    if (!this.marks) OutList.Array.push(...OutList.Array.splice(from).filter((event) => event.Type !== td.EventClass_ANIMATION))
    for (const event of OutList.Array.slice(from)) this.write(lineOf(event))
  }

  /** A key for those who are selected: S stops them (IDLE), X scatters them, G lets them guard the place. */
  key(whom: readonly Mine[], type: 'IDLE' | 'SCATTER' | 'GUARD'): void {
    this.select(whom)
    for (const object of [...CurrentObject]) {
      if (type === 'GUARD') this.give('MEGAMISSION', object.As_Target(), td.MISSION_GUARD_AREA, 0, 0)
      else this.give(type, object.As_Target())
    }
  }
}

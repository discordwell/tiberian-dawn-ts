// What judge/port.ts loads to be played with mouse and keyboard: the other side of -clicks and -given in tools/original/judge.cpp.

import { readFileSync, writeFileSync } from 'node:fs'
import * as td from '../src/engine/all.ts'

const { CurrentObject, KN_LMOUSE, KN_RMOUSE, Keyboard, Map, OutList } = td

const NAMES = Object.entries(td).filter(([name, value]) => name.startsWith('EventClass_') && typeof value === 'number')

/** The values of an order, as judge.cpp writes them. */
function valuesOf({ Type, Data: d }: td.EventClass): number[] {
  switch (Type) {
    case td.EventClass_MEGAMISSION: return [d.Whom, d.Mission, d.Target, d.Destination]
    case td.EventClass_IDLE: case td.EventClass_SCATTER: case td.EventClass_PRIMARY: case td.EventClass_REPAIR: case td.EventClass_SELL: return [d.Whom]
    case td.EventClass_ALLY: case td.EventClass_GAMESPEED: return [d.Value]
    case td.EventClass_PRODUCE: return [d.Type, d.ID]
    case td.EventClass_SUSPEND: case td.EventClass_ABANDON: return [d.Type]
    case td.EventClass_PLACE: return [d.Type, d.ID]
    case td.EventClass_SPECIAL_PLACE: return [d.ID, d.Cell]
    case td.EventClass_ANIMATION: return [d.AnimWhat, d.AnimOwner, d.AnimWhere]
    default: return []
  }
}

export class Clicks {
  private readonly lines: string[][]
  private readonly given: string | undefined
  /** The sixtieth of a second, from the first tick on. */
  private step = -1
  /** When the tick is over, by the clock of the system. */
  private ends = 0
  private next = 0
  private seen = 0
  private orders = 0
  private text = ''

  /** With -dialogs the dialogs open that he asks for. */
  readonly HasDialogs: boolean

  constructor(clicks: string, given: string | undefined, dialogs = false) {
    this.HasDialogs = dialogs
    this.lines = readFileSync(clicks, 'utf8').trim().split('\n').map((line) => line.split(' '))
    this.given = given
    // The original writes behind the input and before the picture. The class gets it, since a saved game holds the fields of Map.
    const { Render } = td.GScreenClass.prototype
    const input = () => this.input()
    td.GScreenClass.prototype.Render = function (this: td.GScreenClass): void {
      input()
      Render.call(this)
    }
  }

  /** The tick begins. */
  begin(): void {
    this.ends = td.SystemTicks + td.FrameTimer
    this.read()
  }

  /** The next sixtieth of a second, with what the player does in it. */
  read(): void {
    td.Set_System_Ticks(td.SystemTicks + 1)
    for (this.step++; Number(this.lines[this.next]?.[0]) <= this.step; this.next++) {
      const [, what, a, b] = this.lines[this.next]!
      const key = Number(a)
      if (what === 'move') {
        Keyboard.MouseX = key
        Keyboard.MouseY = Number(b)
        continue
      }
      if (what === 'down') Keyboard.Held.add(key)
      else Keyboard.Held.delete(key)
      if (key === KN_LMOUSE || key === KN_RMOUSE) Keyboard.Put_Mouse_Message(key, Keyboard.MouseX, Keyboard.MouseY, what === 'up')
      else Keyboard.Put_Key_Message(key, what === 'up')
    }
  }

  private input(): void {
    if (!this.HasDialogs) td.G.SpecialDialog = td.SDLG_NONE // the key R asks whether to give up
    for (; this.orders < OutList.Count; this.orders++) {
      const order = OutList.Array[this.orders]!
      const name = NAMES.find(([, value]) => value === order.Type)![0].slice('EventClass_'.length)
      this.text += `${[this.step, name, ...valuesOf(order).map((value) => value | 0)].join(' ')}\n`
    }
    if (this.seen === this.next) return
    this.seen = this.next
    const { DesiredTacticalCoord, CurrentMouseShape, IsRubberBand, IsRepairMode, IsSellMode, IsSidebarActive } = Map
    this.text += `${this.step} sees view=${DesiredTacticalCoord | 0} pointer=${CurrentMouseShape} band=${Number(IsRubberBand)} repair=${Number(IsRepairMode)} sell=${Number(IsSellMode)} `
    this.text += `sidebar=${Number(IsSidebarActive)} selected=${CurrentObject.map((object) => object.As_Target() | 0).join(',')}\n`
  }

  /** He does nothing more. */
  get IsOver(): boolean {
    return this.next >= this.lines.length
  }

  /** Behind Queue_AI. */
  tick(): void {
    this.orders = 0
  }

  /** The tick is over. The original waits, and goes on reading its input. `after` comes behind each sixtieth of a second. */
  wait(after: () => void): void {
    after()
    while (td.SystemTicks < this.ends) {
      this.read()
      td.Process_Input()
      after()
    }
  }

  end(): void {
    if (this.given !== undefined) writeFileSync(this.given, this.text)
  }
}

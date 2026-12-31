// What players of today ask for and the game of 1995 had not. Each is off until the player switches it on, and none changes a rule of the game.

import {
  DIR_E, DIR_N, DIR_NE, DIR_NW, DIR_S, DIR_SE, DIR_SW, DIR_W, GScreenClass, GadgetClass, KN_DOWN, KN_LEFT, KN_RIGHT, KN_UP, Keyboard, Map, Options, type StripClass,
} from '../engine/all.ts'
import { ListClass } from './draw/dialog.ts'

/** Where the browser keeps the settings. */
const KEPT = 'tiberian-dawn-ts comfort'

export const Comfort = {
  /** The arrow keys scroll the map. In the original two of them move the sidebar. */
  IsArrowScroll: false,
  /** The wheel moves the column of the sidebar under the pointer. */
  IsWheelScroll: false,
  /** The mouse cannot leave the window. */
  IsMouseHeld: false,
  /** The game stands still while another window has the keys. */
  IsPauseAway: false,
  /**
   * Each line of a film stands twice. The original leaves every second line of the screen black.
   * 2026-12-30, asked for in Red Alert's port and the same here: off by default. Films keep their black lines unless the player switches this on.
   */
  IsFilmFilled: false,
}

try {
  const kept = JSON.parse(localStorage.getItem(KEPT) ?? '{}')
  for (const name of Object.keys(Comfort) as (keyof typeof Comfort)[]) Comfort[name] = kept[name] === true
} catch {} // The player lets this page keep nothing.

export function Set_Comfort(name: keyof typeof Comfort, on: boolean): void {
  Comfort[name] = on
  try {
    localStorage.setItem(KEPT, JSON.stringify(Comfort))
  } catch {}
}

export const Is_Paused = (): boolean => Comfort.IsPauseAway && !document.hasFocus()

export const Is_Arrow = (key: number): boolean => Comfort.IsArrowScroll && (key === KN_LEFT || key === KN_RIGHT || key === KN_UP || key === KN_DOWN)

/** How far the view goes in a sixtieth of a second, by Options.ScrollRate: as fast as the pointer scrolls it once that has gathered speed. */
const Rates = [0xC0, 0xA0, 0x80, 0x60, 0x40, 0x20, 0x10, 0x08].map((rate) => rate * 2)
/** By row and column: up, neither, down, and left, neither, right. */
const Directions = [[DIR_NW, DIR_N, DIR_NE], [DIR_W, null, DIR_E], [DIR_SW, DIR_S, DIR_SE]] as const

/** Comes in each sixtieth of a second, before the game looks at its input. */
export function Scroll_By_Arrows(): void {
  // As in the original, the view stands still while a box is drawn around objects. Its corner is a place on the screen, not on the map.
  if (!Comfort.IsArrowScroll || Map.IsTentative || Map.IsRubberBand) return
  const Way = (back: number, on: number): number => 1 + Number(Keyboard.Down(on)) - Number(Keyboard.Down(back))
  const direction = Directions[Way(KN_UP, KN_DOWN)]![Way(KN_LEFT, KN_RIGHT)]!
  if (direction !== null) Map.Scroll_Map(direction, { Value: Rates[Options.ScrollRate]! }, true)
}

/** After so many milliseconds without one, a wheel event stands by itself: a hand turns a wheel click by click, and a trackpad sends one in each picture. */
const ALONE = 40
/** After so many the fingers have left the trackpad. */
const LIFTED = 250
/** On a Mac a slow click of a wheel tells no more pixels than this, and a trackpad begins with less. */
const CLICK = 4

/** Turns wheel events into places of a column. */
export class WheelClass {
  private Last = -Infinity
  private Way = 0
  /** How many pixels the fingers are ahead of the column. */
  private Ahead = 0

  /**
   * Returns by how many places the column goes on: -1, 0 or 1. A click of a wheel moves it by one, whatever it tells, and a trackpad as far as the fingers go.
   * `place` is the height of a place, in pixels too.
   */
  Turn(pixels: number, now: number, place: number): number {
    const passed = now - this.Last
    this.Last = now
    const way = Math.sign(pixels)
    if (way === 0) return 0
    const is_click = passed >= ALONE && Math.abs(pixels) >= CLICK
    if (is_click || passed >= LIFTED || way !== this.Way) this.Ahead = 0
    this.Way = way
    this.Ahead += Math.abs(pixels)
    if (!is_click && this.Ahead < place / 2) return 0
    // What an event tells beyond one place is forgotten, or the column would run on after the wheel has stopped.
    this.Ahead = Math.min(0, this.Ahead - place)
    return way
  }
}

/** So many places a column may still have to go. */
const MOST_WAITING = 2

/** Moves the column under the pointer up or down by one place, if the pointer is on the sidebar. */
export function Scroll_Column(way: number): void {
  const [left, right] = Map.Column as [StripClass, StripClass]
  if (way === 0 || !Map.IsSidebarActive || Keyboard.Mouse_X() < Map.SideX || Keyboard.Mouse_Y() < left.Y) return
  const column = Number(Keyboard.Mouse_X() >= right.X)
  if (Math.abs(Map.Column[column]!.Scroller) < MOST_WAITING) Map.Scroll(way < 0, column)
}

/** The list in the dialog that is open, if the pointer is on it. */
export function List_Under_Mouse(): ListClass | null {
  if (GadgetClass.LastList === GScreenClass.Buttons) return null
  const [x, y] = [Keyboard.Mouse_X(), Keyboard.Mouse_Y()]
  for (let gadget = GadgetClass.LastList; gadget !== null; gadget = gadget.Get_Next()) {
    // The slider at its right belongs to it.
    if (gadget instanceof ListClass && x >= gadget.X && x < gadget.X + gadget.Width + gadget.ScrollGadget.Width && y >= gadget.Y && y < gadget.Y + gadget.Height) return gadget
  }
  return null
}

/** So many lines go by with each click of the wheel. */
const LINES = 2
export function Scroll_List(list: ListClass, way: number): void {
  for (let line = 0; way !== 0 && line < LINES; line++) list.Step(way < 0)
}

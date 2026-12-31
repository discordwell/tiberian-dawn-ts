/*
**	Command & Conquer Red Alert(tm)
**	Copyright 2025 Electronic Arts Inc.
**
**	This program is free software: you can redistribute it and/or modify
**	it under the terms of the GNU General Public License as published by
**	the Free Software Foundation, either version 3 of the License, or
**	(at your option) any later version.
**
**	This program is distributed in the hope that it will be useful,
**	but WITHOUT ANY WARRANTY; without even the implied warranty of
**	MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
**	GNU General Public License for more details.
**
**	You should have received a copy of the GNU General Public License
**	along with this program.  If not, see <http://www.gnu.org/licenses/>.
*/

// Translated to TypeScript and changed: the event handlers of KEYBOARD.CPP and MOUSE.CPP of the SDL port. The browser's events stand in for SDL's.

import * as KN from '../engine/defines.ts'
import type { WWKeyboardClass } from '../engine/keyboard.ts'
import { Comfort, Is_Arrow, Is_Paused, List_Under_Mouse, Scroll_Column, Scroll_List, WheelClass } from './comfort.ts'

/** KeyboardEvent.code to the code of the game, for all keys but the letters. Left and right shift, control and alt are one key each. */
const Codes: Readonly<Record<string, number>> = {
  ...Object.fromEntries([...'1234567890'].flatMap((digit, index) => [[`Digit${digit}`, KN.KN_1 + index], [`Numpad${digit}`, KN.KN_E_END + index]])),
  ...Object.fromEntries(Array.from({ length: 12 }, (_, index) => [`F${index + 1}`, KN.KN_F1 + index])),
  Enter: KN.KN_RETURN, Escape: KN.KN_ESC, Backspace: KN.KN_BACKSPACE, Tab: KN.KN_TAB, Space: KN.KN_SPACE, Minus: KN.KN_MINUS, Equal: KN.KN_EQUAL,
  BracketLeft: KN.KN_LBRACKET, BracketRight: KN.KN_RBRACKET, Backslash: KN.KN_BACKSLASH, Semicolon: KN.KN_SEMICOLON, Quote: KN.KN_SQUOTE,
  Backquote: KN.KN_GRAVE, Comma: KN.KN_COMMA, Period: KN.KN_PERIOD, Slash: KN.KN_SLASH, CapsLock: KN.KN_CAPSLOCK, PrintScreen: KN.KN_PRNTSCRN,
  ScrollLock: KN.KN_SCROLLLOCK, Pause: KN.KN_PAUSE, Insert: KN.KN_INSERT, Home: KN.KN_HOME, PageUp: KN.KN_PGUP, Delete: KN.KN_DELETE, End: KN.KN_END,
  PageDown: KN.KN_PGDN, ArrowRight: KN.KN_RIGHT, ArrowLeft: KN.KN_LEFT, ArrowDown: KN.KN_DOWN, ArrowUp: KN.KN_UP, NumLock: KN.KN_NUMLOCK,
  NumpadDivide: KN.KN_KEYPAD_SLASH, NumpadMultiply: KN.KN_KEYPAD_ASTERISK, NumpadSubtract: KN.KN_KEYPAD_MINUS, NumpadAdd: KN.KN_KEYPAD_PLUS,
  NumpadEnter: KN.KN_KEYPAD_RETURN, NumpadDecimal: KN.VK_DECIMAL, ControlLeft: KN.KN_LCTRL, ControlRight: KN.KN_RCTRL, ShiftLeft: KN.KN_LSHIFT,
  ShiftRight: KN.KN_RSHIFT, AltLeft: KN.KN_LALT, AltRight: KN.KN_RALT,
}

const VK_A = 65, VK_Z = 90
/**
 * A letter goes by what the player's layout writes there, as in the Windows version: `keyCode` is the number that WM_KEYDOWN brings. All else goes by its place,
 * but without Num Lock the keypad's 7 is Home, and so on.
 */
function Key_Code({ code, key, keyCode }: KeyboardEvent): number | undefined {
  if (keyCode >= VK_A && keyCode <= VK_Z) return KN.KN_A + keyCode - VK_A
  return Codes[code.startsWith('Numpad') && key in Codes ? key : code]
}

/** MouseEvent.button to the code of the game. */
const Buttons = [KN.KN_LMOUSE, KN.VK_MBUTTON, KN.KN_RMOUSE]

/** Where on the web page the mouse was last seen, also while the game took no input. */
let Seen: { clientX: number; clientY: number } | null = null
for (const type of ['mousemove', 'mousedown'] as const) addEventListener(type, (event) => void (Seen = event), { capture: true })

/** When the window got the keys. */
let Returned = -Infinity
addEventListener('focus', (event) => void (Returned = event.timeStamp))
/** The click that brings the window back comes within so many milliseconds. */
const RETURNING = 100

/** Height of a place in the sidebar, in pixels of the game's screen. */
const PLACE = 48
/** How many pixels a line is that a wheel tells of. */
const LINE = 16

/** A dialog of the web page lies over the game, and has the keys and the mouse. */
const Is_Covered = (): boolean => document.querySelector('dialog[open]') !== null
const Is_In_Field = ({ target }: Event): boolean => target instanceof Element && target.matches('input, textarea, select, [contenteditable]')

/**
 * Sends the keys and the mouse to the queue. `canvas` shows the game's screen: its width and height are those of the screen, whatever size it has on
 * the page. Events come between two ticks, never within one. `Is_Left` says of a key that the browser has to act on it. Returns what ends it.
 */
export function Attach_Input(canvas: HTMLCanvasElement, keyboard: WWKeyboardClass, Is_Left: (event: KeyboardEvent) => boolean = Is_In_Field): () => void {
  const { Held, Written } = keyboard
  /** Where the pointer is, with parts of a pixel. */
  let X = canvas.width >> 1
  let Y = canvas.height >> 1
  let is_held = false
  const wheel = new WheelClass()
  const ended = new AbortController()
  const { signal } = ended

  const Hold = (key: number, down: boolean): void => void (down ? Held.add(key) : Held.delete(key))

  /** The event knows of shift, control and alt also when they were pressed while another window had the keys. */
  const Modifiers = (event: KeyboardEvent | MouseEvent): void => {
    Hold(KN.KN_LSHIFT, event.shiftKey)
    Hold(KN.KN_LCTRL, event.ctrlKey)
    Hold(KN.KN_LALT, event.altKey)
  }

  const Key = (event: KeyboardEvent): void => {
    // What is pressed with cmd belongs to the Mac, which never says that such a key was let go.
    if (event.key === 'Meta') Let_Go()
    const key = Key_Code(event)
    if (Is_Covered()) return Let_Go()
    if (key === undefined || event.metaKey || Is_Left(event)) return
    event.preventDefault()
    const down = event.type === 'keydown'
    Modifiers(event)
    Hold(key, down) // On Linux shift, control and alt say of themselves that they are still held when they are let go.
    if (Is_Arrow(key)) return Hold_Inside(X, Y) // Scroll_By_Arrows looks at what is held.
    if (event.key.length === 1 && event.key <= '\xff') Written.set(key | (event.shiftKey ? KN.KN_SHIFT_BIT : 0), event.key)
    keyboard.Put_Key_Message(key, !down)
  }

  /**
   * Beside the canvas the mouse stays at its edge, as the original holds it in the window. There the view scrolls. But it does not in a window that has lost
   * the keys: the mouse is on its way to another one. Nor does it while an arrow key scrolls.
   */
  const Hold_Inside = (x: number, y: number): void => {
    const rim = document.hasFocus() && ![...Held].some(Is_Arrow) ? 0 : 1
    X = Math.max(rim, Math.min(canvas.width - 1 - rim, x))
    Y = Math.max(rim, Math.min(canvas.height - 1 - rim, y))
    keyboard.MouseX = Math.floor(X)
    keyboard.MouseY = Math.floor(Y)
  }

  const Point = (x: number, y: number): void => {
    const box = canvas.getBoundingClientRect()
    Hold_Inside(((x - box.left) * canvas.width) / box.width, ((y - box.top) * canvas.height) / box.height)
  }

  /** A mouse that is held tells only how far it went. */
  const Move = (event: MouseEvent): void => {
    if (document.pointerLockElement !== canvas) Point(event.clientX, event.clientY)
    else if (event.type === 'mousemove') {
      const { width, height } = canvas.getBoundingClientRect()
      Hold_Inside(X + (event.movementX * canvas.width) / width, Y + (event.movementY * canvas.height) / height)
    }
    Modifiers(event)
  }

  /** Browsers may want a click or a key for this, so whoever clicks asks again. */
  const Hold_Mouse = (): void => {
    if (!Comfort.IsMouseHeld || document.pointerLockElement === canvas) return
    // Older browsers return nothing. A dialog may have opened before the answer comes.
    Promise.resolve(canvas.requestPointerLock()).then(() => signal.aborted && document.exitPointerLock(), () => {})
  }

  /** The browser takes the Escape key for itself when it lets go of the mouse. The game gets it all the same, and opens its options. */
  const Mouse_Held = (): void => {
    const was_held = is_held
    is_held = document.pointerLockElement === canvas
    if (was_held && !is_held && document.hasFocus() && !Is_Covered()) keyboard.Put_Key_Message(KN.KN_ESC)
  }

  const Button = (event: MouseEvent): void => {
    if (Is_Covered()) return Let_Go()
    const down = event.type === 'mousedown'
    // Firefox on a Mac calls ctrl and click a right click. That the left button is down it says all the same.
    const is_left = event.button === 2 && (down ? event.buttons === 1 : !Held.has(KN.KN_RMOUSE))
    const key = is_left ? KN.KN_LMOUSE : Buttons[event.button]
    if (key === undefined || (!down && !Held.has(key))) return
    if (!Is_In_Field(event)) event.preventDefault() // Where a finger touches a line to type in, a phone brings up its keyboard.
    if (down) Hold_Mouse()
    // This click only brought the game back that had paused. It may come before the window has the keys, or after.
    if (down && (Is_Paused() || (Comfort.IsPauseAway && event.timeStamp - Returned < RETURNING))) return
    Move(event)
    Hold(key, down)
    keyboard.Put_Mouse_Message(key, keyboard.MouseX, keyboard.MouseY, !down)
  }

  /** Who leaves the page lets go of everything, or a key would stay down for good. */
  const Let_Go = (): void => {
    for (const key of [...Held]) {
      Held.delete(key)
      if (keyboard.Is_Mouse_Key(key)) keyboard.Put_Mouse_Message(key, keyboard.MouseX, keyboard.MouseY, true)
      else keyboard.Put_Key_Message(key, true)
    }
  }

  const Blur = (): void => {
    Let_Go()
    Hold_Inside(keyboard.MouseX, keyboard.MouseY)
  }

  const Prevent = (event: Event): void => event.preventDefault()

  const Wheel = (event: WheelEvent): void => {
    if (Is_Covered()) return
    event.preventDefault() // Two fingers on a trackpad would go back to the page before, or zoom this one.
    if (event.ctrlKey || Is_Paused()) return
    const pixels = event.deltaMode === WheelEvent.DOM_DELTA_PIXEL ? event.deltaY : event.deltaY * LINE
    const Turn = (place: number): number => wheel.Turn(pixels, event.timeStamp, (place * canvas.getBoundingClientRect().height) / canvas.height)
    const list = List_Under_Mouse()
    if (list !== null) Scroll_List(list, Turn(LINE))
    else if (Comfort.IsWheelScroll) Scroll_Column(Turn(PLACE))
  }

  // A mission begins with the mouse at rest. Taken to be at 0, 0, it would scroll the view into the corner of the map until it moves.
  if (Seen) {
    Point(Seen.clientX, Seen.clientY)
  } else {
    keyboard.MouseX = X
    keyboard.MouseY = Y
  }
  Hold_Mouse()

  addEventListener('keydown', Key, { signal })
  addEventListener('keyup', Key, { signal })
  addEventListener('mousemove', Move, { signal })
  addEventListener('mousedown', Button, { signal })
  addEventListener('mouseup', Button, { signal })
  canvas.addEventListener('click', () => {}, { signal }) // Safari on a phone makes a click out of the touch of a finger only where somebody listens for one.
  // It tells where the mouse went, and the last mousemove may have been well inside.
  document.documentElement.addEventListener('mouseleave', Move, { signal })
  addEventListener('blur', Blur, { signal })
  addEventListener('contextmenu', Prevent, { signal })
  addEventListener('wheel', Wheel, { signal, passive: false })
  addEventListener('gesturestart', Prevent, { signal, passive: false }) // In Safari two fingers zoom with this.
  document.addEventListener('pointerlockchange', Mouse_Held, { signal })
  return () => {
    ended.abort()
    if (document.pointerLockElement === canvas) document.exitPointerLock()
  }
}

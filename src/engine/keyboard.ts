/*
**	Command & Conquer(tm)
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

// Translated to TypeScript and changed: KEYBOARD.H and KEYBOARD.CPP of the SDL port, and KEY.CPP of the first release.

import {
  KN_0, KN_1, KN_A, KN_ALT_BIT, KN_BACKSLASH, KN_BACKSPACE, KN_CAPSLOCK, KN_COMMA, KN_CTRL_BIT, KN_DELETE, KN_DOWN, KN_END, KN_EQUAL, KN_ESC, KN_E_END, KN_F1, KN_GRAVE, KN_HOME, KN_INSERT, KN_KEYPAD_ASTERISK, KN_KEYPAD_MINUS, KN_KEYPAD_PLUS, KN_KEYPAD_SLASH, KN_LALT, KN_LBRACKET, KN_LCTRL, KN_LEFT, KN_LMOUSE, KN_LSHIFT, KN_MINUS, KN_NONE, KN_NUMLOCK, KN_PAUSE, KN_PERIOD, KN_PGDN, KN_PGUP, KN_PRNTSCRN, KN_RBRACKET, KN_RETURN, KN_RIGHT, KN_RLSE_BIT, KN_RMOUSE, KN_SCROLLLOCK, KN_SEMICOLON, KN_SHIFT_BIT, KN_SLASH, KN_SPACE, KN_SQUOTE, KN_TAB, KN_UP, VK_DECIMAL, VK_MBUTTON, VK_NUMPAD0,
} from './defines.ts'

/** The number that the Windows version has for each key. CONQUER.INI holds these. */
const VirtualKey = new Map<number, number>([
  [KN_LMOUSE, 1], [KN_RMOUSE, 2], [VK_MBUTTON, 4], [KN_BACKSPACE, 8], [KN_TAB, 9], [KN_RETURN, 13], [KN_LSHIFT, 16], [KN_LCTRL, 17], [KN_LALT, 18],
  [KN_PAUSE, 19], [KN_CAPSLOCK, 20], [KN_ESC, 27], [KN_SPACE, 32], [KN_PGUP, 33], [KN_PGDN, 34], [KN_END, 35], [KN_HOME, 36], [KN_LEFT, 37], [KN_UP, 38],
  [KN_RIGHT, 39], [KN_DOWN, 40], [KN_PRNTSCRN, 44], [KN_INSERT, 45], [KN_DELETE, 46], [KN_0, 48],
  ...Array.from({ length: 9 }, (_, index) => [KN_1 + index, 49 + index] as const),
  ...Array.from({ length: 26 }, (_, index) => [KN_A + index, 65 + index] as const),
  [VK_NUMPAD0, 96], ...Array.from({ length: 9 }, (_, index) => [KN_E_END + index, 97 + index] as const),
  [KN_KEYPAD_ASTERISK, 106], [KN_KEYPAD_PLUS, 107], [KN_KEYPAD_MINUS, 109], [VK_DECIMAL, 110], [KN_KEYPAD_SLASH, 111],
  ...Array.from({ length: 12 }, (_, index) => [KN_F1 + index, 112 + index] as const),
  [KN_NUMLOCK, 144], [KN_SCROLLLOCK, 145], [KN_SEMICOLON, 186], [KN_EQUAL, 187], [KN_COMMA, 188], [KN_MINUS, 189], [KN_PERIOD, 190], [KN_SLASH, 191],
  [KN_GRAVE, 192], [KN_LBRACKET, 219], [KN_BACKSLASH, 220], [KN_RBRACKET, 221], [KN_SQUOTE, 222],
])
const KeyOfVirtual = new Map([...VirtualKey].map(([key, virtual]) => [virtual, key]))

const MODIFIERS = KN_SHIFT_BIT | KN_CTRL_BIT | KN_ALT_BIT
export const To_Virtual_Key = (key: number): number => (VirtualKey.get(key & 0xff) ?? KN_NONE) | (key & MODIFIERS)
export const From_Virtual_Key = (key: number): number => (KeyOfVirtual.get(key & 0xff) ?? KN_NONE) | (key & MODIFIERS)

/** What the keys from KN_A to KN_SLASH write on an American keyboard. */
const Unshifted = 'abcdefghijklmnopqrstuvwxyz1234567890\r\x1b\b\t -=[]\\\0;\'`,./'

/** The queue of keys and clicks. input.ts fills it between two ticks, and the game takes from it where Main_Loop calls Map.Input. */
export class WWKeyboardClass {
  /** Where the mouse was at the click that Get returned last. */
  MouseQX = 0
  MouseQY = 0
  /** Where the mouse is now, in pixels of the game's screen. */
  MouseX = 0
  MouseY = 0
  /** The keys and buttons that are held down. */
  readonly Held = new Set<number>()
  /** What each key wrote last. Only the browser knows the player's layout. */
  readonly Written = new Map<number, string>()

  /** Holds codes, and behind the code of a mouse button the place of the click. */
  private readonly Buffer = new Uint16Array(256)
  private Head = 0
  private Tail = 0

  Is_Mouse_Key(key: number): boolean {
    key &= 0xff
    return key === KN_LMOUSE || key === KN_RMOUSE || key === VK_MBUTTON
  }

  /** The next key without taking it, or KN_NONE. */
  Check(): number {
    return this.Head === this.Tail ? KN_NONE : this.Buffer[this.Head]!
  }

  /** Takes the next key. The original waits for one if there is none; a browser cannot wait, so this returns KN_NONE. */
  Get(): number {
    const key = this.Fetch_Element()
    if (this.Is_Mouse_Key(key)) {
      this.MouseQX = this.Fetch_Element()
      this.MouseQY = this.Fetch_Element()
    }
    return key
  }

  private Fetch_Element(): number {
    if (this.Head === this.Tail) return 0
    const value = this.Buffer[this.Head]!
    this.Head = (this.Head + 1) & 255
    return value
  }

  Put(key: number): boolean {
    const next = (this.Tail + 1) & 255
    if (next === this.Head) return false
    this.Buffer[this.Tail] = key
    this.Tail = next
    return true
  }

  /** The SDL port sets the shift bit also while caps lock or num lock is on, and then S no longer means stop. Here only the shift key sets it. */
  Put_Key_Message(vk_key: number, release = false): boolean {
    if (!this.Is_Mouse_Key(vk_key)) {
      if (this.Down(KN_LSHIFT)) vk_key |= KN_SHIFT_BIT
      if (this.Down(KN_LCTRL)) vk_key |= KN_CTRL_BIT
      if (this.Down(KN_LALT)) vk_key |= KN_ALT_BIT
    }
    if (release) vk_key |= KN_RLSE_BIT
    return this.Put(vk_key)
  }

  /** Keeps a click only if its place fits in as well. */
  Put_Mouse_Message(vk_key: number, x: number, y: number, release = false): boolean {
    if (((this.Head - this.Tail - 1) & 255) < 3) return false
    return this.Put_Key_Message(vk_key, release) && this.Put(x) && this.Put(y)
  }

  /** The character that a key writes, or 0. */
  To_ASCII(key: number): number {
    if (key & KN_RLSE_BIT) return 0
    const written = this.Written.get(key & (KN_SHIFT_BIT | 0xff))
    return (written ?? Unshifted[(key & 0xff) - KN_A] ?? '\0').charCodeAt(0)
  }

  Clear(): void {
    this.Head = this.Tail
  }

  Down(key: number): boolean {
    return this.Held.has(key & 0xff)
  }

  Mouse_X(): number {
    return this.MouseX
  }

  Mouse_Y(): number {
    return this.MouseY
  }
}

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

// Translated to TypeScript and changed: KEYBOARD.H and KEYBOARD.CPP of the library, as the SDL port and the first release have them, and the class Keyboard of JSHELL.H.

import {
  KN_A, KN_ALT_BIT, KN_CTRL_BIT, KN_LALT, KN_LCTRL, KN_LMOUSE, KN_LSHIFT, KN_NONE, KN_RLSE_BIT, KN_RMOUSE, KN_SHIFT_BIT, VK_MBUTTON,
} from './defines.ts'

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

  /** The original also sets the shift bit for letters while caps lock is on, and the SDL port for all keys. A key then means something else. Here only the shift key sets it. */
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

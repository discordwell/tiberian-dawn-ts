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

// Translated to TypeScript and changed: FLASHER.CPP and its header.

export class FlasherClass {
  /**
   * When an object is targeted, it flashes several times to give visual feedback to the player. This counts down to zero,
   * and an odd value draws the object in a lighter color. It is 7 bits wide.
   */
  FlashCount: number = 0
  IsBlushing: boolean = false

  /** Returns whether the object should be drawn again. */
  Process(): boolean {
    if (this.FlashCount !== 0) {
      this.FlashCount--
      this.IsBlushing = false

      if (this.FlashCount & 0x01) {
        this.IsBlushing = true
      }
      return true
    }
    return false
  }
}

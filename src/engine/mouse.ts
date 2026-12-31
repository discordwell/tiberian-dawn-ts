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

// Translated to TypeScript and changed: MOUSE.CPP and its header.

import { CountDownTimerClass, MOUSE_NORMAL, ScrollClass, type Ref } from './all.ts'
import { MixFileClass } from '../formats/mixfile.ts'
import { Extract_Shape } from '../formats/shp.ts'

/**
 * The pictures of a pointer in MOUSE.SHP, and the point of it that clicks. FrameRate is in sixtieths of a second. SmallFrame is the first picture of the small
 * version, -1 if there is none.
 */
type MouseStruct = readonly [StartFrame: number, FrameCount: number, FrameRate: number, SmallFrame: number, X: number, Y: number]

/** By MouseType. */
export const MouseControl: readonly MouseStruct[] = [
  [0, 1, 0, 86, 0, 0], // MOUSE_NORMAL
  [1, 1, 0, -1, 15, 0], // MOUSE_N
  [2, 1, 0, -1, 29, 0], // MOUSE_NE
  [3, 1, 0, -1, 29, 12], // MOUSE_E
  [4, 1, 0, -1, 29, 23], // MOUSE_SE
  [5, 1, 0, -1, 15, 23], // MOUSE_S
  [6, 1, 0, -1, 0, 23], // MOUSE_SW
  [7, 1, 0, -1, 0, 13], // MOUSE_W
  [8, 1, 0, -1, 0, 0], // MOUSE_NW
  [130, 1, 0, -1, 15, 0], // MOUSE_NO_N
  [131, 1, 0, -1, 29, 0], // MOUSE_NO_NE
  [132, 1, 0, -1, 29, 12], // MOUSE_NO_E
  [133, 1, 0, -1, 29, 23], // MOUSE_NO_SE
  [134, 1, 0, -1, 15, 23], // MOUSE_NO_S
  [135, 1, 0, -1, 0, 23], // MOUSE_NO_SW
  [136, 1, 0, -1, 0, 13], // MOUSE_NO_W
  [137, 1, 0, -1, 0, 0], // MOUSE_NO_NW
  [11, 1, 0, 27, 15, 12], // MOUSE_NO_MOVE
  [10, 1, 0, 26, 15, 12], // MOUSE_CAN_MOVE
  [119, 3, 4, 148, 15, 12], // MOUSE_ENTER
  [53, 9, 4, -1, 15, 12], // MOUSE_DEPLOY
  [12, 6, 4, -1, 15, 12], // MOUSE_CAN_SELECT
  [18, 8, 4, 140, 15, 12], // MOUSE_CAN_ATTACK
  [62, 24, 2, -1, 15, 12], // MOUSE_SELL_BACK
  [154, 24, 2, -1, 15, 12], // MOUSE_SELL_UNIT
  [29, 24, 2, -1, 15, 12], // MOUSE_REPAIR
  [126, 1, 0, -1, 15, 12], // MOUSE_NO_REPAIR
  [125, 1, 0, -1, 15, 12], // MOUSE_NO_SELL_BACK
  [87, 1, 0, 151, 0, 0], // MOUSE_RADAR_CURSOR
  [103, 16, 2, -1, 15, 12], // MOUSE_ION_CANNON
  [96, 7, 4, -1, 15, 12], // MOUSE_NUCLEAR_BOMB
  [88, 8, 2, -1, 15, 12], // MOUSE_AIR_STRIKE
  [122, 3, 4, 127, 15, 12], // MOUSE_DEMOLITIONS
  [153, 1, 0, 152, 15, 12], // MOUSE_AREA_GUARD
]

/** The pointer that is shown: a shape of MOUSE.SHP, still compressed, and the point of it that clicks. The browser side shows it. */
export const MouseCursor = { HotX: 0, HotY: 0, Shape: null as Uint8Array | null }

/** A shape that does not exist leaves the pointer as it is. */
export function Set_Mouse_Cursor(hotx: number, hoty: number, cursor: Uint8Array | null): void {
  if (cursor !== null) {
    MouseCursor.HotX = hotx
    MouseCursor.HotY = hoty
    MouseCursor.Shape = cursor
  }
}

export const MouseStatics = {
  /** The pointer has been set once, even if its shapes were missing. */
  startup: false,
}

export class MouseClass extends ScrollClass {
  IsSmall: boolean = false
  static MouseShapes: Uint8Array | null = null

  /** The pointer that is shown, and the one that comes back when an override ends. */
  CurrentMouseShape: number = 0 // MouseType, 1 byte
  NormalMouseShape: number = 0 // MouseType, 1 byte

  /** The next picture of a moving pointer comes when this has run out. */
  static Timer = new CountDownTimerClass()
  Frame: number = 0

  Construct_Mouse(): void {
    this.Construct_Scroll()
    this.CurrentMouseShape = MOUSE_NORMAL
    this.NormalMouseShape = MOUSE_NORMAL
  }

  override Set_Default_Mouse(mouse: number, size: boolean = false): void {
    this.NormalMouseShape = mouse
    this.Override_Mouse_Shape(mouse, size)
  }

  override Revert_Mouse_Shape(): void {
    this.Override_Mouse_Shape(this.NormalMouseShape, false)
  }

  override Mouse_Small(wwsmall: boolean): void {
    const [StartFrame, , , SmallFrame, X, Y] = MouseControl[this.CurrentMouseShape]!

    if (this.IsSmall === wwsmall) {
      return
    }

    this.IsSmall = wwsmall

    if (wwsmall) {
      if (SmallFrame !== -1) {
        Set_Mouse_Cursor(X, Y, Mouse_Shape(SmallFrame + Math.trunc(this.Frame / 4)))
      } else {
        const [, , , , NormalX, NormalY] = MouseControl[MOUSE_NORMAL]!
        Set_Mouse_Cursor(NormalX, NormalY, Mouse_Shape(MOUSE_NORMAL))
      }
    } else {
      Set_Mouse_Cursor(X, Y, Mouse_Shape(StartFrame + Math.trunc(this.Frame / 4)))
    }
  }

  /** Returns whether the pointer changed. Its movement then starts anew. */
  override Override_Mouse_Shape(mouse: number, wwsmall: boolean = false): boolean {
    const [StartFrame, , FrameRate, SmallFrame, X, Y] = MouseControl[mouse]!

    /*
    **	Only certain mouse shapes have a small counterpart. If the requested mouse
    **	shape is not one of these, then force the small size override flag to false.
    */
    if (SmallFrame === -1) {
      wwsmall = false
    }

    /*
    **	If the mouse shape is going to change, then inform the mouse driver of the
    **	change.
    */
    if (!MouseStatics.startup || (MouseClass.MouseShapes && (mouse !== this.CurrentMouseShape || wwsmall !== this.IsSmall))) {
      MouseStatics.startup = true

      MouseClass.Timer.Set(FrameRate)
      this.Frame = 0

      const baseshp = wwsmall ? SmallFrame : StartFrame

      Set_Mouse_Cursor(X, Y, Mouse_Shape(baseshp + Math.trunc(this.Frame / 4)))
      this.CurrentMouseShape = mouse
      this.IsSmall = wwsmall
      return true
    }
    return false
  }

  /** Moves the pictures of the pointer on. */
  override AI(input: Ref<number>, x: number, y: number): void {
    const [StartFrame, FrameCount, FrameRate, SmallFrame, X, Y] = MouseControl[this.CurrentMouseShape]!

    if (FrameRate && MouseClass.Timer.Time() === 0) {
      this.Frame++
      this.Frame %= FrameCount
      MouseClass.Timer.Set(FrameRate)

      if (!this.IsSmall || SmallFrame !== -1) {
        const baseframe = this.IsSmall ? SmallFrame : StartFrame
        Set_Mouse_Cursor(X, Y, Mouse_Shape(baseframe + this.Frame))
      }
    }

    super.AI(input, x, y)
  }

  override Get_Mouse_Shape(): number {
    return this.NormalMouseShape
  }

  /** The original prefers a file MOUSE.SHP that lies outside of the MIX files. */
  override One_Time(): void {
    super.One_Time()
    MouseClass.MouseShapes = MixFileClass.Retrieve('MOUSE.SHP')
    // When the player adds files, all is read again. The shape of before is of a file that is closed, and a saved game would hold that file whole.
    MouseCursor.Shape = null
    MouseStatics.startup = false
  }

  override Init_Clear(): void {
    super.Init_Clear()
    this.IsSmall = false
    this.NormalMouseShape = MOUSE_NORMAL
  }
}

const Mouse_Shape = (shape: number): Uint8Array | null => MouseClass.MouseShapes && Extract_Shape(MouseClass.MouseShapes, shape)

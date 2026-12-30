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

// Translated to TypeScript and changed: SCROLL.CPP and its header.

import {
  Bound, CountDownTimerClass, Desired_Facing256, Dir_Facing, Facing_Dir, G, HelpClass, KN_LMOUSE, KN_RMOUSE, Keyboard, MOUSE_N, MOUSE_NO_N, Options, RESFACTOR, Special, type Ref,
} from './all.ts'

/** The width of the tabs at the top of the screen. */
const EVA_WIDTH = 80
/** Inertia changes once in this many sixtieths of a second. */
const SCROLL_DELAY = 1

/** How far one step goes, in leptons, from the fastest to the slowest. */
const _rate: readonly number[] = [0x00E0, 0x00C0, 0x00A0, 0x0080, 0x0060, 0x0040, 0x0020, 0x0010, 0x0008].map((rate) => rate * RESFACTOR)

export const ScrollStatics = {
  /** DirType. Where the view was last scrolled to: it goes on for a while after the mouse has left the edge. */
  direction: 0,
}

export class ScrollClass extends HelpClass {
  /** The view scrolls as soon as the mouse is at the edge, without a button held down. */
  IsAutoScroll: boolean = false

  /** Inertia changes when this has run out. */
  static Counter = new CountDownTimerClass()

  /** Grows while the mouse is at the edge, and makes the steps larger. */
  Inertia: number = 0

  Construct_Scroll(): void {
    this.Construct_Help()
    this.IsAutoScroll = true
    ScrollClass.Counter.Set(SCROLL_DELAY)
    this.Inertia = 0
  }

  /** Scrolls the view while the mouse is at the edge of the screen. */
  override AI(input: Ref<number>, x: number, y: number): void {
    const width = G.ScreenWidth
    const height = G.ScreenHeight
    let player_scrolled = false

    /*
    **	If rubber band mode is in progress, then don't allow scrolling of the tactical map.
    */
    if (!this.IsRubberBand) {
      /*
      **	Special check to not scroll within the special no-scroll regions.
      */
      let noscroll = false
      if (Special.IsScrollMod && y === 0 && ((x > 3 && x < EVA_WIDTH) || (x > width - EVA_WIDTH && x < width - 3))) {
        noscroll = true
      }

      if (!noscroll) {
        const at_edge = y <= 0 || x <= 0 || x >= width - 1 || y >= height - 1

        /*
        **	Verify that the mouse is over a scroll region.
        */
        if (this.Inertia || at_edge) {
          if (at_edge) {
            player_scrolled = true

            /*
            **	Adjust the mouse coordinates to emphasise the
            **	cardinal directions over the diagonals.
            */
            let altx = x
            if (altx < 50) altx -= (50 - altx) * 2
            altx = Math.max(altx, 0)
            if (altx > width - 50) altx += (altx - (width - 50)) * 2
            altx = Math.min(altx, width)
            if (altx > 50 && altx < width - 50) {
              altx += Math.trunc((Math.trunc(width / 2) - altx) / 2)
            }

            let alty = y
            if (alty < 50) alty -= 50 - alty
            alty = Math.max(alty, 0)
            if (alty > height - 50) alty += alty - (height - 50)
            alty = Math.min(alty, height)

            ScrollStatics.direction = Desired_Facing256(Math.trunc(width / 2), Math.trunc(height / 2), altx, alty)
          }
          const control = Dir_Facing(ScrollStatics.direction)

          /*
          **	The mouse is over a scroll region so set the mouse shape accordingly if the map
          **	can be scrolled in the direction indicated.
          */
          let rate = 8 - this.Inertia

          if (rate < Options.ScrollRate + 1) {
            rate = Options.ScrollRate + 1
            this.Inertia = 8 - rate
          }

          /*
          **	The right mouse button slows the scrolling down.
          */
          if (Keyboard.Down(KN_RMOUSE)) {
            rate = Bound(rate + 1, 4, _rate.length - 1)
          }

          /*
          **	If options indicate that scrolling should be forced to
          **	one of the 8 facings, then adjust the direction value
          **	accordingly.
          */
          if (!Options.IsFreeScroll) {
            ScrollStatics.direction = Facing_Dir(Dir_Facing(ScrollStatics.direction))
          }

          const distance: Ref<number> = { Value: Math.trunc(_rate[rate]! / 2) }

          if (!this.Scroll_Map(ScrollStatics.direction, distance, false)) {
            this.Override_Mouse_Shape(MOUSE_NO_N + control, false)
          } else {
            this.Override_Mouse_Shape(MOUSE_N + control, false)

            /*
            **	If the mouse button is pressed or auto scrolling is active, then scroll
            **	the map if the delay counter indicates.
            */
            if (Keyboard.Down(KN_LMOUSE) || this.IsAutoScroll) {
              distance.Value = _rate[rate]!
              this.Scroll_Map(ScrollStatics.direction, distance, true)

              if (ScrollClass.Counter.Time() === 0 && player_scrolled) {
                ScrollClass.Counter.Set(SCROLL_DELAY)
                this.Inertia++
              }
            }
          }
        }
        if (!player_scrolled) {
          if (ScrollClass.Counter.Time() === 0) {
            this.Inertia--
            if (this.Inertia < 0) this.Inertia++
            ScrollClass.Counter.Set(SCROLL_DELAY)
          }
        }
      }
    }

    super.AI(input, x, y)
  }

  /** Sets IsAutoScroll, or turns it over with -1. Returns what it was. */
  Set_Autoscroll(control: number): boolean {
    const old = this.IsAutoScroll

    switch (control) {
      case -1:
        this.IsAutoScroll = !this.IsAutoScroll
        break

      default:
        this.IsAutoScroll = (control & 1) !== 0 // a field of one bit
        break
    }
    return old
  }

  override Init_IO(): void {
    ScrollClass.Counter.Set(0)
    super.Init_IO()
  }
}

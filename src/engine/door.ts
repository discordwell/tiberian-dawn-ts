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

// Translated to TypeScript and changed: DOOR.CPP and its header.

import { DoorClass_IS_CLOSED, DoorClass_IS_CLOSING, DoorClass_IS_OPEN, DoorClass_IS_OPENING, StageClass } from './all.ts'

export class DoorClass {
  /** This is the animation control handler. */
  Control: StageClass = new StageClass()

  /** One less than the stages that the door passes through. It is 8 bits wide, without a sign. */
  Stages: number = 0
  State: number = DoorClass_IS_CLOSED

  /** Set when the object of this door should be drawn again. */
  IsToRedraw: boolean = false

  Time_To_Redraw(): boolean {
    return this.IsToRedraw
  }

  Clear_Redraw_Flag(): void {
    this.IsToRedraw = false
  }

  Is_Door_Opening(): boolean {
    return this.State === DoorClass_IS_OPENING
  }

  Is_Door_Closing(): boolean {
    return this.State === DoorClass_IS_CLOSING
  }

  Is_Door_Open(): boolean {
    return this.State === DoorClass_IS_OPEN
  }

  Is_Door_Closed(): boolean {
    return this.State === DoorClass_IS_CLOSED
  }

  AI(): void {
    if (this.Control.Graphic_Logic()) {
      if (this.Control.Fetch_Stage() >= this.Stages) {
        this.Control.Set_Rate(0)
        switch (this.State) {
          case DoorClass_IS_OPENING:
            this.State = DoorClass_IS_OPEN
            break

          case DoorClass_IS_CLOSING:
            this.State = DoorClass_IS_CLOSED
            break
        }
      }
      this.IsToRedraw = true
    }
  }

  /** Returns whether the door starts to open. It is `rate` ticks at each of its `stages`. */
  Open_Door(rate: number, stages: number): boolean {
    switch (this.State) {
      case DoorClass_IS_CLOSED:
      case DoorClass_IS_CLOSING:
        this.State = DoorClass_IS_OPENING
        this.Stages = (stages - 1) & 0xFF
        this.Control.Set_Stage(0)
        this.Control.Set_Rate(rate)
        return true
    }
    return false
  }

  /** Returns whether the door starts to close. */
  Close_Door(rate: number, stages: number): boolean {
    switch (this.State) {
      case DoorClass_IS_OPEN:
      case DoorClass_IS_OPENING:
        this.State = DoorClass_IS_CLOSING
        this.Stages = (stages - 1) & 0xFF
        this.Control.Set_Stage(0)
        this.Control.Set_Rate(rate)
        return true
    }
    return false
  }

  /** The frame of the door's animation: 0 is closed. */
  Door_Stage(): number {
    switch (this.State) {
      case DoorClass_IS_CLOSING:
        return (this.Stages - 1) - this.Control.Fetch_Stage()

      case DoorClass_IS_CLOSED:
        return 0

      case DoorClass_IS_OPENING:
        return this.Control.Fetch_Stage()

      case DoorClass_IS_OPEN:
        return this.Stages - 1
    }
    return 0
  }
}

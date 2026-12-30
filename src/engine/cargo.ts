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

// Translated to TypeScript and changed: CARGO.CPP and its header.

import type { FootClass, ObjectClass } from './all.ts'

/**
 * The passengers of an object. They hang together by their field Next, the last one attached in front.
 */
export class CargoClass {
  /** 8 bits wide, without a sign. */
  Quantity: number = 0
  CargoHold: FootClass | null = null

  Destruct_Cargo(): void {
    this.CargoHold = null
  }

  AI(): void {}

  How_Many(): number {
    return this.Quantity
  }

  Is_Something_Attached(): boolean {
    return this.CargoHold !== null
  }

  /** Takes an object off the map and into the hold, with all that hang on it. */
  Attach(object: FootClass | null): void {
    /*
    **	If there is no object, then no action is necessary.
    */
    if (object === null) return

    object.Limbo()

    /*
    **	Attach any existing cargo hold object to the end of the list as indicated by the
    **	object pointer passed into this routine. This is necessary because several objects may
    **	be attached at one time or several objects may be attached as a result of several calls
    **	to this routine. Either case must be handled properly.
    */
    let o: ObjectClass | null = object.Next
    while (o !== null) {
      if (o.Next === null) break
      o = o.Next
    }
    if (o !== null) {
      o.Next = this.CargoHold
    } else {
      object.Next = this.CargoHold
    }

    /*
    **	Finally, assign the object pointer as the first object attached to this cargo hold.
    */
    this.CargoHold = object
    this.Quantity = 0
    object = this.CargoHold
    while (object !== null) {
      this.Quantity = (this.Quantity + 1) & 0xFF
      object = object.Next as FootClass | null
    }
  }

  /** Takes the object that was attached last out of the hold. */
  Detach_Object(): FootClass | null {
    const unit = this.Attached_Object()

    if (unit !== null) {
      this.CargoHold = unit.Next as FootClass | null
      unit.Next = null
      this.Quantity = (this.Quantity - 1) & 0xFF
    }
    return unit
  }

  Attached_Object(): FootClass | null {
    if (this.Is_Something_Attached()) {
      return this.CargoHold
    }
    return null
  }
}

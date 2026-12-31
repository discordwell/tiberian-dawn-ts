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

// Translated to TypeScript and changed: HEAP.CPP and HEAP.H.

/**
 * A heap of objects of one class, each at a fixed place.
 *
 * The place is the identity of an object. The first free place is given out again, and whoever still holds the old object then sees the new
 * one, as with the original's memory. So a place keeps one JavaScript object for good, and Allocate blanks it.
 * ActivePointers holds the objects in the order in which they were allocated. All loops of the game run over it.
 */
export class TFixedIHeapClass<T extends object> {
  readonly ActivePointers: T[] = []
  readonly Blank: () => T
  private Buffer: T[] = []
  private FreeFlag = new Uint8Array(0)
  /** What the memory of the C++ list holds: who is deleted leaves the last one standing twice, behind the end. */
  private readonly List: T[] = []
  private Places = new Map<T, number>()

  /** `blank` makes an object as the original's memory is after memset: every number 0, every flag false, every pointer null. */
  constructor(blank: () => T) {
    this.Blank = blank
  }

  Count(): number {
    return this.ActivePointers.length
  }

  Length(): number {
    return this.Buffer.length
  }

  Avail(): number {
    return this.Buffer.length - this.ActivePointers.length
  }

  Set_Heap(count: number): boolean {
    this.Clear()
    this.Buffer = Array.from({ length: count }, this.Blank)
    this.Places = new Map(this.Buffer.map((object, index) => [object, index]))
    this.FreeFlag = new Uint8Array(count)
    return true
  }

  Clear(): void {
    this.ActivePointers.length = 0
    this.Buffer = []
    this.Places = new Map()
    this.FreeFlag = new Uint8Array(0)
  }

  Free_All(): boolean {
    this.ActivePointers.length = 0
    this.FreeFlag.fill(0)
    return true
  }

  /** The first free place, blanked, or null when the heap is full. The caller sets IsActive and runs the constructor. */
  Allocate(): T | null {
    const index = this.FreeFlag.indexOf(0)
    if (index === -1) return null
    this.FreeFlag[index] = 1
    const object = Object.assign(this.Buffer[index]!, this.Blank())
    this.List[this.ActivePointers.length] = object
    this.ActivePointers.push(object)
    return object
  }

  Free(object: T | null): void {
    const index = this.ID(object)
    if (index === -1 || this.FreeFlag[index] === 0) return
    this.FreeFlag[index] = 0
    const place = this.ActivePointers.indexOf(object!)
    this.ActivePointers.splice(place, 1)
    this.List.copyWithin(place, place + 1, this.ActivePointers.length + 1)
  }

  ID(object: T | null): number {
    return object === null ? -1 : (this.Places.get(object) ?? -1)
  }

  Logical_ID(object: T | null): number {
    return object === null ? -1 : this.ActivePointers.indexOf(object)
  }

  /** The object at position `index` of the active ones. HouseClass::Blowup_All also asks behind the last one, and finds who stood there before. */
  Ptr(index: number): T {
    return this.ActivePointers[index] ?? this.List[index]!
  }

  /**
   * The object at place `id`, in use or not, or null when there is no such place. A cell outside of the map, made into a target, runs into the bits for the kind of
   * target and becomes a soldier behind the end, and the original asks what lies there.
   */
  At(id: number): T | null {
    return this.Buffer[id] ?? null
  }

  /** The object at place `id`, in use or not. */
  Raw_Ptr(id: number): T {
    const object = this.Buffer[id]
    if (object === undefined) throw new Error(`place ${id} is outside its heap`)
    return object
  }
}

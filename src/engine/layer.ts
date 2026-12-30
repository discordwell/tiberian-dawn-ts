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

// Translated to TypeScript and changed: LAYER.CPP and LAYER.H.

interface Sortable {
  /** A COORDINATE. It is compared unsigned. */
  Sort_Y(): number
}

/** Objects of one height, kept roughly from top to bottom. */
export class LayerClass<T extends Sortable> {
  readonly Objects: T[] = []

  Count(): number {
    return this.Objects.length
  }

  Init(): void {
    this.Objects.length = 0
  }

  Submit(object: T, sort = false): boolean {
    if (sort) return this.Sorted_Add(object)
    this.Objects.push(object)
    return true
  }

  Delete(object: T): boolean {
    const index = this.Objects.indexOf(object)
    if (index === -1) return false
    this.Objects.splice(index, 1)
    return true
  }

  /** One pass of a bubble sort for each tick, as in the original. The game depends on the order that this leaves. */
  Sort(): void {
    const list = this.Objects
    for (let index = 0; index < list.length - 1; index++) {
      const a = list[index]!
      const b = list[index + 1]!
      if (b.Sort_Y() >>> 0 < a.Sort_Y() >>> 0) {
        list[index] = b
        list[index + 1] = a
      }
    }
  }

  Sorted_Add(object: T): boolean {
    const y = object.Sort_Y() >>> 0
    const found = this.Objects.findIndex((other) => other.Sort_Y() >>> 0 > y)
    this.Objects.splice(found === -1 ? this.Objects.length : found, 0, object)
    return true
  }
}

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

// Translated to TypeScript and changed: MAP.CPP and its header.

import {
  CellClass, GScreenClass, Untranslated, type ObjectClass,
} from './all.ts'

export class MapClass extends GScreenClass {
  MapCellX: number = 0
  MapCellY: number = 0
  MapCellWidth: number = 0
  MapCellHeight: number = 0
  TotalValue: number = 0
  XSize: number = 0
  YSize: number = 0
  Size: number = 0
  static RadiusCount = new Int32Array(11)
  static readonly RadiusOffset: readonly number[] = [] // a table, to be filled in
  TiberiumGrowth = new Int16Array(50)
  TiberiumGrowthCount: number = 0
  TiberiumSpread = new Int16Array(50)
  TiberiumSpreadCount: number = 0
  TiberiumScan: number = 0 // CELL
  IsForwardScan: boolean = false
  /** The cells, in the order of their numbers. In the C++ the map is a vector of them. */
  Vector: CellClass[] = []
  private Places = new globalThis.Map<CellClass, number>()

  /** The C++ `Map[cell]`. It reads whatever lies there for a cell outside of the map, and here that is an error. */
  Cell(cell: number): CellClass {
    const ptr = this.Vector[cell]
    if (ptr === undefined) throw new Error(`cell ${cell} is outside the map`)
    return ptr
  }

  /** The number of a cell of this map. */
  ID(ptr: CellClass): number {
    const index = this.Places.get(ptr)
    if (index === undefined) throw new Error('this cell is not of the map')
    return index
  }

  // map.h:49
  Construct_Map(): void {
    throw new Untranslated('MapClass::MapClass')
  }

  // map.cpp:97
  override One_Time(): void {
    throw new Untranslated('MapClass::One_Time')
  }

  // map.cpp:132
  override Init_Clear(): void {
    throw new Untranslated('MapClass::Init_Clear')
  }

  Alloc_Cells(): void {
    this.Vector = Array.from({ length: this.Size }, () => {
      const cell = new CellClass()
      cell.Construct_Cell()
      return cell
    })
    this.Places = new globalThis.Map(this.Vector.map((cell, index) => [cell, index]))
  }

  Free_Cells(): void {
    this.Vector = []
    this.Places = new globalThis.Map()
  }

  // map.cpp:218
  Init_Cells(): void {
    throw new Untranslated('MapClass::Init_Cells')
  }

  // map.cpp:1126
  Close_Object(coord: number): ObjectClass | null {
    throw new Untranslated('MapClass::Close_Object')
  }

  // map.h:66
  Detach(arg0: ObjectClass | null): void {
    throw new Untranslated('MapClass::Detach')
  }

  // map.cpp:914
  Cell_Region(cell: number): number {
    throw new Untranslated('MapClass::Cell_Region')
  }

  // map.cpp:933
  Cell_Threat(cell: number, house: number): number {
    throw new Untranslated('MapClass::Cell_Threat')
  }

  // map.cpp:373
  Cell_Distance(cell1: number, cell2: number): number {
    throw new Untranslated('MapClass::Cell_Distance')
  }

  // map.cpp:409
  In_Radar(cell: number): boolean {
    throw new Untranslated('MapClass::In_Radar')
  }

  // map.cpp:292
  Sight_From(cell: number, sightrange: number, incremental: boolean = false): void {
    throw new Untranslated('MapClass::Sight_From')
  }

  // map.cpp:435
  Place_Down(cell: number, object: ObjectClass | null): void {
    throw new Untranslated('MapClass::Place_Down')
  }

  // map.cpp:478
  Pick_Up(cell: number, object: ObjectClass | null): void {
    throw new Untranslated('MapClass::Pick_Up')
  }

  // map.cpp:524
  Overlap_Down(cell: number, object: ObjectClass | null): void {
    throw new Untranslated('MapClass::Overlap_Down')
  }

  // map.cpp:560
  Overlap_Up(cell: number, object: ObjectClass | null): void {
    throw new Untranslated('MapClass::Overlap_Up')
  }

  // map.cpp:629
  Read_Binary(root: string | null, crc: unknown): boolean {
    throw new Untranslated('MapClass::Read_Binary')
  }

  // map.cpp:958
  Place_Random_Crate(): boolean {
    throw new Untranslated('MapClass::Place_Random_Crate')
  }

  // map.cpp:592
  Overpass(): number {
    throw new Untranslated('MapClass::Overpass')
  }

  // map.cpp:788
  Logic(): void {
    throw new Untranslated('MapClass::Logic')
  }

  // map.cpp:257
  Set_Map_Dimensions(x: number, y: number, w: number, h: number): void {
    throw new Untranslated('MapClass::Set_Map_Dimensions')
  }
}

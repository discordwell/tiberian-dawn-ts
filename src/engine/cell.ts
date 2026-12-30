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

// Translated to TypeScript and changed: CELL.CPP and its header.

import {
  Untranslated, type Adjacent_Cell, type BuildingClass, type Cell_Coord, type FootClass, type InfantryClass, type ObjectClass, type TechnoClass, type TerrainClass, type TriggerClass, type UnitClass,
} from './all.ts'

export class CellClass {
  IsPlot: boolean = false
  IsCursorHere: boolean = false
  IsMapped: boolean = false
  IsVisible: boolean = false
  IsTrigger: boolean = false
  IsWaypoint: boolean = false
  IsRadarCursor: boolean = false
  IsFlagged: boolean = false
  TType: number = 0 // TemplateType, 1 byte
  TIcon: number = 0 // 8 bits, no sign
  Overlay: number = 0 // OverlayType, 1 byte
  OverlayData: number = 0 // 8 bits, no sign
  Smudge: number = 0 // SmudgeType, 1 byte
  SmudgeData: number = 0 // 8 bits, no sign
  Owner: number = 0 // HousesType, 1 byte
  InfType: number = 0 // HousesType, 1 byte
  OccupierPtr: ObjectClass | null = null
  Overlapper: (ObjectClass | null)[] = Array.from({ length: 3 }, () => null)
  /** The C++ `Flag.Composite`, 8 bits, one for each part of the cell that is taken or soon will be: center 1, NW 2, NE 4, SW 8, SE 16, vehicle 32, monolith 64, building 128. */
  Flag: number = 0
  Land: number = 0 // LandType, 1 byte

  // cell.cpp:131
  Construct_Cell(): void {
    throw new Untranslated('CellClass::CellClass')
  }

  // cell.cpp:2313
  Cell_Occupier(): ObjectClass | null {
    throw new Untranslated('CellClass::Cell_Occupier')
  }

  // cell.cpp:1517
  static Spot_Index(coord: number): number {
    throw new Untranslated('CellClass::Spot_Index')
  }

  // cell.h:182
  Is_Spot_Free(spot_index: number): boolean {
    throw new Untranslated('CellClass::Is_Spot_Free')
  }

  // cell.cpp:1568
  Closest_Free_Spot(coord: number, any: boolean = false): number {
    throw new Untranslated('CellClass::Closest_Free_Spot')
  }

  // cell.h:184
  Free_Spot(): number {
    throw new Untranslated('CellClass::Free_Spot')
  }

  // cell.cpp:429
  Is_Generally_Clear(): boolean {
    throw new Untranslated('CellClass::Is_Generally_Clear')
  }

  // cell.h:186
  As_Target(): number {
    throw new Untranslated('CellClass::As_Target')
  }

  // cell.cpp:277
  Cell_Building(): BuildingClass | null {
    throw new Untranslated('CellClass::Cell_Building')
  }

  // cell.cpp:1724
  Adjacent_Cell(face: number): CellClass {
    throw new Untranslated('CellClass::Adjacent_Cell')
  }

  // cell.cpp:1376
  Cell_Coord(): number {
    throw new Untranslated('CellClass::Cell_Coord')
  }

  // cell.cpp:161
  Cell_Color(override: boolean = false): number {
    throw new Untranslated('CellClass::Cell_Color')
  }

  // function.h:963
  Cell_Number(): number {
    throw new Untranslated('CellClass::Cell_Number')
  }

  // cell.h:193
  Land_Type(): number {
    throw new Untranslated('CellClass::Land_Type')
  }

  // cell.cpp:244
  Cell_Find_Object(rtti: number): ObjectClass | null {
    throw new Untranslated('CellClass::Cell_Find_Object')
  }

  // cell.cpp:329
  Cell_Object(x: number = 0, y: number = 0): ObjectClass | null {
    throw new Untranslated('CellClass::Cell_Object')
  }

  // cell.cpp:196
  Cell_Techno(x: number = 0, y: number = 0): TechnoClass | null {
    throw new Untranslated('CellClass::Cell_Techno')
  }

  // cell.cpp:301
  Cell_Terrain(): TerrainClass | null {
    throw new Untranslated('CellClass::Cell_Terrain')
  }

  // cell.cpp:778
  Cell_Unit(): UnitClass | null {
    throw new Untranslated('CellClass::Cell_Unit')
  }

  // cell.cpp:801
  Cell_Infantry(): InfantryClass | null {
    throw new Untranslated('CellClass::Cell_Infantry')
  }

  // cell.cpp:1491
  Get_Trigger(): TriggerClass | null {
    throw new Untranslated('CellClass::Get_Trigger')
  }

  // cell.cpp:1659
  Clear_Icon(): number {
    throw new Untranslated('CellClass::Clear_Icon')
  }

  // cell.cpp:1843
  Goodie_Check(object: FootClass | null): boolean {
    throw new Untranslated('CellClass::Goodie_Check')
  }

  // cell.h:203
  Fetch_Occupier(): ObjectClass | null {
    throw new Untranslated('CellClass::Fetch_Occupier')
  }

  // cell.cpp:551
  Occupy_Down(object: ObjectClass | null): void {
    throw new Untranslated('CellClass::Occupy_Down')
  }

  // cell.cpp:624
  Occupy_Up(object: ObjectClass | null): void {
    throw new Untranslated('CellClass::Occupy_Up')
  }

  // cell.cpp:695
  Overlap_Down(object: ObjectClass | null): void {
    throw new Untranslated('CellClass::Overlap_Down')
  }

  // cell.cpp:751
  Overlap_Up(object: ObjectClass | null): void {
    throw new Untranslated('CellClass::Overlap_Up')
  }

  // cell.cpp:2229
  Flag_Place(house: number): boolean {
    throw new Untranslated('CellClass::Flag_Place')
  }

  // cell.cpp:2256
  Flag_Remove(): boolean {
    throw new Untranslated('CellClass::Flag_Remove')
  }

  // iomap.cpp:87
  Should_Save(): boolean {
    throw new Untranslated('CellClass::Should_Save')
  }

  // cell.cpp:830
  Draw_It(x: number, y: number, draw_type: number = 0): void {
    throw new Untranslated('CellClass::Draw_It') // drawing
  }

  // cell.cpp:372
  Redraw_Objects(forced: boolean = false): void {
    throw new Untranslated('CellClass::Redraw_Objects')
  }

  // cell.cpp:2285
  Shimmer(): void {
    throw new Untranslated('CellClass::Shimmer')
  }

  // cell.cpp:1788
  Tiberium_Adjust(pregame: boolean = false): number {
    throw new Untranslated('CellClass::Tiberium_Adjust')
  }

  // cell.cpp:1306
  Wall_Update(): void {
    throw new Untranslated('CellClass::Wall_Update')
  }

  // cell.cpp:1083
  Concrete_Calc(): void {
    throw new Untranslated('CellClass::Concrete_Calc')
  }

  // cell.cpp:485
  Recalc_Attributes(): void {
    throw new Untranslated('CellClass::Recalc_Attributes')
  }

  // cell.cpp:1398
  Reduce_Tiberium(levels: number): number {
    throw new Untranslated('CellClass::Reduce_Tiberium')
  }

  // cell.cpp:1434
  Reduce_Wall(damage: number): number {
    throw new Untranslated('CellClass::Reduce_Wall')
  }

  // cell.cpp:1686
  Incoming(threat: number = 0, forced: boolean = false): void {
    throw new Untranslated('CellClass::Incoming')
  }

  // cell.cpp:1750
  Adjust_Threat(house: number, threat_value: number): void {
    throw new Untranslated('CellClass::Adjust_Threat')
  }
}

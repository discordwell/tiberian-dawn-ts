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

// Translated to TypeScript and changed: TERRAIN.CPP and its header.

import {
  DIR_N, FACING_NONE, MARK_CHANGE, ObjectClass, StageClass, Terrains, Untranslated, type ObjectTypeClass, type Ref, type TechnoClass, type TerrainTypeClass,
} from './all.ts'

export class TerrainClass extends ObjectClass {
  Stage = new StageClass()
  Class: TerrainTypeClass = null!
  IsOnFire: boolean = false
  IsCrumbling: boolean = false
  IsBlossoming: boolean = false
  IsBarnacled: boolean = false
  IsSporing: boolean = false

  /** C++ new: null when the heap is full. The C++ then does not evaluate the arguments: where one draws a random number, the caller asks Terrains.Avail() first. */
  static New(type: number, cell: number): TerrainClass | null {
    const object = Terrains.Allocate()
    if (object === null) return null
    object.IsActive = true
    object.Construct_Terrain(type, cell)
    return object
  }

  // terrain.cpp:285
  Construct_Terrain(type: number, cell: number): void {
    throw new Untranslated('TerrainClass::TerrainClass')
  }

  // terrain.cpp:123
  Destruct_Terrain(): void {
    throw new Untranslated('TerrainClass::~TerrainClass')
  }

  /** C++ delete. */
  override Delete(): void {
    this.Destruct_Terrain()
    this.IsActive = false
    Terrains.Free(this)
  }

  // terrain.h:65
  override What_Am_I(): number {
    throw new Untranslated('TerrainClass::What_Am_I')
  }

  // terrain.cpp:414
  static override Init(): void {
    throw new Untranslated('TerrainClass::Init')
  }

  // terrain.cpp:676
  Start_To_Crumble(): void {
    throw new Untranslated('TerrainClass::Start_To_Crumble')
  }

  // terrain.h:77
  override Class_Of(): ObjectTypeClass {
    throw new Untranslated('TerrainClass::Class_Of')
  }

  // terrain.cpp:727
  override Center_Coord(): number {
    throw new Untranslated('TerrainClass::Center_Coord')
  }

  // terrain.h:84
  override Render_Coord(): number {
    throw new Untranslated('TerrainClass::Render_Coord')
  }

  // terrain.h:85
  override Sort_Y(): number {
    throw new Untranslated('TerrainClass::Sort_Y')
  }

  // terrain.h:86
  override Target_Coord(): number {
    throw new Untranslated('TerrainClass::Target_Coord')
  }

  // terrain.cpp:651
  override Unlimbo(coord: number, dir: number = DIR_N): boolean {
    throw new Untranslated('TerrainClass::Unlimbo')
  }

  // terrain.cpp:702
  override Limbo(): boolean {
    throw new Untranslated('TerrainClass::Limbo')
  }

  // terrain.cpp:443
  override Can_Enter_Cell(cell: number, facing: number = FACING_NONE): number {
    throw new Untranslated('TerrainClass::Can_Enter_Cell')
  }

  // terrain.cpp:368
  override Draw_It(x: number, y: number, window: number): void {
    throw new Untranslated('TerrainClass::Draw_It') // drawing
  }

  // terrain.cpp:321
  override Mark(mark: number = MARK_CHANGE): boolean {
    throw new Untranslated('TerrainClass::Mark')
  }

  // terrain.cpp:777
  Radar_Icon(cell: number): Uint8Array | null {
    throw new Untranslated('TerrainClass::Radar_Icon')
  }

  // terrain.h:106
  override Clicked_As_Target(arg0: number): void {
    throw new Untranslated('TerrainClass::Clicked_As_Target')
  }

  // terrain.cpp:512
  override Fire_Out(): void {
    throw new Untranslated('TerrainClass::Fire_Out')
  }

  // terrain.cpp:477
  override Catch_Fire(): boolean {
    throw new Untranslated('TerrainClass::Catch_Fire')
  }

  // terrain.cpp:152
  override Take_Damage(damage: Ref<number>, distance: number, warhead: number, source: TechnoClass | null): number {
    throw new Untranslated('TerrainClass::Take_Damage')
  }

  // terrain.cpp:211
  override As_Target(): number {
    throw new Untranslated('TerrainClass::As_Target')
  }

  // terrain.cpp:543
  override AI(): void {
    throw new Untranslated('TerrainClass::AI')
  }

  // terrain.cpp:820
  static Read_INI(buffer: string | null): void {
    throw new Untranslated('TerrainClass::Read_INI')
  }

  // terrain.h:133
  static INI_Name(): string | null {
    throw new Untranslated('TerrainClass::INI_Name')
  }
}

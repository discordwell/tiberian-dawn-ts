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

// Translated to TypeScript and changed: UNIT.CPP and its header.

import {
  DIR_N, FACING_NONE, TarComClass, Units, Untranslated, type ObjectClass, type RadioClass, type Ref, type TechnoClass,
} from './all.ts'

export class UnitClass extends TarComClass {
  Flagged: number = 0 // HousesType, 1 byte

  /** C++ new: null when the heap is full. The C++ then does not evaluate the arguments: where one draws a random number, the caller asks Units.Avail() first. */
  static New(classid: number, house: number): UnitClass | null {
    const object = Units.Allocate()
    if (object === null) return null
    object.IsActive = true
    object.Construct_Unit(classid, house)
    return object
  }

  // unit.cpp:1115
  Construct_Unit(classid: number, house: number): void {
    throw new Untranslated('UnitClass::UnitClass')
  }

  // unit.cpp:1080
  Destruct_Unit(): void {
    throw new Untranslated('UnitClass::~UnitClass')
  }

  /** C++ delete. */
  override Delete(): void {
    this.Destruct_Unit()
    this.IsActive = false
    Units.Free(this)
  }

  // unit.cpp:4050
  override What_Am_I(): number {
    throw new Untranslated('UnitClass::What_Am_I')
  }

  // unit.cpp:3002
  static override Init(): void {
    throw new Untranslated('UnitClass::Init')
  }

  // unit.cpp:1427
  Goto_Clear_Spot(): boolean {
    throw new Untranslated('UnitClass::Goto_Clear_Spot')
  }

  // unit.cpp:1495
  Try_To_Deploy(): boolean {
    throw new Untranslated('UnitClass::Try_To_Deploy')
  }

  // unit.cpp:2084
  Tiberium_Check(center: Ref<number>, x: number, y: number): boolean {
    throw new Untranslated('UnitClass::Tiberium_Check')
  }

  // unit.cpp:3837
  Flag_Attach(house: number): boolean {
    throw new Untranslated('UnitClass::Flag_Attach')
  }

  // unit.cpp:3864
  Flag_Remove(): boolean {
    throw new Untranslated('UnitClass::Flag_Remove')
  }

  // unit.cpp:1273
  Find_LZ(): void {
    throw new Untranslated('UnitClass::Find_LZ')
  }

  // unit.cpp:1307
  Unload_Hovercraft_Process(): boolean {
    throw new Untranslated('UnitClass::Unload_Hovercraft_Process')
  }

  // unit.cpp:2107
  Goto_Tiberium(): boolean {
    throw new Untranslated('UnitClass::Goto_Tiberium')
  }

  // unit.cpp:2169
  Harvesting(): boolean {
    throw new Untranslated('UnitClass::Harvesting')
  }

  // unit.cpp:3944
  APC_Close_Door(): void {
    throw new Untranslated('UnitClass::APC_Close_Door')
  }

  // unit.cpp:3965
  APC_Open_Door(): void {
    throw new Untranslated('UnitClass::APC_Open_Door')
  }

  // unit.cpp:3407
  override Can_Player_Move(): boolean {
    throw new Untranslated('UnitClass::Can_Player_Move')
  }

  // unit.cpp:3917
  override Pip_Count(): number {
    throw new Untranslated('UnitClass::Pip_Count')
  }

  // unit.cpp:4021
  override Crew_Type(): number {
    throw new Untranslated('UnitClass::Crew_Type')
  }

  // unit.cpp:354
  override Sort_Y(): number {
    throw new Untranslated('UnitClass::Sort_Y')
  }

  // unit.cpp:727
  override Unlimbo(coord: number, dir: number = DIR_N): boolean {
    throw new Untranslated('UnitClass::Unlimbo')
  }

  // unit.cpp:3186
  override Limbo(): boolean {
    throw new Untranslated('UnitClass::Limbo')
  }

  // unit.cpp:3995
  override Remap_Table(): Uint8Array | null {
    throw new Untranslated('UnitClass::Remap_Table')
  }

  // unit.cpp:2592
  override Look(incremental: boolean = false): void {
    throw new Untranslated('UnitClass::Look')
  }

  // unit.cpp:2623
  override Overlap_List(): readonly number[] | null {
    throw new Untranslated('UnitClass::Overlap_List')
  }

  // unit.cpp:1853
  override Draw_It(x: number, y: number, window: number): void {
    throw new Untranslated('UnitClass::Draw_It') // drawing
  }

  // unit.cpp:3380
  override What_Action_Cell(cell: number): number {
    throw new Untranslated('UnitClass::What_Action')
  }

  // unit.cpp:3323
  override What_Action_Object(object: ObjectClass | null): number {
    throw new Untranslated('UnitClass::What_Action')
  }

  // unit.cpp:1152
  override Active_Click_With_Actiontype_Object(action: number, object: ObjectClass | null): void {
    throw new Untranslated('UnitClass::Active_Click_With')
  }

  // unit.cpp:1175
  override Active_Click_With_Actiontype_Cell(action: number, cell: number): void {
    throw new Untranslated('UnitClass::Active_Click_With')
  }

  // unit.cpp:3210
  override Response_Select(): void {
    throw new Untranslated('UnitClass::Response_Select')
  }

  // unit.cpp:3247
  override Response_Move(): void {
    throw new Untranslated('UnitClass::Response_Move')
  }

  // unit.cpp:3284
  override Response_Attack(): void {
    throw new Untranslated('UnitClass::Response_Attack')
  }

  // unit.cpp:3030
  override Target_Coord(): number {
    throw new Untranslated('UnitClass::Target_Coord')
  }

  // unit.cpp:810
  override Take_Damage(damage: Ref<number>, distance: number, warhead: number, source: TechnoClass | null = null): number {
    throw new Untranslated('UnitClass::Take_Damage')
  }

  // unit.cpp:282
  override As_Target(): number {
    throw new Untranslated('UnitClass::As_Target')
  }

  // unit.cpp:3891
  override Stun(): void {
    throw new Untranslated('UnitClass::Stun')
  }

  // unit.cpp:3102
  override Stop_Driver(): boolean {
    throw new Untranslated('UnitClass::Stop_Driver')
  }

  // unit.cpp:3160
  override Start_Driver(headto: Ref<number>): boolean {
    throw new Untranslated('UnitClass::Start_Driver')
  }

  // unit.cpp:3719
  override Desired_Load_Dir(passenger: ObjectClass | null, moveto: Ref<number>): number {
    throw new Untranslated('UnitClass::Desired_Load_Dir')
  }

  // unit.cpp:585
  override Receive_Message(from: RadioClass | null, message: number, param: Ref<number>): number {
    throw new Untranslated('UnitClass::Receive_Message')
  }

  // unit.cpp:379
  override AI(): void {
    throw new Untranslated('UnitClass::AI')
  }

  // unit.cpp:3811
  override Mission_Attack(): number {
    throw new Untranslated('UnitClass::Mission_Attack')
  }

  // unit.cpp:2225
  override Mission_Unload(): number {
    throw new Untranslated('UnitClass::Mission_Unload')
  }

  // unit.cpp:3634
  override Mission_Guard(): number {
    throw new Untranslated('UnitClass::Mission_Guard')
  }

  // unit.cpp:2389
  override Mission_Harvest(): number {
    throw new Untranslated('UnitClass::Mission_Harvest')
  }

  // unit.cpp:2517
  override Mission_Hunt(): number {
    throw new Untranslated('UnitClass::Mission_Hunt')
  }

  // unit.cpp:3676
  override Mission_Move(): number {
    throw new Untranslated('UnitClass::Mission_Move')
  }

  // unit.cpp:533
  override Can_Fire(target: number, which: number): number {
    throw new Untranslated('UnitClass::Can_Fire')
  }

  // unit.cpp:1198
  override Enter_Idle_Mode(initial: boolean = false): void {
    throw new Untranslated('UnitClass::Enter_Idle_Mode')
  }

  // unit.cpp:2772
  override Can_Enter_Cell(cell: number, facing: number = FACING_NONE): number {
    throw new Untranslated('UnitClass::Can_Enter_Cell')
  }

  // unit.cpp:1594
  override Per_Cell_Process(center: boolean): void {
    throw new Untranslated('UnitClass::Per_Cell_Process')
  }

  // unit.cpp:3058
  override Scatter(threat: number, forced: boolean = false): void {
    throw new Untranslated('UnitClass::Scatter')
  }

  // unit.cpp:3581
  Exit_Repair(): void {
    throw new Untranslated('UnitClass::Exit_Repair')
  }

  // unit.cpp:3433
  static Read_INI(buffer: string | null): void {
    throw new Untranslated('UnitClass::Read_INI')
  }

  // unit.h:183
  static INI_Name(): string | null {
    throw new Untranslated('UnitClass::INI_Name')
  }
}

// unit.cpp:159
export function Recoil_Adjust(dir: number, x: Ref<number>, y: Ref<number>): void {
  throw new Untranslated('Recoil_Adjust')
}

// unit.cpp:222
export function Turret_Adjust(dir: number, x: Ref<number>, y: Ref<number>): void {
  throw new Untranslated('Turret_Adjust')
}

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

// Translated to TypeScript and changed: INFANTRY.CPP and its header.

import {
  type DoStruct, FACING_NONE, FootClass, Infantry, TCountDownTimerClass, Untranslated, type BulletClass, type InfantryTypeClass, type ObjectClass, type ObjectTypeClass, type RadioClass, type Ref, type TechnoClass,
} from './all.ts'

export class InfantryClass extends FootClass {
  Class: InfantryTypeClass = null!
  Doing: number = 0 // DoType, 1 byte
  Comment = new TCountDownTimerClass()
  IsTechnician: boolean = false
  IsStoked: boolean = false
  IsProne: boolean = false
  IsBoxing: boolean = false
  Fear: number = 0 // 8 bits, no sign
  static HumanShape = new Int32Array(32)
  /** By DoType: a table, to be filled in. */
  static readonly MasterDoControls: readonly DoStruct[] = []

  /** C++ new: null when the heap is full. The C++ then does not evaluate the arguments: where one draws a random number, the caller asks Infantry.Avail() first. */
  static New(classid: number, house: number): InfantryClass | null {
    const object = Infantry.Allocate()
    if (object === null) return null
    object.IsActive = true
    object.Construct_Infantry(classid, house)
    return object
  }

  // infantry.cpp:241
  Construct_Infantry(classid: number, house: number): void {
    throw new Untranslated('InfantryClass::InfantryClass')
  }

  // infantry.cpp:295
  Destruct_Infantry(): void {
    throw new Untranslated('InfantryClass::~InfantryClass')
  }

  /** C++ delete. */
  override Delete(): void {
    this.Destruct_Infantry()
    this.IsActive = false
    Infantry.Free(this)
  }

  // infantry.cpp:3199
  override What_Am_I(): number {
    throw new Untranslated('InfantryClass::What_Am_I')
  }

  // infantry.cpp:818
  static override Init(): void {
    throw new Untranslated('InfantryClass::Init')
  }

  // infantry.cpp:880
  override Assign_Destination(target: number): void {
    throw new Untranslated('InfantryClass::Assign_Destination')
  }

  // infantry.cpp:3217
  override Is_Infantry(): boolean {
    throw new Untranslated('InfantryClass::Is_Infantry')
  }

  // infantry.cpp:3211
  override Class_Of(): ObjectTypeClass {
    throw new Untranslated('InfantryClass::Class_Of')
  }

  // infantry.cpp:3161
  override Full_Name(): number {
    throw new Untranslated('InfantryClass::Full_Name')
  }

  // infantry.cpp:2645
  override Fire_Coord(which: number): number {
    throw new Untranslated('InfantryClass::Fire_Coord')
  }

  // infantry.cpp:2353
  override Unlimbo(coord: number, facing: number): boolean {
    throw new Untranslated('InfantryClass::Unlimbo')
  }

  // infantry.cpp:2242
  override Limbo(): boolean {
    throw new Untranslated('InfantryClass::Limbo')
  }

  // infantry.cpp:771
  override Detach(target: number, all: boolean): void {
    throw new Untranslated('InfantryClass::Detach')
  }

  // infantry.cpp:1726
  override Overlap_List(): readonly number[] | null {
    throw new Untranslated('InfantryClass::Overlap_List')
  }

  // infantry.cpp:567
  override Draw_It(x: number, y: number, window: number): void {
    throw new Untranslated('InfantryClass::Draw_It') // drawing
  }

  // infantry.cpp:848
  override Look(incremental: boolean = false): void {
    throw new Untranslated('InfantryClass::Look')
  }

  // infantry.cpp:2464
  override Response_Select(): void {
    throw new Untranslated('InfantryClass::Response_Select')
  }

  // infantry.cpp:2527
  override Response_Move(): void {
    throw new Untranslated('InfantryClass::Response_Move')
  }

  // infantry.cpp:2589
  override Response_Attack(): void {
    throw new Untranslated('InfantryClass::Response_Attack')
  }

  // infantry.cpp:3036
  override Active_Click_With_Actiontype_Object(action: number, object: ObjectClass | null): void {
    throw new Untranslated('InfantryClass::Active_Click_With')
  }

  // infantry.cpp:3076
  Made_A_Kill(): number {
    throw new Untranslated('InfantryClass::Made_A_Kill')
  }

  // infantry.cpp:2796
  override What_Action_Object(object: ObjectClass | null): number {
    throw new Untranslated('InfantryClass::What_Action')
  }

  // infantry.cpp:3205
  override What_Action_Cell(cell: number): number {
    throw new Untranslated('InfantryClass::What_Action')
  }

  // infantry.cpp:2768
  override Assign_Mission(order: number): void {
    throw new Untranslated('InfantryClass::Assign_Mission')
  }

  // infantry.cpp:2273
  override Fire_At(target: number, which: number): BulletClass | null {
    throw new Untranslated('InfantryClass::Fire_At')
  }

  // infantry.cpp:377
  override Take_Damage(damage: Ref<number>, distance: number, warhead: number, source: TechnoClass | null = null): number {
    throw new Untranslated('InfantryClass::Take_Damage')
  }

  // infantry.cpp:796
  override As_Target(): number {
    throw new Untranslated('InfantryClass::As_Target')
  }

  // infantry.cpp:1752
  override Can_Fire(target: number, which: number): number {
    throw new Untranslated('InfantryClass::Can_Fire')
  }

  // infantry.cpp:960
  override Assign_Target(target: number): void {
    throw new Untranslated('InfantryClass::Assign_Target')
  }

  // infantry.cpp:2678
  override Receive_Message(from: RadioClass | null, message: number, param: Ref<number>): number {
    throw new Untranslated('InfantryClass::Receive_Message')
  }

  // infantry.cpp:2742
  override Rearm_Delay(second: boolean): number {
    throw new Untranslated('InfantryClass::Rearm_Delay')
  }

  // infantry.h:177
  Set_Occupy_Bit_Coordinate(coord: number): void {
    throw new Untranslated('InfantryClass::Set_Occupy_Bit')
  }

  // infantry.cpp:3099
  Set_Occupy_Bit_Cell_Int(cell: number, spot_index: number): void {
    throw new Untranslated('InfantryClass::Set_Occupy_Bit')
  }

  // infantry.h:179
  Clear_Occupy_Bit_Coordinate(coord: number): void {
    throw new Untranslated('InfantryClass::Clear_Occupy_Bit')
  }

  // infantry.cpp:3126
  Clear_Occupy_Bit_Cell_Int(cell: number, spot_index: number): void {
    throw new Untranslated('InfantryClass::Clear_Occupy_Bit')
  }

  // infantry.cpp:2124
  override Stop_Driver(): boolean {
    throw new Untranslated('InfantryClass::Stop_Driver')
  }

  // infantry.cpp:2169
  override Start_Driver(headto: Ref<number>): boolean {
    throw new Untranslated('InfantryClass::Start_Driver')
  }

  // infantry.cpp:994
  override AI(): void {
    throw new Untranslated('InfantryClass::AI')
  }

  // infantry.cpp:2405
  override Greatest_Threat(threat: number): number {
    throw new Untranslated('InfantryClass::Greatest_Threat')
  }

  // infantry.cpp:3187
  override Mission_Attack(): number {
    throw new Untranslated('InfantryClass::Mission_Attack')
  }

  // infantry.cpp:2866
  static Read_INI(buffer: string | null): void {
    throw new Untranslated('InfantryClass::Read_INI')
  }

  // infantry.h:208
  static INI_Name(): string | null {
    throw new Untranslated('InfantryClass::INI_Name')
  }

  // infantry.cpp:2051
  Do_Action(todo: number, force: boolean = false): boolean {
    throw new Untranslated('InfantryClass::Do_Action')
  }

  // infantry.cpp:1861
  override Random_Animate(): void {
    throw new Untranslated('InfantryClass::Random_Animate')
  }

  // infantry.cpp:1514
  override Can_Enter_Cell(cell: number, arg1: number = FACING_NONE): number {
    throw new Untranslated('InfantryClass::Can_Enter_Cell')
  }

  // infantry.cpp:640
  override Per_Cell_Process(center: boolean): void {
    throw new Untranslated('InfantryClass::Per_Cell_Process')
  }

  // infantry.cpp:1821
  override Enter_Idle_Mode(initial: boolean = false): void {
    throw new Untranslated('InfantryClass::Enter_Idle_Mode')
  }

  // infantry.cpp:1974
  override Scatter(threat: number, forced: boolean = false): void {
    throw new Untranslated('InfantryClass::Scatter')
  }
}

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

// Translated to TypeScript and changed: BUILDING.CPP and its header.

import {
  Buildings, DIR_N, FACING_NONE, TARGET_NONE, TCountDownTimerClass, TechnoClass, Untranslated, type BuildingTypeClass, type BulletClass, type FactoryClass, type HouseClass, type ObjectClass, type ObjectTypeClass, type RadioClass, type Ref,
} from './all.ts'

export class BuildingClass extends TechnoClass {
  Class: BuildingTypeClass = null!
  Factory: FactoryClass | null = null
  ActLike: number = 0 // HousesType, 1 byte
  IsReadyToCommence: boolean = false
  IsRepairing: boolean = false
  IsWrenchVisible: boolean = false
  IsGoingToBlow: boolean = false
  IsSurvivorless: boolean = false
  IsCharging: boolean = false
  IsCharged: boolean = false
  IsCaptured: boolean = false
  CountDown = new TCountDownTimerClass()
  BState: number = 0 // BStateType, 1 byte
  QueueBState: number = 0 // BStateType, 1 byte
  WhoLastHurtMe: number = 0 // HousesType, 1 byte
  WhomToRepay: number = 0 // TARGET
  LastStrength: number = 0
  PlacementDelay = new TCountDownTimerClass()
  static CenterOffset = new Uint32Array(9)

  /** C++ new: null when the heap is full. The C++ then does not evaluate the arguments: where one draws a random number, the caller asks Buildings.Avail() first. */
  static New(type: number, house: number): BuildingClass | null {
    const object = Buildings.Allocate()
    if (object === null) return null
    object.IsActive = true
    object.Construct_Building(type, house)
    return object
  }

  // building.cpp:1694
  Construct_Building(type: number, house: number): void {
    throw new Untranslated('BuildingClass::BuildingClass')
  }

  // building.cpp:1755
  Destruct_Building(): void {
    throw new Untranslated('BuildingClass::~BuildingClass')
  }

  /** C++ delete. */
  override Delete(): void {
    this.Destruct_Building()
    this.IsActive = false
    Buildings.Free(this)
  }

  // building.h:172
  override What_Am_I(): number {
    throw new Untranslated('BuildingClass::What_Am_I')
  }

  // building.cpp:1978
  static override Init(): void {
    throw new Untranslated('BuildingClass::Init')
  }

  // building.h:179
  Target_Scan(): number {
    throw new Untranslated('BuildingClass::Target_Scan')
  }

  // building.h:180
  Fetch_Anim_Control(): unknown {
    throw new Untranslated('BuildingClass::Fetch_Anim_Control')
  }

  // building.cpp:4885
  override Find_Exit_Cell(techno: TechnoClass | null): number {
    throw new Untranslated('BuildingClass::Find_Exit_Cell')
  }

  // building.cpp:4722
  override Crew_Type(): number {
    throw new Untranslated('BuildingClass::Crew_Type')
  }

  // building.cpp:4448
  override Pip_Count(): number {
    throw new Untranslated('BuildingClass::Pip_Count')
  }

  // building.h:188
  override Can_Player_Move(): boolean {
    throw new Untranslated('BuildingClass::Can_Player_Move')
  }

  // building.cpp:2739
  override What_Action_Object(object: ObjectClass | null): number {
    throw new Untranslated('BuildingClass::What_Action')
  }

  // building.cpp:2807
  override What_Action_Cell(cell: number): number {
    throw new Untranslated('BuildingClass::What_Action')
  }

  // building.cpp:3428
  override Can_Demolish(): boolean {
    throw new Untranslated('BuildingClass::Can_Demolish')
  }

  // building.h:192
  override Class_Of(): ObjectTypeClass {
    throw new Untranslated('BuildingClass::Class_Of')
  }

  // building.cpp:4691
  override Refund_Amount(): number {
    throw new Untranslated('BuildingClass::Refund_Amount')
  }

  // building.cpp:4517
  override Fire_Direction(): number {
    throw new Untranslated('BuildingClass::Fire_Direction')
  }

  // building.cpp:4639
  Power_Output(): number {
    throw new Untranslated('BuildingClass::Power_Output')
  }

  // building.cpp:3070
  override Docking_Coord(): number {
    throw new Untranslated('BuildingClass::Docking_Coord')
  }

  // building.cpp:2444
  override Fire_Coord(which: number): number {
    throw new Untranslated('BuildingClass::Fire_Coord')
  }

  // building.cpp:3063
  override Center_Coord(): number {
    throw new Untranslated('BuildingClass::Center_Coord')
  }

  // building.cpp:3371
  override Sort_Y(): number {
    throw new Untranslated('BuildingClass::Sort_Y')
  }

  // building.h:205
  override Target_Coord(): number {
    throw new Untranslated('BuildingClass::Target_Coord')
  }

  // building.cpp:4666
  override Detach(target: number, all: boolean): void {
    throw new Untranslated('BuildingClass::Detach')
  }

  // building.cpp:4761
  override Detach_All(all: boolean = true): void {
    throw new Untranslated('BuildingClass::Detach_All')
  }

  // building.cpp:2533
  Grand_Opening(captured: boolean = false): void {
    throw new Untranslated('BuildingClass::Grand_Opening')
  }

  // building.cpp:2208
  Update_Buildables(): void {
    throw new Untranslated('BuildingClass::Update_Buildables')
  }

  // building.cpp:3404
  override Can_Enter_Cell(cell: number, arg1: number = FACING_NONE): number {
    throw new Untranslated('BuildingClass::Can_Enter_Cell')
  }

  // building.cpp:1250
  override Unlimbo(coord: number, dir: number = DIR_N): boolean {
    throw new Untranslated('BuildingClass::Unlimbo')
  }

  // building.cpp:2302
  override Limbo(): boolean {
    throw new Untranslated('BuildingClass::Limbo')
  }

  // building.cpp:4923
  Passes_Proximity_Check(homecell: number): boolean {
    throw new Untranslated('BuildingClass::Passes_Proximity_Check')
  }

  // building.cpp:4543
  override Remap_Table(): Uint8Array | null {
    throw new Untranslated('BuildingClass::Remap_Table')
  }

  // building.cpp:2015
  override Exit_Object(base: TechnoClass | null): number {
    throw new Untranslated('BuildingClass::Exit_Object')
  }

  // building.cpp:463
  override Draw_It(x: number, y: number, window: number): void {
    throw new Untranslated('BuildingClass::Draw_It') // drawing
  }

  // building.cpp:665
  override Mark(mark: number): boolean {
    throw new Untranslated('BuildingClass::Mark')
  }

  // building.cpp:1608
  override Look(incremental: boolean = false): void {
    throw new Untranslated('BuildingClass::Look')
  }

  // building.cpp:2278
  override Fire_Out(): void {
    throw new Untranslated('BuildingClass::Fire_Out')
  }

  // building.cpp:2845
  Begin_Mode(bstate: number): void {
    throw new Untranslated('BuildingClass::Begin_Mode')
  }

  // building.cpp:1898
  override Active_Click_With_Actiontype_Object(action: number, object: ObjectClass | null): void {
    throw new Untranslated('BuildingClass::Active_Click_With')
  }

  // building.cpp:1928
  override Active_Click_With_Actiontype_Cell(action: number, cell: number): void {
    throw new Untranslated('BuildingClass::Active_Click_With')
  }

  // building.cpp:4471
  override Death_Announcement(source: TechnoClass | null = null): void {
    throw new Untranslated('BuildingClass::Death_Announcement')
  }

  // building.cpp:3102
  override Can_Fire(target: number, which: number): number {
    throw new Untranslated('BuildingClass::Can_Fire')
  }

  // building.cpp:2496
  override Greatest_Threat(threat: number): number {
    throw new Untranslated('BuildingClass::Greatest_Threat')
  }

  // building.cpp:1395
  override Take_Damage(damage: Ref<number>, distance: number, warhead: number, source: TechnoClass | null = null): number {
    throw new Untranslated('BuildingClass::Take_Damage')
  }

  // building.cpp:3042
  override As_Target(): number {
    throw new Untranslated('BuildingClass::As_Target')
  }

  // building.cpp:3205
  override Captured(newowner: HouseClass | null): boolean {
    throw new Untranslated('BuildingClass::Captured')
  }

  // building.cpp:4876
  override Hidden(): void {
    throw new Untranslated('BuildingClass::Hidden')
  }

  // building.cpp:4352
  override Revealed(house: HouseClass | null): boolean {
    throw new Untranslated('BuildingClass::Revealed')
  }

  // building.cpp:2624
  override Repair(control: number): void {
    throw new Untranslated('BuildingClass::Repair')
  }

  // building.cpp:2681
  override Sell_Back(control: number): void {
    throw new Untranslated('BuildingClass::Sell_Back')
  }

  // building.cpp:196
  override Receive_Message(from: RadioClass | null, message: number, param: Ref<number>): number {
    throw new Untranslated('BuildingClass::Receive_Message')
  }

  // building.cpp:849
  override AI(): void {
    throw new Untranslated('BuildingClass::AI')
  }

  // building.cpp:1953
  override Assign_Target(target: number): void {
    throw new Untranslated('BuildingClass::Assign_Target')
  }

  // building.cpp:3164
  Toggle_Primary(): boolean {
    throw new Untranslated('BuildingClass::Toggle_Primary')
  }

  // building.cpp:4849
  Flush_For_Placement(techno: TechnoClass | null, cell: number): boolean {
    throw new Untranslated('BuildingClass::Flush_For_Placement')
  }

  // building.cpp:4567
  override Mission_Unload(): number {
    throw new Untranslated('BuildingClass::Mission_Unload')
  }

  // building.cpp:4068
  override Mission_Repair(): number {
    throw new Untranslated('BuildingClass::Mission_Repair')
  }

  // building.cpp:3775
  override Mission_Attack(): number {
    throw new Untranslated('BuildingClass::Mission_Attack')
  }

  // building.cpp:3983
  override Mission_Harvest(): number {
    throw new Untranslated('BuildingClass::Mission_Harvest')
  }

  // building.cpp:3456
  override Mission_Guard(): number {
    throw new Untranslated('BuildingClass::Mission_Guard')
  }

  // building.cpp:3542
  override Mission_Construction(): number {
    throw new Untranslated('BuildingClass::Mission_Construction')
  }

  // building.cpp:3597
  override Mission_Deconstruction(): number {
    throw new Untranslated('BuildingClass::Mission_Deconstruction')
  }

  // building.cpp:4225
  override Mission_Missile(): number {
    throw new Untranslated('BuildingClass::Mission_Missile')
  }

  // building.cpp:4392
  override Enter_Idle_Mode(initial: boolean = false): void {
    throw new Untranslated('BuildingClass::Enter_Idle_Mode')
  }

  // building.cpp:2883
  static Read_INI(buffer: string | null): void {
    throw new Untranslated('BuildingClass::Read_INI')
  }

  // building.h:282
  static INI_Name(): string | null {
    throw new Untranslated('BuildingClass::INI_Name')
  }

  // building.cpp:4427
  Update_Specials(): void {
    throw new Untranslated('BuildingClass::Update_Specials')
  }

  // building.cpp:1783
  Drop_Debris(source: number = TARGET_NONE): void {
    throw new Untranslated('BuildingClass::Drop_Debris')
  }

  // building.cpp:770
  override Fire_At(target: number, which: number): BulletClass | null {
    throw new Untranslated('BuildingClass::Fire_At')
  }
}

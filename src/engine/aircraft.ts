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

// Translated to TypeScript and changed: AIRCRAFT.CPP and its header.

import {
  Aircraft, DIR_N, FACING_NONE, FacingClass, FlyClass, FootClass, MARK_CHANGE, TARGET_NONE, TCountDownTimerClass, Untranslated, type AircraftTypeClass, type BulletClass, type ObjectClass, type ObjectTypeClass, type RadioClass, type Ref, type TechnoClass,
} from './all.ts'

export class AircraftClass extends FootClass {
  Fly = new FlyClass()
  Class: AircraftTypeClass = null!
  SecondaryFacing = new FacingClass()
  IsLanding: boolean = false
  IsTakingOff: boolean = false
  IsHoming: boolean = false
  IsHovering: boolean = false
  Jitter: number = 0 // 8 bits, no sign
  Altitude: number = 0
  SightTimer = new TCountDownTimerClass()
  AttacksRemaining: number = 0 // 8 bits, with a sign

  /** C++ new: null when the heap is full. The C++ then does not evaluate the arguments: where one draws a random number, the caller asks Aircraft.Avail() first. */
  static New(classid: number, house: number): AircraftClass | null {
    const object = Aircraft.Allocate()
    if (object === null) return null
    object.IsActive = true
    object.Construct_Aircraft(classid, house)
    return object
  }

  // aircraft.cpp:223
  Construct_Aircraft(classid: number, house: number): void {
    throw new Untranslated('AircraftClass::AircraftClass')
  }

  // aircraft.cpp:3146
  Destruct_Aircraft(): void {
    throw new Untranslated('AircraftClass::~AircraftClass')
  }

  /** C++ delete. */
  override Delete(): void {
    this.Destruct_Aircraft()
    this.IsActive = false
    Aircraft.Free(this)
  }

  // aircraft.h:63
  override What_Am_I(): number {
    throw new Untranslated('AircraftClass::What_Am_I')
  }

  // aircraft.cpp:966
  static override Init(): void {
    throw new Untranslated('AircraftClass::Init')
  }

  // aircraft.cpp:2180
  override Mission_Attack(): number {
    throw new Untranslated('AircraftClass::Mission_Attack')
  }

  // aircraft.cpp:994
  override Mission_Unload(): number {
    throw new Untranslated('AircraftClass::Mission_Unload')
  }

  // aircraft.cpp:581
  override Mission_Hunt(): number {
    throw new Untranslated('AircraftClass::Mission_Hunt')
  }

  // aircraft.cpp:1366
  override Mission_Retreat(): number {
    throw new Untranslated('AircraftClass::Mission_Retreat')
  }

  // aircraft.cpp:1598
  override Mission_Move(): number {
    throw new Untranslated('AircraftClass::Mission_Move')
  }

  // aircraft.cpp:2926
  override Mission_Enter(): number {
    throw new Untranslated('AircraftClass::Mission_Enter')
  }

  // aircraft.cpp:3264
  override Mission_Guard(): number {
    throw new Untranslated('AircraftClass::Mission_Guard')
  }

  // aircraft.cpp:3382
  override Mission_Guard_Area(): number {
    throw new Untranslated('AircraftClass::Mission_Guard_Area')
  }

  // aircraft.cpp:2661
  Process_Take_Off(): boolean {
    throw new Untranslated('AircraftClass::Process_Take_Off')
  }

  // aircraft.cpp:2710
  Process_Landing(): boolean {
    throw new Untranslated('AircraftClass::Process_Landing')
  }

  // aircraft.cpp:1874
  Process_Fly_To(slowdown: boolean): number {
    throw new Untranslated('AircraftClass::Process_Fly_To')
  }

  // aircraft.cpp:3236
  override Threat_Range(control: number): number {
    throw new Untranslated('AircraftClass::Threat_Range')
  }

  // aircraft.cpp:3208
  override Rearm_Delay(second: boolean): number {
    throw new Untranslated('AircraftClass::Rearm_Delay')
  }

  // aircraft.cpp:2746
  override Can_Enter_Cell(cell: number, facing: number = FACING_NONE): number {
    throw new Untranslated('AircraftClass::Can_Enter_Cell')
  }

  // aircraft.cpp:1313
  override In_Which_Layer(): number {
    throw new Untranslated('AircraftClass::In_Which_Layer')
  }

  // aircraft.h:91
  override Class_Of(): ObjectTypeClass {
    throw new Untranslated('AircraftClass::Class_Of')
  }

  // aircraft.cpp:2087
  override What_Action_Object(target: ObjectClass | null): number {
    throw new Untranslated('AircraftClass::What_Action')
  }

  // aircraft.cpp:2124
  override What_Action_Cell(cell: number): number {
    throw new Untranslated('AircraftClass::What_Action')
  }

  // aircraft.cpp:2631
  override Desired_Load_Dir(object: ObjectClass | null, moveto: Ref<number>): number {
    throw new Untranslated('AircraftClass::Desired_Load_Dir')
  }

  // aircraft.cpp:2891
  override Pip_Count(): number {
    throw new Untranslated('AircraftClass::Pip_Count')
  }

  // aircraft.cpp:2783
  Good_Fire_Location(target: number): number {
    throw new Untranslated('AircraftClass::Good_Fire_Location')
  }

  // aircraft.cpp:2854
  Cell_Seems_Ok(cell: number, strict: boolean = false): boolean {
    throw new Untranslated('AircraftClass::Cell_Seems_Ok')
  }

  // aircraft.cpp:2154
  Pose_Dir(): number {
    throw new Untranslated('AircraftClass::Pose_Dir')
  }

  // aircraft.cpp:3048
  Good_LZ(): number {
    throw new Untranslated('AircraftClass::Good_LZ')
  }

  // aircraft.cpp:3124
  override Fire_Direction(): number {
    throw new Untranslated('AircraftClass::Fire_Direction')
  }

  // aircraft.cpp:1274
  Is_LZ_Clear(target: number): boolean {
    throw new Untranslated('AircraftClass::Is_LZ_Clear')
  }

  // aircraft.cpp:2392
  New_LZ(oldlz: number): number {
    throw new Untranslated('AircraftClass::New_LZ')
  }

  // aircraft.cpp:1342
  override Sort_Y(): number {
    throw new Untranslated('AircraftClass::Sort_Y')
  }

  // aircraft.cpp:2442
  override Fire_Coord(which: number): number {
    throw new Untranslated('AircraftClass::Fire_Coord')
  }

  // aircraft.cpp:2449
  override Target_Coord(): number {
    throw new Untranslated('AircraftClass::Target_Coord')
  }

  // aircraft.cpp:282
  override Unlimbo(coord: number, dir: number = DIR_N): boolean {
    throw new Untranslated('AircraftClass::Unlimbo')
  }

  // aircraft.cpp:1444
  override Exit_Object(unit: TechnoClass | null): number {
    throw new Untranslated('AircraftClass::Exit_Object')
  }

  // aircraft.cpp:901
  override Mark(mark: number = MARK_CHANGE): boolean {
    throw new Untranslated('AircraftClass::Mark')
  }

  // aircraft.cpp:931
  override Overlap_List(): readonly number[] | null {
    throw new Untranslated('AircraftClass::Overlap_List')
  }

  // aircraft.cpp:336
  override Draw_It(x: number, y: number, window: number): void {
    throw new Untranslated('AircraftClass::Draw_It') // drawing
  }

  // aircraft.cpp:3102
  override Set_Speed(speed: number): void {
    throw new Untranslated('AircraftClass::Set_Speed')
  }

  // aircraft.cpp:1976
  override Active_Click_With_Actiontype_Object(action: number, object: ObjectClass | null): void {
    throw new Untranslated('AircraftClass::Active_Click_With')
  }

  // aircraft.cpp:2013
  override Active_Click_With_Actiontype_Cell(action: number, cell: number): void {
    throw new Untranslated('AircraftClass::Active_Click_With')
  }

  // aircraft.cpp:2056
  override Player_Assign_Mission(mission: number, target: number = TARGET_NONE, destination: number = TARGET_NONE): void {
    throw new Untranslated('AircraftClass::Player_Assign_Mission')
  }

  // aircraft.cpp:3481
  override Response_Select(): void {
    throw new Untranslated('AircraftClass::Response_Select')
  }

  // aircraft.cpp:3449
  override Response_Move(): void {
    throw new Untranslated('AircraftClass::Response_Move')
  }

  // aircraft.cpp:3418
  override Response_Attack(): void {
    throw new Untranslated('AircraftClass::Response_Attack')
  }

  // aircraft.cpp:1546
  override Take_Damage(damage: Ref<number>, distance: number, warhead: number, source: TechnoClass | null): number {
    throw new Untranslated('AircraftClass::Take_Damage')
  }

  // aircraft.cpp:1497
  override Fire_At(target: number, which: number): BulletClass | null {
    throw new Untranslated('AircraftClass::Fire_At')
  }

  // aircraft.cpp:150
  override As_Target(): number {
    throw new Untranslated('AircraftClass::As_Target')
  }

  // aircraft.cpp:681
  override AI(): void {
    throw new Untranslated('AircraftClass::AI')
  }

  // aircraft.cpp:1773
  override Enter_Idle_Mode(initial: boolean = false): void {
    throw new Untranslated('AircraftClass::Enter_Idle_Mode')
  }

  // aircraft.cpp:2477
  override Receive_Message(from: RadioClass | null, message: number, param: Ref<number>): number {
    throw new Untranslated('AircraftClass::Receive_Message')
  }

  // aircraft.cpp:3179
  override Scatter(threat: number, forced: boolean = false): void {
    throw new Untranslated('AircraftClass::Scatter')
  }

  // aircraft.cpp:455
  static Read_INI(buffer: string | null): void {
    throw new Untranslated('AircraftClass::Read_INI')
  }

  // aircraft.h:169
  static INI_Name(): string | null {
    throw new Untranslated('AircraftClass::INI_Name')
  }
}

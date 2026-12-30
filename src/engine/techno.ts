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

// Translated to TypeScript and changed: TECHNO.CPP and its header.

import {
  CargoClass, CrewClass, DIR_N, DoorClass, FacingClass, FlasherClass, RadioClass, StageClass, TARGET_NONE, THREAT_NORMAL, Untranslated, type BuildingClass, type BulletClass, type HouseClass, type ObjectClass, type Ref, type TechnoTypeClass,
} from './all.ts'

export class TechnoClass extends RadioClass {
  Flasher = new FlasherClass()
  Stage = new StageClass()
  Cargo = new CargoClass()
  Door = new DoorClass()
  Crew = new CrewClass()
  IsTickedOff: boolean = false
  IsCloakable: boolean = false
  IsLeader: boolean = false
  IsALoaner: boolean = false
  IsLocked: boolean = false
  IsInRecoilState: boolean = false
  IsTethered: boolean = false
  IsOwnedByPlayer: boolean = false
  IsDiscoveredByPlayer: boolean = false
  IsDiscoveredByComputer: boolean = false
  IsALemon: boolean = false
  IsSecondShot: boolean = false
  House: HouseClass = null!
  Cloak: number = 0 // CloakType, 1 byte
  CloakingDevice = new StageClass()
  TarCom: number = 0 // TARGET
  SuspendedTarCom: number = 0 // TARGET
  PrimaryFacing = new FacingClass()
  Arm: number = 0 // 8 bits, no sign
  Ammo: number = 0
  PurchasePrice: number = 0
  static BodyShape = new Int32Array(32)

  // techno.cpp:458
  Construct_Techno_Void(): void {
    throw new Untranslated('TechnoClass::TechnoClass')
  }

  // techno.cpp:757
  Construct_Techno(house: number): void {
    throw new Untranslated('TechnoClass::TechnoClass')
  }

  // techno.h:198
  Destruct_Techno(): void {
    throw new Untranslated('TechnoClass::~TechnoClass')
  }

  // techno.cpp:3985
  Refund_Amount(): number {
    throw new Untranslated('TechnoClass::Refund_Amount')
  }

  // techno.cpp:3964
  Find_Exit_Cell(techno: TechnoClass | null): number {
    throw new Untranslated('TechnoClass::Find_Exit_Cell')
  }

  // techno.cpp:3903
  Find_Docking_Bay(b: number, friendly: boolean): BuildingClass | null {
    throw new Untranslated('TechnoClass::Find_Docking_Bay')
  }

  // techno.cpp:3196
  Threat_Range(control: number): number {
    throw new Untranslated('TechnoClass::Threat_Range')
  }

  // techno.cpp:3120
  Crew_Type(): number {
    throw new Untranslated('TechnoClass::Crew_Type')
  }

  // techno.h:208
  Techno_Type_Class(): TechnoTypeClass | null {
    throw new Untranslated('TechnoClass::Techno_Type_Class')
  }

  // techno.cpp:2789
  Nearby_Location(from: TechnoClass | null = null): number {
    throw new Untranslated('TechnoClass::Nearby_Location')
  }

  // techno.cpp:3452
  override Get_Ownable(): number {
    throw new Untranslated('TechnoClass::Get_Ownable')
  }

  // techno.cpp:2345
  override Can_Player_Fire(): boolean {
    throw new Untranslated('TechnoClass::Can_Player_Fire')
  }

  // techno.cpp:2323
  override Can_Player_Move(): boolean {
    throw new Untranslated('TechnoClass::Can_Player_Move')
  }

  // techno.cpp:2369
  Is_Weapon_Equipped(): boolean {
    throw new Untranslated('TechnoClass::Is_Weapon_Equipped')
  }

  // techno.cpp:2392
  override Can_Repair(): boolean {
    throw new Untranslated('TechnoClass::Can_Repair')
  }

  // techno.cpp:3473
  override Is_Techno(): boolean {
    throw new Untranslated('TechnoClass::Is_Techno')
  }

  // techno.cpp:1545
  override Owner(): number {
    throw new Untranslated('TechnoClass::Owner')
  }

  // techno.cpp:3493
  Risk(): number {
    throw new Untranslated('TechnoClass::Risk')
  }

  // techno.cpp:3154
  override Value(): number {
    throw new Untranslated('TechnoClass::Value')
  }

  // techno.cpp:1940
  Rearm_Delay(second: boolean = true): number {
    throw new Untranslated('TechnoClass::Rearm_Delay')
  }

  // techno.cpp:2166
  override What_Action_Object(object: ObjectClass | null): number {
    throw new Untranslated('TechnoClass::What_Action')
  }

  // techno.cpp:2252
  override What_Action_Cell(cell: number): number {
    throw new Untranslated('TechnoClass::What_Action')
  }

  // techno.cpp:3519
  Tiberium_Load(): number {
    throw new Untranslated('TechnoClass::Tiberium_Load')
  }

  // techno.cpp:3545
  Desired_Load_Dir(arg0: ObjectClass | null, moveto: Ref<number>): number {
    throw new Untranslated('TechnoClass::Desired_Load_Dir')
  }

  // techno.cpp:3568
  Pip_Count(): number {
    throw new Untranslated('TechnoClass::Pip_Count')
  }

  // techno.cpp:3590
  Fire_Direction(): number {
    throw new Untranslated('TechnoClass::Fire_Direction')
  }

  // techno.cpp:1567
  override Clicked_As_Target(count: number = 7): void {
    throw new Untranslated('TechnoClass::Clicked_As_Target')
  }

  // techno.cpp:1743
  override Select(): boolean {
    throw new Untranslated('TechnoClass::Select')
  }

  // techno.cpp:3611
  Response_Select(): void {
    throw new Untranslated('TechnoClass::Response_Select')
  }

  // techno.cpp:3631
  Response_Move(): void {
    throw new Untranslated('TechnoClass::Response_Move')
  }

  // techno.cpp:3651
  Response_Attack(): void {
    throw new Untranslated('TechnoClass::Response_Attack')
  }

  // techno.cpp:2137
  Player_Assign_Mission(mission: number, target: number = TARGET_NONE, destination: number = TARGET_NONE): void {
    throw new Untranslated('TechnoClass::Player_Assign_Mission')
  }

  // techno.cpp:3225
  Base_Is_Attacked(enemy: TechnoClass | null): void {
    throw new Untranslated('TechnoClass::Base_Is_Attacked')
  }

  // techno.cpp:3092
  Kill_Cargo(source: TechnoClass | null): void {
    throw new Untranslated('TechnoClass::Kill_Cargo')
  }

  // techno.cpp:2653
  override Record_The_Kill(source: TechnoClass | null): void {
    throw new Untranslated('TechnoClass::Record_The_Kill')
  }

  // techno.cpp:3672
  Target_Something_Nearby(threat: number = THREAT_NORMAL): boolean {
    throw new Untranslated('TechnoClass::Target_Something_Nearby')
  }

  // techno.cpp:1865
  Stun(): void {
    throw new Untranslated('TechnoClass::Stun')
  }

  // techno.cpp:1071
  override In_Range_Coordinate_Int(coord: number, which: number = 0): boolean {
    throw new Untranslated('TechnoClass::In_Range')
  }

  // techno.cpp:1005
  In_Range_Target_Int(target: number, which: number = 0): boolean {
    throw new Untranslated('TechnoClass::In_Range')
  }

  // techno.cpp:1038
  In_Range_Object_Int(target: ObjectClass | null, which: number = 0): boolean {
    throw new Untranslated('TechnoClass::In_Range')
  }

  // techno.h:248
  Death_Announcement(source: TechnoClass | null = null): void {
    throw new Error('TechnoClass::Death_Announcement is pure virtual')
  }

  // techno.cpp:1778
  Can_Fire(target: number, which: number = 0): number {
    throw new Untranslated('TechnoClass::Can_Fire')
  }

  // techno.cpp:1342
  Greatest_Threat(method: number): number {
    throw new Untranslated('TechnoClass::Greatest_Threat')
  }

  // techno.cpp:1890
  Assign_Target(target: number): void {
    throw new Untranslated('TechnoClass::Assign_Target')
  }

  // techno.cpp:2459
  override Override_Mission(mission: number, tarcom: number, navcom: number): void {
    throw new Untranslated('TechnoClass::Override_Mission')
  }

  // techno.cpp:2479
  override Restore_Mission(): boolean {
    throw new Untranslated('TechnoClass::Restore_Mission')
  }

  // techno.cpp:1969
  Fire_At(target: number, which: number = 0): BulletClass | null {
    throw new Untranslated('TechnoClass::Fire_At')
  }

  // techno.cpp:2418
  override Weapon_Range(which: number): number {
    throw new Untranslated('TechnoClass::Weapon_Range')
  }

  // techno.cpp:2506
  Captured(newowner: HouseClass | null): boolean {
    throw new Untranslated('TechnoClass::Captured')
  }

  // techno.cpp:2584
  override Take_Damage(damage: Ref<number>, distance: number, warhead: number, source: TechnoClass | null): number {
    throw new Untranslated('TechnoClass::Take_Damage')
  }

  // techno.cpp:1292
  Evaluate_Cell(method: number, mask: number, cell: number, range: number, object: (TechnoClass | null)[], value: Ref<number>): boolean {
    throw new Untranslated('TechnoClass::Evaluate_Cell')
  }

  // techno.cpp:1113
  Evaluate_Object(method: number, mask: number, range: number, object: TechnoClass | null, value: Ref<number>): boolean {
    throw new Untranslated('TechnoClass::Evaluate_Object')
  }

  // techno.cpp:1588
  override AI(): void {
    throw new Untranslated('TechnoClass::AI')
  }

  // techno.cpp:502
  override Revealed(house: HouseClass | null): boolean {
    throw new Untranslated('TechnoClass::Revealed')
  }

  // techno.cpp:632
  override Receive_Message(from: RadioClass | null, message: number, param: Ref<number>): number {
    throw new Untranslated('TechnoClass::Receive_Message')
  }

  // techno.cpp:3022
  Remap_Table(): Uint8Array | null {
    throw new Untranslated('TechnoClass::Remap_Table')
  }

  // techno.cpp:2930
  Visual_Character(raw: boolean = false): number {
    throw new Untranslated('TechnoClass::Visual_Character')
  }

  // techno.cpp:2985
  Techno_Draw_Object(shapefile: Uint8Array | null, shapenum: number, x: number, y: number, window: number): void {
    throw new Untranslated('TechnoClass::Techno_Draw_Object') // drawing
  }

  // techno.cpp:862
  override Draw_It(x: number, y: number, window: number): void {
    throw new Untranslated('TechnoClass::Draw_It') // drawing
  }

  // techno.cpp:3831
  Draw_Pips(x: number, y: number, window: number): void {
    throw new Untranslated('TechnoClass::Draw_Pips') // drawing
  }

  // techno.cpp:570
  override Hidden(): void {
    throw new Untranslated('TechnoClass::Hidden')
  }

  // techno.cpp:594
  override Mark(mark: number): boolean {
    throw new Untranslated('TechnoClass::Mark')
  }

  // techno.cpp:3717
  override Exit_Object(arg0: TechnoClass | null): number {
    throw new Untranslated('TechnoClass::Exit_Object')
  }

  // techno.cpp:2850
  Do_Uncloak(): void {
    throw new Untranslated('TechnoClass::Do_Uncloak')
  }

  // techno.cpp:2875
  Do_Cloak(): void {
    throw new Untranslated('TechnoClass::Do_Cloak')
  }

  // techno.cpp:2903
  override Do_Shimmer(): void {
    throw new Untranslated('TechnoClass::Do_Shimmer')
  }

  // techno.cpp:3740
  Random_Animate(): void {
    throw new Untranslated('TechnoClass::Random_Animate')
  }

  // techno.cpp:3760
  Assign_Destination(target: number): void {
    throw new Untranslated('TechnoClass::Assign_Destination')
  }

  // techno.cpp:3784
  override Scatter(source: number = 0, forced: boolean = false): void {
    throw new Untranslated('TechnoClass::Scatter')
  }

  // techno.cpp:812
  Per_Cell_Process(arg0: boolean): void {
    throw new Untranslated('TechnoClass::Per_Cell_Process')
  }

  // techno.cpp:3807
  Enter_Idle_Mode(initial: boolean = false): void {
    throw new Untranslated('TechnoClass::Enter_Idle_Mode')
  }

  // techno.cpp:974
  override Unlimbo(coord: number, dir: number = DIR_N): boolean {
    throw new Untranslated('TechnoClass::Unlimbo')
  }

  // techno.cpp:3049
  override Detach(target: number, all: boolean): void {
    throw new Untranslated('TechnoClass::Detach')
  }
}

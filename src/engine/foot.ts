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

// Translated to TypeScript and changed: FOOT.CPP and its header.

import {
  DIR_N, FACING_NONE, TCountDownTimerClass, TechnoClass, Untranslated, type ObjectClass, type PathType, type RadioClass, type Ref, type TeamClass,
} from './all.ts'

export class FootClass extends TechnoClass {
  IsInitiated: boolean = false
  IsNewNavCom: boolean = false
  IsPlanningToLook: boolean = false
  IsDeploying: boolean = false
  IsFiring: boolean = false
  IsRotating: boolean = false
  IsDriving: boolean = false
  IsUnloading: boolean = false
  Speed: number = 0 // 8 bits, no sign
  ArchiveTarget: number = 0 // TARGET
  NavCom: number = 0 // TARGET
  SuspendedNavCom: number = 0 // TARGET
  Team: TeamClass | null = null
  Group: number = 0 // 8 bits, no sign
  Member: FootClass | null = null
  Path = new Int8Array(9)
  PathDelay = new TCountDownTimerClass()
  TryTryAgain: number = 0
  BaseAttackTimer = new TCountDownTimerClass()
  HeadToCoord: number = 0 // COORDINATE

  // foot.cpp:97
  Construct_Foot_Void(): void {
    throw new Untranslated('FootClass::FootClass')
  }

  // foot.cpp:160
  Construct_Foot(house: number): void {
    throw new Untranslated('FootClass::FootClass')
  }

  // foot.cpp:138
  Destruct_Foot(): void {
    throw new Untranslated('FootClass::~FootClass')
  }

  // foot.cpp:350
  Basic_Path(): boolean {
    throw new Untranslated('FootClass::Basic_Path')
  }

  // foot.cpp:1485
  override Receive_Message(from: RadioClass | null, message: number, param: Ref<number>): number {
    throw new Untranslated('FootClass::Receive_Message')
  }

  // foot.cpp:1942
  override Can_Demolish(): boolean {
    throw new Untranslated('FootClass::Can_Demolish')
  }

  // foot.cpp:824
  override Sort_Y(): number {
    throw new Untranslated('FootClass::Sort_Y')
  }

  // foot.cpp:2009
  Likely_Coord(): number {
    throw new Untranslated('FootClass::Likely_Coord')
  }

  // foot.h:221
  Head_To_Coord(): number {
    throw new Untranslated('FootClass::Head_To_Coord')
  }

  // foot.cpp:785
  Start_Driver(headto: Ref<number>): boolean {
    throw new Untranslated('FootClass::Start_Driver')
  }

  // foot.cpp:756
  Stop_Driver(): boolean {
    throw new Untranslated('FootClass::Stop_Driver')
  }

  // foot.cpp:1624
  override Assign_Destination(target: number): void {
    throw new Untranslated('FootClass::Assign_Destination')
  }

  // foot.cpp:1039
  override Unlimbo(coord: number, dir: number = DIR_N): boolean {
    throw new Untranslated('FootClass::Unlimbo')
  }

  // foot.cpp:1100
  override Limbo(): boolean {
    throw new Untranslated('FootClass::Limbo')
  }

  // foot.cpp:305
  override Mark(mark: number): boolean {
    throw new Untranslated('FootClass::Mark')
  }

  // foot.cpp:1246
  override Active_Click_With_Actiontype_Object(action: number, object: ObjectClass | null): void {
    throw new Untranslated('FootClass::Active_Click_With')
  }

  // foot.cpp:1313
  override Active_Click_With_Actiontype_Cell(action: number, cell: number): void {
    throw new Untranslated('FootClass::Active_Click_With')
  }

  // foot.cpp:853
  override Stun(): void {
    throw new Untranslated('FootClass::Stun')
  }

  // foot.cpp:1134
  override Take_Damage(damage: Ref<number>, distance: number, warhead: number, source: TechnoClass | null = null): number {
    throw new Untranslated('FootClass::Take_Damage')
  }

  // foot.cpp:1751
  override Death_Announcement(source: TechnoClass | null = null): void {
    throw new Untranslated('FootClass::Death_Announcement')
  }

  // foot.cpp:1979
  override Sell_Back(control: number): void {
    throw new Untranslated('FootClass::Sell_Back')
  }

  // foot.cpp:1893
  Offload_Tiberium_Bail(): number {
    throw new Untranslated('FootClass::Offload_Tiberium_Bail')
  }

  // foot.cpp:1803
  override Greatest_Threat(method: number): number {
    throw new Untranslated('FootClass::Greatest_Threat')
  }

  // foot.cpp:1841
  override Detach(target: number, all: boolean): void {
    throw new Untranslated('FootClass::Detach')
  }

  // foot.cpp:1646
  override Detach_All(all: boolean = true): void {
    throw new Untranslated('FootClass::Detach_All')
  }

  // foot.cpp:1076
  override Assign_Mission(order: number): void {
    throw new Untranslated('FootClass::Assign_Mission')
  }

  // foot.cpp:1568
  override Mission_Enter(): number {
    throw new Untranslated('FootClass::Mission_Enter')
  }

  // foot.cpp:552
  override Mission_Move(): number {
    throw new Untranslated('FootClass::Mission_Move')
  }

  // foot.cpp:581
  override Mission_Capture(): number {
    throw new Untranslated('FootClass::Mission_Capture')
  }

  // foot.cpp:609
  override Mission_Attack(): number {
    throw new Untranslated('FootClass::Mission_Attack')
  }

  // foot.cpp:635
  override Mission_Guard(): number {
    throw new Untranslated('FootClass::Mission_Guard')
  }

  // foot.cpp:660
  override Mission_Hunt(): number {
    throw new Untranslated('FootClass::Mission_Hunt')
  }

  // foot.cpp:692
  override Mission_Timed_Hunt(): number {
    throw new Untranslated('FootClass::Mission_Timed_Hunt')
  }

  // foot.cpp:984
  override Mission_Guard_Area(): number {
    throw new Untranslated('FootClass::Mission_Guard_Area')
  }

  // foot.cpp:1359
  override Per_Cell_Process(center: boolean): void {
    throw new Untranslated('FootClass::Per_Cell_Process')
  }

  // foot.cpp:881
  Approach_Target(): void {
    throw new Untranslated('FootClass::Approach_Target')
  }

  // foot.h:277
  Fixup_Path(arg0: PathType | null): void {
    throw new Untranslated('FootClass::Fixup_Path')
  }

  // foot.cpp:276
  Set_Speed(speed: number): void {
    throw new Untranslated('FootClass::Set_Speed')
  }

  // foot.cpp:1921
  override Can_Enter_Cell(arg0: number, arg1: number = FACING_NONE): number {
    throw new Untranslated('FootClass::Can_Enter_Cell')
  }

  // foot.cpp:1434
  override Override_Mission(mission: number, tarcom: number, navcom: number): void {
    throw new Untranslated('FootClass::Override_Mission')
  }

  // foot.cpp:1455
  override Restore_Mission(): boolean {
    throw new Untranslated('FootClass::Restore_Mission')
  }

  // foot.cpp:1674
  Rescue_Mission(tarcom: number): number {
    throw new Untranslated('FootClass::Rescue_Mission')
  }
}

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

// Translated to TypeScript and changed: OBJECT.CPP and its header.

import {
  AbstractClass, DIR_N, Untranslated, type BuildingClass, type HouseClass, type ObjectTypeClass, type RadioClass, type Ref, type TechnoClass, type TriggerClass,
} from './all.ts'

export class ObjectClass extends AbstractClass {
  IsDown: boolean = false
  IsToDamage: boolean = false
  IsToDisplay: boolean = false
  IsInLimbo: boolean = false
  IsSelected: boolean = false
  IsAnimAttached: boolean = false
  Next: ObjectClass | null = null
  Trigger: TriggerClass | null = null
  Strength: number = 0 // 16 bits, with a sign

  // object.cpp:295
  Construct_Object(): void {
    throw new Untranslated('ObjectClass::ObjectClass')
  }

  // object.h:133
  Destruct_Object(): void {
    throw new Untranslated('ObjectClass::~ObjectClass')
  }

  // object.cpp:326
  What_Am_I(): number {
    throw new Untranslated('ObjectClass::What_Am_I')
  }

  // object.cpp:1475
  static Init(): void {
    throw new Untranslated('ObjectClass::Init')
  }

  // object.cpp:350
  What_Action_Object(arg0: ObjectClass | null): number {
    throw new Untranslated('ObjectClass::What_Action')
  }

  // object.cpp:375
  What_Action_Cell(arg0: number): number {
    throw new Untranslated('ObjectClass::What_Action')
  }

  // object.cpp:396
  In_Which_Layer(): number {
    throw new Untranslated('ObjectClass::In_Which_Layer')
  }

  // object.cpp:93
  Is_Infantry(): boolean {
    throw new Untranslated('ObjectClass::Is_Infantry')
  }

  // object.cpp:419
  Is_Techno(): boolean {
    throw new Untranslated('ObjectClass::Is_Techno')
  }

  // object.cpp:440
  Get_Ownable(): number {
    throw new Untranslated('ObjectClass::Get_Ownable')
  }

  // object.h:152
  Class_Of(): ObjectTypeClass {
    throw new Error('ObjectClass::Class_Of is pure virtual')
  }

  // object.cpp:1506
  Full_Name(): number {
    throw new Untranslated('ObjectClass::Full_Name')
  }

  // object.cpp:461
  Can_Repair(): boolean {
    throw new Untranslated('ObjectClass::Can_Repair')
  }

  // object.cpp:482
  Can_Demolish(): boolean {
    throw new Untranslated('ObjectClass::Can_Demolish')
  }

  // object.cpp:504
  Can_Player_Fire(): boolean {
    throw new Untranslated('ObjectClass::Can_Player_Fire')
  }

  // object.cpp:526
  Can_Player_Move(): boolean {
    throw new Untranslated('ObjectClass::Can_Player_Move')
  }

  // object.cpp:555
  Docking_Coord(): number {
    throw new Untranslated('ObjectClass::Docking_Coord')
  }

  // object.cpp:548
  override Target_Coord(): number {
    throw new Untranslated('ObjectClass::Target_Coord')
  }

  // object.cpp:553
  override Center_Coord(): number {
    throw new Untranslated('ObjectClass::Center_Coord')
  }

  // object.cpp:554
  Render_Coord(): number {
    throw new Untranslated('ObjectClass::Render_Coord')
  }

  // object.cpp:556
  Sort_Y(): number {
    throw new Untranslated('ObjectClass::Sort_Y')
  }

  // object.cpp:557
  Fire_Coord(arg0: number): number {
    throw new Untranslated('ObjectClass::Fire_Coord')
  }

  // object.cpp:1046
  Limbo(): boolean {
    throw new Untranslated('ObjectClass::Limbo')
  }

  // object.cpp:1094
  Unlimbo(coord: number, facing: number = DIR_N): boolean {
    throw new Untranslated('ObjectClass::Unlimbo')
  }

  // object.h:175
  Detach(arg0: number, arg1: boolean): void {
    throw new Untranslated('ObjectClass::Detach')
  }

  // object.cpp:1143
  Detach_All(all: boolean = true): void {
    throw new Untranslated('ObjectClass::Detach_All')
  }

  // object.cpp:1177
  static Detach_This_From_All(target: number, all: boolean = true): void {
    throw new Untranslated('ObjectClass::Detach_This_From_All')
  }

  // object.cpp:558
  Record_The_Kill(arg0: TechnoClass | null): void {
    throw new Untranslated('ObjectClass::Record_The_Kill')
  }

  // object.cpp:559
  Do_Shimmer(): void {
    throw new Untranslated('ObjectClass::Do_Shimmer')
  }

  // object.cpp:560
  Exit_Object(arg0: TechnoClass | null): number {
    throw new Untranslated('ObjectClass::Exit_Object')
  }

  // object.cpp:824
  Render(forced: boolean): boolean {
    throw new Untranslated('ObjectClass::Render')
  }

  // object.cpp:1502
  Occupy_List_Bool(placement: boolean = false): readonly number[] | null {
    throw new Untranslated('ObjectClass::Occupy_List')
  }

  // object.cpp:1503
  Overlap_List(): readonly number[] | null {
    throw new Untranslated('ObjectClass::Overlap_List')
  }

  // object.cpp:1505
  Health_Ratio(): number {
    throw new Untranslated('ObjectClass::Health_Ratio')
  }

  // object.h:190
  Draw_It(x: number, y: number, arg2: number): void {
    throw new Error('ObjectClass::Draw_It is pure virtual')
  }

  // object.cpp:561
  Hidden(): void {
    throw new Untranslated('ObjectClass::Hidden')
  }

  // object.cpp:562
  Look(arg0: boolean = false): void {
    throw new Untranslated('ObjectClass::Look')
  }

  // object.cpp:1378
  Mark(mark: number): boolean {
    throw new Untranslated('ObjectClass::Mark')
  }

  // object.cpp:1015
  Mark_For_Redraw(): void {
    throw new Untranslated('ObjectClass::Mark_For_Redraw')
  }

  // object.cpp:563
  Active_Click_With_Actiontype_Object(arg0: number, arg1: ObjectClass | null): void {
    throw new Untranslated('ObjectClass::Active_Click_With')
  }

  // object.cpp:564
  Active_Click_With_Actiontype_Cell(arg0: number, arg1: number): void {
    throw new Untranslated('ObjectClass::Active_Click_With')
  }

  // object.cpp:565
  Clicked_As_Target(arg0: number = 7): void {
    throw new Untranslated('ObjectClass::Clicked_As_Target')
  }

  // object.cpp:768
  Select(): boolean {
    throw new Untranslated('ObjectClass::Select')
  }

  // object.cpp:732
  Unselect(): void {
    throw new Untranslated('ObjectClass::Unselect')
  }

  // object.cpp:566
  In_Range_Coordinate_Int(arg0: number, arg1: number = 0): boolean {
    throw new Untranslated('ObjectClass::In_Range')
  }

  // object.cpp:567
  Weapon_Range(arg0: number = 0): number {
    throw new Untranslated('ObjectClass::Weapon_Range')
  }

  // object.cpp:1274
  Take_Damage(damage: Ref<number>, distance: number, warhead: number, source: TechnoClass | null = null): number {
    throw new Untranslated('ObjectClass::Take_Damage')
  }

  // object.cpp:568
  As_Target(): number {
    throw new Untranslated('ObjectClass::As_Target')
  }

  // object.cpp:569
  Scatter(arg0: number, arg1: boolean = false): void {
    throw new Untranslated('ObjectClass::Scatter')
  }

  // object.cpp:570
  Catch_Fire(): boolean {
    throw new Untranslated('ObjectClass::Catch_Fire')
  }

  // object.cpp:588
  Fire_Out(): void {
    throw new Untranslated('ObjectClass::Fire_Out')
  }

  // object.cpp:612
  Value(): number {
    throw new Untranslated('ObjectClass::Value')
  }

  // object.cpp:634
  Get_Mission(): number {
    throw new Untranslated('ObjectClass::Get_Mission')
  }

  // object.cpp:1504
  Who_Can_Build_Me(intheory: boolean, legal: boolean): BuildingClass | null {
    throw new Untranslated('ObjectClass::Who_Can_Build_Me')
  }

  // object.cpp:1227
  Receive_Message(from: RadioClass | null, message: number, param: Ref<number>): number {
    throw new Untranslated('ObjectClass::Receive_Message')
  }

  // object.cpp:1496
  Revealed(house: HouseClass | null): boolean {
    throw new Untranslated('ObjectClass::Revealed')
  }

  // object.cpp:659
  Repair(arg0: number): void {
    throw new Untranslated('ObjectClass::Repair')
  }

  // object.cpp:683
  Sell_Back(arg0: number): void {
    throw new Untranslated('ObjectClass::Sell_Back')
  }

  // object.cpp:704
  Move(facing: number): void {
    throw new Untranslated('ObjectClass::Move')
  }
}

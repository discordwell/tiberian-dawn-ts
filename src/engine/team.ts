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

// Translated to TypeScript and changed: TEAM.CPP and its header.

import {
  AbstractClass, TCountDownTimerClass, Teams, Untranslated, type FootClass, type HouseClass, type Ref, type TeamTypeClass, type TechnoClass,
} from './all.ts'

export class TeamClass extends AbstractClass {
  Class: TeamTypeClass = null!
  House: HouseClass = null!
  IsForcedActive: boolean = false
  IsHasBeen: boolean = false
  IsFullStrength: boolean = false
  IsUnderStrength: boolean = false
  IsReforming: boolean = false
  IsLagging: boolean = false
  IsAltered: boolean = false
  IsMoving: boolean = false
  IsNextMission: boolean = false
  Suspended: boolean = false
  Center: number = 0 // CELL
  ObjectiveCenter: number = 0 // CELL
  MissionTarget: number = 0 // TARGET
  Target: number = 0 // TARGET
  Total: number = 0
  Risk: number = 0
  SuspendTimer = new TCountDownTimerClass()
  static Number = new Uint8Array(40)
  CurrentMission: number = 0
  TimeOut = new TCountDownTimerClass()
  Member: FootClass | null = null
  Quantity = new Uint8Array(5)
  static Success = new Uint8Array(40)

  /** C++ new: null when the heap is full. The C++ then does not evaluate the arguments: where one draws a random number, the caller asks Teams.Avail() first. */
  static New(type: TeamTypeClass | null, owner: HouseClass | null): TeamClass | null {
    const object = Teams.Allocate()
    if (object === null) return null
    object.IsActive = true
    object.Construct_Team(type, owner)
    return object
  }

  // team.cpp:172
  Construct_Team(type: TeamTypeClass | null, owner: HouseClass | null): void {
    throw new Untranslated('TeamClass::TeamClass')
  }

  // team.cpp:157
  Destruct_Team(): void {
    throw new Untranslated('TeamClass::~TeamClass')
  }

  /** C++ delete. */
  override Delete(): void {
    this.Destruct_Team()
    this.IsActive = false
    Teams.Free(this)
  }

  // team.h:170
  What_Am_I(): number {
    throw new Untranslated('TeamClass::What_Am_I')
  }

  // team.cpp:124
  static Init(): void {
    throw new Untranslated('TeamClass::Init')
  }

  // team.cpp:1486
  static Suspend_Teams(priority: number): void {
    throw new Untranslated('TeamClass::Suspend_Teams')
  }

  // team.cpp:990
  As_Target(): number {
    throw new Untranslated('TeamClass::As_Target')
  }

  // team.h:187
  Force_Active(): void {
    throw new Untranslated('TeamClass::Force_Active')
  }

  // team.cpp:760
  Remove(obj: FootClass | null, typeindex: number = -1): boolean {
    throw new Untranslated('TeamClass::Remove')
  }

  // team.cpp:956
  Detach(target: number, all: boolean): void {
    throw new Untranslated('TeamClass::Detach')
  }

  // team.cpp:283
  override AI(): void {
    throw new Untranslated('TeamClass::AI')
  }

  // team.cpp:1069
  Took_Damage(obj: FootClass | null, result: number, source: TechnoClass | null): void {
    throw new Untranslated('TeamClass::Took_Damage')
  }

  // team.cpp:646
  Add(obj: FootClass | null, typeindex: number = -1): boolean {
    throw new Untranslated('TeamClass::Add')
  }

  // team.cpp:213
  Assign_Mission_Target(new_target: number): void {
    throw new Untranslated('TeamClass::Assign_Mission_Target')
  }

  // team.cpp:1368
  Coordinate_Unload(): void {
    throw new Untranslated('TeamClass::Coordinate_Unload')
  }

  // team.cpp:1168
  Coordinate_Regroup(): boolean {
    throw new Untranslated('TeamClass::Coordinate_Regroup')
  }

  // team.cpp:1116
  Coordinate_Attack(): void {
    throw new Untranslated('TeamClass::Coordinate_Attack')
  }

  // team.cpp:1230
  Coordinate_Move(): void {
    throw new Untranslated('TeamClass::Coordinate_Move')
  }

  // team.cpp:1425
  Coordinate_Conscript(unit: FootClass | null): void {
    throw new Untranslated('TeamClass::Coordinate_Conscript')
  }

  // team.cpp:1014
  Calc_Center(center: Ref<number>, obj_center: Ref<number>): void {
    throw new Untranslated('TeamClass::Calc_Center')
  }

  // team.cpp:868
  Recruit(typeindex: number): number {
    throw new Untranslated('TeamClass::Recruit')
  }

  // team.cpp:1460
  Is_A_Member(who: Uint8Array | null): boolean {
    throw new Untranslated('TeamClass::Is_A_Member')
  }

  // team.cpp:1303
  Lagging_Units(): boolean {
    throw new Untranslated('TeamClass::Lagging_Units')
  }
}

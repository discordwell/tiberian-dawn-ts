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

// Translated to TypeScript and changed: DRIVE.CPP and its header.

import {
  FootClass, Untranslated, type ObjectTypeClass, type PathType, type UnitTypeClass,
} from './all.ts'

export class DriveClass extends FootClass {
  Class: UnitTypeClass = null!
  Tiberium: number = 0 // 8 bits, no sign
  IsHarvesting: boolean = false
  IsReturning: boolean = false
  IsTurretLockedDown: boolean = false
  IsOnShortTrack: boolean = false
  SpeedAccum: number = 0 // 8 bits, no sign
  TrackNumber: number = 0 // 8 bits, with a sign
  TrackIndex: number = 0 // 8 bits, with a sign

  // drive.cpp:61
  Construct_Drive_Void(): void {
    throw new Untranslated('DriveClass::DriveClass')
  }

  // drive.cpp:292
  Construct_Drive(classid: number, house: number): void {
    throw new Untranslated('DriveClass::DriveClass')
  }

  // drive.h:96
  Destruct_Drive(): void {
    throw new Untranslated('DriveClass::~DriveClass')
  }

  // drive.cpp:1567
  override Offload_Tiberium_Bail(): number {
    throw new Untranslated('DriveClass::Offload_Tiberium_Bail')
  }

  // drive.cpp:80
  Do_Turn(dir: number): void {
    throw new Untranslated('DriveClass::Do_Turn')
  }

  // drive.cpp:180
  override Approach_Target(): void {
    throw new Untranslated('DriveClass::Approach_Target')
  }

  // drive.cpp:1615
  override Class_Of(): ObjectTypeClass {
    throw new Untranslated('DriveClass::Class_Of')
  }

  // drive.cpp:228
  Overrun_Square(cell: number, threaten: boolean = true): void {
    throw new Untranslated('DriveClass::Overrun_Square')
  }

  // drive.cpp:467
  override Assign_Destination(target: number): void {
    throw new Untranslated('DriveClass::Assign_Destination')
  }

  // drive.cpp:772
  override Per_Cell_Process(center: boolean): void {
    throw new Untranslated('DriveClass::Per_Cell_Process')
  }

  // drive.cpp:1595
  Ok_To_Move(arg0: number): boolean {
    throw new Untranslated('DriveClass::Ok_To_Move')
  }

  // drive.cpp:1222
  override AI(): void {
    throw new Untranslated('DriveClass::AI')
  }

  // drive.cpp:130
  Force_Track(track: number, coord: number): void {
    throw new Untranslated('DriveClass::Force_Track')
  }

  // drive.cpp:153
  override Tiberium_Load(): number {
    throw new Untranslated('DriveClass::Tiberium_Load')
  }

  // drive.cpp:363
  Exit_Map(): void {
    throw new Untranslated('DriveClass::Exit_Map')
  }

  // drive.cpp:1515
  Mark_Track(headto: number, type: number): void {
    throw new Untranslated('DriveClass::Mark_Track')
  }

  // drive.cpp:1302
  override Fixup_Path(path: PathType | null): void {
    throw new Untranslated('DriveClass::Fixup_Path')
  }

  // drive.cpp:585
  While_Moving(): boolean {
    throw new Untranslated('DriveClass::While_Moving')
  }

  // drive.cpp:826
  Start_Of_Move(): boolean {
    throw new Untranslated('DriveClass::Start_Of_Move')
  }

  // drive.cpp:1477
  Lay_Track(): void {
    throw new Untranslated('DriveClass::Lay_Track')
  }

  // drive.cpp:417
  Smooth_Turn(adj: number, dir: unknown): number {
    throw new Untranslated('DriveClass::Smooth_Turn')
  }
}

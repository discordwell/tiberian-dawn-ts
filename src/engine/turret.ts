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

// Translated to TypeScript and changed: TURRET.CPP and its header.

import {
  DIR_N, DriveClass, FacingClass, TCountDownTimerClass, Untranslated, type BulletClass,
} from './all.ts'

export class TurretClass extends DriveClass {
  Reload = new TCountDownTimerClass()
  SecondaryFacing = new FacingClass()

  // turret.cpp:108
  Construct_Turret(classid: number, house: number): void {
    throw new Untranslated('TurretClass::TurretClass')
  }

  // turret.cpp:86
  Construct_Turret_Void(): void {
    throw new Untranslated('TurretClass::TurretClass')
  }

  // turret.cpp:67
  Destruct_Turret(): void {
    throw new Untranslated('TurretClass::~TurretClass')
  }

  // turret.cpp:457
  override Unlimbo(coord: number, dir: number = DIR_N): boolean {
    throw new Untranslated('TurretClass::Unlimbo')
  }

  // turret.cpp:251
  override Fire_At(target: number, which: number): BulletClass | null {
    throw new Untranslated('TurretClass::Fire_At')
  }

  // turret.cpp:484
  override Fire_Direction(): number {
    throw new Untranslated('TurretClass::Fire_Direction')
  }

  // turret.cpp:293
  override Can_Fire(target: number, which: number): number {
    throw new Untranslated('TurretClass::Can_Fire')
  }

  // turret.cpp:159
  override Ok_To_Move(dir: number): boolean {
    throw new Untranslated('TurretClass::Ok_To_Move')
  }

  // turret.cpp:190
  override AI(): void {
    throw new Untranslated('TurretClass::AI')
  }

  // turret.cpp:367
  override Fire_Coord(which: number): number {
    throw new Untranslated('TurretClass::Fire_Coord')
  }
}

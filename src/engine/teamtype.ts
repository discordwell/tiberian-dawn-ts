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

// Translated to TypeScript and changed: TEAMTYPE.CPP and its header.

import {
  TeamMissionStruct, AbstractTypeClass, TeamTypes, Untranslated, type HouseClass, type TeamClass, type TechnoTypeClass,
} from './all.ts'

export class TeamTypeClass extends AbstractTypeClass {
  IsActive: boolean = false
  IsRoundAbout: boolean = false
  IsLearning: boolean = false
  IsSuicide: boolean = false
  IsAutocreate: boolean = false
  IsMercenary: boolean = false
  IsPrebuilt: boolean = false
  IsReinforcable: boolean = false
  IsTransient: boolean = false
  RecruitPriority: number = 0
  InitNum: number = 0 // 8 bits, no sign
  MaxAllowed: number = 0 // 8 bits, no sign
  Fear: number = 0 // 8 bits, no sign
  House: number = 0 // HousesType, 1 byte
  MissionCount: number = 0
  MissionList: TeamMissionStruct[] = Array.from({ length: 20 }, () => new TeamMissionStruct())
  ClassCount: number = 0 // 8 bits, no sign
  Class: (TechnoTypeClass | null)[] = Array.from({ length: 5 }, () => null)
  DesiredNum = new Uint8Array(5)
  static TMissions: (string | null)[] = Array.from({ length: 12 }, () => null)

  /** C++ new: null when the heap is full. The C++ then does not evaluate the arguments: where one draws a random number, the caller asks TeamTypes.Avail() first. */
  static New(): TeamTypeClass | null {
    const object = TeamTypes.Allocate()
    if (object === null) return null
    object.IsActive = true
    object.Construct_TeamType()
    return object
  }

  // teamtype.cpp:125
  Construct_TeamType(): void {
    throw new Untranslated('TeamTypeClass::TeamTypeClass')
  }

  // teamtype.h:97
  Destruct_TeamType(): void {
    throw new Untranslated('TeamTypeClass::~TeamTypeClass')
  }

  /** C++ delete. */
  Delete(): void {
    this.Destruct_TeamType()
    this.IsActive = false
    TeamTypes.Free(this)
  }

  // teamtype.cpp:162
  static Init(): void {
    throw new Untranslated('TeamTypeClass::Init')
  }

  // teamtype.cpp:196
  static Read_INI(buffer: string | null): void {
    throw new Untranslated('TeamTypeClass::Read_INI')
  }

  // teamtype.cpp:275
  Fill_In(name: string | null, entry: string | null): void {
    throw new Untranslated('TeamTypeClass::Fill_In')
  }

  // teamtype.h:111
  static INI_Name(): string | null {
    throw new Untranslated('TeamTypeClass::INI_Name')
  }

  // teamtype.cpp:715
  static As_Pointer(name: string | null): TeamTypeClass | null {
    throw new Untranslated('TeamTypeClass::As_Pointer')
  }

  // teamtype.cpp:748
  Remove(): void {
    throw new Untranslated('TeamTypeClass::Remove')
  }

  // teamtype.cpp:877
  Create_One_Of(): TeamClass | null {
    throw new Untranslated('TeamTypeClass::Create_One_Of')
  }

  // teamtype.cpp:893
  Destroy_All_Of(): void {
    throw new Untranslated('TeamTypeClass::Destroy_All_Of')
  }

  // teamtype.cpp:817
  static Name_From_Mission(order: number): string | null {
    throw new Untranslated('TeamTypeClass::Name_From_Mission')
  }

  // teamtype.cpp:786
  static Mission_From_Name(name: string | null): number {
    throw new Untranslated('TeamTypeClass::Mission_From_Name')
  }

  // teamtype.cpp:930
  static Suggested_New_Team(house: HouseClass | null, utypes: number, itypes: number, alerted: boolean): TeamTypeClass | null {
    throw new Untranslated('TeamTypeClass::Suggested_New_Team')
  }

  // teamtype.cpp:886
  As_Target(): number {
    throw new Untranslated('TeamTypeClass::As_Target')
  }
}

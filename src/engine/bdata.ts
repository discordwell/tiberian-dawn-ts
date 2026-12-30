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

// Translated to TypeScript and changed: BDATA.CPP and its header.

import {
  BSTATE_COUNT, AnimControlType, BSTATE_ACTIVE, BSTATE_AUX1, BSTATE_AUX2, BSTATE_CONSTRUCTION, BSTATE_IDLE, MPH_IMMOBILE, TechnoTypeClass, Untranslated, type Anims, type BuildingClass, type HouseClass, type ObjectClass, type Ref,
} from './all.ts'

export class BuildingTypeClass extends TechnoTypeClass {
  IsBibbed: boolean = false
  IsWall: boolean = false
  IsFactory: boolean = false
  IsSimpleDamage: boolean = false
  IsSturdy: boolean = false
  IsCaptureable: boolean = false
  IsRegulated: boolean = false
  ToBuild: number = 0 // RTTIType, 1 byte
  ExitPoint: number = 0 // COORDINATE
  ExitList: readonly number[] | null = null // 16 bits, with a sign
  Type: number = 0 // StructType, 1 byte
  CanEnter: number = 0 // 32 bits, no sign
  StartFace: number = 0 // DirType, 1 byte
  Capacity: number = 0 // 32 bits, no sign
  Power: number = 0
  Drain: number = 0
  Size: number = 0 // BSizeType, 1 byte
  /** By BStateType. */
  Anims: AnimControlType[] = Array.from({ length: BSTATE_COUNT }, () => new AnimControlType())
  OccupyList: readonly number[] | null = null // 16 bits, with a sign
  OverlapList: readonly number[] | null = null // 16 bits, with a sign
  static Pointers: (BuildingTypeClass | null)[] = Array.from({ length: 65 }, () => null)
  BuildupData: Uint8Array | null = null

  constructor(type: number, name: number, ininame: string, exitpoint: number, level: number, pre: number, is_scanner: boolean, is_regulated: boolean, is_bibbed: boolean, is_nominal: boolean, is_wall: boolean, is_factory: boolean, is_captureable: boolean, is_flammable: boolean, is_simpledamage: boolean, is_stealthy: boolean, is_selectable: boolean, is_legal_target: boolean, is_insignificant: boolean, is_immune: boolean, is_theater: boolean, is_turret_equipped: boolean, is_twoshooter: boolean, is_repairable: boolean, is_buildable: boolean, is_crew: boolean, is_sturdy: boolean, tobuild: number, sframe: number, strength: number, sightrange: number, cost: number, scenario: number, risk: number, reward: number, ownable: number, primary: number, secondary: number, armor: number, canenter: number, capacity: number, power: number, drain: number, size: number, exitlist: readonly number[] | null, sizelist: readonly number[] | null, overlap: readonly number[] | null) {
    super(name, ininame, level, pre, false, is_scanner, is_nominal, false, is_flammable, false, is_stealthy, is_selectable, is_legal_target, is_insignificant, is_immune, is_theater, is_twoshooter, is_turret_equipped, is_repairable, is_buildable, is_crew, -1, strength*2, MPH_IMMOBILE, sightrange, cost, scenario, risk, reward, ownable, primary, secondary, armor)
    this.CanEnter = canenter
    this.Capacity = capacity
    this.Drain = drain
    this.ExitList = exitlist
    this.ExitPoint = exitpoint
    this.IsBibbed = is_bibbed
    this.IsCaptureable = is_captureable
    this.IsFactory = is_factory
    this.IsRegulated = is_regulated
    this.IsSimpleDamage = is_simpledamage
    this.IsSturdy = is_sturdy
    this.IsWall = is_wall
    this.OccupyList = sizelist
    this.OverlapList = overlap
    this.Power = power
    this.Size = size
    this.StartFace = sframe
    this.ToBuild = tobuild
    this.Type = type
    this.Anims[BSTATE_CONSTRUCTION]!.Start = 0
    this.Anims[BSTATE_CONSTRUCTION]!.Count = 1
    this.Anims[BSTATE_CONSTRUCTION]!.Rate = 0
    this.Anims[BSTATE_IDLE]!.Start = 0
    this.Anims[BSTATE_IDLE]!.Count = 1
    this.Anims[BSTATE_IDLE]!.Rate = 0
    this.Anims[BSTATE_ACTIVE]!.Start = 0
    this.Anims[BSTATE_ACTIVE]!.Count = 1
    this.Anims[BSTATE_ACTIVE]!.Rate = 0
    this.Anims[BSTATE_AUX1]!.Start = 0
    this.Anims[BSTATE_AUX1]!.Count = 1
    this.Anims[BSTATE_AUX1]!.Rate = 0
    this.Anims[BSTATE_AUX2]!.Start = 0
    this.Anims[BSTATE_AUX2]!.Count = 1
    this.Anims[BSTATE_AUX2]!.Rate = 0
  }

  // type.h:770
  override What_Am_I(): number {
    throw new Untranslated('BuildingTypeClass::What_Am_I')
  }

  // bdata.cpp:4578
  static As_Reference(type: number): BuildingTypeClass {
    throw new Untranslated('BuildingTypeClass::As_Reference')
  }

  // bdata.cpp:4203
  static From_Name(name: string | null): number {
    throw new Untranslated('BuildingTypeClass::From_Name')
  }

  // bdata.cpp:4489
  static Init(theater: number): void {
    throw new Untranslated('BuildingTypeClass::Init')
  }

  // bdata.cpp:4086
  static override One_Time(): void {
    throw new Untranslated('BuildingTypeClass::One_Time')
  }

  // type.h:777
  static Prep_For_Add(): void {
    throw new Untranslated('BuildingTypeClass::Prep_For_Add')
  }

  // bdata.cpp:4702
  Width(): number {
    throw new Untranslated('BuildingTypeClass::Width')
  }

  // bdata.cpp:4733
  Height(): number {
    throw new Untranslated('BuildingTypeClass::Height')
  }

  // bdata.cpp:4921
  override Cost_Of(): number {
    throw new Untranslated('BuildingTypeClass::Cost_Of')
  }

  // bdata.cpp:4885
  override Full_Name(): number {
    throw new Untranslated('BuildingTypeClass::Full_Name')
  }

  // type.h:784
  override Coord_Fixup(coord: number): number {
    throw new Untranslated('BuildingTypeClass::Coord_Fixup')
  }

  // bdata.cpp:4862
  override Max_Pips(): number {
    throw new Untranslated('BuildingTypeClass::Max_Pips')
  }

  // bdata.cpp:4538
  override Dimensions(width: Ref<number>, height: Ref<number>): void {
    throw new Untranslated('BuildingTypeClass::Dimensions')
  }

  // bdata.cpp:4381
  Legal_Placement(pos: number): number {
    throw new Untranslated('BuildingTypeClass::Legal_Placement')
  }

  // bdata.cpp:4290
  override Create_And_Place(cell: number, house: number): boolean {
    throw new Untranslated('BuildingTypeClass::Create_And_Place')
  }

  // bdata.cpp:4320
  override Create_One_Of(house: HouseClass | null): ObjectClass | null {
    throw new Untranslated('BuildingTypeClass::Create_One_Of')
  }

  // bdata.cpp:4602
  override Occupy_List(placement: boolean = false): readonly number[] | null {
    throw new Untranslated('BuildingTypeClass::Occupy_List')
  }

  // bdata.cpp:4677
  override Overlap_List(): readonly number[] | null {
    throw new Untranslated('BuildingTypeClass::Overlap_List')
  }

  // bdata.cpp:4454
  override Who_Can_Build_Me(intheory: boolean, legal: boolean, house: number): BuildingClass | null {
    throw new Untranslated('BuildingTypeClass::Who_Can_Build_Me')
  }

  // type.h:793
  Get_Buildup_Data(): Uint8Array | null {
    throw new Untranslated('BuildingTypeClass::Get_Buildup_Data')
  }

  // bdata.cpp:4897
  override Raw_Cost(): number {
    throw new Untranslated('BuildingTypeClass::Raw_Cost')
  }

  // bdata.cpp:4766
  override Repair_Cost(): number {
    throw new Untranslated('BuildingTypeClass::Repair_Cost')
  }

  // bdata.cpp:4791
  override Repair_Step(): number {
    throw new Untranslated('BuildingTypeClass::Repair_Step')
  }

  // bdata.cpp:4816
  Bib_And_Offset(bib: Ref<number>, cell: Ref<number>): boolean {
    throw new Untranslated('BuildingTypeClass::Bib_And_Offset')
  }

  // bdata.cpp:4352
  Init_Anim(state: number, start: number, count: number, rate: number): void {
    throw new Untranslated('BuildingTypeClass::Init_Anim')
  }
}

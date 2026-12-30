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

// Translated to TypeScript and changed: HOUSE.CPP and its header.

import {
  Houses, RegionClass, SuperClass, TCountDownTimerClass, Untranslated, type BuildingClass, type HouseTypeClass, type ObjectClass, type TeamTypeClass, type TechnoTypeClass, type UnitClass, type UnitTrackerClass,
} from './all.ts'

export class HouseClass {
  Class: HouseTypeClass = null!
  ActLike: number = 0 // HousesType, 1 byte
  IsActive: boolean = false
  IsHuman: boolean = false
  IsStarted: boolean = false
  IsAlerted: boolean = false
  IsDiscovered: boolean = false
  IsMaxedOut: boolean = false
  IsDefeated: boolean = false
  IsToDie: boolean = false
  IsToWin: boolean = false
  IsToLose: boolean = false
  IsCivEvacuated: boolean = false
  IsRecalcNeeded: boolean = false
  IsVisionary: boolean = false
  IsAirstrikePending: boolean = false
  NukePieces: number = 0 // 3 bits, no sign
  IsFreeHarvester: boolean = false
  FreeHarvester = new TCountDownTimerClass()
  IonCannon = new SuperClass()
  AirStrike = new SuperClass()
  NukeStrike = new SuperClass()
  JustBuilt: number = 0 // StructType, 1 byte
  Blockage: number = 0
  AlertTime = new TCountDownTimerClass()
  BorrowedTime = new TCountDownTimerClass()
  BScan: number = 0 // 32 bits, no sign
  ActiveBScan: number = 0 // 32 bits, no sign
  NewBScan: number = 0 // 32 bits, no sign
  NewActiveBScan: number = 0 // 32 bits, no sign
  UScan: number = 0 // 32 bits, no sign
  ActiveUScan: number = 0 // 32 bits, no sign
  NewUScan: number = 0 // 32 bits, no sign
  NewActiveUScan: number = 0 // 32 bits, no sign
  IScan: number = 0 // 32 bits, no sign
  ActiveIScan: number = 0 // 32 bits, no sign
  NewIScan: number = 0 // 32 bits, no sign
  NewActiveIScan: number = 0 // 32 bits, no sign
  AScan: number = 0 // 32 bits, no sign
  ActiveAScan: number = 0 // 32 bits, no sign
  NewAScan: number = 0 // 32 bits, no sign
  NewActiveAScan: number = 0 // 32 bits, no sign
  CreditsSpent: number = 0 // 32 bits, no sign
  HarvestedCredits: number = 0 // 32 bits, no sign
  CurUnits: number = 0 // 32 bits, no sign
  CurBuildings: number = 0 // 32 bits, no sign
  MaxUnit: number = 0 // 32 bits, no sign
  MaxBuilding: number = 0 // 32 bits, no sign
  Tiberium: number = 0
  Credits: number = 0
  InitialCredits: number = 0
  Capacity: number = 0
  Resigned: boolean = false
  IGaveUp: boolean = false
  AircraftTotals: UnitTrackerClass | null = null
  InfantryTotals: UnitTrackerClass | null = null
  UnitTotals: UnitTrackerClass | null = null
  BuildingTotals: UnitTrackerClass | null = null
  DestroyedAircraft: UnitTrackerClass | null = null
  DestroyedInfantry: UnitTrackerClass | null = null
  DestroyedUnits: UnitTrackerClass | null = null
  DestroyedBuildings: UnitTrackerClass | null = null
  CapturedBuildings: UnitTrackerClass | null = null
  TotalCrates: UnitTrackerClass | null = null
  AircraftFactories: number = 0
  InfantryFactories: number = 0
  UnitFactories: number = 0
  BuildingFactories: number = 0
  SpecialFactories: number = 0
  Power: number = 0
  Drain: number = 0
  Edge: number = 0 // SourceType, 1 byte
  AircraftFactory: number = 0
  InfantryFactory: number = 0
  UnitFactory: number = 0
  BuildingFactory: number = 0
  SpecialFactory: number = 0
  FlagLocation: number = 0 // TARGET
  FlagHome: number = 0 // CELL
  RemapTable: Uint8Array | null = null // 8 bits, no sign
  RemapColor: number = 0 // PlayerColorType, 1 byte
  Name: string = '' // char[12]
  UnitsKilled = new Uint32Array(10)
  UnitsLost: number = 0 // 32 bits, no sign
  BuildingsKilled = new Uint32Array(10)
  BuildingsLost: number = 0 // 32 bits, no sign
  WhoLastHurtMe: number = 0 // HousesType, 1 byte
  Regions: RegionClass[] = Array.from({ length: 324 }, () => new RegionClass())
  BlitzTime = new TCountDownTimerClass()
  NukeDest: number = 0 // CELL
  Allies: number = 0 // 32 bits, no sign
  DamageTime = new TCountDownTimerClass()
  TeamTime = new TCountDownTimerClass()
  TriggerTime = new TCountDownTimerClass()
  SpeakAttackDelay = new TCountDownTimerClass()
  SpeakPowerDelay = new TCountDownTimerClass()
  SpeakMoneyDelay = new TCountDownTimerClass()
  SpeakMaxedDelay = new TCountDownTimerClass()

  /** C++ new: null when the heap is full. The C++ then does not evaluate the arguments: where one draws a random number, the caller asks Houses.Avail() first. */
  static New(house: number): HouseClass | null {
    const object = Houses.Allocate()
    if (object === null) return null
    object.IsActive = true
    object.Construct_House(house)
    return object
  }

  // house.cpp:301
  Construct_House(house: number): void {
    throw new Untranslated('HouseClass::HouseClass')
  }

  // house.cpp:413
  Destruct_House(): void {
    throw new Untranslated('HouseClass::~HouseClass')
  }

  /** C++ delete. */
  Delete(): void {
    this.Destruct_House()
    this.IsActive = false
    Houses.Free(this)
  }

  // house.cpp:2059
  Begin_Production_Rttitype_Int(type: number, id: number): number {
    throw new Untranslated('HouseClass::Begin_Production')
  }

  // house.cpp:2148
  Suspend_Production(type: number): number {
    throw new Untranslated('HouseClass::Suspend_Production')
  }

  // house.cpp:2232
  Abandon_Production(type: number): number {
    throw new Untranslated('HouseClass::Abandon_Production')
  }

  // house.cpp:2502
  Place_Object(type: number, cell: number): boolean {
    throw new Untranslated('HouseClass::Place_Object')
  }

  // house.cpp:2638
  Manual_Place(builder: BuildingClass | null, object: BuildingClass | null): boolean {
    throw new Untranslated('HouseClass::Manual_Place')
  }

  // house.cpp:2318
  Special_Weapon_AI(id: number): void {
    throw new Untranslated('HouseClass::Special_Weapon_AI')
  }

  // house.cpp:2369
  Place_Special_Blast(id: number, cell: number): boolean {
    throw new Untranslated('HouseClass::Place_Special_Blast')
  }

  // house.cpp:3480
  Flag_Attach_Cell_Bool(cell: number, set_home: boolean = false): boolean {
    throw new Untranslated('HouseClass::Flag_Attach')
  }

  // house.cpp:3594
  Flag_Attach_Unit_Bool(object: UnitClass | null, set_home: boolean = false): boolean {
    throw new Untranslated('HouseClass::Flag_Attach')
  }

  // house.cpp:3413
  Flag_Remove(target: number, set_home: boolean = false): boolean {
    throw new Untranslated('HouseClass::Flag_Remove')
  }

  // house.cpp:4187
  Init_Data(color: number, house: number, credits: number): void {
    throw new Untranslated('HouseClass::Init_Data')
  }

  // house.cpp:4302
  Sell_Wall(cell: number): void {
    throw new Untranslated('HouseClass::Sell_Wall')
  }

  // house.cpp:4091
  Flag_To_Die(): boolean {
    throw new Untranslated('HouseClass::Flag_To_Die')
  }

  // house.cpp:4121
  Flag_To_Win(): boolean {
    throw new Untranslated('HouseClass::Flag_To_Win')
  }

  // house.cpp:4152
  Flag_To_Lose(): boolean {
    throw new Untranslated('HouseClass::Flag_To_Lose')
  }

  // house.cpp:1833
  Make_Ally_Housestype(house: number): void {
    throw new Untranslated('HouseClass::Make_Ally')
  }

  // house.h:405
  Make_Ally_Object(object: ObjectClass | null): void {
    throw new Untranslated('HouseClass::Make_Ally')
  }

  // house.cpp:1899
  Make_Enemy_Housestype(house: number): void {
    throw new Untranslated('HouseClass::Make_Enemy')
  }

  // house.h:407
  Make_Enemy_Object(object: ObjectClass | null): void {
    throw new Untranslated('HouseClass::Make_Enemy')
  }

  // house.cpp:1759
  Is_Ally_Housestype(house: number): boolean {
    throw new Untranslated('HouseClass::Is_Ally')
  }

  // house.cpp:1783
  Is_Ally_House(house: HouseClass | null): boolean {
    throw new Untranslated('HouseClass::Is_Ally')
  }

  // house.cpp:1807
  Is_Ally_Object(object: ObjectClass | null): boolean {
    throw new Untranslated('HouseClass::Is_Ally')
  }

  // house.cpp:767
  AI(): void {
    throw new Untranslated('HouseClass::AI')
  }

  // house.cpp:631
  Can_Build_Structtype_Housestype(s: number, house: number): boolean {
    throw new Untranslated('HouseClass::Can_Build')
  }

  // house.cpp:662
  Can_Build_Infantrytype_Housestype(infantry: number, house: number): boolean {
    throw new Untranslated('HouseClass::Can_Build')
  }

  // house.cpp:691
  Can_Build_Unittype_Housestype(unit: number, house: number): boolean {
    throw new Untranslated('HouseClass::Can_Build')
  }

  // house.cpp:717
  Can_Build_Aircrafttype_Housestype(aircraft: number, house: number): boolean {
    throw new Untranslated('HouseClass::Can_Build')
  }

  // house.cpp:449
  Can_Build_Technotype_Housestype(type: TechnoTypeClass | null, house: number): boolean {
    throw new Untranslated('HouseClass::Can_Build')
  }

  // house.cpp:1939
  Remap_Table(blushing: boolean = false, unit: boolean = false): Uint8Array | null {
    throw new Untranslated('HouseClass::Remap_Table')
  }

  // house.cpp:3166
  Suggest_New_Object(objecttype: number): TechnoTypeClass | null {
    throw new Untranslated('HouseClass::Suggest_New_Object')
  }

  // house.cpp:3134
  Does_Enemy_Building_Exist(btype: number): boolean {
    throw new Untranslated('HouseClass::Does_Enemy_Building_Exist')
  }

  // house.cpp:1458
  Harvested(tiberium: number): void {
    throw new Untranslated('HouseClass::Harvested')
  }

  // house.cpp:1488
  Available_Money(): number {
    throw new Untranslated('HouseClass::Available_Money')
  }

  // house.cpp:1512
  Spend_Money(money: number): void {
    throw new Untranslated('HouseClass::Spend_Money')
  }

  // house.cpp:1546
  Refund_Money(money: number): void {
    throw new Untranslated('HouseClass::Refund_Money')
  }

  // house.cpp:1423
  Attacked(): void {
    throw new Untranslated('HouseClass::Attacked')
  }

  // house.h:429
  Adjust_Power(adjust: number): void {
    throw new Untranslated('HouseClass::Adjust_Power')
  }

  // house.h:430
  Adjust_Drain(adjust: number): void {
    throw new Untranslated('HouseClass::Adjust_Drain')
  }

  // house.cpp:1570
  Adjust_Capacity(adjust: number, inanger: boolean = false): number {
    throw new Untranslated('HouseClass::Adjust_Capacity')
  }

  // house.cpp:4248
  Power_Fraction(): number {
    throw new Untranslated('HouseClass::Power_Fraction')
  }

  // house.h:433
  Tiberium_Fraction(): number {
    throw new Untranslated('HouseClass::Tiberium_Fraction')
  }

  // house.h:434
  Begin_Production_Void(): void {
    throw new Untranslated('HouseClass::Begin_Production')
  }

  // house.cpp:1985
  Suggested_New_Team(alertcheck: boolean = false): TeamTypeClass | null {
    throw new Untranslated('HouseClass::Suggested_New_Team')
  }

  // house.cpp:2009
  Adjust_Threat(region: number, threat: number): void {
    throw new Untranslated('HouseClass::Adjust_Threat')
  }

  // house.cpp:740
  static Init(): void {
    throw new Untranslated('HouseClass::Init')
  }

  // house.cpp:203
  static One_Time(): void {
    throw new Untranslated('HouseClass::One_Time')
  }

  // house.cpp:177
  static As_Pointer(house: number): HouseClass | null {
    throw new Untranslated('HouseClass::As_Pointer')
  }

  // house.cpp:1648
  static Read_INI(buffer: string | null): void {
    throw new Untranslated('HouseClass::Read_INI')
  }

  // house.h:447
  static Read_Flag_INI(buffer: string | null): void {
    throw new Untranslated('HouseClass::Read_Flag_INI')
  }

  // house.cpp:3110
  Detach(target: number, all: boolean): void {
    throw new Untranslated('HouseClass::Detach')
  }

  // house.cpp:3073
  Add_Nuke_Piece(piece: number = -1): void {
    throw new Untranslated('HouseClass::Add_Nuke_Piece')
  }

  // house.cpp:4279
  Has_Nuke_Device(): boolean {
    throw new Untranslated('HouseClass::Has_Nuke_Device')
  }

  // house.cpp:2837
  Clobber_All(): void {
    throw new Untranslated('HouseClass::Clobber_All')
  }

  // house.cpp:3949
  Blowup_All(): void {
    throw new Untranslated('HouseClass::Blowup_All')
  }

  // house.cpp:3626
  MPlayer_Defeated(): void {
    throw new Untranslated('HouseClass::MPlayer_Defeated')
  }

  // house.cpp:1612
  Silo_Redraw_Check(oldtib: number, oldcap: number): void {
    throw new Untranslated('HouseClass::Silo_Redraw_Check')
  }
}

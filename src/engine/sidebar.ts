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

// Translated to TypeScript and changed: SIDEBAR.CPP and its header.

import {
  BuildType, ControlClass, GadgetClass, PowerClass, ShapeButtonClass, StageClass, Untranslated, type Ref,
} from './all.ts'

export class SelectClass extends ControlClass {
  Strip: StripClass | null = null
  Index: number = 0

  // sidebar.cpp:2125
  Construct_Select(): void {
    throw new Untranslated('SelectClass::SelectClass')
  }

  // sidebar.cpp:2156
  Set_Owner(strip: StripClass, index: number): void {
    throw new Untranslated('SelectClass::Set_Owner')
  }

  // sidebar.cpp:2183
  override Action(flags: number, key: Ref<number>): number {
    throw new Untranslated('SelectClass::Action')
  }
}

export class StripClass {
  Stage = new StageClass()
  ObjectWidth: number = 0
  ObjectHeight: number = 0
  StripWidth: number = 0
  LeftEdgeOffset: number = 0
  ButtonSpacingOffset: number = 0
  X: number = 0
  Y: number = 0
  ID: number = 0
  IsToRedraw: boolean = false
  IsBuilding: boolean = false
  IsScrollingDown: boolean = false
  IsScrolling: boolean = false
  Flasher: number = 0
  TopIndex: number = 0
  Scroller: number = 0
  Slid: number = 0
  BuildableCount: number = 0
  Buildables: BuildType[] = Array.from({ length: 30 }, () => new BuildType())
  static LogoShapes: Uint8Array | null = null
  static ClockShapes: Uint8Array | null = null
  static SpecialShapes: (Uint8Array | null)[] = Array.from({ length: 3 }, () => null)
  static LastTheater: number = 0 // TheaterType, 1 byte
  static UpButton: ShapeButtonClass[] = Array.from({ length: 2 }, () => new ShapeButtonClass())
  static DownButton: ShapeButtonClass[] = Array.from({ length: 2 }, () => new ShapeButtonClass())
  static SelectButton: SelectClass[][] = [] // to be filled in: 2x4
  static ClockTranslucentTable = new Int8Array(512)

  // sidebar.h:166
  Construct_Strip_Void(): void {
    throw new Untranslated('StripClass::StripClass')
  }

  // sidebar.cpp:1088
  Construct_Strip(arg0: unknown): void {
    throw new Untranslated('StripClass::StripClass')
  }

  // sidebar.cpp:1464
  Add(type: number, id: number): boolean {
    throw new Untranslated('StripClass::Add')
  }

  // sidebar.cpp:2552
  Abandon_Production(factory: number): boolean {
    throw new Untranslated('StripClass::Abandon_Production')
  }

  // sidebar.cpp:1508
  Scroll(up: boolean): boolean {
    throw new Untranslated('StripClass::Scroll')
  }

  // sidebar.cpp:1584
  AI(input: Ref<number>, x: number, y: number): boolean {
    throw new Untranslated('StripClass::AI')
  }

  // sidebar.cpp:1748
  Draw_It(complete: boolean): void {
    throw new Untranslated('StripClass::Draw_It') // drawing
  }

  // sidebar.cpp:1119
  One_Time(id: number): void {
    throw new Untranslated('StripClass::One_Time')
  }

  // sidebar.cpp:1191
  Init_Clear(): void {
    throw new Untranslated('StripClass::Init_Clear')
  }

  // sidebar.cpp:1226
  Init_IO(id: number): void {
    throw new Untranslated('StripClass::Init_IO')
  }

  // sidebar.cpp:1269
  Init_Theater(theater: number): void {
    throw new Untranslated('StripClass::Init_Theater')
  }

  // sidebar.cpp:1998
  Recalc(): boolean {
    throw new Untranslated('StripClass::Recalc')
  }

  // sidebar.cpp:1339
  Activate(): void {
    throw new Untranslated('StripClass::Activate')
  }

  // sidebar.cpp:1369
  Deactivate(): void {
    throw new Untranslated('StripClass::Deactivate')
  }

  // sidebar.cpp:1555
  Flag_To_Redraw(): void {
    throw new Untranslated('StripClass::Flag_To_Redraw')
  }

  // sidebar.cpp:2493
  Factory_Link(factory: number, type: number, id: number): boolean {
    throw new Untranslated('StripClass::Factory_Link')
  }

  // sidebar.cpp:1173
  Get_Special_Cameo(type: number): Uint8Array | null {
    throw new Untranslated('StripClass::Get_Special_Cameo')
  }
}

export class SBGadgetClass extends GadgetClass {

  // sidebar.h:368
  Construct_SBGadget(): void {
    throw new Untranslated('SBGadgetClass::SBGadgetClass')
  }

  // sidebar.cpp:2463
  override Action(flags: number, key: Ref<number>): number {
    throw new Untranslated('SBGadgetClass::Action')
  }
}

export class SidebarClass extends PowerClass {
  SideX: number = 0
  SideY: number = 0
  SideBarWidth: number = 0
  SideWidth: number = 0
  SideHeight: number = 0
  TopHeight: number = 0
  MaxVisible: number = 0
  ButtonOneWidth: number = 0
  ButtonTwoWidth: number = 0
  ButtonThreeWidth: number = 0
  ButtonHeight: number = 0
  Column: StripClass[] = Array.from({ length: 2 }, () => new StripClass())
  IsSidebarActive: boolean = false
  IsToRedraw_Sidebar: boolean = false
  static Repair = new ShapeButtonClass()
  static Upgrade = new ShapeButtonClass()
  static Zoom = new ShapeButtonClass()
  static Background = new SBGadgetClass()
  static SidebarShape1: Uint8Array | null = null
  static SidebarShape2: Uint8Array | null = null
  IsRepairActive: boolean = false
  IsUpgradeActive: boolean = false
  IsDemolishActive: boolean = false

  // sidebar.cpp:154
  Construct_Sidebar(): void {
    throw new Untranslated('SidebarClass::SidebarClass')
  }

  // sidebar.cpp:182
  override One_Time(): void {
    throw new Untranslated('SidebarClass::One_Time')
  }

  // sidebar.cpp:248
  override Init_Clear(): void {
    throw new Untranslated('SidebarClass::Init_Clear')
  }

  // sidebar.cpp:276
  override Init_IO(): void {
    throw new Untranslated('SidebarClass::Init_IO')
  }

  // sidebar.cpp:433
  override Init_Theater(theater: number): void {
    throw new Untranslated('SidebarClass::Init_Theater')
  }

  // sidebar.cpp:821
  override AI(input: Ref<number>, x: number, y: number): void {
    throw new Untranslated('SidebarClass::AI')
  }

  // sidebar.cpp:745
  override Draw_It(complete: boolean): void {
    throw new Untranslated('SidebarClass::Draw_It') // drawing
  }

  // sidebar.cpp:511
  override Refresh_Cells(cell: number, list: readonly number[] | null): void {
    throw new Untranslated('SidebarClass::Refresh_Cells')
  }

  // sidebar.cpp:2530
  Abandon_Production(type: number, factory: number): boolean {
    throw new Untranslated('SidebarClass::Abandon_Production')
  }

  // sidebar.cpp:991
  Activate(control: number): boolean {
    throw new Untranslated('SidebarClass::Activate')
  }

  // sidebar.cpp:678
  Add(type: number, id: number): boolean {
    throw new Untranslated('SidebarClass::Add')
  }

  // sidebar.h:129
  Sidebar_Click(input: Ref<number>, x: number, y: number): boolean {
    throw new Untranslated('SidebarClass::Sidebar_Click')
  }

  // sidebar.cpp:959
  Recalc(): void {
    throw new Untranslated('SidebarClass::Recalc')
  }

  // sidebar.cpp:486
  Factory_Link(factory: number, type: number, id: number): boolean {
    throw new Untranslated('SidebarClass::Factory_Link')
  }

  // sidebar.cpp:541
  Activate_Repair(control: number): boolean {
    throw new Untranslated('SidebarClass::Activate_Repair')
  }

  // sidebar.cpp:589
  Activate_Upgrade(control: number): boolean {
    throw new Untranslated('SidebarClass::Activate_Upgrade')
  }

  // sidebar.cpp:634
  Activate_Demolish(control: number): boolean {
    throw new Untranslated('SidebarClass::Activate_Demolish')
  }

  // sidebar.cpp:719
  Scroll(up: boolean, column: number): boolean {
    throw new Untranslated('SidebarClass::Scroll')
  }

  // sidebar.cpp:457
  Which_Column(type: number): number {
    throw new Untranslated('SidebarClass::Which_Column')
  }
}

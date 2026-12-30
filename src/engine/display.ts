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

// Translated to TypeScript and changed: DISPLAY.CPP and its header.

import {
  LAYER_COUNT, MAP_CELL_TOTAL, GadgetClass, LayerClass, MapClass, Untranslated, YELLOW, type HouseClass, type ObjectClass, type ObjectTypeClass, type Ref, type TechnoClass,
} from './all.ts'

export class TacticalClass extends GadgetClass {

  // display.h:276
  Construct_Tactical(): void {
    throw new Untranslated('TacticalClass::TacticalClass')
  }

  // display.cpp:2746
  override Action(flags: number, key: Ref<number>): number {
    throw new Untranslated('TacticalClass::Action')
  }
}

export class DisplayClass extends MapClass {
  Theater: number = 0 // TheaterType, 1 byte
  TacticalCoord: number = 0 // COORDINATE
  TacLeptonWidth: number = 0
  TacLeptonHeight: number = 0
  /** By LayerType. */
  static Layer: LayerClass<ObjectClass>[] = Array.from({ length: LAYER_COUNT }, () => new LayerClass<ObjectClass>())
  ZoneCell: number = 0 // CELL
  ZoneOffset: number = 0 // 16 bits, with a sign
  CursorSize: readonly number[] | null = null // 16 bits, with a sign
  ProximityCheck: boolean = false
  PendingObjectPtr: ObjectClass | null = null
  PendingObject: ObjectTypeClass | null = null
  PendingHouse: number = 0 // HousesType, 1 byte
  static FadingBrighten = new Uint8Array(256)
  static FadingShade = new Uint8Array(256)
  static FadingLight = new Uint8Array(256)
  static RemapTables = new Uint8Array(7680) // [10][3][256]
  static FadingGreen = new Uint8Array(256)
  static FadingYellow = new Uint8Array(256)
  static FadingRed = new Uint8Array(256)
  static TranslucentTable = new Uint8Array(3328)
  static WhiteTranslucentTable = new Uint8Array(512)
  static MouseTranslucentTable = new Uint8Array(1280)
  static TransIconset: Uint8Array | null = null
  static UnitShadow = new Uint8Array(512)
  static SpecialGhost = new Uint8Array(512)
  TacPixelX: number = 0
  TacPixelY: number = 0
  DesiredTacticalCoord: number = 0 // COORDINATE
  IsToRedraw_Display: boolean = false
  IsRepairMode: boolean = false
  IsSellMode: boolean = false
  IsTargettingMode: number = 0 // 2 bits, no sign
  IsRubberBand: boolean = false
  IsTentative: boolean = false
  static TacButton = new TacticalClass()
  IsShadowPresent: boolean = false
  BandX: number = 0
  BandY: number = 0
  NewX: number = 0
  NewY: number = 0
  static ShadowShapes: Uint8Array | null = null
  static ShadowTrans = new Uint8Array(1280)
  /** By cell: 1 when it is to be drawn again. */
  static CellRedraw = new Uint8Array(MAP_CELL_TOTAL)

  // display.cpp:149
  Construct_Display(): void {
    throw new Untranslated('DisplayClass::DisplayClass')
  }

  // display.cpp:1136
  Read_INI(buffer: string | null): void {
    throw new Untranslated('DisplayClass::Read_INI')
  }

  // display.cpp:188
  override One_Time(): void {
    throw new Untranslated('DisplayClass::One_Time')
  }

  // display.cpp:259
  override Init_Clear(): void {
    throw new Untranslated('DisplayClass::Init_Clear')
  }

  // display.cpp:300
  override Init_IO(): void {
    throw new Untranslated('DisplayClass::Init_IO')
  }

  // display.cpp:329
  override Init_Theater(theater: number): void {
    throw new Untranslated('DisplayClass::Init_Theater')
  }

  // display.cpp:1013
  override AI(input: Ref<number>, x: number, y: number): void {
    throw new Untranslated('DisplayClass::AI')
  }

  // display.cpp:1772
  override Draw_It(forced: boolean = false): void {
    throw new Untranslated('DisplayClass::Draw_It') // drawing
  }

  // display.cpp:3745
  Center_Map(): void {
    throw new Untranslated('DisplayClass::Center_Map')
  }

  // display.cpp:1554
  Map_Cell(cell: number, house: HouseClass | null): boolean {
    throw new Untranslated('DisplayClass::Map_Cell')
  }

  // display.cpp:1103
  Click_Cell_Calc(x: number, y: number): number {
    throw new Untranslated('DisplayClass::Click_Cell_Calc')
  }

  // display.h:151
  Help_Text(arg0: number, arg1: number = -1, arg2: number = -1, arg3: number = YELLOW, arg4: boolean = false, arg5: number = 0): void {
    throw new Untranslated('DisplayClass::Help_Text')
  }

  // display.h:152
  Get_Mouse_Shape(): number {
    throw new Error('DisplayClass::Get_Mouse_Shape is pure virtual')
  }

  // display.cpp:1349
  Scroll_Map(facing: number, distance: Ref<number>, really: boolean): boolean {
    throw new Untranslated('DisplayClass::Scroll_Map')
  }

  // display.cpp:1441
  Refresh_Cells(cell: number, list: readonly number[] | null): void {
    throw new Untranslated('DisplayClass::Refresh_Cells')
  }

  // display.cpp:627
  Set_View_Dimensions(x: number, y: number, width: number = -1, height: number = -1): void {
    throw new Untranslated('DisplayClass::Set_View_Dimensions')
  }

  // display.h:160
  Put_Place_Back(arg0: TechnoClass | null): void {
    throw new Untranslated('DisplayClass::Put_Place_Back')
  }

  // display.cpp:948
  Cursor_Mark(pos: number, on: boolean): void {
    throw new Untranslated('DisplayClass::Cursor_Mark')
  }

  // display.cpp:688
  Set_Cursor_Shape(list: readonly number[] | null): void {
    throw new Untranslated('DisplayClass::Set_Cursor_Shape')
  }

  // display.cpp:802
  Set_Cursor_Pos(pos: number = -1): number {
    throw new Untranslated('DisplayClass::Set_Cursor_Pos')
  }

  // display.cpp:890
  Get_Occupy_Dimensions(w: Ref<number>, h: Ref<number>, list: readonly number[] | null): void {
    throw new Untranslated('DisplayClass::Get_Occupy_Dimensions')
  }

  // display.cpp:3453
  Set_Tactical_Position(coord: number): void {
    throw new Untranslated('DisplayClass::Set_Tactical_Position')
  }

  // display.cpp:2683
  Refresh_Band(): void {
    throw new Untranslated('DisplayClass::Refresh_Band') // drawing
  }

  // display.cpp:2611
  Select_These(coord1: number, coord2: number): void {
    throw new Untranslated('DisplayClass::Select_These')
  }

  // display.cpp:2350
  Pixel_To_Coord(x: number, y: number): number {
    throw new Untranslated('DisplayClass::Pixel_To_Coord')
  }

  // display.cpp:1641
  Coord_To_Pixel(coord: number, x: Ref<number>, y: Ref<number>): boolean {
    throw new Untranslated('DisplayClass::Coord_To_Pixel')
  }

  // display.cpp:1681
  Push_Onto_TacMap(source: Ref<number>, dest: Ref<number>): boolean {
    throw new Untranslated('DisplayClass::Push_Onto_TacMap')
  }

  // display.cpp:1077
  Remove(object: ObjectClass | null, layer: number): void {
    throw new Untranslated('DisplayClass::Remove')
  }

  // display.cpp:1051
  Submit(object: ObjectClass | null, layer: number): void {
    throw new Untranslated('DisplayClass::Submit')
  }

  // display.cpp:2392
  Calculated_Cell(dir: number, house: number): number {
    throw new Untranslated('DisplayClass::Calculated_Cell')
  }

  // display.cpp:3685
  In_View(cell: number): boolean {
    throw new Untranslated('DisplayClass::In_View')
  }

  // display.cpp:732
  Passes_Proximity_Check(object: ObjectTypeClass | null): boolean {
    throw new Untranslated('DisplayClass::Passes_Proximity_Check')
  }

  // display.cpp:1730
  Cell_Object(cell: number, x: number = 0, y: number = 0): ObjectClass | null {
    throw new Untranslated('DisplayClass::Cell_Object')
  }

  // display.cpp:2269
  Next_Object(object: ObjectClass | null): ObjectClass | null {
    throw new Untranslated('DisplayClass::Next_Object')
  }

  // display.cpp:2309
  Prev_Object(object: ObjectClass | null): ObjectClass | null {
    throw new Untranslated('DisplayClass::Prev_Object')
  }

  // display.cpp:1473
  Cell_Shadow(cell: number): number {
    throw new Untranslated('DisplayClass::Cell_Shadow')
  }

  // display.cpp:556
  Text_Overlap_List(text: string | null, x: number, y: number, lines: number = 1): readonly number[] | null {
    throw new Untranslated('DisplayClass::Text_Overlap_List')
  }

  // display.cpp:3721
  Is_Spot_Free(coord: number): boolean {
    throw new Untranslated('DisplayClass::Is_Spot_Free')
  }

  // display.cpp:3712
  Closest_Free_Spot(coord: number, any: boolean = false): number {
    throw new Untranslated('DisplayClass::Closest_Free_Spot')
  }

  // display.cpp:3591
  Sell_Mode_Control(control: number): void {
    throw new Untranslated('DisplayClass::Sell_Mode_Control')
  }

  // display.cpp:3638
  Repair_Mode_Control(control: number): void {
    throw new Untranslated('DisplayClass::Repair_Mode_Control')
  }

  // display.h:190
  Flag_Cell(cell: number): void {
    throw new Untranslated('DisplayClass::Flag_Cell')
  }

  // display.h:195
  Is_Cell_Flagged(cell: number): boolean {
    throw new Untranslated('DisplayClass::Is_Cell_Flagged')
  }

  // display.cpp:3488
  Compute_Start_Pos(): void {
    throw new Untranslated('DisplayClass::Compute_Start_Pos')
  }

  // display.cpp:2943
  Mouse_Right_Press(): void {
    throw new Untranslated('DisplayClass::Mouse_Right_Press')
  }

  // display.cpp:3372
  Mouse_Left_Press(x: number, y: number): void {
    throw new Untranslated('DisplayClass::Mouse_Left_Press')
  }

  // display.cpp:2992
  Mouse_Left_Up(shadow: boolean, object: ObjectClass | null, action: number, wwsmall: boolean = false): void {
    throw new Untranslated('DisplayClass::Mouse_Left_Up')
  }

  // display.cpp:3399
  Mouse_Left_Held(x: number, y: number): void {
    throw new Untranslated('DisplayClass::Mouse_Left_Held')
  }

  // display.cpp:3221
  Mouse_Left_Release(cell: number, x: number, y: number, object: ObjectClass | null, action: number, wwsmall: boolean = false): void {
    throw new Untranslated('DisplayClass::Mouse_Left_Release')
  }

  // display.cpp:2110
  Redraw_Icons(draw_flags: number = 0): void {
    throw new Untranslated('DisplayClass::Redraw_Icons') // drawing
  }

  // display.cpp:2167
  Redraw_Shadow(): void {
    throw new Untranslated('DisplayClass::Redraw_Shadow') // drawing
  }

  // display.cpp:2217
  Redraw_Shadow_Rects(): void {
    throw new Untranslated('DisplayClass::Redraw_Shadow_Rects') // drawing
  }
}

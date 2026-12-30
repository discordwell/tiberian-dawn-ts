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

// Translated to TypeScript and changed: RADAR.CPP and its header.

import {
  DisplayClass, GadgetClass, TacticalClass, Untranslated, type HouseClass, type Ref,
} from './all.ts'

export class RadarTacticalClass extends GadgetClass {

  // radar.h:153
  Construct_RadarTactical(): void {
    throw new Untranslated('RadarTacticalClass::RadarTacticalClass')
  }

  // radar.cpp:1361
  override Action(flags: number, key: Ref<number>): number {
    throw new Untranslated('RadarTacticalClass::Action')
  }
}

export class RadarClass extends DisplayClass {
  RadX: number = 0
  RadOffX: number = 0
  RadY: number = 0
  RadOffY: number = 0
  RadWidth: number = 0
  RadHeight: number = 0
  RadIWidth: number = 0
  RadIHeight: number = 0
  RadPWidth: number = 0
  RadPHeight: number = 0
  IsToRedraw_Radar: boolean = false
  RadarCursorRedraw: boolean = false
  DoesRadarExist: boolean = false
  IsRadarActive: boolean = false
  IsRadarActivating: boolean = false
  IsRadarDeactivating: boolean = false
  SpecialRadarFrame: number = 0 // 3 bits, no sign
  RadarAnimFrame: number = 0 // 6 bits, no sign
  static RadarAnim: Uint8Array | null = null
  static RadarButton = new TacticalClass()
  RadarX: number = 0 // 32 bits, no sign
  RadarY: number = 0 // 32 bits, no sign
  RadarCell: number = 0 // 32 bits, no sign
  BaseX: number = 0 // 32 bits, no sign
  BaseY: number = 0 // 32 bits, no sign
  RadarWidth: number = 0 // 32 bits, no sign
  RadarCellWidth: number = 0 // 32 bits, no sign
  RadarHeight: number = 0 // 32 bits, no sign
  RadarCellHeight: number = 0 // 32 bits, no sign
  IsZoomed: boolean = false
  IsPlayerNames: boolean = false
  PixelPtr: number = 0 // 32 bits, no sign
  ZoomFactor: number = 0
  PixelStack = new Int16Array(200)

  // radar.cpp:100
  Construct_Radar(): void {
    throw new Untranslated('RadarClass::RadarClass')
  }

  // radar.cpp:129
  override One_Time(): void {
    throw new Untranslated('RadarClass::One_Time')
  }

  // radar.cpp:173
  override Init_Clear(): void {
    throw new Untranslated('RadarClass::Init_Clear')
  }

  // radar.cpp:987
  override Map_Cell(cell: number, house: HouseClass | null): boolean {
    throw new Untranslated('RadarClass::Map_Cell')
  }

  // radar.cpp:957
  override Click_Cell_Calc(x: number, y: number): number {
    throw new Untranslated('RadarClass::Click_Cell_Calc')
  }

  // radar.cpp:1295
  override AI(input: Ref<number>, x: number, y: number): void {
    throw new Untranslated('RadarClass::AI')
  }

  // radar.cpp:329
  override Draw_It(forced: boolean = false): void {
    throw new Untranslated('RadarClass::Draw_It') // drawing
  }

  // radar.cpp:1551
  override Refresh_Cells(cell: number, list: readonly number[] | null): void {
    throw new Untranslated('RadarClass::Refresh_Cells')
  }

  // radar.cpp:1744
  override Set_Map_Dimensions(x: number, y: number, w: number, h: number): void {
    throw new Untranslated('RadarClass::Set_Map_Dimensions')
  }

  // radar.cpp:1767
  override Set_Tactical_Position(coord: number): void {
    throw new Untranslated('RadarClass::Set_Tactical_Position')
  }

  // radar.cpp:665
  Zoom_Mode(cell: number): void {
    throw new Untranslated('RadarClass::Zoom_Mode')
  }

  // radar.cpp:909
  Click_In_Radar(ptr_x: Ref<number>, ptr_y: Ref<number>, change: boolean = false): number {
    throw new Untranslated('RadarClass::Click_In_Radar')
  }

  // radar.cpp:1089
  Cell_XY_To_Radar_Pixel(cellx: number, celly: number, x: Ref<number>, y: Ref<number>): void {
    throw new Untranslated('RadarClass::Cell_XY_To_Radar_Pixel')
  }

  // radar.cpp:1575
  Set_Radar_Position(cell: number): void {
    throw new Untranslated('RadarClass::Set_Radar_Position')
  }

  // radar.cpp:1721
  Radar_Position(): number {
    throw new Untranslated('RadarClass::Radar_Position')
  }

  // radar.cpp:215
  Radar_Activate(control: number): boolean {
    throw new Untranslated('RadarClass::Radar_Activate')
  }

  // radar.cpp:763
  Plot_Radar_Pixel(cell: number): void {
    throw new Untranslated('RadarClass::Plot_Radar_Pixel')
  }

  // radar.cpp:876
  Radar_Pixel(cell: number): void {
    throw new Untranslated('RadarClass::Radar_Pixel') // drawing
  }

  // radar.h:84
  Coord_To_Radar_Pixel(coord: number, x: Ref<number>, y: Ref<number>): void {
    throw new Untranslated('RadarClass::Coord_To_Radar_Pixel')
  }

  // radar.cpp:996
  Cursor_Cell(cell: number, value: number): void {
    throw new Untranslated('RadarClass::Cursor_Cell') // drawing
  }

  // radar.cpp:1020
  Mark_Radar(x1: number, y1: number, x2: number, y2: number, value: number, barlen: number): void {
    throw new Untranslated('RadarClass::Mark_Radar') // drawing
  }

  // radar.cpp:1115
  Radar_Cursor(forced: boolean = false): void {
    throw new Untranslated('RadarClass::Radar_Cursor') // drawing
  }

  // radar.cpp:494
  Render_Terrain(cell: number, x: number, y: number, size: number): void {
    throw new Untranslated('RadarClass::Render_Terrain') // drawing
  }

  // radar.cpp:1789
  Cell_On_Radar(cell: number): boolean {
    throw new Untranslated('RadarClass::Cell_On_Radar')
  }

  // radar.cpp:580
  Render_Infantry(cell: number, x: number, y: number, size: number): void {
    throw new Untranslated('RadarClass::Render_Infantry') // drawing
  }

  // radar.cpp:635
  Render_Overlay(cell: number, x: number, y: number, size: number): void {
    throw new Untranslated('RadarClass::Render_Overlay') // drawing
  }

  // radar.cpp:1248
  Radar_Anim(): void {
    throw new Untranslated('RadarClass::Radar_Anim')
  }

  // radar.h:93
  Is_Radar_Active(): boolean {
    throw new Untranslated('RadarClass::Is_Radar_Active')
  }

  // radar.h:94
  Is_Radar_Existing(): boolean {
    throw new Untranslated('RadarClass::Is_Radar_Existing')
  }

  // radar.cpp:1819
  Player_Names(on: boolean): void {
    throw new Untranslated('RadarClass::Player_Names')
  }

  // radar.h:106
  Is_Player_Names(): number {
    throw new Untranslated('RadarClass::Is_Player_Names')
  }

  // radar.cpp:1847
  Draw_Names(): void {
    throw new Untranslated('RadarClass::Draw_Names') // drawing
  }

  // radar.h:108
  Is_Zoomed(): number {
    throw new Untranslated('RadarClass::Is_Zoomed')
  }
}

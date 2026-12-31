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
// The functions are in the order of DISPLAY.CPP. What only draws is in src/browser/draw/display.ts: the icons of the ground, the shroud, the colour tables, the clipping window.

import {
  ACTION_AIR_STRIKE, ACTION_ATTACK, ACTION_CAPTURE, ACTION_ENTER, ACTION_GUARD_AREA, ACTION_HARVEST, ACTION_ION, ACTION_MOVE, ACTION_NOMOVE, ACTION_NONE, ACTION_NO_REPAIR,
  ACTION_NO_SELL, ACTION_NUKE_BOMB, BSTATE_CONSTRUCTION, ACTION_REPAIR, ACTION_SABOTAGE, ACTION_SELECT, ACTION_SELF, ACTION_SELL, ACTION_SELL_UNIT, ACTION_TOGGLE_SELECT, CC_GREEN, CELL_LEPTON_H,
  CELL_LEPTON_W, CELL_PIXEL_H, CELL_PIXEL_W, DIR_E, DIR_N, DIR_S, DIR_W, EventClass_PLACE, EventClass_REPAIR, EventClass_SELL, EventClass_SPECIAL_PLACE, FACING_COUNT, FACING_E,
  FACING_FIRST, FACING_N, FACING_NE, FACING_NW, FACING_S, FACING_SE, FACING_SW, FACING_W, GadgetClass_LEFTHELD, GadgetClass_LEFTPRESS, GadgetClass_LEFTRELEASE, GadgetClass_LEFTUP,
  GadgetClass_RIGHTPRESS, GadgetClass_RIGHTRELEASE, HOUSE_NEUTRAL, HOUSE_NONE, LAND_BEACH, LAND_CLEAR, LAND_ROAD, LAND_WATER, LAYER_COUNT, LAYER_FIRST, LAYER_GROUND, LTGREY,
  MAP_CELL_H, MAP_CELL_TOTAL, MAP_CELL_W, MOUSE_AIR_STRIKE, MOUSE_AREA_GUARD, MOUSE_CAN_ATTACK, MOUSE_CAN_MOVE, MOUSE_CAN_SELECT, MOUSE_DEMOLITIONS, MOUSE_DEPLOY, MOUSE_ENTER,
  MOUSE_ION_CANNON, MOUSE_NORMAL, MOUSE_NO_MOVE, MOUSE_NO_REPAIR, MOUSE_NO_SELL_BACK, MOUSE_NUCLEAR_BOMB, MOUSE_REPAIR, MOUSE_SELL_BACK, MOUSE_SELL_UNIT, OVERLAY_NONE, PINK,
  REFRESH_EOL, REFRESH_SIDEBAR, RTTI_AIRCRAFT, RTTI_ANIM, RTTI_BUILDING, RTTI_BUILDINGTYPE, RTTI_INFANTRY, RTTI_TERRAIN, RTTI_UNIT, SHAPE_BUFFER_SIZE, SOURCE_AIR, SOURCE_BEACH,
  SOURCE_EAST, SOURCE_NORTH, SOURCE_OCEAN, SOURCE_SHIPPING, SOURCE_SOUTH, SOURCE_VISIBLE, SOURCE_WEST, SPC_AIR_STRIKE, SPC_ION_CANNON, SPC_NONE, SPC_NUCLEAR_BOMB, STRUCT_MISSION,
  THEATER_DESERT, TXT_ENEMY_SOLDIER, TXT_ENEMY_STRUCTURE, TXT_ENEMY_VEHICLE, TXT_NONE, TXT_SHADOW, VOX_DEPLOY, WAYPT_COUNT, WAYPT_HOME, WAYPT_REINF, YELLOW,
  Adjacent_Cell, Bound, Cell_Coord, Cell_To_Lepton, Cell_X, Cell_Y, Coord_Add, Coord_Cell, Coord_Move, Coord_Scatter, Coord_X, Coord_XCell, Coord_XLepton, Coord_Y, Coord_YCell, Coord_YLepton, Dir_Facing, Distance,
  Lepton_To_Cell, Lepton_To_Pixel, Pixel_To_Lepton, XYPixel_Coord, XY_Cell, XY_Coord,
  AircraftTypeClass, AnimClass, AnimTypeClass, As_Target_Cell, BuildingClass, BuildingTypeClass, Buildings, BulletTypeClass, CellClass, CellTriggers, CurrentObject, EventClass_Int_Cell,
  EventClass_Rtti_Int, EventClass_Target, G, GadgetClass, Get_Mouse_X, Get_Mouse_Y, Infantry, InfantryTypeClass, Keyboard, LayerClass, Map, MapClass, Messages, New_MixFile, OutList, OverlayTypeClass,
  Random_Pick, SmudgeTypeClass, Speak, TemplateTypeClass, TerrainTypeClass, Theater_From_Name, Theaters, TriggerClass, UnitTypeClass, Units, Unselect_All, Untranslated,
  Views, WWGetPrivateProfileEntries, WWGetPrivateProfileInt, WWGetPrivateProfileString, Waypoint, atoi, type HouseClass, type ObjectClass, type ObjectTypeClass, type Ref, type TechnoClass,
  type TechnoTypeClass,
} from './all.ts'

/** What an int becomes when it is stored in a CELL. */
const As_CELL = (value: number): number => (value << 16) >> 16

/**
 * Shifts a rectangle into one that starts at 0, 0. Returns whether it touched the left or upper edge or had to be shifted.
 *
 * This is CLIPRECT.ASM of the first release, not the C++ that stands in for it. When the rectangle is larger than the space, it can start below 0.
 */
function Confine_Rect(x: Ref<number>, y: Ref<number>, dw: number, dh: number, width: number, height: number): boolean {
  let shifted = false
  if (x.Value <= 0) {
    x.Value = 0
    shifted = true
  } else if (x.Value + dw > width) {
    x.Value = width - dw
    shifted = true
  }
  if (y.Value <= 0) {
    y.Value = 0
    shifted = true
  } else if (y.Value + dh > height) {
    y.Value = height - dh
    shifted = true
  }
  return shifted
}

/** By which of the cells left, below, right and above are mapped (8, 4, 2, 1): the piece of shroud, -1 for a cell that is to be mapped too, -2 when the corners decide. */
const CardShadow = [-2, 0, 1, 2, 3, -1, 4, -1, 5, 6, -1, -1, 7, -1, -1, -1]
/** The same by the corners: upper left, lower left, lower right, upper right. -2 is all black. */
const DiagShadow = [-2, 8, 9, -1, 10, -1, -1, -1, 11, -1, -1, -1, -1, -1, -1, -1]

const EDGE_ZONE = CELL_LEPTON_W * 2

/** The pointer over a cell under the shroud. It must not tell what is there. */
function Mouse_Over_Shadow(action: number): number {
  switch (action) {
    case ACTION_GUARD_AREA: return MOUSE_AREA_GUARD
    case ACTION_NONE: return MOUSE_NORMAL
    case ACTION_NO_SELL:
    case ACTION_SELL:
    case ACTION_SELL_UNIT: return MOUSE_NO_SELL_BACK
    case ACTION_NO_REPAIR:
    case ACTION_REPAIR: return MOUSE_NO_REPAIR
    case ACTION_ION: return MOUSE_ION_CANNON
    case ACTION_NUKE_BOMB: return MOUSE_NUCLEAR_BOMB
    case ACTION_AIR_STRIKE: return MOUSE_AIR_STRIKE
    case ACTION_NOMOVE:
      if (CurrentObject.length && CurrentObject[0]!.What_Am_I() === RTTI_AIRCRAFT) return MOUSE_NO_MOVE
      return MOUSE_CAN_MOVE
    default: return MOUSE_CAN_MOVE
  }
}

/** The pointer for what a click would do. */
function Mouse_Over_Clear(action: number): number {
  switch (action) {
    case ACTION_TOGGLE_SELECT:
    case ACTION_SELECT: return MOUSE_CAN_SELECT
    case ACTION_MOVE: return MOUSE_CAN_MOVE
    case ACTION_GUARD_AREA: return MOUSE_AREA_GUARD
    case ACTION_HARVEST:
    case ACTION_ATTACK: return MOUSE_CAN_ATTACK
    case ACTION_SABOTAGE: return MOUSE_DEMOLITIONS
    case ACTION_ENTER:
    case ACTION_CAPTURE: return MOUSE_ENTER
    case ACTION_NOMOVE: return MOUSE_NO_MOVE
    case ACTION_NO_SELL: return MOUSE_NO_SELL_BACK
    case ACTION_NO_REPAIR: return MOUSE_NO_REPAIR
    case ACTION_SELF: return MOUSE_DEPLOY
    case ACTION_REPAIR: return MOUSE_REPAIR
    case ACTION_SELL_UNIT: return MOUSE_SELL_UNIT
    case ACTION_SELL: return MOUSE_SELL_BACK
    case ACTION_ION: return MOUSE_ION_CANNON
    case ACTION_NUKE_BOMB: return MOUSE_NUCLEAR_BOMB
    case ACTION_AIR_STRIKE: return MOUSE_AIR_STRIKE
    default: return MOUSE_NORMAL
  }
}

/** Whether Next_Object and Prev_Object stop at this one: the player owns it and can select it. */
const Is_Players_Own = (obj: ObjectClass): boolean =>
  obj.Is_Techno() && (obj as TechnoClass).IsDiscoveredByPlayer && obj.Class_Of().IsSelectable && obj.Owner() === G.PlayerPtr!.Class.House

/** Takes the mouse over the field. In C++ this class is a member of DisplayClass. */
export class TacticalClass extends GadgetClass {
  constructor() {
    super(0, 0, 0, 0, GadgetClass_LEFTPRESS | GadgetClass_LEFTRELEASE | GadgetClass_LEFTHELD | GadgetClass_LEFTUP | GadgetClass_RIGHTPRESS, true)
  }

  override Action(flags: number, key: Ref<number>): number {
    let x: number // Sub cell pixel coordinates.
    let y: number
    let object: ObjectClass | null = null
    let action = ACTION_NONE // Action possible with currently selected object.

    /*
    **	Set some working variables that depend on the mouse position. For the press
    **	or release event, special mouse queuing storage variables are used. Other
    **	events must use the current mouse position globals.
    */
    let edge = false
    if (flags & (GadgetClass_LEFTPRESS | GadgetClass_LEFTRELEASE | GadgetClass_RIGHTPRESS | GadgetClass_RIGHTRELEASE)) {
      x = Keyboard.MouseQX
      y = Keyboard.MouseQY
    } else {
      x = Get_Mouse_X()
      y = Get_Mouse_Y()

      // The edges of a screen of 320 by 200. The original never changed them for the larger one.
      if (x === 0 || y === 199 || x === 319) edge = true
    }
    const coord = Map.Pixel_To_Coord(x, y)
    const cell = Coord_Cell(coord)
    if (coord) {
      const player = G.PlayerPtr!
      const shadow = !Map.Cell(cell).IsVisible && !G.Debug_Unshroud
      x -= Map.TacPixelX
      y -= Map.TacPixelY

      /*
      ** Cause any displayed cursor to move along with the mouse cursor.
      */
      if (cell !== Map.ZoneCell) {
        Map.Set_Cursor_Pos(cell)
      }

      /*
      **	Determine the object that the mouse is currently over.
      */
      if (!shadow) {
        object = Map.Close_Object(coord)
      }

      /*
      **	If there is a currently selected object, then the action to perform if
      **	the left mouse button were clicked must be determined.
      */
      if (CurrentObject.length) {
        if (object) {
          action = CurrentObject[0]!.What_Action_Object(object)
        } else {
          action = CurrentObject[0]!.What_Action_Cell(cell)
        }
      } else {
        if (object && object.Class_Of().IsSelectable) {
          action = ACTION_SELECT
        }

        if (Map.IsRepairMode) {
          if (object && object.Owner() === player.Class.House && object.Can_Repair()) {
            action = ACTION_REPAIR
          } else {
            action = ACTION_NO_REPAIR
          }
        }

        if (Map.IsSellMode) {
          if (object && object.Owner() === player.Class.House && object.Can_Demolish()) {
            if (object.What_Am_I() === RTTI_BUILDING) {
              action = ACTION_SELL
            } else {
              action = ACTION_SELL_UNIT
            }
          } else {
            /*
            **	Check to see if the cursor is over an owned wall.
            */
            const cellptr = Map.Cell(cell)
            if (cellptr.Overlay !== OVERLAY_NONE && OverlayTypeClass.As_Reference(cellptr.Overlay).IsWall && cellptr.Owner === player.Class.House) {
              action = ACTION_SELL
            } else {
              action = ACTION_NO_SELL
            }
          }
        }

        if (Map.IsTargettingMode === SPC_ION_CANNON) {
          action = ACTION_ION
        }

        if (Map.IsTargettingMode === SPC_NUCLEAR_BOMB) {
          action = ACTION_NUKE_BOMB
        }

        if (Map.IsTargettingMode === SPC_AIR_STRIKE) {
          action = ACTION_AIR_STRIKE
        }

        if (Map.PendingObject) {
          action = ACTION_NONE
        }
      }

      /*
      **	Move any cursor displayed.
      */
      if (cell !== Map.ZoneCell) {
        Map.Set_Cursor_Pos(cell)
      }

      /*
      **	A right mouse button press cancels the current action or selection.
      */
      if (flags & GadgetClass_RIGHTPRESS) {
        Map.Mouse_Right_Press()
      }

      /*
      **	Make sure that if the mouse button has been released and the map doesn't know about it,
      **	then it must be informed. Do this by faking a mouse release event.
      */
      if (flags & GadgetClass_LEFTUP && Map.IsRubberBand) {
        flags |= GadgetClass_LEFTRELEASE
      }

      /*
      **	When the mouse buttons aren't pressed, only the mouse cursor shape is processed.
      **	The shape changes depending on what object the mouse is currently over and what
      **	object is currently selected.
      */
      if (!edge) {
        if (flags & GadgetClass_LEFTUP) {
          Map.Mouse_Left_Up(shadow, object, action)
        }
      }

      /*
      **	Normal actions occur when the mouse button is released. The press event is
      **	intercepted and possible rubber-band mode is flagged.
      */
      if (flags & GadgetClass_LEFTRELEASE) {
        Map.Mouse_Left_Release(cell, x, y, object, action)
      }

      /*
      **	When the mouse is first pressed on the map, then record the mouse
      **	position so that a proper check before going into rubber band
      **	mode can be made. Rubber band mode starts when the mouse is
      **	held down and moved a certain minimum distance.
      */
      if (!edge && flags & GadgetClass_LEFTPRESS) {
        Map.Mouse_Left_Press(x, y)
      }

      /*
      **	While the mouse is being held down, determine if rubber band mode should
      **	start. If rubber band mode is already active, then update the size
      **	and flag the map to redraw it.
      */
      if (flags & GadgetClass_LEFTHELD) {
        Map.Mouse_Left_Held(x, y)
      }
    }

    return super.Action(0, key)
  }
}

/** What is left of ObjectClass::Render without a picture: the mark goes off the object, and in the view TechnoClass::Draw_It takes the one off its door. */
function Take_Marks_Off(object: ObjectClass, forced: boolean): void {
  if (!G.Debug_Unshroud && !((forced || object.IsToDisplay) && object.IsDown && !object.IsInLimbo)) return
  object.IsToDisplay = false
  if (!object.Is_Techno() || !Map.Coord_To_Pixel(object.Render_Coord(), { Value: 0 }, { Value: 0 })) return
  const techno = object as TechnoClass

  // BuildingClass::Draw_It also draws the vehicle that is on its way out.
  if (techno.What_Am_I() === RTTI_BUILDING && (techno as BuildingClass).BState !== BSTATE_CONSTRUCTION && techno.IsTethered && techno.In_Radio_Contact()) {
    const contact = techno.Contact_With_Whom()!
    if (!contact.IsInLimbo) Take_Marks_Off(contact, true)
  }
  techno.Door.Clear_Redraw_Flag()
}

export class DisplayClass extends MapClass {
  Theater: number = 0 // TheaterType, 1 byte
  /** The upper left corner of the view. Set_Tactical_Position changes it. */
  TacticalCoord: number = 0 // COORDINATE
  /** The size of the view. */
  TacLeptonWidth: number = 0
  TacLeptonHeight: number = 0
  /** By LayerType. The order of the objects in the ground layer is part of the game. */
  static Layer: LayerClass<ObjectClass>[] = Array.from({ length: LAYER_COUNT }, () => new LayerClass<ObjectClass>())

  /*
  **	This records the position and shape of a placement cursor to display
  **	over the map. This cursor is used when placing buildings.
  */
  ZoneCell: number = 0 // CELL
  ZoneOffset: number = 0 // 16 bits, with a sign
  CursorSize: readonly number[] | null = null
  /** Is proximity check ok? */
  ProximityCheck: boolean = false

  /*
  ** This holds the building type that is about to be placed upon the map.
  **	It is only valid during the building placement state.
  */
  PendingObjectPtr: ObjectClass | null = null
  PendingObject: ObjectTypeClass | null = null
  PendingHouse: number = 0 // HousesType, 1 byte

  /*
  **	The colour tables of the theater. src/browser/remap.ts fills them.
  */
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
  static UnitShadow = new Uint8Array(512)
  static SpecialGhost = new Uint8Array(512)
  static ShadowTrans = new Uint8Array(1280)

  /** The pixel of the screen where the view begins. */
  TacPixelX: number = 0
  TacPixelY: number = 0
  /** Where the view will be when it is next drawn. */
  DesiredTacticalCoord: number = 0 // COORDINATE
  IsToRedraw_Display: boolean = false
  IsRepairMode: boolean = false
  IsSellMode: boolean = false
  /** The special weapon that the next click fires, a SpecialWeaponType. */
  IsTargettingMode: number = 0 // 2 bits, no sign
  /** A frame is being drawn around objects. */
  IsRubberBand: boolean = false
  /** The mouse is down. Such a frame begins when it has moved far enough. */
  IsTentative: boolean = false
  static TacButton = new TacticalClass()
  IsShadowPresent: boolean = false

  /*
  **	Rubber band mode consists of stretching a box from the anchor point (specified
  **	here) to the current cursor position.
  */
  BandX: number = 0
  BandY: number = 0
  NewX: number = 0
  NewY: number = 0
  /** By cell: 1 when it is to be drawn again. */
  static CellRedraw = new Uint8Array(MAP_CELL_TOTAL)

  /*
  **	The functions of DISPLAY.H.
  */
  Help_Text(_text: number, _x: number = -1, _y: number = -1, _color: number = YELLOW, _quick: boolean = false, _cost: number = 0): void {}

  /** Has no body in C++. MouseClass has the only one. */
  Get_Mouse_Shape(): number {
    throw new Error('DisplayClass::Get_Mouse_Shape is pure virtual')
  }

  Put_Place_Back(_techno: TechnoClass | null): void {}

  Flag_Cell(cell: number): void {
    this.Flag_To_Redraw(false)
    this.IsToRedraw_Display = true
    DisplayClass.CellRedraw[cell] = 1
  }

  Is_Cell_Flagged(cell: number): boolean {
    return DisplayClass.CellRedraw[cell] === 1
  }

  Construct_Display(): void {
    this.Construct_Map()
    this.TacticalCoord = 0
    this.ZoneCell = 0
    this.ZoneOffset = 0
    this.CursorSize = null
    this.ProximityCheck = false
    this.PendingObjectPtr = null
    this.PendingObject = null
    this.PendingHouse = HOUSE_NONE
    this.IsRepairMode = false
    this.IsTargettingMode = SPC_NONE
    this.IsToRedraw_Display = true
    this.IsRubberBand = false
    this.IsTentative = false
    this.IsSellMode = false
  }

  override One_Time(): void {
    this.Set_View_Dimensions(0, Map.Get_Tab_Height())

    super.One_Time()

    /*
    ** Init the CellRedraw bit array.
    */
    DisplayClass.CellRedraw.fill(0)

    this.Set_View_Dimensions(0, Map.Get_Tab_Height())
  }

  override Init_Clear(): void {
    super.Init_Clear()

    /*
    ** Clear any object being placed
    */
    this.PendingObjectPtr = null
    this.PendingObject = null
    this.PendingHouse = HOUSE_NONE
    this.CursorSize = null
    this.IsTargettingMode = SPC_NONE
    this.IsRepairMode = false
    this.IsRubberBand = false
    this.IsTentative = false
    this.IsSellMode = false

    /*
    ** Empty all the display's layers
    */
    for (let layer = LAYER_FIRST; layer < LAYER_COUNT; layer++) {
      DisplayClass.Layer[layer]!.Init()
    }
  }

  override Init_IO(): void {
    super.Init_IO()

    /*
    ** Re-attach our buttons to the main map button list.
    */
    DisplayClass.TacButton.Zap()
    this.Add_A_Button(DisplayClass.TacButton)
  }

  /** The C++ also loads the palette and all colour tables here, which only drawing uses. */
  override Init_Theater(theater: number): void {
    super.Init_Theater(theater)

    /*
    ** Save the new theater value
    */
    this.Theater = theater

    /*
    ** Unload old mixfiles, and cache the new ones
    */
    if (this.Theater !== G.LastTheater) {
      const root = Theaters[this.Theater]!.Root
      G.TheaterData?.Unlink()
      G.TheaterData = New_MixFile(`${root}.MIX`)
      G.TheaterData.Cache()

      /*
      ** Register the hi-res icons mix file now since it is theater specific
      */
      G.TheaterIcons?.Unlink()
      G.TheaterIcons = New_MixFile(`${root.slice(0, 4)}ICNH.MIX`)
      G.TheaterIcons.Cache()
    }
  }

  /** Which cells a help text covers. It depends on the font, and only drawing asks. */
  Text_Overlap_List(_text: string | null, _x: number, _y: number, _lines: number = 1): readonly number[] {
    throw new Untranslated('DisplayClass::Text_Overlap_List') // drawing
  }

  /** All in pixels. Without a size the view reaches to the edge of the screen. */
  Set_View_Dimensions(x: number, y: number, width: number = -1, height: number = -1): void {
    if (width === -1) {
      width = G.ScreenWidth - x
    }
    this.TacLeptonWidth = Pixel_To_Lepton(width)

    if (height === -1) {
      height = G.ScreenHeight - y
    }
    this.TacLeptonHeight = Pixel_To_Lepton(height)

    /*
    **	Adjust the tactical cell if it is now in an invalid position
    **	because of the changed dimensions.
    */
    const xx = { Value: Coord_X(this.TacticalCoord) - this.MapCellX * CELL_LEPTON_W }
    const yy = { Value: Coord_Y(this.TacticalCoord) - this.MapCellY * CELL_LEPTON_H }

    Confine_Rect(xx, yy, this.TacLeptonWidth, this.TacLeptonHeight, this.MapCellWidth * CELL_LEPTON_W, this.MapCellHeight * CELL_LEPTON_H)

    this.Set_Tactical_Position(XY_Coord(xx.Value + this.MapCellX * CELL_LEPTON_W, yy.Value + this.MapCellY * CELL_LEPTON_H))

    this.TacPixelX = x
    this.TacPixelY = y
    this.IsToRedraw_Display = true
    this.Flag_To_Redraw(false)

    DisplayClass.TacButton.X = this.TacPixelX
    DisplayClass.TacButton.Y = this.TacPixelY
    DisplayClass.TacButton.Width = Lepton_To_Pixel(this.TacLeptonWidth)
    DisplayClass.TacButton.Height = Lepton_To_Pixel(this.TacLeptonHeight)
  }

  Set_Cursor_Shape(list: readonly number[] | null): void {
    if (this.CursorSize) {
      this.Cursor_Mark(As_CELL(this.ZoneCell + this.ZoneOffset), false)
    }

    this.ZoneOffset = 0

    if (list) {
      const w = { Value: 0 }
      const h = { Value: 0 }

      this.CursorSize = list.slice(0, list.indexOf(REFRESH_EOL) + 1)
      this.Get_Occupy_Dimensions(w, h, this.CursorSize)
      this.ZoneOffset = As_CELL(-(((h.Value / 2) | 0) * MAP_CELL_W + ((w.Value / 2) | 0)))
      this.Cursor_Mark(As_CELL(this.ZoneCell + this.ZoneOffset), true)
    } else {
      this.CursorSize = null
    }
  }

  /** Whether a building may stand at the cursor because one of the same house is near. For anything but a building the answer is always yes. */
  Passes_Proximity_Check(object: ObjectTypeClass | null): boolean {
    if (!object || !this.CursorSize || object.What_Am_I() !== RTTI_BUILDINGTYPE) {
      return true
    }

    /*
    **	Scan through all cells that the building foundation would cover. If any adjacent
    **	cells to these are of friendly persuasion, then consider the proximity check to
    **	have been a success.
    */
    for (let index = 0; this.CursorSize[index] !== REFRESH_EOL; index++) {
      const cell = As_CELL(this.ZoneCell + this.ZoneOffset + this.CursorSize[index]!)

      for (let facing = FACING_N; facing < FACING_COUNT; facing++) {
        const newcell = Adjacent_Cell(cell, facing)

        if (!this.In_Radar(cell)) return false

        const base = this.Cell(newcell).Cell_Techno()

        /*
        **	The special cell ownership flag allows building adjacent
        **	to friendly walls and bibs even though there is no official
        **	building located there.
        */
        if (this.Cell(newcell).Owner === this.PendingHouse) {
          return true
        }

        if (base && base.What_Am_I() === RTTI_BUILDING && base.House.Class.House === this.PendingHouse) {
          return true
        }
      }
    }
    return false
  }

  /** Moves the outline of the building that is being placed. Without a cell it follows the mouse. Returns where it was before. */
  Set_Cursor_Pos(pos: number = -1): number {
    let prevpos: number // Last position of cursor (for jump-back reasons).

    /*
    **	Follow the mouse position if no cell number is provided.
    */
    if (pos === -1) {
      pos = this.Click_Cell_Calc(Get_Mouse_X(), Get_Mouse_Y())
    }

    if (!this.CursorSize) {
      prevpos = this.ZoneCell
      this.ZoneCell = pos
      return prevpos
    }

    /*
    **	Adjusts the position so that the placement cursor is never partway off the
    **	tactical map.
    */
    const w = { Value: 0 }
    const h = { Value: 0 }
    this.Get_Occupy_Dimensions(w, h, this.CursorSize)

    let x = Cell_X(As_CELL(pos + this.ZoneOffset))
    let y = Cell_Y(As_CELL(pos + this.ZoneOffset))

    const left = Coord_XCell(this.TacticalCoord)
    const top = Coord_YCell(this.TacticalCoord)
    const width = Lepton_To_Cell(this.TacLeptonWidth)
    const height = Lepton_To_Cell(this.TacLeptonHeight)
    if (x < left) x = left
    if (y < top) y = top
    if (x + w.Value >= left + width) x = left + width - w.Value
    // An error of the original: this is meant for y. Below the lower edge the cursor jumps sideways.
    if (y + h.Value >= top + height) x = top + height - h.Value
    pos = As_CELL(XY_Cell(x, y) - this.ZoneOffset)

    /*
    ** This checks to see if NO animation or drawing is to occur and, if so,
    **	exits.
    */
    if (pos === this.ZoneCell) return pos

    prevpos = this.ZoneCell

    /*
    ** Erase the old cursor (if it exists).
    */
    if (this.ZoneCell !== -1) {
      this.Cursor_Mark(As_CELL(this.ZoneCell + this.ZoneOffset), false)
    }

    /*
    ** Render the cursor (could just be animation).
    */
    if (pos !== -1) {
      this.Cursor_Mark(As_CELL(pos + this.ZoneOffset), true)
    }
    this.ZoneCell = pos
    this.ProximityCheck = this.Passes_Proximity_Check(this.PendingObject)

    return prevpos
  }

  /**
   * Gives 0 by 0 for every list. An error of the original: it measures only `if (!list)`, where it means the opposite. So the outline hangs at the mouse
   * by its upper left cell, and it can leave the view at the right and at the bottom.
   */
  Get_Occupy_Dimensions(w: Ref<number>, h: Ref<number>, _list: readonly number[] | null): void {
    w.Value = 0
    h.Value = 0
  }

  Cursor_Mark(pos: number, on: boolean): void {
    if (pos === -1) return

    /*
    **	For every cell in the CursorSize list, invoke its Redraw_Objects and
    **	toggle its IsCursorHere flag
    */
    for (let index = 0; this.CursorSize![index] !== REFRESH_EOL; index++) {
      const cell = As_CELL(pos + this.CursorSize![index]!)
      if (this.In_Radar(cell)) {
        const cellptr = this.Cell(cell)
        cellptr.Redraw_Objects()
        cellptr.IsCursorHere = on
      }
    }

    /*
    **	For every cell in the PendingObjectPtr's Overlap_List, invoke its
    **	Redraw_Objects routine.
    */
    if (this.PendingObjectPtr) {
      const list = this.PendingObjectPtr.Overlap_List()!
      for (let index = 0; list[index] !== REFRESH_EOL; index++) {
        const cell = As_CELL(pos + list[index]!)
        if (this.In_Radar(cell)) {
          this.Cell(cell).Redraw_Objects()
        }
      }
    }
  }

  override AI(input: Ref<number>, x: number, y: number): void {
    if (
      this.IsRubberBand &&
      (Get_Mouse_X() < this.TacPixelX ||
        Get_Mouse_Y() < this.TacPixelY ||
        Get_Mouse_X() >= this.TacPixelX + Lepton_To_Pixel(this.TacLeptonWidth) ||
        Get_Mouse_Y() >= this.TacPixelY + Lepton_To_Pixel(this.TacLeptonHeight))
    ) {
      this.Mouse_Left_Release(-1, Get_Mouse_X(), Get_Mouse_Y(), null, ACTION_NONE)
    }

    super.AI(input, x, y)
  }

  Submit(object: ObjectClass | null, layer: number): void {
    if (object) {
      DisplayClass.Layer[layer]!.Submit(object, layer === LAYER_GROUND)
    }
  }

  Remove(object: ObjectClass | null, layer: number): void {
    if (object) {
      DisplayClass.Layer[layer]!.Delete(object)
    }
  }

  /** The cell under a pixel of the screen, or -1 beside the view. */
  Click_Cell_Calc(x: number, y: number): number {
    x -= this.TacPixelX
    x = Pixel_To_Lepton(x)
    y -= this.TacPixelY
    y = Pixel_To_Lepton(y)

    if (x >>> 0 < this.TacLeptonWidth && y >>> 0 < this.TacLeptonHeight) {
      const tcoord = XY_Coord(Pixel_To_Lepton(Lepton_To_Pixel(Coord_X(this.TacticalCoord))), Pixel_To_Lepton(Lepton_To_Pixel(Coord_Y(this.TacticalCoord))))

      return Coord_Cell(Coord_Add(tcoord, XY_Coord(x, y)))
    }
    return -1
  }

  /** The TriggerClass INI data must have been read before calling this function. */
  Read_INI(buffer: string): void {
    /*
    **	Read the map dimensions.
    */
    this.Set_Map_Dimensions(
      WWGetPrivateProfileInt('MAP', 'X', 1, buffer),
      WWGetPrivateProfileInt('MAP', 'Y', 1, buffer),
      WWGetPrivateProfileInt('MAP', 'Width', MAP_CELL_W - 2, buffer),
      WWGetPrivateProfileInt('MAP', 'Height', MAP_CELL_H - 2, buffer),
    )

    /*
    **	The theater is determined at this point. There is specific data that
    **	is custom to this data. Load the custom data (as it related to terrain)
    **	at this point.
    */
    const name = WWGetPrivateProfileString('MAP', 'Theater', Theaters[THEATER_DESERT]!.Name, 13, buffer)
    this.Theater = Theater_From_Name(name)

    /*
    **	Now that the theater is known, init the entire map hierarchy
    */
    this.Init(this.Theater)

    /*
    **	Special initializations occur when the theater is known.
    */
    TerrainTypeClass.Init(this.Theater)
    TemplateTypeClass.Init(this.Theater)
    OverlayTypeClass.Init(this.Theater)
    UnitTypeClass.Init(this.Theater)
    InfantryTypeClass.Init(this.Theater)
    BuildingTypeClass.Init(this.Theater)
    BulletTypeClass.Init(this.Theater)
    AnimTypeClass.Init(this.Theater)
    AircraftTypeClass.Init(this.Theater)
    SmudgeTypeClass.Init(this.Theater)

    G.LastTheater = this.Theater

    /*
    **	Read the Waypoint entries.
    */
    let buf = ''
    for (let i = 0; i < WAYPT_COUNT; i++) {
      buf = String(i)
      Waypoint[i] = WWGetPrivateProfileInt('Waypoints', buf, -1, buffer)
      if (Waypoint[i] !== -1) {
        this.Cell(Waypoint[i]!).IsWaypoint = true
      }
    }

    /*
    **	Set the starting position (do this after Init(), which clears the cells'
    **	IsWaypoint flags).
    */
    if (Waypoint[WAYPT_HOME] === -1) {
      Waypoint[WAYPT_HOME] = XY_Cell(this.MapCellX, this.MapCellY)
    }
    this.Set_Tactical_Position(Cell_Coord(Waypoint[WAYPT_HOME]!) & 0xFF00FF00)
    Views.fill(Waypoint[WAYPT_HOME]!)

    /*
    **	Read the cell trigger names, and assign TriggerClass pointers.
    **	The names of the entries are put behind the INI data.
    */
    const len = buffer.length + 2
    const trigsection = 'CellTriggers'

    /*
    **	Loop through all CellTrigger entries.
    */
    for (const entry of WWGetPrivateProfileEntries(trigsection, SHAPE_BUFFER_SIZE - len, buffer)) {
      /*
      **	Get a cell trigger assignment.
      */
      buf = WWGetPrivateProfileString(trigsection, entry, null, 19, buffer) ?? buf

      /*
      **	Get cell # from entry name.
      */
      const cell = atoi(entry)
      if (cell > 0 && cell < MAP_CELL_TOTAL && !this.Cell(cell).IsTrigger) {
        /*
        **	Assign trigger pointer using trigger name.
        */
        const trigger = TriggerClass.As_Pointer(buf)
        CellTriggers[cell] = trigger
        if (trigger) {
          this.Cell(cell).IsTrigger = true
          trigger.AttachCount++
        }
      }
    }
  }

  /** Whether the view can move `distance` leptons in a direction. With `really` it moves. `distance` becomes what the edge of the map leaves of it. */
  Scroll_Map(facing: number, distance: Ref<number>, really: boolean): boolean {
    /*
    **	If the distance is invalid then no further checking is required. Bail
    **	with a no-can-do flag.
    */
    if (distance.Value === 0) return false
    const crude = Dir_Facing(facing)

    if (Coord_X(this.TacticalCoord) === Cell_To_Lepton(this.MapCellX) && crude !== FACING_W) {
      if (crude === FACING_SW) facing = DIR_S
      if (crude === FACING_NW) facing = DIR_N
    }
    if (Coord_Y(this.TacticalCoord) === Cell_To_Lepton(this.MapCellY) && crude !== FACING_N) {
      if (crude === FACING_NW) facing = DIR_W
      if (crude === FACING_NE) facing = DIR_E
    }
    if (Coord_X(this.TacticalCoord) + this.TacLeptonWidth === Cell_To_Lepton(this.MapCellX + this.MapCellWidth) && crude !== FACING_E) {
      if (crude === FACING_NE) facing = DIR_N
      if (crude === FACING_SE) facing = DIR_S
    }
    if (Coord_Y(this.TacticalCoord) + this.TacLeptonHeight === Cell_To_Lepton(this.MapCellY + this.MapCellHeight) && crude !== FACING_S) {
      if (crude === FACING_SE) facing = DIR_E
      if (crude === FACING_SW) facing = DIR_W
    }

    /*
    **	Determine the coordinate that it wants to scroll to.
    */
    let coord = Coord_Move(this.TacticalCoord, facing, distance.Value)

    /*
    **	Clip the new coordinate to the edges of the game world.
    */
    const xx = { Value: Coord_X(coord) - Cell_To_Lepton(this.MapCellX) }
    const yy = { Value: Coord_Y(coord) - Cell_To_Lepton(this.MapCellY) }
    let shifted = Confine_Rect(xx, yy, this.TacLeptonWidth, this.TacLeptonHeight, Cell_To_Lepton(this.MapCellWidth), Cell_To_Lepton(this.MapCellHeight))
    if (xx.Value < 0) {
      xx.Value = 0
      shifted = true
    }
    if (yy.Value < 0) {
      yy.Value = 0
      shifted = true
    }
    coord = XY_Coord(xx.Value + Cell_To_Lepton(this.MapCellX), yy.Value + Cell_To_Lepton(this.MapCellY))

    /*
    **	If the desired scroll was bound by the edge of the map, then adjust the distance to more accurately
    **	reflect the actual distance moved.
    */
    if (shifted) {
      distance.Value = Distance(this.TacticalCoord, coord)
    }

    /*
    **	If the new coordinate is the same as the old, then no scrolling would occur.
    */
    if (!distance.Value || coord === this.TacticalCoord) return false

    /*
    **	Since the new coordinate is different than the old one, possibly adjust the real
    **	tactical map accordingly.
    */
    if (really) {
      this.Set_Tactical_Position(coord)
      this.IsToRedraw_Display = true
      this.Flag_To_Redraw(false)
    }
    return true
  }

  /** The list is read anew for each cell. Marking an object can overwrite it, and then the rest of the new list counts, as in the original. */
  Refresh_Cells(cell: number, list: readonly number[] | null): void {
    let index = list![0] === REFRESH_SIDEBAR ? 1 : 0
    while (list![index] !== REFRESH_EOL) {
      const newcell = As_CELL(cell + list![index++]!)
      if (this.In_Radar(newcell)) {
        this.Cell(newcell).Redraw_Objects()
      }
    }
  }

  /** Which piece of shroud a cell shows: -1 for none, -2 for all black. */
  Cell_Shadow(cell: number): number {
    let index: number
    let value = -1

    /*
    **	Don't map cells that are at the top or bottom edge. This solves
    **	problem of accessing cells off the top or bottom of the map and into
    **	who-knows-what memory.
    **
    **	An error of the original: the lowest row goes through, and for it the original does read the memory
    **	behind the cells. Here such a cell counts as not mapped.
    */
    if ((Cell_Y(cell) - 1) >>> 0 > MAP_CELL_H - 2) return -2

    const Is_Mapped = (other: number): boolean => other >= 0 && other < MAP_CELL_TOTAL && this.Cell(other).IsMapped

    if (!Is_Mapped(cell)) {
      /*
      **	Check the cardinal directions first. This will either result
      **	in a solution or the flag to check the diagonals.
      */
      index = 0
      if (Is_Mapped(cell - 1)) index |= 0x08
      if (Is_Mapped(cell + MAP_CELL_W)) index |= 0x04
      if (Is_Mapped(cell + 1)) index |= 0x02
      if (Is_Mapped(cell - MAP_CELL_W)) index |= 0x01
      value = CardShadow[index]!

      /*
      **	The diagonals must be checked, since the cardinal directions
      **	did not yield a valid result.
      */
      if (value === -2) {
        index = 0
        if (Is_Mapped(cell - MAP_CELL_W - 1)) index |= 0x08
        if (Is_Mapped(cell + MAP_CELL_W - 1)) index |= 0x04
        if (Is_Mapped(cell + MAP_CELL_W + 1)) index |= 0x02
        if (Is_Mapped(cell - MAP_CELL_W + 1)) index |= 0x01
        value = DiagShadow[index]!
      }
    }
    return value
  }

  /** Lifts the shroud from a cell for the player. Returns whether it was there. */
  Map_Cell(cell: number, house: HouseClass | null): boolean {
    if (house !== G.PlayerPtr || cell >= As_CELL(this.Size)) return false

    /*
    **	Don't bother remapping this cell if it is already mapped.
    */
    const cellptr = this.Cell(cell)
    if (cellptr.IsMapped) {
      return false
    }

    /*
    ** Mark the cell as being mapped.
    */
    cellptr.IsMapped = true
    cellptr.IsVisible = true
    cellptr.Redraw_Objects()

    /*
    **	Check out all adjacent cells to see if they need
    **	to be mapped as well. This is necessary because of the
    **	"unique" method of showing shadowed cells. Many combinations
    **	are not allowed, and to fix this, just map the cells until
    **	all is ok.
    */
    for (let dir = FACING_FIRST; dir < FACING_COUNT; dir++) {
      const c = Adjacent_Cell(cell, dir)

      // For a cell outside of the map the original finds nothing to do, whatever it reads there.
      if (c < 0 || c >= this.Size) continue

      if (c !== cell && !this.Cell(c).IsMapped) {
        const shadow = this.Cell_Shadow(c)

        /*
        **	Either map the cell or mark it to be refreshed. It
        **	will probably change form if it isn't actually mapped.
        */
        if (shadow === -1) {
          this.Map_Cell(c, house)
        } else {
          if (shadow !== -2) {
            this.Cell(c).IsVisible = true
            this.Cell(c).Redraw_Objects()
          }
        }
      }
    }

    const tech = cellptr.Cell_Techno()
    if (tech) {
      tech.Revealed(house)
    }
    return true
  }

  /** The pixel in the view where a coordinate is drawn. Returns false, and leaves `x` and `y` alone, when it is more than two cells beside the view. */
  Coord_To_Pixel(coord: number, x: Ref<number>, y: Ref<number>): boolean {
    if (coord) {
      const xtac = Pixel_To_Lepton(Lepton_To_Pixel(Coord_X(this.TacticalCoord)))
      let xoff = Pixel_To_Lepton(Lepton_To_Pixel(Coord_X(coord)))

      xoff = xoff + EDGE_ZONE - xtac
      if (xoff >>> 0 <= this.TacLeptonWidth + EDGE_ZONE * 2) {
        const ytac = Pixel_To_Lepton(Lepton_To_Pixel(Coord_Y(this.TacticalCoord)))
        let yoff = Pixel_To_Lepton(Lepton_To_Pixel(Coord_Y(coord)))

        yoff = yoff + EDGE_ZONE - ytac
        if (yoff >>> 0 <= this.TacLeptonHeight + EDGE_ZONE * 2) {
          x.Value = Lepton_To_Pixel(xoff) - CELL_PIXEL_W * 2
          y.Value = Lepton_To_Pixel(yoff) - CELL_PIXEL_H * 2
          return true
        }
      }
    }
    return false
  }

  /** Moves the ends of a line to the edge of the view. Returns false when the line is beside it. */
  Push_Onto_TacMap(source: Ref<number>, dest: Ref<number>): boolean {
    if (!source.Value || !dest.Value) return false

    let x1 = Coord_X(source.Value)
    let y1 = Coord_Y(source.Value)
    let x2 = Coord_X(dest.Value)
    let y2 = Coord_Y(dest.Value)
    const left = Coord_X(this.TacticalCoord)
    const right = Coord_X(this.TacticalCoord) + this.TacLeptonWidth
    const top = Coord_Y(this.TacticalCoord)
    const bottom = Coord_Y(this.TacticalCoord) + this.TacLeptonHeight

    if (x1 < left && x2 < left) return false
    if (x1 > right && x2 > right) return false
    if (y1 < top && y2 < top) return false
    if (y1 > bottom && y2 > bottom) return false

    x1 = Bound(x1, left, right)
    x2 = Bound(x2, left, right)
    y1 = Bound(y1, top, bottom)
    y2 = Bound(y2, top, bottom)

    source.Value = XY_Coord(x1, y1)
    dest.Value = XY_Coord(x2, y2)
    return true
  }

  Cell_Object(cell: number, x: number = 0, y: number = 0): ObjectClass | null {
    return this.Cell(cell).Cell_Object(x, y)
  }

  /**
   * The first half of drawing: the view moves to where it was sent, and those cells are marked that the rubber band or a message covers and that scroll into view.
   * `Copy` moves the part of the old picture that can stay, from x and y to other ones. Returns whether everything has to be drawn anew.
   */
  Move_View(forced: boolean, Copy: (x: number, y: number, tox: number, toy: number, w: number, h: number) => void = () => {}): boolean {
    /*
    **	In rubber band mode, mark all cells under the "rubber band" to be
    **	redrawn.
    */
    this.Refresh_Band()

    const width = Lepton_To_Pixel(this.TacLeptonWidth)
    const height = Lepton_To_Pixel(this.TacLeptonHeight)

    /*
    ** If the multiplayer message system is displaying one or more messages,
    ** flag all cells covered by the messages to redraw.  This will prevent
    ** messages from smearing the map if it scrolls.
    */
    const num = Messages.Num_Messages()
    if (num > 0) {
      const rows = num > 4 ? 5 : num > 3 ? 4 : num > 1 ? 3 : 2
      for (let row = 0; row < rows; row++) {
        const first = Coord_Cell(this.TacticalCoord) + MAP_CELL_W * row
        for (let cell = first; cell < first + Lepton_To_Cell(this.TacLeptonWidth) + 1; cell++) {
          this.Cell(cell).Redraw_Objects()
        }
      }
    }

    /*
    **	Check for a movement of the tactical map. If there has been some
    **	movement, then part (or all) of the icons must be redrawn.
    */
    let oldx = Lepton_To_Pixel(Coord_X(this.TacticalCoord)) - Lepton_To_Pixel(Coord_X(this.DesiredTacticalCoord)) // Old relative offset.
    let oldy = Lepton_To_Pixel(Coord_Y(this.TacticalCoord)) - Lepton_To_Pixel(Coord_Y(this.DesiredTacticalCoord))
    if (oldx !== 0 || oldy !== 0) {
      let oldw = width - Math.abs(oldx) // Replicable width.
      let oldh = height - Math.abs(oldy) // Replicable height.

      if (oldw < 1) forced = true
      if (oldh < 1) forced = true

      /*
      ** Work out which map edges need to be redrawn
      */
      const redraw_right = oldx < 0
      const redraw_left = oldx > 0
      const redraw_bottom = oldy < 0
      const redraw_top = oldy > 0

      /*
      **	Blit any replicable block to avoid having to drawstamp.
      */
      if (!forced) {
        this.Set_Cursor_Pos(-1)
        Copy(
          (oldx < 0 ? -oldx : 0) + this.TacPixelX, (oldy < 0 ? -oldy : 0) + this.TacPixelY,
          (oldx < 0 ? 0 : oldx) + this.TacPixelX, (oldy < 0 ? 0 : oldy) + this.TacPixelY,
          oldw, oldh,
        )
      }

      if (oldx < 0) oldx = 0
      if (oldy < 0) oldy = 0

      /*
      ** Record new map position for future reference.
      */
      G.ScenarioInit++
      this.Set_Tactical_Position(this.DesiredTacticalCoord)
      G.ScenarioInit--

      if (!forced) {
        /*
        **	Set the 'redraw stamp' bit for any cells that could not be copied.
        */
        const startx = -Lepton_To_Pixel(Coord_XLepton(this.TacticalCoord))
        const starty = -Lepton_To_Pixel(Coord_YLepton(this.TacticalCoord))
        const endx = width + CELL_PIXEL_W * 2
        const endy = height + CELL_PIXEL_H * 2
        const Redraw = (x: number, y: number) => {
          const c = this.Click_Cell_Calc(Bound(x, 0, width - 1) + this.TacPixelX, Bound(y, 0, height - 1) + this.TacPixelY)
          if (c > 0) this.Cell(c).Redraw_Objects(true)
        }

        if (oldx < 0x25 && oldy < 0x25) {
          /*
          ** The width of the area we redraw depends on the scroll speed
          */
          const extra_x = oldx >= 16 ? 2 : 1
          const extra_y = oldy >= 16 ? 2 : 1

          /*
          ** Flag the cells across the top of the visible area if required
          */
          if (redraw_top) {
            for (let y = starty; y <= starty + CELL_PIXEL_H * extra_y; y += CELL_PIXEL_H) {
              for (let x = startx; x <= endx; x += CELL_PIXEL_W) Redraw(x, y)
            }
          }

          /*
          ** Flag the cells across the bottom of the visible area if required
          */
          if (redraw_bottom) {
            for (let y = height - CELL_PIXEL_H * (1 + extra_y); y <= height + CELL_PIXEL_H * 3; y += CELL_PIXEL_H) {
              for (let x = startx; x <= endx; x += CELL_PIXEL_W) Redraw(x, y)
            }
          }

          /*
          ** Flag the cells down the left of the visible area if required
          */
          if (redraw_left) {
            for (let x = startx; x <= startx + CELL_PIXEL_W * extra_x; x += CELL_PIXEL_W) {
              for (let y = starty; y <= endy; y += CELL_PIXEL_H) Redraw(x, y)
            }
          }

          /*
          ** Flag the cells down the right of the visible area if required
          */
          if (redraw_right) {
            for (let x = width - CELL_PIXEL_W * (extra_x + 1); x <= width + CELL_PIXEL_W * 3; x += CELL_PIXEL_W) {
              for (let y = starty; y <= endy; y += CELL_PIXEL_H) Redraw(x, y)
            }
          }
        } else {
          oldw -= 48
          oldh -= 48
          for (let y = starty; y <= endy; y += CELL_PIXEL_H) {
            for (let x = startx; x <= endx; x += CELL_PIXEL_W) {
              if (x <= oldx || x >= oldx + oldw || y <= oldy || y >= oldy + oldh) Redraw(x, y)
            }
          }
        }
      }
    } else {
      /*
      **	Set the tactical coordinate just in case the desired tactical has changed but
      **	not enough to result in any visible map change. This is likely to occur with very
      **	slow scroll rates.
      */
      G.ScenarioInit++
      if (this.DesiredTacticalCoord !== this.TacticalCoord) {
        this.Set_Tactical_Position(this.DesiredTacticalCoord)
      }
      G.ScenarioInit--
    }
    return forced
  }

  /**
   * What drawing the view changes in the game's state: the view moves to where it was sent, and the marks for drawing are cleared. The picture itself is the
   * browser's. A click counts from the view, so orders depend on this. What Move_View() marks is drawn here, and once more in the next tick, since the marks set
   * IsToRedraw_Display again.
   */
  override Draw_It(forced: boolean = false): void {
    super.Draw_It(forced)

    if (this.IsToRedraw_Display || forced) {
      this.IsToRedraw_Display = false
      forced = this.Move_View(forced)

      /*
      **	The objects are drawn here, layer by layer. AnimClass::Render marks an animation first, but not while it waits for its start.
      */
      for (let layer = LAYER_GROUND; layer < LAYER_COUNT; layer++) {
        for (const object of DisplayClass.Layer[layer]!.Objects) {
          if (object.What_Am_I() === RTTI_ANIM) {
            if ((object as AnimClass).Delay) continue
            object.IsToDisplay = true
          }
          Take_Marks_Off(object, forced)
        }
      }

      /*
      **	Clear the redraw flags so that normal redraw flag setting can resume.
      */
      DisplayClass.CellRedraw.fill(0)
    }
  }

  Redraw_Icons(_draw_flags: number = 0): void {
    throw new Untranslated('DisplayClass::Redraw_Icons') // drawing
  }

  Redraw_Shadow(): void {
    throw new Untranslated('DisplayClass::Redraw_Shadow') // drawing
  }

  Redraw_Shadow_Rects(): void {
    throw new Untranslated('DisplayClass::Redraw_Shadow_Rects') // drawing
  }

  /** The player's object after this one in the ground layer, or the first of them. */
  Next_Object(object: ObjectClass | null): ObjectClass | null {
    let firstobj: ObjectClass | null = null
    let foundmatch = false

    if (!object) {
      foundmatch = true
    }
    const ground = DisplayClass.Layer[LAYER_GROUND]!
    for (let uindex = 0; uindex < ground.Count(); uindex++) {
      const obj = ground.Objects[uindex]!

      /*
      **	Verify that the object can be selected by and is owned by the player.
      */
      if (Is_Players_Own(obj)) {
        if (!firstobj) firstobj = obj
        if (foundmatch) return obj
        if (object === obj) foundmatch = true
      }
    }
    return firstobj
  }

  /** The player's object before this one in the ground layer, or the last of them. */
  Prev_Object(object: ObjectClass | null): ObjectClass | null {
    let firstobj: ObjectClass | null = null
    let foundmatch = false

    if (!object) {
      foundmatch = true
    }
    const ground = DisplayClass.Layer[LAYER_GROUND]!
    for (let uindex = ground.Count() - 1; uindex >= 0; uindex--) {
      const obj = ground.Objects[uindex]!

      /*
      **	Verify that the object can be selected by and is owned by the player.
      */
      if (Is_Players_Own(obj)) {
        if (!firstobj) firstobj = obj
        if (foundmatch) return obj
        if (object === obj) foundmatch = true
      }
    }
    return firstobj
  }

  /** The coordinate under a pixel of the screen, or 0 beside the view. */
  Pixel_To_Coord(x: number, y: number): number {
    /*
    **	Normalize the pixel coorindates to be relative to the upper left corner
    **	of the tactical map. The coordinates are expressed in leptons.
    */
    x -= this.TacPixelX
    x = Pixel_To_Lepton(x)
    y -= this.TacPixelY
    y = Pixel_To_Lepton(y)

    /*
    **	If pixel coordinate is over the tactical map, then translate it into a coordinate
    **	value. If not, then just return with NULL.
    */
    if (x >>> 0 < this.TacLeptonWidth && y >>> 0 < this.TacLeptonHeight) {
      return Coord_Add(this.TacticalCoord, XY_Coord(x, y))
    }
    return 0
  }

  /** A cell where reinforcements appear, by a SourceType. 0 when there is none. */
  Calculated_Cell(dir: number, house: number): number {
    let cell = 0 // Working cell number.

    while (cell === 0) {
      let x: number
      let y: number
      let index: number

      /*
      **	Select a candidate cell based on the desired method.
      */
      switch (dir) {
        /*
        **	Looks for the northern most straight path shipping lane and returns
        **	the cell of one of the ends.
        */
        case SOURCE_SHIPPING:
          for (y = 0; y < this.MapCellHeight; y++) {
            for (x = 0; x < this.MapCellWidth; x++) {
              if (this.Cell(XY_Cell(this.MapCellX + x, this.MapCellY + y)).Land_Type() !== LAND_WATER) break
            }
            if (x === this.MapCellWidth) {
              return XY_Cell(this.MapCellX + this.MapCellWidth, this.MapCellY + y)
            }
          }
          return 0

        /*
        **	Select a map edge.
        */
        case SOURCE_NORTH:
          index = Random_Pick(1, this.MapCellWidth)
          for (x = 0; x < this.MapCellWidth; x++) {
            cell = XY_Cell(this.MapCellX + ((x + index) % this.MapCellWidth), this.MapCellY - 1)
            if (this.Cell(cell).Is_Generally_Clear() && this.Cell(cell + MAP_CELL_W).Is_Generally_Clear()) break
          }
          if (x === this.MapCellWidth) return 0
          break

        case SOURCE_EAST:
          index = Random_Pick(1, this.MapCellHeight)
          for (y = 0; y < this.MapCellHeight; y++) {
            cell = XY_Cell(this.MapCellX + this.MapCellWidth, this.MapCellY + ((y + index) % this.MapCellHeight))
            if (this.Cell(cell).Is_Generally_Clear() && this.Cell(cell - 1).Is_Generally_Clear()) break
          }
          if (y === this.MapCellHeight) return 0
          break

        case SOURCE_SOUTH:
          index = Random_Pick(1, this.MapCellWidth)
          for (x = 0; x < this.MapCellWidth; x++) {
            cell = XY_Cell(this.MapCellX + ((x + index) % this.MapCellWidth), this.MapCellY + this.MapCellHeight)
            if (this.Cell(cell).Is_Generally_Clear() && this.Cell(cell - MAP_CELL_W).Is_Generally_Clear()) break
          }
          if (x === this.MapCellWidth) return 0
          break

        case SOURCE_WEST:
          index = Random_Pick(1, this.MapCellHeight)
          for (y = 0; y < this.MapCellHeight; y++) {
            cell = XY_Cell(this.MapCellX - 1, this.MapCellY + ((y + index) % this.MapCellHeight))
            if (this.Cell(cell).Is_Generally_Clear() && this.Cell(cell + 1).Is_Generally_Clear()) break
          }
          if (y === this.MapCellHeight) return 0
          break

        /*
        **	Drop in at a random location.
        */
        case SOURCE_AIR:
          cell = Waypoint[WAYPT_REINF]!
          if (cell < 1) {
            cell = Coord_Cell(this.TacticalCoord)
            return cell
          } else {
            if (this.Cell(cell).Cell_Techno()) {
              for (let radius = 1; radius < 7; radius++) {
                const newcell = Coord_Cell(Coord_Scatter(Cell_Coord(cell), radius << 8, true))
                if (this.In_Radar(newcell) && !this.Cell(newcell).Cell_Techno()) {
                  cell = newcell
                  break
                }
              }
            }
          }
          break

        /*
        **	Dramatic entry point is somewhere on the visible screen as defined
        **	by the current tactical map position.
        */
        case SOURCE_VISIBLE:
          // The original's compiler drew for the last argument first.
          y = Coord_YCell(this.TacticalCoord) + Random_Pick(0, Lepton_To_Cell(this.TacLeptonHeight) - 1)
          x = Coord_XCell(this.TacticalCoord) + Random_Pick(0, Lepton_To_Cell(this.TacLeptonWidth) - 1)
          cell = XY_Cell(x, y)
          if (house === G.PlayerPtr!.Class.House && !this.In_Radar(cell)) {
            cell = 0
          }
          break

        /*
        **	Find an unoccupied beach cell.
        */
        case SOURCE_BEACH: {
          const cells: number[] = []
          const alternate: number[] = []

          for (x = 0; x < this.MapCellWidth; x++) {
            let newcell = 0

            if (this.Cell(XY_Cell(x + this.MapCellX, this.MapCellHeight + this.MapCellY)).Land_Type() !== LAND_WATER) continue
            if (this.Cell(XY_Cell(x + this.MapCellX, this.MapCellHeight + this.MapCellY - 1)).Land_Type() !== LAND_WATER) continue
            for (y = this.MapCellHeight; y >= 0; y--) {
              newcell = XY_Cell(x + this.MapCellX, y + this.MapCellY)
              if (this.Cell(newcell).Cell_Techno()) {
                break
              }
              if (this.Cell(newcell).Land_Type() !== LAND_WATER) {
                break
              }
            }
            const land = this.Cell(newcell).Land_Type()
            if ((land === LAND_BEACH || land === LAND_CLEAR || land === LAND_ROAD) &&
              !this.Cell(newcell).Cell_Techno() &&
              !this.Cell(newcell).Cell_Terrain() &&
              !this.Cell(newcell - MAP_CELL_W).Cell_Techno() &&
              !this.Cell(newcell - MAP_CELL_W).Cell_Terrain() &&
              !this.Cell(newcell - MAP_CELL_W * 2).Cell_Terrain() &&
              !this.Cell(newcell - MAP_CELL_W * 2).Cell_Techno()) {
              cells.push(newcell)
              if (cells.length >= MAP_CELL_W) {
                break
              }
            }
          }

          /*
          **	Fixup entry list so that it doesn't come close to blocking terrain or other
          **	units.
          */
          for (let index = 1; index < cells.length - 1; index++) {
            if (Cell_X(cells[index - 1]!) + 1 === Cell_X(cells[index]!) && Cell_X(cells[index + 1]!) - 1 === Cell_X(cells[index]!)) {
              alternate.push(cells[index]!)
            }
          }

          let cell = 0
          if (alternate.length) {
            if (alternate.length < 4) {
              cell = alternate[alternate.length - 1]!
            } else {
              cell = alternate[alternate.length - ((alternate.length / 4) | 0)]!
            }
          } else {
            if (cells.length) {
              if (cells.length < 4) {
                cell = cells[cells.length - 1]!
              } else {
                cell = cells[cells.length - ((cells.length / 4) | 0)]!
              }
            }
          }
          if (cell) {
            if (Map.Theater === THEATER_DESERT) {
              cell += MAP_CELL_W
            }
          }
          return cell
        }

        case SOURCE_OCEAN:
          cell = XY_Cell(Random_Pick(0, this.MapCellWidth - 2) + this.MapCellX, this.MapCellHeight + this.MapCellY)
          break

        default: // SOURCE_ENEMYBASE and SOURCE_HOMEBASE too.
          return 0
      }

      /*
      **	The selected edge cell must be unoccupied and if this is for
      **	the player, then it must be on an accessible map cell.
      */
      cell &= 0x0FFF
      if (cell && this.Cell(cell).Cell_Techno()) {
        cell = 0
      }
    }
    return cell
  }

  /** Selects what the player has in a rectangle, but no buildings. The corners count from the corner of the view. */
  Select_These(coord1: number, coord2: number): void {
    const tcoord = this.TacticalCoord

    coord1 = Coord_Add(tcoord, coord1)
    coord2 = Coord_Add(tcoord, coord2)

    /*
    **	Ensure that coordinate number one represents the upper left corner
    **	and coordinate number two represents the lower right corner.
    */
    const x1 = Math.min(Coord_X(coord1), Coord_X(coord2))
    const x2 = Math.max(Coord_X(coord1), Coord_X(coord2))
    const y1 = Math.min(Coord_Y(coord1), Coord_Y(coord2))
    const y2 = Math.max(Coord_Y(coord1), Coord_Y(coord2))

    /*
    **	Sweep through all ground layer objects and select the ones within the
    **	bounding box.
    */
    Unselect_All()
    G.AllowVoice = true
    const ground = DisplayClass.Layer[LAYER_GROUND]!
    for (let index = 0; index < ground.Count(); index++) {
      const obj = ground.Objects[index]!
      const ocoord = obj.Center_Coord()
      const x = Coord_X(ocoord)
      const y = Coord_Y(ocoord)

      /*
      **	Only try to select objects that are owned by the player, are allowed to be
      **	selected, and are within the bouding box.
      */
      if (
        obj.Owner() === G.PlayerPtr!.Class.House &&
        obj.Class_Of().IsSelectable &&
        obj.What_Am_I() !== RTTI_BUILDING &&
        x >= x1 && x <= x2 && y >= y1 && y <= y2
      ) {
        if (obj.Select()) {
          G.AllowVoice = false
        }
      }
    }
    G.AllowVoice = true
  }

  /** Marks what lies under the frame of a selection to be drawn again. */
  Refresh_Band(): void {
    if (this.IsRubberBand) {
      const x1 = Math.min(this.BandX, this.NewX) + this.TacPixelX
      const y1 = Math.min(this.BandY, this.NewY) + this.TacPixelY
      const x2 = Math.max(this.BandX, this.NewX) + this.TacPixelX
      const y2 = Math.max(this.BandY, this.NewY) + this.TacPixelY

      const Redraw = (x: number, y: number): void => {
        const cell = this.Click_Cell_Calc(x, y)
        if (cell !== -1) this.Cell(cell).Redraw_Objects()
      }

      const bottom = this.TacPixelY + Lepton_To_Pixel(this.TacLeptonHeight)
      for (let y = y1; y <= y2 + CELL_PIXEL_H; y += CELL_PIXEL_H) {
        Redraw(x1, Bound(y, 0, bottom))
        Redraw(x2, Bound(y, 0, bottom))
      }

      const right = this.TacPixelX + Lepton_To_Pixel(this.TacLeptonWidth)
      for (let x = x1; x <= x2 + CELL_PIXEL_W; x += CELL_PIXEL_W) {
        Redraw(Bound(x, 0, right), y1)
        Redraw(Bound(x, 0, right), y2)
      }
    }
  }

  Mouse_Right_Press(): void {
    if (this.PendingObjectPtr && this.PendingObjectPtr.Is_Techno()) {
      this.PendingObjectPtr = null
      this.PendingObject = null
      this.PendingHouse = HOUSE_NONE
      this.Set_Cursor_Shape(null)
    } else {
      if (this.IsRepairMode) {
        this.IsRepairMode = false
      } else {
        if (this.IsSellMode) {
          this.IsSellMode = false
        } else {
          if (this.IsTargettingMode) {
            this.IsTargettingMode = SPC_NONE
          } else {
            Unselect_All()
          }
        }
      }
    }
    this.Set_Default_Mouse(MOUSE_NORMAL, false)
  }

  /** The mouse is over the view and no button is down: sets the pointer and the help text. */
  Mouse_Left_Up(shadow: boolean, object: ObjectClass | null, action: number, wwsmall: boolean = false): void {
    const player = G.PlayerPtr!

    this.IsTentative = false

    /*
    **	Don't allow selection of an object that is located in shadowed terrain.
    **	In fact, just show the normal move cursor in order to keep the shadowed
    **	terrain a mystery.
    */
    this.Set_Default_Mouse(shadow ? Mouse_Over_Shadow(action) : Mouse_Over_Clear(action), wwsmall)

    /*
    **	Give a generic help message when over shadow terrain. The colour is the default value
    **	of this class, which counts here: the one of HelpClass is LTGREY.
    */
    if (shadow) {
      if (G.Scenario < 4) {
        this.Help_Text(TXT_SHADOW, -1, -1, YELLOW)
      } else {
        this.Help_Text(TXT_NONE, -1, -1, YELLOW)
      }
    } else {
      /*
      **	If the mouse is held over objects on the map, then help text may
      **	pop up that tells what the object is. This call informs the help
      **	system of the text name for the object under the mouse.
      */
      if (object) {
        let color: number

        /*
        **	Fetch the appropriate background color for help text.
        */
        if (player.Is_Ally_Object(object)) {
          color = CC_GREEN
        } else {
          if (object.Owner() === HOUSE_NONE || object.Owner() === HOUSE_NEUTRAL) {
            color = LTGREY
          } else {
            color = PINK
          }
        }

        /*
        **	Fetch the name of the object. If it is an enemy object, then
        **	the exact identity is glossed over with a generic text.
        */
        let text = object.Full_Name()
        if (object.Is_Techno() && !(object.Class_Of() as TechnoTypeClass).IsNominal) {
          if (!player.Is_Ally_Object(object)) {
            switch (object.What_Am_I()) {
              case RTTI_INFANTRY:
                text = TXT_ENEMY_SOLDIER
                break

              case RTTI_UNIT:
                text = TXT_ENEMY_VEHICLE
                break

              case RTTI_BUILDING:
                if ((object as BuildingClass).Class.Type !== STRUCT_MISSION) {
                  text = TXT_ENEMY_STRUCTURE
                }
                break
            }
          }
        }

        if (G.Scenario > 3 || object.What_Am_I() !== RTTI_TERRAIN) {
          this.Help_Text(text, -1, -1, color)
        } else {
          this.Help_Text(TXT_NONE, -1, -1, YELLOW)
        }
      } else {
        this.Help_Text(TXT_NONE, -1, -1, YELLOW)
      }
    }
  }

  /** The left button was released over the view. Most orders of the player start here. */
  Mouse_Left_Release(cell: number, x: number, y: number, object: ObjectClass | null, action: number, wwsmall: boolean = false): void {
    if (this.PendingObjectPtr) {
      /*
      **	Try to place the pending object onto the map.
      */
      if (this.ProximityCheck) {
        OutList.Add(EventClass_Rtti_Int(EventClass_PLACE, this.PendingObjectPtr.What_Am_I(), cell + this.ZoneOffset))
      } else {
        Speak(VOX_DEPLOY)
      }
    } else {
      if (this.IsRubberBand) {
        this.Refresh_Band()
        this.Select_These(XYPixel_Coord(this.BandX, this.BandY), XYPixel_Coord(x, y))

        this.Set_Default_Mouse(MOUSE_NORMAL, wwsmall)

        this.IsRubberBand = false
        this.IsTentative = false
        Map.IsToRedraw_Display = true
        Map.Flag_To_Redraw(false)
      } else {
        /*
        **	Toggle the select state of the object.
        */
        if (action === ACTION_TOGGLE_SELECT) {
          if (!object || !CurrentObject.length || CurrentObject[0]!.Owner() !== G.PlayerPtr!.Class.House) {
            action = ACTION_SELECT
          } else {
            if (object.IsSelected) {
              object.Unselect()
            } else {
              object.Select()
            }
          }
        }

        /*
        **	Selection of other object action.
        */
        if (action === ACTION_SELECT || (action === ACTION_NONE && object && object.Class_Of().IsSelectable && !object.IsSelected)) {
          Unselect_All()
          object!.Select()
          this.Set_Default_Mouse(MOUSE_NORMAL, wwsmall)
        }

        /*
        **	If an action was detected as possible, then pass this action event
        **	to all selected objects.
        */
        if (action !== ACTION_NONE && action !== ACTION_SELECT) {
          /*
          **	Pass the action to all the selected objects. But first, redetermine
          **	what action that object should perform. This, seemingly redundant
          **	process, is necessary since multiple objects could be selected and each
          **	might perform a different action when the click occurs.
          */
          G.AllowVoice = true
          for (let index = 0; index < CurrentObject.length; index++) {
            const tobject = CurrentObject[index]!
            if (object) {
              tobject.Active_Click_With_Actiontype_Object(tobject.What_Action_Object(object), object)
            } else {
              tobject.Active_Click_With_Actiontype_Cell(tobject.What_Action_Cell(cell), cell)
            }
            G.AllowVoice = false
          }
          G.AllowVoice = true

          if (action === ACTION_REPAIR && object!.What_Am_I() === RTTI_BUILDING) {
            OutList.Add(EventClass_Target(EventClass_REPAIR, object!.As_Target()))
          }
          if (action === ACTION_SELL_UNIT && object) {
            switch (object.What_Am_I()) {
              case RTTI_AIRCRAFT:
              case RTTI_UNIT:
                OutList.Add(EventClass_Target(EventClass_SELL, object.As_Target()))
                break

              default:
                break
            }
          }
          if (action === ACTION_SELL) {
            if (object) {
              OutList.Add(EventClass_Target(EventClass_SELL, object.As_Target()))
            } else {
              OutList.Add(EventClass_Target(EventClass_SELL, As_Target_Cell(cell)))
            }
          }
          if (action === ACTION_ION) {
            OutList.Add(EventClass_Int_Cell(EventClass_SPECIAL_PLACE, SPC_ION_CANNON, cell))
          }
          if (action === ACTION_NUKE_BOMB) {
            OutList.Add(EventClass_Int_Cell(EventClass_SPECIAL_PLACE, SPC_NUCLEAR_BOMB, cell))
          }
          if (action === ACTION_AIR_STRIKE) {
            OutList.Add(EventClass_Int_Cell(EventClass_SPECIAL_PLACE, SPC_AIR_STRIKE, cell))
          }
        }

        this.IsTentative = false
      }
    }
  }

  /** The left button went down: from here a frame may be drawn around objects. */
  Mouse_Left_Press(x: number, y: number): void {
    if (!this.IsRepairMode && !this.IsSellMode && !this.IsTargettingMode && !this.PendingObject) {
      this.IsTentative = true
      this.BandX = x
      this.BandY = y
      this.NewX = x
      this.NewY = y
    }
  }

  Mouse_Left_Held(x: number, y: number): void {
    if (this.IsRubberBand) {
      if (x !== this.NewX || y !== this.NewY) {
        x = Bound(x, 0, Lepton_To_Pixel(this.TacLeptonWidth) - 1)
        y = Bound(y, 0, Lepton_To_Pixel(this.TacLeptonHeight) - 1)
        this.Refresh_Band()
        this.NewX = x
        this.NewY = y
        this.IsToRedraw_Display = true
        this.Flag_To_Redraw(false)
      }
    } else {
      /*
      **	If the mouse is still held down while a tentative extended select is possible, then
      **	check to see if the mouse has moved a sufficient distance in order to activate
      **	extended select mode.
      */
      if (this.IsTentative) {
        /*
        **	The mouse must have moved a minimum distance before rubber band mode can be
        **	initiated.
        */
        if (Math.abs(x - this.BandX) > 4 || Math.abs(y - this.BandY) > 4) {
          this.IsRubberBand = true
          x = Bound(x, 0, Lepton_To_Pixel(this.TacLeptonWidth) - 1)
          y = Bound(y, 0, Lepton_To_Pixel(this.TacLeptonHeight) - 1)
          this.NewX = x
          this.NewY = y
          this.IsToRedraw_Display = true
          this.Flag_To_Redraw(false)
        }
      }
    }
  }

  /** Moves the view: at once while a mission is being set up, else when the view is next drawn. */
  Set_Tactical_Position(coord: number): void {
    /*
    **	Bound the desired location to fit the legal map edges.
    */
    const xx = { Value: Coord_X(coord) - Cell_To_Lepton(this.MapCellX) }
    const yy = { Value: Coord_Y(coord) - Cell_To_Lepton(this.MapCellY) }

    Confine_Rect(xx, yy, this.TacLeptonWidth, this.TacLeptonHeight, Cell_To_Lepton(this.MapCellWidth), Cell_To_Lepton(this.MapCellHeight))
    coord = XY_Coord(xx.Value + Cell_To_Lepton(this.MapCellX), yy.Value + Cell_To_Lepton(this.MapCellY))

    if (G.ScenarioInit) {
      this.TacticalCoord = coord
    }
    this.DesiredTacticalCoord = coord
    this.IsToRedraw_Display = true
    this.Flag_To_Redraw(false)
  }

  /** Puts the first view of a game with several houses over the middle of what the player has. */
  Compute_Start_Pos(): void {
    /*
    **	Find the summation cell-x & cell-y for all the player's units, infantry,
    **	and buildings.  Buildings are weighted so that they count 16 times more
    **	than units or infantry.
    */
    let x = 0
    let y = 0
    let num = 0
    for (let i = 0; i < Infantry.Count(); i++) {
      const infp = Infantry.Ptr(i)
      if (!infp.IsInLimbo && infp.House === G.PlayerPtr) {
        x += Coord_XCell(infp.Coord)
        y += Coord_YCell(infp.Coord)
        num++
      }
    }

    for (let i = 0; i < Units.Count(); i++) {
      const unitp = Units.Ptr(i)
      if (!unitp.IsInLimbo && unitp.House === G.PlayerPtr) {
        x += Coord_XCell(unitp.Coord)
        y += Coord_YCell(unitp.Coord)
        num++
      }
    }

    for (let i = 0; i < Buildings.Count(); i++) {
      const bldgp = Buildings.Ptr(i)
      if (!bldgp.IsInLimbo && bldgp.House === G.PlayerPtr) {
        x += Coord_XCell(bldgp.Coord) << 4
        y += Coord_YCell(bldgp.Coord) << 4
        num += 16
      }
    }

    /*
    **	Divide each coord by 'num' to compute the average value
    */
    if (num > 0) {
      x = (x / num) | 0
    } else {
      x = 0
    }

    if (num > 0) {
      y = (y / num) | 0
    } else {
      y = 0
    }

    /*
    **	Since the TacticalCell (starting cell) represents the screen's upper-left
    **	corner, adjust for that.
    */
    const width = Lepton_To_Cell(this.TacLeptonWidth)
    const height = Lepton_To_Cell(this.TacLeptonHeight)
    x -= (width / 2) | 0
    y -= (height / 2) | 0

    /*
    **	Clip the computed x,y cell coords to the map's size.
    */
    if (x < this.MapCellX) {
      x = this.MapCellX
    }
    if (x + width > this.MapCellX + this.MapCellWidth) {
      x = this.MapCellX + this.MapCellWidth - width
    }

    if (y < this.MapCellY) {
      y = this.MapCellY
    }
    if (y + height > this.MapCellY + this.MapCellHeight) {
      y = this.MapCellY + this.MapCellHeight - height
    }

    /*
    **	Set our TacticalCell
    */
    this.Set_Tactical_Position(Cell_Coord(XY_Cell(x, y)))
    Views.fill(Coord_Cell(this.TacticalCoord))
  }

  /** 0 turns the sale of buildings off, 1 on, -1 to the other. */
  Sell_Mode_Control(control: number): void {
    let mode = this.IsSellMode
    switch (control) {
      case 0:
        mode = false
        break

      case -1:
        mode = !this.IsSellMode
        break

      case 1:
        mode = true
        break
    }

    if (mode !== this.IsSellMode && !this.PendingObject) {
      this.IsRepairMode = false
      if (mode && G.PlayerPtr!.BScan) {
        this.IsSellMode = true
        Unselect_All()
      } else {
        this.IsSellMode = false
        this.Revert_Mouse_Shape()
      }
    }
  }

  /** 0 turns the repair of buildings off, 1 on, -1 to the other. */
  Repair_Mode_Control(control: number): void {
    let mode = this.IsRepairMode
    switch (control) {
      case 0:
        mode = false
        break

      case -1:
        mode = !this.IsRepairMode
        break

      case 1:
        mode = true
        break
    }

    if (mode !== this.IsRepairMode && !this.PendingObject) {
      this.IsSellMode = false
      if (mode && G.PlayerPtr!.BScan) {
        this.IsRepairMode = true
        Unselect_All()
      } else {
        this.IsRepairMode = false
        this.Revert_Mouse_Shape()
      }
    }
  }

  /** Whether a cell can be seen in the view. */
  In_View(cell: number): boolean {
    const coord = Cell_Coord(cell) & 0xFF00FF00
    const tcoord = this.TacticalCoord & 0xFF00FF00

    if ((Coord_X(coord) - Coord_X(tcoord)) >>> 0 > this.TacLeptonWidth + 255) return false
    if ((Coord_Y(coord) - Coord_Y(tcoord)) >>> 0 > this.TacLeptonHeight + 255) return false
    return true
  }

  /** The nearest of the five places of a cell that is free, or with `any` the nearest of them. */
  Closest_Free_Spot(coord: number, any: boolean = false): number {
    if (coord & 0xC000C000) {
      return 0x00800080
    }
    return this.Cell(Coord_Cell(coord)).Closest_Free_Spot(coord, any)
  }

  Is_Spot_Free(coord: number): boolean {
    if (coord & 0xC000C000) {
      return true
    }
    return this.Cell(Coord_Cell(coord)).Is_Spot_Free(CellClass.Spot_Index(coord))
  }

  /** Moves the view to the middle of the selected objects. */
  Center_Map(): void {
    if (CurrentObject.length) {
      let x = 0
      let y = 0

      for (let index = 0; index < CurrentObject.length; index++) {
        const coord = CurrentObject[index]!.Center_Coord()

        x += Coord_X(coord)
        y += Coord_Y(coord)
      }

      x = Math.floor((x >>> 0) / CurrentObject.length)
      y = Math.floor((y >>> 0) / CurrentObject.length)
      this.Set_Tactical_Position(XY_Coord(x - ((this.TacLeptonWidth / 2) | 0), y - ((this.TacLeptonHeight / 2) | 0)))
    }
  }
}

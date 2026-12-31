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

// Translated to TypeScript and changed: RADAR.CPP and its header. The picture of the radar is drawn by src/browser/draw/radar.ts.

import {
  ACTION_ATTACK, ACTION_CAPTURE, ACTION_ENTER, ACTION_MOVE, ACTION_NOMOVE, ACTION_NONE, ACTION_SABOTAGE, GAME_NORMAL, GadgetClass_LEFTHELD, GadgetClass_LEFTPRESS,
  GadgetClass_LEFTRELEASE, GadgetClass_LEFTUP, GadgetClass_RIGHTPRESS, GadgetClass_RIGHTRELEASE, MAP_CELL_TOTAL, MOUSE_NORMAL, MOUSE_RADAR_CURSOR, REFRESH_SIDEBAR,
  RadarClass_MAX_RADAR_FRAMES, RadarClass_PIXELSTACK, RadarClass_RADAR_ACTIVATED_FRAME, TXT_NONE, VOC_RADAR_OFF, VOC_RADAR_ON,
  Cell_Coord, Cell_X, Cell_Y, Coord_Cell, CurrentObject, DisplayClass, G, GadgetClass, Get_Mouse_X, Get_Mouse_Y, Keyboard, Lepton_To_Cell, Map, SidebarClass,
  Sound_Effect_Voctype_Coordinate_Int, Untranslated, XY_Cell, type HouseClass, type ObjectClass, type Ref,
} from './all.ts'

/**
 * Moves a rectangle into one that begins at 0, 0. This is CLIPRECT.ASM of the first release: a rectangle that is larger than the space can end up
 * below 0.
 */
function Confine_Rect(x: Ref<number>, y: Ref<number>, dw: number, dh: number, width: number, height: number): void {
  if (x.Value <= 0) x.Value = 0
  else if (x.Value + dw > width) x.Value = width - dw
  if (y.Value <= 0) y.Value = 0
  else if (y.Value + dh > height) y.Value = height - dh
}

/** The C++ `RadarClass::TacticalClass`: all input to the radar map goes through this gadget. */
export class RadarTacticalClass extends GadgetClass {
  constructor() {
    super(0, 0, 0, 0, GadgetClass_LEFTPRESS | GadgetClass_LEFTRELEASE | GadgetClass_LEFTHELD | GadgetClass_LEFTUP | GadgetClass_RIGHTPRESS, true)
  }

  /** Processes the clicks and moves of the mouse over the radar map. */
  override Action(flags: number, key: Ref<number>): number {
    let object: ObjectClass | null = null // what object is in the cell
    let action = ACTION_NONE // Action possible with currently selected object.

    /*
    **	Force any help label to disappear when the mouse is held over the
    **	radar map.
    */
    if (Map.IsSidebarActive) {
      Map.Help_Text(TXT_NONE)
    }

    if (!Map.IsRadarActive) {
      if (Map.IsSidebarActive) {
        Map.Override_Mouse_Shape(MOUSE_NORMAL, true)
      }
      return 0
    }

    /*
    ** Disable processing if the player names are up
    */
    if (Map.Is_Player_Names()) {
      super.Action(0, key)
      return 1
    }

    /*
    **	For the press or release event, special mouse queuing storage variables are used. Other
    **	events must use the current mouse position globals.
    */
    let x: number
    let y: number
    if (flags & (GadgetClass_LEFTPRESS | GadgetClass_LEFTRELEASE | GadgetClass_RIGHTPRESS | GadgetClass_RIGHTRELEASE)) {
      x = Keyboard.MouseQX
      y = Keyboard.MouseQY
    } else {
      x = Get_Mouse_X()
      y = Get_Mouse_Y()
    }

    const result = Map.Click_In_Radar({ Value: x }, { Value: y }, false)

    if (result === 1) {
      let cell = Map.Click_Cell_Calc(x, y)
      // A map smaller than the zoomed radar leaves room beside it. The original reads past its cells there when the map lies at the edge.
      if (cell !== -1 && cell >>> 0 < MAP_CELL_TOTAL) {
        const shadow = !Map.Cell(cell).IsVisible && !G.Debug_Unshroud
        const cellx = 12
        const celly = 12

        /*
        **	Determine the object that the mouse is currently over.
        */
        if (!shadow) {
          object = Map.Cell_Object(cell, cellx, celly)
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

          /*
          ** If this is not a valid radar map action then we are not going to do
          ** anything.
          */
          switch (action) {
            case ACTION_MOVE:
            case ACTION_NOMOVE:
            case ACTION_ATTACK:
            case ACTION_ENTER:
            case ACTION_CAPTURE:
            case ACTION_SABOTAGE:
              break

            default:
              action = ACTION_NONE
              object = null
              break
          }

          /*
          ** On the radar map the only reason we would want the normal cursor to
          ** appear is if we were over one of our own selected units.  Otherwise
          ** we can't move there.
          **/
          if (action === ACTION_NONE) {
            if (object && object.IsSelected) {
              object = null
            } else {
              action = ACTION_NOMOVE
            }
          }

          if (flags & GadgetClass_RIGHTPRESS) {
            Map.Mouse_Right_Press()
          }

          /*
          **	When the mouse buttons aren't pressed, only the mouse cursor shape is processed.
          **	The shape changes depending on what object the mouse is currently over and what
          **	object is currently selected.
          */
          if (flags & GadgetClass_LEFTUP) {
            Map.Mouse_Left_Up(shadow, object, action, true)
          }

          // The order is given when the button goes down, although the function is named after its release.
          if (flags & GadgetClass_LEFTPRESS) {
            Map.Mouse_Left_Release(cell, cellx, celly, object, action, true)
          }
        } else {
          Map.Set_Default_Mouse(MOUSE_RADAR_CURSOR, !Map.IsZoomed)

          if (flags & GadgetClass_LEFTPRESS) {
            cell = Map.Click_Cell_Calc(x, y)
            if (cell !== -1) {
              let cellx = Cell_X(cell)
              let celly = Cell_Y(cell)
              cellx -= (Lepton_To_Cell(Map.TacLeptonWidth) / 2) | 0
              cellx = Math.max(cellx, Map.MapCellX)
              celly -= (Lepton_To_Cell(Map.TacLeptonHeight) / 2) | 0
              celly = Math.max(celly, Map.MapCellY)
              cell = XY_Cell(cellx, celly)
              Map.Set_Tactical_Position(Cell_Coord(cell))
              cell = Coord_Cell(Map.DesiredTacticalCoord)
              Map.IsToRedraw_Display = true
              Map.Flag_To_Redraw(true)
              Map.SpecialRadarFrame = 4
            }
          }

          /*
          **	A right mouse button press toggles the zoom mode.
          */
          if (flags & GadgetClass_RIGHTPRESS) {
            Map.Zoom_Mode(cell)
          }
        }
      }
    }
    if (result === -1) {
      Map.Override_Mouse_Shape(MOUSE_NORMAL, true)
    }
    super.Action(0, key)
    return 1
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
  /** The radar map must be redrawn: all of it with FullRedraw, or else the cells of PixelStack. */
  IsToRedraw_Radar: boolean = false
  RadarCursorRedraw: boolean = false
  DoesRadarExist: boolean = false
  IsRadarActive: boolean = false
  IsRadarActivating: boolean = false
  IsRadarDeactivating: boolean = false
  /** Counts down after a click on the radar map, while the frame that shows the view closes in on its new place. */
  SpecialRadarFrame: number = 0 // 3 bits, no sign
  RadarAnimFrame: number = 0 // 6 bits, no sign
  static RadarAnim: Uint8Array | null = null
  static RadarButton = new RadarTacticalClass()
  /** In the C++ a variable of the file. */
  static FullRedraw: boolean = false
  /** The cell in the upper left corner of the radar map: its X, its Y and its number. */
  RadarX: number = 0 // 32 bits, no sign
  RadarY: number = 0 // 32 bits, no sign
  RadarCell: number = 0 // 32 bits, no sign
  /** In pixels, what centers the radar map in its area when it is smaller. */
  BaseX: number = 0 // 32 bits, no sign
  BaseY: number = 0 // 32 bits, no sign
  RadarWidth: number = 0 // 32 bits, no sign
  RadarCellWidth: number = 0 // 32 bits, no sign
  RadarHeight: number = 0 // 32 bits, no sign
  RadarCellHeight: number = 0 // 32 bits, no sign
  IsZoomed: boolean = false
  /** The radar shows the names of the players and not the map. */
  IsPlayerNames: boolean = false
  /** The cells that are to be plotted again. When there is no room for one, its IsPlot tells it. */
  PixelPtr: number = 0 // 32 bits, no sign
  /** How many pixels wide a cell is. */
  ZoomFactor: number = 0
  PixelStack = new Int16Array(RadarClass_PIXELSTACK)

  Construct_Radar(): void {
    this.Construct_Display()
    this.IsZoomed = true
    this.IsRadarActive = false
    this.IsToRedraw_Radar = false
    this.RadarCursorRedraw = false
    this.PixelPtr = 0
    this.SpecialRadarFrame = 0
    this.IsPlayerNames = false
  }

  override One_Time(): void {
    const factor = G.ScreenWidth === 320 ? 0 : 1 // Never: the screen has 640 pixels
    this.RadWidth = 80 << factor
    this.RadHeight = 70 << factor
    this.RadX = G.ScreenWidth - this.RadWidth
    this.RadY = Map.Get_Tab_Height() - (1 << factor)
    this.RadPWidth = 64 << factor
    this.RadPHeight = 64 << factor
    if (factor) {
      this.RadOffX = 16
      this.RadOffY = 7
      this.RadIWidth = 128
      this.RadIHeight = 128
    } else {
      // Never: the screen has 640 pixels
      this.RadOffX = 4 << factor
      // Never: the screen has 640 pixels
      this.RadOffY = 1 << factor
      // Never: the screen has 640 pixels
      this.RadIWidth = 72 << factor
      // Never: the screen has 640 pixels
      this.RadIHeight = 69 << factor
    }

    super.One_Time()
    RadarClass.RadarAnim = null // The drawing fetches it from the files as they are now.
    RadarClass.RadarButton.X = this.RadX + this.RadOffX
    RadarClass.RadarButton.Y = this.RadY + this.RadOffY
    RadarClass.RadarButton.Width = this.RadIWidth
    RadarClass.RadarButton.Height = this.RadIHeight
  }

  override Init_Clear(): void {
    super.Init_Clear()
    this.IsRadarActive = false
    this.IsToRedraw_Radar = true
    this.RadarCursorRedraw = true
    this.IsRadarActivating = false
    this.IsRadarDeactivating = false
    this.DoesRadarExist = false
    this.PixelPtr = 0
    this.IsPlayerNames = false

    /*
    ** If we have a valid map lets make sure that we set it correctly
    */
    if (this.MapCellWidth || this.MapCellHeight) {
      this.IsZoomed = false
      this.Zoom_Mode(Coord_Cell(Map.TacticalCoord))
    }
  }

  /** 0 turns the radar off and 1 on, with their animation. 2 and 3 do so at once, 4 takes the radar away, -1 changes to the other state. Returns whether it was on. */
  Radar_Activate(control: number): boolean {
    const old = this.IsRadarActive

    switch (control) {
      /*
      ** Toggle the state of the radar map on or off.
      */
      case -1:
        if (this.IsRadarActive === false) {
          this.Radar_Activate(1)
        } else {
          this.Radar_Activate(0)
        }
        break

      /*
      ** Turn the radar map off properly.
      */
      case 0:
        if (Map.IsSidebarActive) {
          if (this.IsRadarActive && !this.IsRadarDeactivating) {
            Sound_Effect_Voctype_Coordinate_Int(VOC_RADAR_OFF)
            this.IsRadarDeactivating = true
            this.IsRadarActive = false
            if (this.IsRadarActivating === true) {
              this.IsRadarActivating = false
            } else {
              this.RadarAnimFrame = RadarClass_RADAR_ACTIVATED_FRAME
            }
          }
        } else {
          this.Radar_Activate(2)
        }
        return old

      case 1:
        if (Map.IsSidebarActive) {
          if (!this.IsRadarActivating && !this.IsRadarActive) {
            Sound_Effect_Voctype_Coordinate_Int(VOC_RADAR_ON)
            this.IsRadarActivating = true
            if (this.IsRadarDeactivating === true) {
              this.IsRadarDeactivating = false
            } else {
              if (this.DoesRadarExist) {
                this.RadarAnimFrame = RadarClass_MAX_RADAR_FRAMES
              } else {
                this.RadarAnimFrame = 0
              }
            }
          }
        } else {
          this.Radar_Activate(3)
        }
        return old

      case 2:
        if (G.GameToPlay === GAME_NORMAL) {
          SidebarClass.Zoom.Disable()
        }
        this.IsRadarActive = false
        this.IsRadarActivating = false
        this.IsRadarDeactivating = false
        break

      case 3:
        if (G.GameToPlay === GAME_NORMAL) {
          SidebarClass.Zoom.Enable()
        }
        this.IsRadarActive = true
        this.IsRadarActivating = false
        this.IsRadarDeactivating = false
        break

      case 4:
        this.IsRadarActive = false
        this.IsRadarActivating = false
        this.IsRadarDeactivating = false
        this.DoesRadarExist = false
        this.Flag_To_Redraw(false)
        this.IsToRedraw_Radar = true
        break
    }

    if (this.IsRadarActive !== old) {
      this.IsToRedraw_Radar = true
      this.Flag_To_Redraw(false)
    }
    RadarClass.FullRedraw = this.IsRadarActive
    return old
  }

  /** What drawing does to the marks of what is to be drawn. src/browser/draw/radar.ts replaces this by the whole function, with the picture. */
  override Draw_It(forced: boolean = false): void {
    super.Draw_It(forced)

    /*
    **	Don't perform any rendering if none is requested.
    */
    if (!forced && !this.IsToRedraw_Radar && !RadarClass.FullRedraw) return

    if (this.IsPlayerNames) {
      this.IsToRedraw_Radar = false
      return
    }

    if (this.IsRadarActivating || this.IsRadarDeactivating) {
      this.Radar_Anim()
      this.IsToRedraw_Radar = false
      return
    }

    if (Map.IsSidebarActive) {
      if (this.IsRadarActive) {
        /*
        **	If only a few of the radar pixels need to be redrawn, then find and redraw
        **	only these.
        */
        if (!forced && this.IsToRedraw_Radar && !RadarClass.FullRedraw) {
          this.IsToRedraw_Radar = false

          if (this.PixelPtr) {
            /*
            **	Render all pixels in the "to redraw" stack.
            */
            for (let index = 0; index < this.PixelPtr; index++) {
              const cell = this.PixelStack[index]!
              if (this.Cell_On_Radar(cell)) {
                this.Cell(cell).IsPlot = false
              }
            }

            /*
            **	Refill the stack if there is pending pixels yet to be plotted.
            **	This should only process in sections for speed reasons
            */
            const full = this.PixelPtr === RadarClass_PIXELSTACK
            this.PixelPtr = 0
            if (full) {
              for (let y = 0; y < this.MapCellHeight && this.PixelPtr < RadarClass_PIXELSTACK; y++) {
                for (let x = 0; x < this.MapCellWidth && this.PixelPtr < RadarClass_PIXELSTACK; x++) {
                  const cell = XY_Cell(this.MapCellX + x, this.MapCellY + y)
                  if (this.Cell_On_Radar(cell) && this.Cell(cell).IsPlot) {
                    this.PixelStack[this.PixelPtr++] = cell
                    this.IsToRedraw_Radar = true
                  }
                }
              }
            }
          }
        } else {
          RadarClass.FullRedraw = false
          this.IsToRedraw_Radar = false
        }
        this.RadarCursorRedraw = false // Radar_Cursor
      } else {
        RadarClass.FullRedraw = false
        this.IsToRedraw_Radar = false
      }
    }
  }

  Render_Terrain(cell: number, x: number, y: number, size: number): void {
    throw new Untranslated('RadarClass::Render_Terrain') // drawing
  }

  Render_Infantry(cell: number, x: number, y: number, size: number): void {
    throw new Untranslated('RadarClass::Render_Infantry') // drawing
  }

  Render_Overlay(cell: number, x: number, y: number, size: number): void {
    throw new Untranslated('RadarClass::Render_Overlay') // drawing
  }

  /** Changes between the whole map and one with 6 pixels for each cell, which begins at `cell`. */
  Zoom_Mode(cell: number): void {
    let map_c_width: number
    let map_c_height: number

    this.IsZoomed = !this.IsZoomed
    this.BaseX = 0
    this.BaseY = 0

    /*
    ** Figure out exactly what size we need to zoom the map to.
    */
    if (!this.IsZoomed) {
      const xfactor = (this.RadIWidth / this.MapCellWidth) | 0
      const yfactor = (this.RadIHeight / this.MapCellHeight) | 0
      this.ZoomFactor = Math.min(xfactor, yfactor)
      map_c_width = this.MapCellWidth
      map_c_height = this.MapCellHeight
    } else {
      this.ZoomFactor = 6
      map_c_width = (this.RadIWidth / this.ZoomFactor) | 0
      map_c_height = (this.RadIHeight / this.ZoomFactor) | 0
    }

    /*
    ** Make sure we do not show more cell then are on the map.
    */
    map_c_width = Math.min(map_c_width, 62)
    map_c_height = Math.min(map_c_height, 62)

    /*
    ** Find the amount of remainder because this will let us calculate
    ** how to center the thing.
    */
    const rem_x = this.RadIWidth - map_c_width * this.ZoomFactor
    const rem_y = this.RadIHeight - map_c_height * this.ZoomFactor

    /*
    ** Finally mark the map so it shows just as much as it is supposed
    ** to.
    */
    this.BaseX = ((rem_x / 2) | 0) >>> 0
    this.BaseY = ((rem_y / 2) | 0) >>> 0
    this.RadarCellWidth = map_c_width >>> 0
    this.RadarCellHeight = map_c_height >>> 0
    this.RadarWidth = (this.RadIWidth - rem_x) >>> 0
    this.RadarHeight = (this.RadIWidth - rem_y) >>> 0 // The original's mistake for RadIHeight. They are the same on a screen of 640 pixels.

    /*
    ** Set the radar position to the current cell.
    */
    this.Set_Radar_Position(cell)

    this.IsToRedraw_Radar = true
    this.Flag_To_Redraw(false)

    /*
    ** Since we have made a vast change we must redraw everything
    */
    RadarClass.FullRedraw = true
  }

  Plot_Radar_Pixel(cell: number): void {
    throw new Untranslated('RadarClass::Plot_Radar_Pixel') // drawing
  }

  /** Marks a cell to be drawn anew on the radar map. */
  Radar_Pixel(cell: number): void {
    if (this.IsRadarActive && Map.IsSidebarActive && this.Cell_On_Radar(cell)) {
      this.IsToRedraw_Radar = true
      this.Cell(cell).IsPlot = true
      if (this.PixelPtr < RadarClass_PIXELSTACK) {
        this.PixelStack[this.PixelPtr++] = cell
      }
    }
  }

  /** 1 on the radar map, 0 outside of the radar's area, -1 in the area but beside the map. With `change` the pixel becomes the X and Y of the cell. */
  Click_In_Radar(ptr_x: Ref<number>, ptr_y: Ref<number>, change: boolean = false): number {
    let x = ptr_x.Value
    let y = ptr_y.Value

    /*
    ** If radar is not active the click could have been on a radar point
    */
    if (!this.IsRadarActive || !Map.IsSidebarActive) return 0

    x -= this.RadX + this.RadOffX
    y -= this.RadY + this.RadOffY
    if (x >>> 0 < this.RadIWidth && y >>> 0 < this.RadIHeight) {
      x -= this.BaseX
      y -= this.BaseY

      if (x >>> 0 < this.RadarWidth && y >>> 0 < this.RadarHeight) {
        x = (this.RadarX + ((x / this.ZoomFactor) | 0)) | 0
        y = (this.RadarY + ((y / this.ZoomFactor) | 0)) | 0
        if (change) {
          ptr_x.Value = x
          ptr_y.Value = y
        }
        return 1
      }
      return -1
    }
    return 0
  }

  /** The cell under a pixel of the screen, on the radar map or on the tactical map. -1 for none. */
  override Click_Cell_Calc(x: number, y: number): number {
    const cellx = { Value: x }
    const celly = { Value: y }
    const result = this.Click_In_Radar(cellx, celly, true)
    switch (result) {
      case 1:
        return XY_Cell(cellx.Value, celly.Value)

      case -1:
        return -1
    }
    return super.Click_Cell_Calc(x, y)
  }

  /** Updates the radar map when a cell becomes mapped. */
  override Map_Cell(cell: number, house: HouseClass | null): boolean {
    if (super.Map_Cell(cell, house)) {
      this.Radar_Pixel(cell)
      return true
    }
    return false
  }

  Cursor_Cell(cell: number, value: number): void {
    throw new Untranslated('RadarClass::Cursor_Cell') // drawing
  }

  Mark_Radar(x1: number, y1: number, x2: number, y2: number, value: number, barlen: number): void {
    throw new Untranslated('RadarClass::Mark_Radar') // drawing
  }

  /** The place of a cell in pixels, counted from the upper left corner of the radar map. */
  Cell_XY_To_Radar_Pixel(cellx: number, celly: number, x: Ref<number>, y: Ref<number>): void {
    x.Value = Math.imul(cellx - this.RadarX, this.ZoomFactor)
    y.Value = Math.imul(celly - this.RadarY, this.ZoomFactor)
  }

  Radar_Cursor(forced: boolean = false): void {
    throw new Untranslated('RadarClass::Radar_Cursor') // drawing
  }

  /** While the radar opens or closes. src/browser/draw/radar.ts replaces this by the whole function, with the picture. */
  Radar_Anim(): void {
    /*
    ** Do nothing if we're in player-name mode
    */
    if (this.IsPlayerNames) return

    if (!Map.IsSidebarActive) return

    this.Flag_To_Redraw(false)
  }

  override AI(input: Ref<number>, x: number, y: number): void {
    /*
    ** Check to see if we need to animate the radar cursor
    */
    if (this.IsRadarActive && Map.IsSidebarActive && this.SpecialRadarFrame) {
      this.SpecialRadarFrame--
      this.RadarCursorRedraw = true
      this.IsToRedraw_Radar = true
      this.Flag_To_Redraw(false)
    }

    if (this.IsRadarActivating) {
      if (!this.DoesRadarExist) {
        this.RadarAnimFrame = (this.RadarAnimFrame + 1) & 0x3F
        if (this.RadarAnimFrame < RadarClass_RADAR_ACTIVATED_FRAME) {
          this.IsToRedraw_Radar = true
          this.Flag_To_Redraw(false)
        } else {
          this.DoesRadarExist = true
          this.Radar_Activate(3)
        }
      } else {
        this.RadarAnimFrame = (this.RadarAnimFrame - 1) & 0x3F
        if (this.RadarAnimFrame > RadarClass_RADAR_ACTIVATED_FRAME) {
          this.IsToRedraw_Radar = true
          this.Flag_To_Redraw(false)
        } else {
          this.Radar_Activate(3)
        }
      }
    }
    if (this.IsRadarDeactivating) {
      this.RadarAnimFrame = (this.RadarAnimFrame + 1) & 0x3F
      if (this.RadarAnimFrame === RadarClass_MAX_RADAR_FRAMES) {
        this.IsRadarDeactivating = false
      } else {
        this.IsToRedraw_Radar = true
        this.Flag_To_Redraw(false)
      }
    }

    super.AI(input, x, y)
  }

  /** A list that begins with the code for the sidebar also asks for the radar. */
  override Refresh_Cells(cell: number, list: readonly number[] | null): void {
    if (list![0] === REFRESH_SIDEBAR) {
      this.IsToRedraw_Radar = true
      this.Flag_To_Redraw(false)
    }
    super.Refresh_Cells(cell, list)
  }

  /** Puts `cell` into the upper left corner of the radar map, as far as the edges of the map allow it. */
  Set_Radar_Position(cell: number): void {
    const oldx = { Value: 0 }
    const oldy = { Value: 0 }

    if (this.ZoomFactor !== 1) {
      oldx.Value = Cell_X(cell) - this.MapCellX
      oldy.Value = Cell_Y(cell) - this.MapCellY
    }

    Confine_Rect(oldx, oldy, this.RadarCellWidth, this.RadarCellHeight, this.MapCellWidth, this.MapCellHeight)

    const newx = oldx.Value + this.MapCellX
    const newy = oldy.Value + this.MapCellY
    const newcell = XY_Cell(newx, newy)

    if (this.RadarCell !== newcell >>> 0) {
      let forced = false
      const radx = Cell_X(this.RadarCell) - newx
      const rady = Cell_Y(this.RadarCell) - newy

      this.RadarX = newx >>> 0
      this.RadarY = newy >>> 0
      this.RadarCell = newcell >>> 0

      if (Map.IsSidebarActive && Map.IsRadarActive) {
        const radw = (this.RadarCellWidth - Math.abs(radx)) | 0 // Replicable width.
        const radh = (this.RadarCellHeight - Math.abs(rady)) | 0 // Replicable height.

        if (radw < 1) forced = true
        if (radh < 1) forced = true

        // The original compares cells with pixels here.
        if (!forced && (radw !== this.RadarWidth || radh !== this.RadarHeight)) {
          // Here the original moves the part of the picture that stays visible: src/browser/draw/radar.ts.

          /*
          ** Now we need to flag the section of the map that is going to redraw.
          */
          if (radx !== 0) {
            let min: number
            let max: number
            if (radx < 0) { // this mean regen the right edge
              min = radw
              max = radw + Math.abs(radx)
            } else { // this mean regen the left edge
              min = 0
              max = radx
            }
            for (let x = min; x < max; x++) {
              for (let y = 0; y < this.RadarCellHeight; y++) {
                this.Radar_Pixel(XY_Cell(newx + x, newy + y))
              }
            }
          }
          if (newy !== 0) { // The original's mistake for rady. Without a move there is nothing to go through below.
            let min: number
            let max: number
            if (rady < 0) { // this mean regen the bottom edge
              min = radh
              max = radh + Math.abs(rady)
            } else { // this mean regen the top edge
              min = 0
              max = rady
            }
            for (let y = min; y < max; y++) {
              for (let x = 0; x < this.RadarCellWidth; x++) {
                this.Radar_Pixel(XY_Cell(newx + x, newy + y))
              }
            }
          }
        }
      }
      this.RadarCursorRedraw = this.IsRadarActive
      this.IsToRedraw_Radar = this.IsRadarActive
      this.Flag_To_Redraw(false)
      if (this.ZoomFactor > 4) {
        RadarClass.FullRedraw = forced
      }
    } else {
      this.RadarCursorRedraw = this.IsRadarActive
      this.IsToRedraw_Radar = this.IsRadarActive
      this.Flag_To_Redraw(false)
    }
  }

  Radar_Position(): number {
    return (this.RadarCell << 16) >> 16
  }

  override Set_Map_Dimensions(x: number, y: number, w: number, h: number): void {
    this.Set_Radar_Position(XY_Cell(x, y))
    super.Set_Map_Dimensions(x, y, w, h)
  }

  override Set_Tactical_Position(coord: number): void {
    super.Set_Tactical_Position(coord)
    this.Set_Radar_Position(Coord_Cell(this.DesiredTacticalCoord))
  }

  /** Whether the radar map shows this cell now. */
  Cell_On_Radar(cell: number): boolean {
    if (cell >>> 0 >= MAP_CELL_TOTAL) return false // The original also lets MAP_CELL_TOTAL through, which is no cell.

    const x = Cell_X(cell) - this.RadarX
    const y = Cell_Y(cell) - this.RadarY
    return !(x >>> 0 >= this.RadarCellWidth || y >>> 0 >= this.RadarCellHeight)
  }

  Player_Names(on: boolean): void {
    this.IsPlayerNames = on
    this.IsToRedraw_Radar = true
    this.Flag_To_Redraw(true) // force drawing of the plate
  }

  Is_Player_Names(): number {
    return Number(this.IsPlayerNames)
  }

  Draw_Names(): void {
    throw new Untranslated('RadarClass::Draw_Names') // drawing
  }

  Is_Radar_Active(): boolean {
    return this.IsRadarActive
  }

  Is_Radar_Existing(): boolean {
    return this.DoesRadarExist
  }

  Is_Zoomed(): number {
    return Number(this.IsZoomed)
  }
}

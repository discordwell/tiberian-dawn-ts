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

// Translated to TypeScript and changed: RADAR.CPP, the picture of the radar.

import {
  BLACK, BOXSTYLE_RAISED, CLOAKED, Cell_X, Cell_Y, Coord_Cell, Coord_XLepton, Coord_YLepton, DKGREY, DisplayClass, G, GREY, HOUSE_COUNT, HOUSE_FIRST, HOUSE_MULTI1, HouseClass,
  HouseTypeClass, LTGREEN, LTGREY, Lepton_To_Cell, MAP_CELL_TOTAL, MPlayerID, MPlayerNames, MPlayerTColors, Map, OVERLAY_NONE, OverlayTypeClass, RTTI_AIRCRAFT, RTTI_INFANTRY, RTTI_TERRAIN,
  RTTI_UNIT, RadarClass, RadarClass_MAX_RADAR_FRAMES as MAX_RADAR_FRAMES, RadarClass_PIXELSTACK as PIXELSTACK, RadarClass_RADAR_ACTIVATED_FRAME as RADAR_ACTIVATED_FRAME, Special, TBLACK,
  TEMPLATE_CLEAR1, TEMPLATE_NONE, TPF_6PT_GRAD, TPF_NOSHADOW, TPF_RIGHT, TPF_USE_GRAD_PAL, TXT_COMPUTER, TXT_KILLS_COLON, TXT_NAME_COLON, TemplateTypeClass, Text_String, WINDOW_MAIN, XY_Cell,
  type TechnoClass, type TerrainClass,
} from '../../engine/all.ts'
import { Get_Stamp } from '../../formats/iconset.ts'
import {
  CC_Draw_Shape, Draw_Box, FadingBrighten, FadingGreen, Fancy_Text_Print, Fat_Put_Pixel, GraphicBufferClass, GraphicViewPortClass, HidPage, Hires_Retrieve, LogicPage, SHAPE_NORMAL, SeenBuff,
  Set_Logic_Page,
} from './shared.ts'

/** The file of RadarAnim. The original asks only whether the house is another one, but here the dinosaurs come and go between two missions. */
let _name = ''

RadarClass.prototype.Draw_It = function (this: RadarClass, forced = false): void {
  DisplayClass.prototype.Draw_It.call(this, forced)

  /*
  **	Don't perform any rendering if none is requested.
  */
  if (!forced && !this.IsToRedraw_Radar && !RadarClass.FullRedraw) return

  const { ActLike } = G.PlayerPtr!
  const name = Special.IsJurassic && G.AreThingiesEnabled ? 'RADAR.JP' : `RADAR.${HouseTypeClass.As_Reference(ActLike).Suffix}`
  if (name !== _name || RadarClass.RadarAnim === null) {
    RadarClass.RadarAnim = Hires_Retrieve(name)
    _name = name
  }

  /*
  ** If in player name mode, just draw player names
  */
  if (this.IsPlayerNames) {
    this.Draw_Names()
    this.IsToRedraw_Radar = false
    return
  }

  if (this.IsRadarActivating || this.IsRadarDeactivating) {
    this.Radar_Anim()
    this.IsToRedraw_Radar = false
    return
  }

  if (!Map.IsSidebarActive) return

  const { RadX, RadY, RadOffX, RadOffY, RadWidth, RadHeight, RadIWidth, RadIHeight } = this

  if (!this.IsRadarActive) {
    /*
    **	If the radar is not active, then only draw the cover plate.
    */
    CC_Draw_Shape(RadarClass.RadarAnim, this.DoesRadarExist ? MAX_RADAR_FRAMES : 0, RadX, RadY + 1, WINDOW_MAIN, SHAPE_NORMAL)
    RadarClass.FullRedraw = false
    this.IsToRedraw_Radar = false
    return
  }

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
          this.Plot_Radar_Pixel(cell)
          this.RadarCursorRedraw ||= this.Cell(cell).IsRadarCursor
        }
      }

      /*
      **	Refill the stack if there is pending pixels yet to be plotted.
      **	This should only process in sections for speed reasons
      */
      const full = this.PixelPtr === PIXELSTACK
      this.PixelPtr = 0
      if (full) {
        for (let y = 0; y < this.MapCellHeight && this.PixelPtr < PIXELSTACK; y++) {
          for (let x = 0; x < this.MapCellWidth && this.PixelPtr < PIXELSTACK; x++) {
            const cell = XY_Cell(this.MapCellX + x, this.MapCellY + y)
            if (this.Cell_On_Radar(cell) && this.Cell(cell).IsPlot) {
              this.PixelStack[this.PixelPtr++] = cell
              this.IsToRedraw_Radar = true
            }
          }
        }
      }
    }

    this.Radar_Cursor(this.RadarCursorRedraw)
  } else {
    const oldpage = Set_Logic_Page(HidPage)
    const x = RadX + RadOffX
    const y = RadY + RadOffY

    CC_Draw_Shape(RadarClass.RadarAnim, RADAR_ACTIVATED_FRAME, RadX, RadY + 1, WINDOW_MAIN, SHAPE_NORMAL)
    LogicPage.Fill_Rect(x, y, x + RadIWidth - 1, y + RadIHeight - 1, this.BaseX || this.BaseY ? DKGREY : BLACK)

    /*
    ** Draw the entire radar map.
    */
    for (let index = 0; index < MAP_CELL_TOTAL; index++) {
      this.Plot_Radar_Pixel(index)
    }
    this.Radar_Cursor(true)
    RadarClass.FullRedraw = false
    this.IsToRedraw_Radar = false

    // The logic page stays HidPage, as in the original.
    if (oldpage === SeenBuff) {
      LogicPage.Blit(SeenBuff, RadX, RadY, RadX, RadY, RadWidth, RadHeight)
    }
  }
}

/** The trees and rocks on a cell, from back to front. */
RadarClass.prototype.Render_Terrain = function (this: RadarClass, cell: number, x: number, y: number, size: number): void {
  const list: TerrainClass[] = []
  for (const obj of [this.Cell(cell).Cell_Occupier(), ...this.Cell(cell).Overlapper]) {
    if (obj && obj.What_Am_I() === RTTI_TERRAIN) list.push(obj as TerrainClass)
  }

  /*
  ** If there are no entrys in our list then just get out.
  */
  if (!list.length) return

  /*
  **	If there is terrain in this cell then draw a dark pixel to
  ** represent it.
  */
  if (size === 1) {
    LogicPage.Put_Pixel(x, y, 60)
    return
  }

  /*
  ** Sort the list by its sort Y value so that we can render in the proper
  ** order.
  */
  for (let lp = 0; lp < list.length - 1; lp++) {
    for (let lp2 = lp + 1; lp2 < list.length; lp2++) {
      const terrain = list[lp]!
      if (terrain.Sort_Y() >>> 0 > list[lp2]!.Sort_Y() >>> 0) {
        list[lp] = list[lp2]!
        list[lp2] = terrain
      }
    }
  }

  /*
  ** loop through the list and take care of rendering the correct icon.
  */
  for (const terrain of list) {
    const icon = terrain.Radar_Icon(cell)
    if (!icon) continue
    new GraphicBufferClass(3, 3, icon).Scale(LogicPage, 0, 0, x, y, 3, 3, this.ZoomFactor, this.ZoomFactor, true, FadingBrighten)
  }
}

/** The soldiers, vehicles and aircraft on a cell. */
RadarClass.prototype.Render_Infantry = function (this: RadarClass, cell: number, x: number, y: number, size: number): void {
  for (let obj = this.Cell(cell).Cell_Occupier(); obj; obj = obj.Next) {
    if (!obj.Is_Techno()) continue

    const { Cloak, House } = obj as TechnoClass
    if (Cloak === CLOAKED && !House!.Is_Ally_House(G.PlayerPtr)) continue

    const { BrightColor } = House!.Class!
    switch (obj.What_Am_I()) {
      case RTTI_INFANTRY: {
        // Where in the cell he stands, in thirds. This is one pixel, whatever the size.
        const divisor = 86
        let xoff = 0
        let yoff = 0
        if (this.ZoomFactor >= 3) {
          xoff = Math.trunc(Coord_XLepton(obj.Coord) / divisor)
          yoff = Math.trunc(Coord_YLepton(obj.Coord) / divisor)
          if (this.ZoomFactor >= 6) {
            xoff <<= 1
            yoff <<= 1
          }
        }
        LogicPage.Put_Pixel(x + xoff, y + yoff, BrightColor)
        break
      }

      case RTTI_UNIT:
      case RTTI_AIRCRAFT:
        Fat_Put_Pixel(x, y, BrightColor, size, LogicPage)
        break
    }
  }
}

/** Tiberium, walls and what else lies on the ground. */
RadarClass.prototype.Render_Overlay = function (this: RadarClass, cell: number, x: number, y: number, size: number): void {
  const { Overlay, OverlayData } = this.Cell(cell)
  if (Overlay === OVERLAY_NONE) return

  const otype = OverlayTypeClass.As_Reference(Overlay)
  if (!otype.IsRadarVisible) return

  const icon = otype.Radar_Icon(OverlayData)
  if (!icon) return
  new GraphicBufferClass(3, 3, icon).Scale(LogicPage, 0, 0, x, y, 3, 3, size, size, true, otype.IsTiberium ? FadingGreen : FadingBrighten)
}

RadarClass.prototype.Plot_Radar_Pixel = function (this: RadarClass, cell: number): void {
  if (cell === -1) cell = 1

  /*
  **	Perform any clipping on the cell coordinate.
  */
  if (!this.IsRadarActive || cell >>> 0 > MAP_CELL_TOTAL) return

  if (!this.In_Radar(cell) || !this.Cell_On_Radar(cell)) {
    return
  }

  /*
  ** If we are zoomed in then calculate the pixel based off of the portion
  ** of the map the radar is viewing. Its corner has no sign, but can lie below 0
  ** on a map that is smaller than the zoomed radar.
  */
  const { ZoomFactor } = this
  const x = this.RadX + this.RadOffX + this.BaseX + ((Cell_X(cell) - this.RadarX) | 0) * ZoomFactor
  const y = this.RadY + this.RadOffY + this.BaseY + ((Cell_Y(cell) - this.RadarY) | 0) * ZoomFactor

  /*
  **	Determine what (if any) vehicle or unit should be rendered in this blip.
  */
  const cellptr = this.Cell(cell)
  const color = cellptr.IsVisible || G.Debug_Unshroud ? cellptr.Cell_Color(true) : BLACK

  /*
  **	If no color override occurs for this cell, then render the underlying
  **	terrain.
  */
  if (color === TBLACK) {
    if (ZoomFactor > 1) {
      const clear = cellptr.TType === TEMPLATE_NONE
      const ttype = TemplateTypeClass.As_Reference(clear ? TEMPLATE_CLEAR1 : cellptr.TType)
      const icon = clear ? cellptr.Clear_Icon() : cellptr.TIcon

      // Color 0 leaves what was there before.
      const stamp = Get_Stamp(ttype.Get_Image_Data()!, icon)
      if (stamp) {
        new GraphicBufferClass(24, 24, stamp.Pixels).Scale(LogicPage, 0, 0, x, y, 24, 24, ZoomFactor, ZoomFactor, true)
      }
    } else {
      Fat_Put_Pixel(x, y, cellptr.Cell_Color(false), ZoomFactor, LogicPage)
    }
  } else {
    Fat_Put_Pixel(x, y, color, ZoomFactor, LogicPage)
  }
  if (color !== BLACK) {
    this.Render_Overlay(cell, x, y, ZoomFactor)
    this.Render_Terrain(cell, x, y, ZoomFactor)
    this.Render_Infantry(cell, x, y, ZoomFactor)
  }
}

/** Marks a cell as one under the frame that shows the view, or plots it anew when the frame has left it. */
RadarClass.prototype.Cursor_Cell = function (this: RadarClass, cell: number, value: number): void {
  /*
  ** If this cell is not on the radar don't botther doing anything.
  */
  if (!this.In_Radar(cell)) return

  const cellptr = this.Cell(cell)
  if (cellptr.IsRadarCursor !== Boolean(value)) {
    cellptr.IsRadarCursor = Boolean(value)
    if (!value) {
      this.Plot_Radar_Pixel(cell)
    }
  }
}

/** Marks the cells under the corners of the frame. The places are pixels, counted from the upper left cell of the radar. */
RadarClass.prototype.Mark_Radar = function (this: RadarClass, x1: number, y1: number, x2: number, y2: number, value: number, barlen: number): void {
  /*
  ** First step is to convert pixel coordinates back to a CellX and CellY.
  */
  const { ZoomFactor } = this
  x1 = this.RadarX + Math.trunc(x1 / ZoomFactor)
  y1 = this.RadarY + Math.trunc(y1 / ZoomFactor)
  x2 = this.RadarX + Math.trunc(x2 / ZoomFactor)
  y2 = this.RadarY + Math.trunc(y2 / ZoomFactor)

  /*
  ** Now we need to convert the Pixel length to a cell length.
  */
  barlen = Math.trunc(barlen / ZoomFactor) + 1

  /*
  ** Now lets loop through and mark the map with the proper value.
  */
  for (let lp = 0; lp <= barlen; lp++) {
    for (const x of [x1 + lp, x2 - lp]) {
      this.Cursor_Cell(XY_Cell(x, y1), value)
      this.Cursor_Cell(XY_Cell(x, y2), value)
    }
    for (const y of [y1 + lp, y2 - lp]) {
      this.Cursor_Cell(XY_Cell(x1, y), value)
      this.Cursor_Cell(XY_Cell(x2, y), value)
    }
  }
}

let _last_pos = -1
let _last_frame = -1

/** The corners of the frame that shows on the radar what the player sees. */
RadarClass.prototype.Radar_Cursor = function (this: RadarClass, forced = false): void {
  const tac_cell = Coord_Cell(this.TacticalCoord)
  const barlen = 6

  /*
  ** If the current tactical cell is invalid or we haven't moved and we are not forced to redraw then
  ** just skip the redraw process.
  */
  if (tac_cell !== -1 && _last_pos === tac_cell && _last_frame === this.SpecialRadarFrame && !forced) return

  /** The corners for a view that begins at a cell. While the frame closes in on it, it is `frame` pixels larger on each side. */
  const Corners = (cell: number, frame: number): [x1: number, y1: number, x2: number, y2: number] => {
    const x1 = { Value: 0 }, y1 = { Value: 0 }, x2 = { Value: 0 }, y2 = { Value: 0 }
    this.Cell_XY_To_Radar_Pixel(Cell_X(cell), Cell_Y(cell), x1, y1)
    this.Cell_XY_To_Radar_Pixel(Cell_X(cell) + Lepton_To_Cell(this.TacLeptonWidth), Cell_Y(cell) + Lepton_To_Cell(this.TacLeptonHeight), x2, y2)
    return [x1.Value - frame, y1.Value - frame, x2.Value - 1 + frame, y2.Value - 1 + frame]
  }

  /*
  ** The first thing we need to do is take care of erasing the last radar cell position.
  */
  if (_last_pos !== -1) {
    this.Mark_Radar(...Corners(_last_pos, _last_frame), 0, barlen)
  }

  const [x1, y1, x2, y2] = Corners(tac_cell, this.SpecialRadarFrame)
  this.Mark_Radar(x1, y1, x2, y2, 1, barlen)

  /*
  ** setup a graphic view port class so we can write all the pixels relative
  ** to 0,0 rather than relative to full screen coordinates.
  */
  const draw_window = new GraphicViewPortClass(
    HidPage.Get_Graphic_Buffer(), this.RadX + this.RadOffX + this.BaseX + HidPage.Get_XPos(), this.RadY + this.RadOffY + this.BaseY + HidPage.Get_YPos(), this.RadarWidth, this.RadarHeight,
  )

  draw_window.Draw_Line(x1, y1, x1 + barlen, y1, LTGREEN)
  draw_window.Draw_Line(x1, y1, x1, y1 + barlen, LTGREEN)

  // Draw upper right hand corner
  draw_window.Draw_Line(x2 - barlen, y1, x2, y1, LTGREEN)
  draw_window.Draw_Line(x2, y1, x2, y1 + barlen, LTGREEN)

  // Draw lower left hand corner
  draw_window.Draw_Line(x1, y2 - barlen, x1, y2, LTGREEN)
  draw_window.Draw_Line(x1, y2, x1 + barlen, y2, LTGREEN)

  // Draw lower right hand corner
  draw_window.Draw_Line(x2, y2 - barlen, x2, y2, LTGREEN)
  draw_window.Draw_Line(x2 - barlen, y2, x2, y2, LTGREEN)

  _last_pos = tac_cell
  _last_frame = this.SpecialRadarFrame
  this.RadarCursorRedraw = false
}

/** The radar while it opens or closes. */
RadarClass.prototype.Radar_Anim = function (this: RadarClass): void {
  /*
  ** Do nothing if we're in player-name mode
  */
  if (this.IsPlayerNames) return

  if (!Map.IsSidebarActive) return

  const { RadX, RadY, RadOffX, RadOffY, RadIWidth, RadIHeight } = this
  const oldpage = Set_Logic_Page(HidPage)
  const draw_window = new GraphicViewPortClass(
    HidPage.Get_Graphic_Buffer(), RadX + RadOffX + HidPage.Get_XPos(), RadY + RadOffY + HidPage.Get_YPos(), RadIWidth, RadIHeight,
  )

  Draw_Box(RadX + RadOffX - 1, RadY + RadOffY - 1, RadIWidth + 2, RadIHeight + 2, BOXSTYLE_RAISED, true)
  draw_window.Clear()
  CC_Draw_Shape(RadarClass.RadarAnim, this.RadarAnimFrame, RadX, RadY + 1, WINDOW_MAIN, SHAPE_NORMAL)

  this.Flag_To_Redraw(false)
  Set_Logic_Page(oldpage)
}

const Set_Radar_Position = RadarClass.prototype.Set_Radar_Position

/** Moves the part of the picture that stays visible. The engine marks the rest to be plotted. */
RadarClass.prototype.Set_Radar_Position = function (this: RadarClass, cell: number): void {
  const oldcell = this.RadarCell
  Set_Radar_Position.call(this, cell)
  if (this.RadarCell === oldcell || !Map.IsSidebarActive || !Map.IsRadarActive) return

  const radx = (Cell_X(oldcell) - this.RadarX) | 0
  const rady = (Cell_Y(oldcell) - this.RadarY) | 0
  const radw = this.RadarCellWidth - Math.abs(radx) // Replicable width.
  const radh = this.RadarCellHeight - Math.abs(rady) // Replicable height.
  if (radw < 1 || radh < 1 || (radw === this.RadarWidth && radh === this.RadarHeight)) return

  /*
  ** Blit the section that is actually overlapping.
  */
  const { ZoomFactor } = this
  const x = this.RadX + this.RadOffX + this.BaseX
  const y = this.RadY + this.RadOffY + this.BaseY
  HidPage.Blit(
    HidPage, Math.max(-radx, 0) * ZoomFactor + x, Math.max(-rady, 0) * ZoomFactor + y, Math.max(radx, 0) * ZoomFactor + x, Math.max(rady, 0) * ZoomFactor + y,
    radw * ZoomFactor, radh * ZoomFactor,
  )
}

/** The players of a game with several houses, and how much each has destroyed. */
RadarClass.prototype.Draw_Names = function (this: RadarClass): void {
  /*
  ** Do nothing if the sidebar isn't there
  */
  if (!Map.IsSidebarActive) {
    return
  }

  const left = this.RadX + this.RadOffX
  const right = left + this.RadIWidth
  const factor = 2
  const style = TPF_6PT_GRAD | TPF_USE_GRAD_PAL | TPF_NOSHADOW
  let y = this.RadY + this.RadOffY

  CC_Draw_Shape(RadarClass.RadarAnim, RADAR_ACTIVATED_FRAME, this.RadX, this.RadY + 1, WINDOW_MAIN, SHAPE_NORMAL)
  LogicPage.Fill_Rect(left, y, right - 1, y + this.RadIHeight - 1, BLACK)

  Fancy_Text_Print(TXT_NAME_COLON, left, y, LTGREY, TBLACK, style)
  Fancy_Text_Print(TXT_KILLS_COLON, right - 2, y, LTGREY, TBLACK, style | TPF_RIGHT)
  y += 6 * factor + 1

  LogicPage.Draw_Line(left, y, right - 1, y, LTGREY)
  y += 2 * factor

  for (let house = HOUSE_MULTI1; house < HOUSE_MULTI1 + G.MPlayerMax; house++) {
    const ptr = HouseClass.As_Pointer(house)
    if (!ptr) continue

    /*
    **	Decode this house's color
    */
    const color = ptr.IsDefeated ? GREY : MPlayerTColors[ptr.RemapColor]!

    /*
    **	A human player is found by the ID that color and side make (Build_MPlayerID).
    */
    let txt = Text_String(TXT_COMPUTER)
    if (ptr.IsHuman) {
      const id = (ptr.RemapColor << 4) | ptr.ActLike
      const i = MPlayerID.subarray(0, G.MPlayerCount).indexOf(id)
      txt = i === -1 ? '' : MPlayerNames[i]!
    }

    /*
    **	Print the player name, and the # of kills
    */
    if (txt) {
      if (txt.length > 9) txt = `${txt.slice(0, 9)}.`
      Fancy_Text_Print(txt, left, y, color, BLACK, style)

      let kills = 0
      for (let h = HOUSE_FIRST; h < HOUSE_COUNT; h++) {
        kills += ptr.UnitsKilled[h]!
        kills += ptr.BuildingsKilled[h]!
      }
      Fancy_Text_Print('%2d', right - 2, y, color, BLACK, style | TPF_RIGHT, kills)

      y += 6 * factor + 1
    }
  }
}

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

// Translated to TypeScript and changed: the drawing half of DISPLAY.CPP, and what OPTIONS.CPP does with the palette.

import {
  BLACK, Bound, CELL_LEPTON_H, CELL_LEPTON_W, CELL_PIXEL_H, CELL_PIXEL_W, Cell_Coord, Cell_X, Cell_Y, Coord_Add, Coord_Cell, Coord_XLepton, Coord_YLepton,
  DisplayClass, G, LAYER_COUNT, LAYER_GROUND, Lepton_To_Pixel, Load_Alloc_Data, MapClass, Options, OptionsClass, REFRESH_EOL, REFRESH_SIDEBAR, Theaters, WHITE,
  WINDOW_TACTICAL, XY_Cell, XY_Coord, type CellClass,
} from '../../engine/all.ts'
import {
  Adjust_Palette, CC_Draw_Shape, Clip_Rect, Draw, Font, GamePalette, HidPage, Init_Theater_Tables, LogicPage, OriginalPalette, Retrieve, SHAPE_GHOST, SeenBuff,
  Set_Palette, Set_Window, ShadowTrans, String_Pixel_Width,
} from './shared.ts'

/** The marks under the cursor of a building to place: one for a cell where it can stand, one for a cell where it cannot. */
export let TransIconset: Uint8Array | null = null
/** The edges of the shroud. */
let ShadowShapes: Uint8Array | null = null

const One_Time = DisplayClass.prototype.One_Time
DisplayClass.prototype.One_Time = function (this: DisplayClass): void {
  One_Time.call(this)
  TransIconset = Retrieve('TRANS.ICN')
  ShadowShapes = Retrieve('SHADOW.SHP')
}

/** The window of the map, which all shapes and icons are cut to. */
function Set_Tactical_Window(map: DisplayClass): void {
  Set_Window(WINDOW_TACTICAL, map.TacPixelX, map.TacPixelY, Lepton_To_Pixel(map.TacLeptonWidth), Lepton_To_Pixel(map.TacLeptonHeight))
}

const Set_View_Dimensions = DisplayClass.prototype.Set_View_Dimensions
DisplayClass.prototype.Set_View_Dimensions = function (this: DisplayClass, x: number, y: number, width?: number, height?: number): void {
  Set_View_Dimensions.call(this, x, y, width, height)
  Set_Tactical_Window(this)
}

const Init_Theater = DisplayClass.prototype.Init_Theater
DisplayClass.prototype.Init_Theater = function (this: DisplayClass, theater: number): void {
  Init_Theater.call(this, theater)

  /*
  **	Load the custom palette associated with this theater.
  **	The fading palettes will have to be generated as well.
  */
  const root = Theaters[theater].Root
  GamePalette.set(Retrieve(`${root}.PAL`)!.subarray(0, GamePalette.length))
  OriginalPalette.set(GamePalette)

  Init_Theater_Tables(GamePalette, root, (name) => Load_Alloc_Data(name)!)

  /*
  **	Adjust the palette according to the visual control option settings.
  */
  Options.Fixup_Palette()
}

OptionsClass.prototype.Fixup_Palette = function (this: OptionsClass): void {
  Adjust_Palette(OriginalPalette, GamePalette, this.Brightness, this.Color, this.Tint, this.Contrast)
}

for (const name of ['Set_Brightness', 'Set_Color', 'Set_Contrast', 'Set_Tint'] as const) {
  const Set = OptionsClass.prototype[name]
  OptionsClass.prototype[name] = function (this: OptionsClass, value: number): void {
    Set.call(this, value)
    this.Fixup_Palette()
    if (Draw.InMainLoop) Set_Palette(GamePalette)
  }
}

/** Which cells a help text covers, as offsets from the cell at the upper left corner of the view. */
DisplayClass.prototype.Text_Overlap_List = function (this: DisplayClass, text: string | null, x: number, y: number, lines = 1): readonly number[] {
  const list: number[] = []
  let len = String_Pixel_Width(text) + CELL_PIXEL_W
  const right = this.TacPixelX + Lepton_To_Pixel(this.TacLeptonWidth)

  /*
  **	If the help text would spill into the sidebar, then flag this fact, but
  **	shorten the apparent length so that the icon list calculation will
  **	function correctly.
  */
  if (x + len >= right) {
    len = right - x
    list.push(REFRESH_SIDEBAR)
  }

  /*
  **	Build the list of overlap cell offset values according to the text
  **	coordinate and the length.
  */
  const height = Math.trunc((Font.FontHeight * lines + 23) / 24) * 24

  if (x <= right) {
    let ul = this.Click_Cell_Calc(x, y - 1)
    const lr = this.Click_Cell_Calc(x + len - 1, Bound(y + height, this.TacPixelY, SeenBuff.Get_Height() - 1))

    if (ul === -1) ul = this.Click_Cell_Calc(x, y)

    if (ul !== -1 && lr !== -1) {
      for (let yy = Cell_Y(ul); yy <= Cell_Y(lr); yy++) {
        for (let xx = Cell_X(ul); xx <= Cell_X(lr); xx++) {
          list.push(XY_Cell(xx, yy) - Coord_Cell(this.TacticalCoord))
        }
      }
    }
  }

  list.push(REFRESH_EOL)
  return list
}

DisplayClass.prototype.Draw_It = function (this: DisplayClass, forced = false): void {
  MapClass.prototype.Draw_It.call(this, forced)

  if (!this.IsToRedraw_Display && !forced) return
  this.IsToRedraw_Display = false

  // The window is the drawing's own, and a loaded game brings only the numbers that it follows from.
  if (forced) Set_Tactical_Window(this)
  forced = this.Move_View(forced, (x, y, tox, toy, w, h) => HidPage.Blit(HidPage, x, y, tox, toy, w, h))

  /*
  **	If the entire tactical map is forced to be redrawn, then set all the redraw flags
  **	and let the normal processing take care of the rest.
  */
  if (forced) {
    DisplayClass.CellRedraw.fill(1)
  }

  /*
  **	The first order of business is to redraw all the underlying icons that are
  **	flagged to be redrawn.
  */
  this.Redraw_Icons()

  /*
  **	Redraw the game objects layer by layer. The layer drawing occurs on the ground layer
  **	first and then followed by all the layers in increasing altitude.
  */
  for (let layer = LAYER_GROUND; layer < LAYER_COUNT; layer++) {
    for (const object of DisplayClass.Layer[layer].Objects) {
      object.Render(forced)
    }
  }

  /*
  **	Finally, redraw the shadow overlay as necessary.
  */
  this.Redraw_Shadow()
  this.Redraw_Shadow_Rects()

  /*
  **	Draw the rubber band over the top of it all.
  */
  if (this.IsRubberBand) {
    LogicPage.Draw_Rect(this.BandX + this.TacPixelX, this.BandY + this.TacPixelY, this.NewX + this.TacPixelX, this.NewY + this.TacPixelY, WHITE)
  }

  /*
  **	Clear the redraw flags so that normal redraw flag setting can resume.
  */
  DisplayClass.CellRedraw.fill(0)
}

/** Calls draw for each cell in view that is flagged to be redrawn, with the pixel of its corner, counted from that of the view. */
function Each_Flagged_Cell(map: DisplayClass, draw: (cellptr: CellClass, xpixel: number, ypixel: number, cell: number) => void): void {
  const xpixel = { Value: 0 }
  const ypixel = { Value: 0 }
  for (let y = -Coord_YLepton(map.TacticalCoord); y <= map.TacLeptonHeight; y += CELL_LEPTON_H) {
    for (let x = -Coord_XLepton(map.TacticalCoord); x <= map.TacLeptonWidth; x += CELL_LEPTON_W) {
      const cell = Coord_Cell(Coord_Add(map.TacticalCoord, XY_Coord(x, y)))

      /*
      **	Only cells flagged to be redraw are examined.
      */
      if (map.In_View(cell) && map.Is_Cell_Flagged(cell) && map.Coord_To_Pixel(Cell_Coord(cell) & 0xFF00FF00, xpixel, ypixel)) {
        draw(map.Cell(cell), xpixel.Value, ypixel.Value, cell)
      }
    }
  }
}

DisplayClass.prototype.Redraw_Icons = function (this: DisplayClass, draw_flags = 0): void {
  this.IsShadowPresent = false
  Each_Flagged_Cell(this, (cellptr, xpixel, ypixel) => {
    /*
    **	If there is a portion of the underlying icon that could be visible,
    **	then draw it.  Also draw the cell if the shroud is off.
    */
    if (cellptr.IsVisible || G.Debug_Unshroud) {
      cellptr.Draw_It(xpixel, ypixel, draw_flags)
    }

    /*
    **	If any cell is not fully mapped, then flag it so that the shadow drawing
    **	process will occur.  Only draw the shadow if Debug_Unshroud is false.
    */
    if (!cellptr.IsMapped && !G.Debug_Unshroud) {
      this.IsShadowPresent = true
    }
  })
}

/** The soft edge of the shroud, over cells of which a part can be seen. */
DisplayClass.prototype.Redraw_Shadow = function (this: DisplayClass): void {
  if (!this.IsShadowPresent) return
  Each_Flagged_Cell(this, (cellptr, xpixel, ypixel, cell) => {
    if (cellptr.IsMapped || !cellptr.IsVisible) return
    const shadow = this.Cell_Shadow(cell)
    if (shadow >= 0) {
      CC_Draw_Shape(ShadowShapes, shadow, xpixel, ypixel, WINDOW_TACTICAL, SHAPE_GHOST, null, ShadowTrans)
    }
  })
}

/** The shroud itself, over cells of which nothing can be seen. */
DisplayClass.prototype.Redraw_Shadow_Rects = function (this: DisplayClass): void {
  if (!this.IsShadowPresent) return
  Each_Flagged_Cell(this, (cellptr, xpixel, ypixel) => {
    if (cellptr.IsMapped || cellptr.IsVisible) return
    const rect = { x: xpixel, y: ypixel, w: CELL_PIXEL_W, h: CELL_PIXEL_H }
    if (Clip_Rect(rect, Lepton_To_Pixel(this.TacLeptonWidth), Lepton_To_Pixel(this.TacLeptonHeight)) >= 0) {
      const x = this.TacPixelX + rect.x
      const y = this.TacPixelY + rect.y
      LogicPage.Fill_Rect(x, y, x + rect.w - 1, y + rect.h - 1, BLACK)
    }
  })
}

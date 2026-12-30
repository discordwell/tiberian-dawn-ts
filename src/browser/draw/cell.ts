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

// Translated to TypeScript and changed: the drawing half of CELL.CPP.

import {
  CELL_BLIT_ONLY, CELL_DRAW_ONLY, CELL_PIXEL_H, CELL_PIXEL_W, CellClass, Frame, Ground, HouseClass, ICON_PIXEL_H, ICON_PIXEL_W, Map, OVERLAY_NONE,
  OverlayTypeClass, SMUDGE_NONE, SmudgeTypeClass, TBLACK, TEMPLATE_CLEAR1, TEMPLATE_NONE, TemplateTypeClass, WINDOW_TACTICAL,
} from '../../engine/all.ts'
import { TransIconset } from './display.ts'
import { CC_Draw_Shape, LogicPage, Retrieve, SHAPE_CENTER, SHAPE_FADING, SHAPE_GHOST, SHAPE_WIN_REL, UnitShadow } from './shared.ts'

/** The color of the cell on the radar. */
CellClass.prototype.Cell_Color = function (this: CellClass, override = false): number {
  const object = this.Cell_Building()
  if (object) {
    return object.House!.Class!.Color
  }

  if (override) {
    return TBLACK
  }
  return Ground[this.Land_Type()]!.Color
}

/** Draws the ground of a cell and what lies on it, but no objects. x and y count from the corner of the view. */
CellClass.prototype.Draw_It = function (this: CellClass, x: number, y: number, draw_type = 0): void {
  /*
  **	Fetch a pointer to the template type associated with this cell.
  */
  let ttype: TemplateTypeClass
  let icon: number // The icon number to use from the template set.
  if (this.TType !== TEMPLATE_NONE) {
    ttype = TemplateTypeClass.As_Reference(this.TType)
    icon = this.TIcon
  } else {
    ttype = TemplateTypeClass.As_Reference(TEMPLATE_CLEAR1)
    icon = this.Clear_Icon()
  }

  if (!draw_type || draw_type === CELL_BLIT_ONLY) {
    /*
    **	This is the underlying terrain icon.
    */
    const iconset = ttype.Get_Image_Data()
    if (iconset) {
      LogicPage.Draw_Stamp(iconset, icon, x, y, null, WINDOW_TACTICAL)
    }
  }

  /*
  **	Redraw any smudge.
  */
  if (this.Smudge !== SMUDGE_NONE) {
    SmudgeTypeClass.As_Reference(this.Smudge).Draw_It(x, y, this.SmudgeData)
  }

  if (draw_type && draw_type !== CELL_DRAW_ONLY) return

  /*
  **	Draw the overlay object.
  */
  if (this.Overlay !== OVERLAY_NONE) {
    CC_Draw_Shape(
      OverlayTypeClass.As_Reference(this.Overlay).Get_Image_Data(), this.OverlayData, x + (CELL_PIXEL_W >> 1), y + (CELL_PIXEL_H >> 1),
      WINDOW_TACTICAL, SHAPE_CENTER | SHAPE_WIN_REL | SHAPE_GHOST, null, UnitShadow,
    )
  }

  /*
  **	Draw the hash-mark cursor:
  */
  if (this.IsCursorHere) {
    LogicPage.Draw_Stamp(TransIconset!, Map.ProximityCheck && this.Is_Generally_Clear() ? 0 : 2, x, y, null, WINDOW_TACTICAL)
  }

  /*
  **	Draw the flag if there is one located at this cell.
  */
  if (this.IsFlagged) {
    CC_Draw_Shape(
      Retrieve('FLAGFLY.SHP'), Frame % 14, x + ICON_PIXEL_W / 2, y + ICON_PIXEL_H / 2, WINDOW_TACTICAL, SHAPE_CENTER | SHAPE_GHOST | SHAPE_FADING,
      HouseClass.As_Pointer(this.Owner)!.Remap_Table(false, false), UnitShadow,
    )
  }
}

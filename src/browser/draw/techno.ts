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

// Translated to TypeScript and changed: what TECHNO.CPP draws.

import {
  BLACK, Bound, Fixed_To_Cardinal, G, INFANTRY_E7, INFANTRY_RAMBO, LTGREEN, ObjectTypeClass, PIP_CIVILIAN, PIP_COMMANDO, PIP_EMPTY, PIP_ENGINEER, PIP_FULL,
  PIP_PRIMARY, RED, RTTI_BUILDING, RTTI_INFANTRY, STRUCT_BARRACKS, Special, TechnoClass, VISUAL_DARKEN, VISUAL_HIDDEN, VISUAL_NORMAL, VISUAL_RIPPLE,
  VISUAL_SHADOWY, WHITE, YELLOW,
  type BuildingClass, type InfantryClass, type ObjectClass,
} from '../../engine/all.ts'
import {
  CC_Draw_Shape, FadingShade, GraphicViewPortClass, LogicPage, SHAPE_CENTER, SHAPE_FADING, SHAPE_GHOST, SHAPE_PREDATOR, SHAPE_WIN_REL, UnitShadow, WindowList,
} from './shared.ts'

const CENTER = SHAPE_CENTER | SHAPE_WIN_REL

/** The health bar and the frame around what is selected. The object itself is drawn by then. */
TechnoClass.prototype.Draw_It = function (this: TechnoClass, x, y, window) {
  this.Door.Clear_Redraw_Flag()
  if (!this.IsSelected && !Special.IsBarOn) return

  const [wx, wy, ww, wh] = WindowList[window]!
  const draw_window = new GraphicViewPortClass(LogicPage.Get_Graphic_Buffer(), wx << (3 + LogicPage.Get_XPos()), wy + LogicPage.Get_YPos(), ww << 3, wh)

  /*
  **	The infantry select box should be a bit higher than normal.
  */
  if (this.What_Am_I() === RTTI_INFANTRY) {
    y -= 6
  }

  if (this.What_Am_I() === RTTI_BUILDING && (this as unknown as BuildingClass).Class.Type === STRUCT_BARRACKS) {
    y -= 5
  }

  /*
  **	Fetch the dimensions of the object. These dimensions will be used to draw
  **	the selection box and the health bar.
  */
  const dimension = [{ Value: 0 }, { Value: 0 }] as const
  this.Class_Of().Dimensions(...dimension)
  const [width, height] = [dimension[0].Value, dimension[1].Value]

  const isally = this.House.Is_Ally_House(G.PlayerPtr)
  const lx = width >> 1
  const ly = height >> 1

  if (this.Strength && (isally || Special.IsHealthBar)) {
    const ratio = this.Health_Ratio()
    const xx = x - lx
    const yy = y - ly

    /*
    **	Draw the outline of the bargraph.
    */
    draw_window.Remap(xx + 1, yy + 1, width - 1, 3 - 1, FadingShade)
    draw_window.Draw_Rect(xx, yy, xx + width - 1, yy + 3, BLACK)

    /*
    **	Determine the width of the interior strength
    **	graph.
    */
    const pwidth = Bound(Fixed_To_Cardinal(width - 2, ratio), 1, width - 2)

    let color = LTGREEN
    if (ratio < 0x7F) {
      color = YELLOW
    }
    if (ratio < 0x3F) {
      color = RED
    }
    draw_window.Fill_Rect(xx + 1, yy + 1, xx + pwidth, yy + (3 - 1), color)
  }

  if (!this.IsSelected) return

  /*
  **	Draw the selected object graphic.
  */
  const dx = Math.trunc(width / 5)
  const dy = Math.trunc(height / 5)
  const top = (isally || Special.IsHealthBar ? 4 : 0) + y - ly

  // Upper left corner.
  draw_window.Draw_Line(x - lx, top, x - lx + dx, top, WHITE)
  draw_window.Draw_Line(x - lx, top, x - lx, top + dy, WHITE)

  // Upper right corner.
  draw_window.Draw_Line(x + lx, top, x + lx - dx, top, WHITE)
  draw_window.Draw_Line(x + lx, top, x + lx, top + dy, WHITE)

  // Lower right corner.
  draw_window.Draw_Line(x + lx, y + ly, x + lx - dx, y + ly, WHITE)
  draw_window.Draw_Line(x + lx, y + ly, x + lx, y + ly - dy, WHITE)

  // Lower left corner.
  draw_window.Draw_Line(x - lx, y + ly, x - lx + dx, y + ly, WHITE)
  draw_window.Draw_Line(x - lx, y + ly, x - lx, y + ly - dy, WHITE)

  if (isally) {
    this.Draw_Pips(x - lx + 5, y + ly - 3, window)
  }
}

/** Draws one shape of the object, in the colors of its house and as far as it is not cloaked. */
TechnoClass.prototype.Techno_Draw_Object = function (this: TechnoClass, shapefile, shapenum, x, y, window) {
  if (!shapefile) return

  const visual = this.Visual_Character()
  const remap = this.Remap_Table()

  if (visual !== VISUAL_HIDDEN && visual !== VISUAL_RIPPLE) {
    if (visual === VISUAL_SHADOWY) {
      CC_Draw_Shape(shapefile, shapenum, x, y, window, CENTER | SHAPE_FADING | SHAPE_PREDATOR, null, FadingShade)
    } else {
      CC_Draw_Shape(shapefile, shapenum, x, y, window, CENTER | SHAPE_FADING | SHAPE_GHOST, remap, UnitShadow)
    }
    if (visual === VISUAL_DARKEN) {
      CC_Draw_Shape(shapefile, shapenum, x, y, window, CENTER | SHAPE_FADING | SHAPE_PREDATOR, remap, FadingShade)
    }
  }
  if (visual !== VISUAL_NORMAL && visual !== VISUAL_HIDDEN) {
    CC_Draw_Shape(shapefile, shapenum, x, y, window, CENTER | SHAPE_PREDATOR)
  }
}

/** The colors to draw the object in. */
TechnoClass.prototype.Remap_Table = function (this: TechnoClass) {
  return this.House.Remap_Table(this.Flasher.IsBlushing, true)
}

/** The small marks at the bottom of the frame: what is on board, the load, and the primary building. */
TechnoClass.prototype.Draw_Pips = function (this: TechnoClass, x, y, window) {
  const maxpips = this.Class_Of().Max_Pips()

  /*
  **	Transporter type objects have a different graphic representation for the pips. The
  **	pip color represents the type of occupant.
  */
  if (this.Techno_Type_Class()!.IsTransporter) {
    let object: ObjectClass | null = this.Cargo.Attached_Object()
    for (let index = 0; index < maxpips; index++) {
      let pip = PIP_EMPTY

      if (object !== null) {
        pip = PIP_FULL
        if (object.What_Am_I() === RTTI_INFANTRY) {
          const Class = (object as InfantryClass).Class
          if (Class.Type === INFANTRY_RAMBO) {
            pip = PIP_COMMANDO
          }
          if (Class.Type === INFANTRY_E7) {
            pip = PIP_ENGINEER
          }
          if (Class.IsCivilian) {
            pip = PIP_CIVILIAN
          }
        }
        object = object.Next
      }
      CC_Draw_Shape(ObjectTypeClass.PipShapes, pip, x + index * 3, y, window, CENTER)
    }
  } else {
    /*
    **	Display number of how many attached objects there are. This is also used
    **	to display the fullness rating for a harvester.
    */
    const pips = this.Pip_Count()
    for (let index = 0; index < maxpips; index++) {
      CC_Draw_Shape(ObjectTypeClass.PipShapes, index < pips ? PIP_FULL : PIP_EMPTY, x + index * 3, y, window, CENTER)
    }
  }

  /*
  **	Display whether this unit is a leader unit or not.
  */
  if (this.IsLeader) {
    CC_Draw_Shape(ObjectTypeClass.PipShapes, PIP_PRIMARY, x - 2, y - 3, window, SHAPE_WIN_REL)
  }
}

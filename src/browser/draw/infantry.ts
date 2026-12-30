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

// Translated to TypeScript and changed: what TD/infantry.cpp draws.

import { DO_NOTHING, DO_STAND_READY, Facing_To_32, FootClass, InfantryClass } from '../../engine/all.ts'

InfantryClass.prototype.Draw_It = function (this: InfantryClass, x, y, window) {
  /*
  **	Verify the legality of the unit class.
  */
  const shapefile = this.Class.Get_Image_Data()
  if (shapefile === null) return

  y += 4
  x -= 2

  /*
  **	Fetch the shape number to use for the infantry. This is controlled by what
  **	choreograph sequence the infantry is performing, its facing, and whether it
  **	is prone.
  */
  const doit = this.Class.DoControls[this.Doing === DO_NOTHING ? DO_STAND_READY : this.Doing]!
  let shapenum = this.Stage.Fetch_Stage() % Math.max(doit.Count, 1)
  if (doit.Jump) {
    shapenum += InfantryClass.HumanShape[Facing_To_32(this.PrimaryFacing.Current())]! * doit.Jump
  }
  shapenum += doit.Frame

  /*
  **	Actually draw the root body of the unit.
  */
  this.Techno_Draw_Object(shapefile, shapenum, x, y, window)

  FootClass.prototype.Draw_It.call(this, x, y, window)
}

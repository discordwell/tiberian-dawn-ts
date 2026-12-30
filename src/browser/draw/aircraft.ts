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

// Translated to TypeScript and changed: what AIRCRAFT.CPP draws.

import {
  AIRCRAFT_ORCA, AIRCRAFT_TRANSPORT, AircraftClass, AircraftClass_FLIGHT_LEVEL, AircraftTypeClass, Coord_Move, Coord_X, Coord_Y, DIR_S, Dir_Facing,
  Facing_To_32, FootClass, MPH_MEDIUM_FAST, TechnoClass, VISUAL_DARKEN, XY_Coord,
} from '../../engine/all.ts'
import {
  CC_Draw_Shape, FadingShade, SHAPE_CENTER, SHAPE_FADING, SHAPE_GHOST, SHAPE_PREDATOR, SHAPE_WIN_REL, UnitShadow,
} from './shared.ts'

/** How helicopters bob up and down in flight. */
const _jitter = [0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 0, -1, -1, -1, 0]

/** By facing: how far the rotors of the transport lie from its middle. */
const _stretch = [8, 9, 10, 9, 8, 9, 10, 9]

AircraftClass.prototype.Draw_It = function (this: AircraftClass, x, y, window) {
  const Class = this.Class
  const facing = this.SecondaryFacing.Current()

  /*
  **	Verify the legality of the unit class.
  */
  const shapefile = Class.Get_Image_Data()
  if (!shapefile) return

  let shapenum = TechnoClass.BodyShape[Facing_To_32(facing)]!

  /*
  **	The orca attack helicopter uses a special shape set when it is travelling
  **	forward above a certain speed.
  */
  if (Class.Type === AIRCRAFT_ORCA && this.Fly.Get_Speed() >= MPH_MEDIUM_FAST) {
    shapenum += 32
  }

  /*
  **	If there is a door on this aircraft (Chinook), then adjust the
  **	shape number to match the door open state.
  */
  if (!this.Door.Is_Door_Closed()) {
    shapenum = 32 + this.Door.Door_Stage()
  }

  /*
  **	Helicopters that are flying have a "bobbing" effect.
  */
  let jitter = 0
  if (this.Altitude === AircraftClass_FLIGHT_LEVEL && !Class.IsFixedWing) {
    this.Jitter = (this.Jitter + 1) & 0xFF
    jitter = _jitter[this.Jitter % 16]!
  }

  /*
  **	Special manual shadow draw code.
  */
  if (this.Visual_Character() <= VISUAL_DARKEN) {
    CC_Draw_Shape(shapefile, shapenum, x + 1, y + 2, window, SHAPE_PREDATOR | SHAPE_CENTER | SHAPE_WIN_REL | SHAPE_FADING, FadingShade)
  }

  y -= this.Altitude

  /*
  **	Actually draw the root body of the unit.
  */
  this.Techno_Draw_Object(shapefile, shapenum, x, y + jitter, window)

  /*
  **	Draw rotor effects.
  */
  if (Class.IsRotorEquipped) {
    let flags = SHAPE_CENTER | SHAPE_WIN_REL

    /*
    **	The rotor shape number depends on whether the helicopter is idling
    **	or not. A landed helicopter uses slow moving "idling" blades.
    */
    if (this.Altitude === 0) {
      shapenum = (this.Stage.Fetch_Stage() % 8) + 4
      flags |= SHAPE_GHOST
    } else {
      shapenum = this.Stage.Fetch_Stage() % 4
      flags |= SHAPE_FADING | SHAPE_PREDATOR
    }

    if (Class.Type === AIRCRAFT_TRANSPORT) {
      /*
      **	Dual rotors offset along flight axis.
      */
      const stretch = _stretch[Dir_Facing(facing)]!
      const front = Coord_Move(XY_Coord(x, y), facing, stretch)
      CC_Draw_Shape(AircraftTypeClass.RRotorData, shapenum, Coord_X(front), Coord_Y(front) - 2, window, flags, null, UnitShadow)

      const back = Coord_Move(front, (facing + DIR_S) & 0xFF, stretch * 2)
      CC_Draw_Shape(AircraftTypeClass.LRotorData, shapenum, Coord_X(back), Coord_Y(back) - 2, window, flags, null, UnitShadow)
    } else {
      /*
      **	Single rotor centered about shape.
      */
      CC_Draw_Shape(AircraftTypeClass.RRotorData, shapenum, x, y - 2, window, flags, null, UnitShadow)
    }
  }

  FootClass.prototype.Draw_It.call(this, x, y, window)
}

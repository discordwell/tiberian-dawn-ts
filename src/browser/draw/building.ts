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

// Translated to TypeScript and changed: what TD/building.cpp draws.

import {
  BSTATE_ACTIVE, BSTATE_AUX1, BSTATE_AUX2, BSTATE_CONSTRUCTION, BSTATE_IDLE, Bound, BuildingClass, BuildingTypeClass, Facing_To_32, MISSION_DECONSTRUCTION, Map,
  ObjectTypeClass, SELECT_WRENCH, STRUCT_OBELISK, STRUCT_SAM, STRUCT_STORAGE, STRUCT_WEAP, TechnoClass,
} from '../../engine/all.ts'
import { Get_Build_Frame_Count } from '../../formats/keyframe.ts'
import { CC_Draw_Shape, LogicPage, SHAPE_CENTER, SHAPE_WIN_REL, SeenBuff, Set_Logic_Page } from './shared.ts'

declare module '../../engine/building.ts' {
  interface BuildingClass {
    /** The engine's does nothing. */
    Draw_Laser(source: number, dest: number): void
  }
}

// From SAMState of building.cpp: the states of a SAM site in which its launcher turns.
const SAM_READY = 2
const SAM_FIRING = 3
const SAM_LOCKING = 6

BuildingClass.prototype.Remap_Table = function (this: BuildingClass) {
  return this.House.Remap_Table(this.Flasher.IsBlushing, false)
}

/** The frame that shows how the building stands: shapefile is the one that it is drawn from. */
function Shape_Number(building: BuildingClass, shapefile: Uint8Array): number {
  const Class = building.Class
  let shapenum = building.Stage.Fetch_Stage()

  if (building.BState === BSTATE_CONSTRUCTION) {
    /*
    **	If the building is deconstructing, then the display frame progresses
    **	from the end to the beginning. Reverse the shape number accordingly.
    */
    if (building.Mission === MISSION_DECONSTRUCTION) {
      const anim = Class.Anims[BSTATE_CONSTRUCTION]!
      shapenum = anim.Start + anim.Count - 1 - shapenum
    }
    return shapenum
  }

  const damaged = building.Health_Ratio() < 0x0080

  /*
  **	Buildings that contain a turret handle their shape determination
  **	differently than normal buildings. They need to take into consideration
  **	the direction the turret is facing.
  */
  if (Class.IsTurretEquipped) {
    const facing = TechnoClass.BodyShape[Facing_To_32(building.PrimaryFacing.Current())]!

    if (Class.Type === STRUCT_SAM) {
      /*
      **	SAM sites that are free to rotate fetch their animation frame
      **	from the building's turret facing. All other animation stages
      **	fetch their frame from the embedded animation sequencer.
      */
      if (building.Status === SAM_READY || building.Status === SAM_FIRING || building.Status === SAM_LOCKING) {
        shapenum = facing + 16
      }
    } else {
      shapenum = facing + (building.IsInRecoilState ? 32 : 0)
    }
    return damaged ? shapenum + 64 : shapenum
  }

  /*
  **	If it has only one point of strength left, it is shown in the
  **	worst state possible.
  */
  if (building.Strength <= 1) return Get_Build_Frame_Count(shapefile) - 1

  if (Class.Type === STRUCT_WEAP) return damaged ? 1 : 0

  /*
  **	The obelisk has a stage value than can be overridden by
  **	its current state.
  */
  if (Class.Type === STRUCT_OBELISK) {
    if (building.IsCharged) {
      shapenum = 3
    } else if (!building.IsCharging) {
      shapenum = 0
    }
  }

  /*
  **	Special render stage for silos. The stage is dependant on the current
  **	Tiberium collected as it relates to Tiberium capacity.
  */
  if (Class.Type === STRUCT_STORAGE) {
    const { Capacity, Tiberium } = building.House
    const level = Capacity ? Math.trunc((Tiberium * 5) / Capacity) : 0
    return shapenum + Bound(level, 0, 4) + (damaged ? 5 : 0)
  }

  if (!damaged) return shapenum

  /*
  **	Presume that the damage stage is the end frame.
  */
  if (Class.IsSimpleDamage) return Get_Build_Frame_Count(shapefile) - 2

  /*
  **	Special damage stage for pump.
  */
  const ends = [BSTATE_IDLE, BSTATE_ACTIVE, BSTATE_AUX1, BSTATE_AUX2].map((state) => Class.Anims[state]!.Start + Class.Anims[state]!.Count)
  return shapenum + Math.max(...ends)
}

BuildingClass.prototype.Draw_It = function (this: BuildingClass, x, y, window) {
  /*
  **	The shape file to use for rendering depends on whether the building
  **	is undergoing construction or not.
  */
  const shapefile = this.BState === BSTATE_CONSTRUCTION ? this.Class.Get_Buildup_Data() : this.Class.Get_Image_Data()

  /*
  **	Actually draw the building shape.
  */
  if (shapefile !== null) this.Techno_Draw_Object(shapefile, Shape_Number(this, shapefile), x, y, window)

  /*
  ** Patch for adding overlay onto weapon factory.  Only add the overlay if
  ** the building has more than 1 hp.  Also, if the building's in radio
  ** contact, he must be unloading a constructed vehicle, so draw that
  ** vehicle before drawing the overlay.
  */
  if (this.BState !== BSTATE_CONSTRUCTION) {
    /*
    **	A Tethered object is always rendered AFTER the building.
    */
    if (this.IsTethered && this.In_Radio_Contact() && !this.Contact_With_Whom()!.IsInLimbo) {
      this.Contact_With_Whom()!.Render(true)
    }

    /*
    **	Draw the weapon factory custom overlay graphic.
    */
    if (this.Class.Type === STRUCT_WEAP && this.Strength > 1) {
      const shapenum = this.Door.Door_Stage() + (this.Health_Ratio() < 0x0080 ? 10 : 0)
      this.Techno_Draw_Object(BuildingTypeClass.WarFactoryOverlay, shapenum, x, y, window)
    }

    /*
    **	Draw any repair feedback graphic required.
    */
    if (this.IsRepairing && this.IsWrenchVisible) {
      CC_Draw_Shape(ObjectTypeClass.SelectShapes, SELECT_WRENCH, x, y, window, SHAPE_CENTER | SHAPE_WIN_REL)
    }
  }

  TechnoClass.prototype.Draw_It.call(this, x, y, window)
}

/**
 * The laser of the obelisk. Fire_At draws it in the middle of a tick, straight onto the page that is seen, and the original then waits a sixtieth of a second.
 * It stays there until the map is drawn again. Both ends lie on the part of the map that is seen: Push_Onto_TacMap has moved them there.
 */
BuildingClass.prototype.Draw_Laser = function (this: BuildingClass, source, dest) {
  const from = [{ Value: 0 }, { Value: 0 }] as const
  const to = [{ Value: 0 }, { Value: 0 }] as const
  Map.Coord_To_Pixel(source, ...from)
  Map.Coord_To_Pixel(dest, ...to)
  const x = from[0].Value + Map.TacPixelX
  const x1 = to[0].Value + Map.TacPixelX
  const y = from[1].Value + Map.TacPixelY
  const y1 = to[1].Value + Map.TacPixelY
  Set_Logic_Page(SeenBuff)
  LogicPage.Draw_Line(x + 1, y, x1, y1, 0x7D)
  LogicPage.Draw_Line(x - 1, y, x1, y1, 0x7D)
  LogicPage.Draw_Line(x, y, x1, y1, 0x7F)
}

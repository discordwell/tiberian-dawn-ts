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

// Translated to TypeScript and changed: what UNIT.CPP draws.

import {
  Coord_Add, DIR_NE, DIR_NW, Dir_Facing, FACING_E, FACING_NE, FACING_SE, Facing_To_32, Frame, HOUSE_NONE, HouseClass, Map, Recoil_Adjust, StoppingCoordAbs,
  TarComClass, TechnoClass, Turret_Adjust, UNIT_ARTY, UNIT_BUGGY, UNIT_GUNBOAT, UNIT_HARVESTER, UNIT_HOVER, UNIT_JEEP, UNIT_MCV, UNIT_MLRS, UNIT_MSAM,
  UNIT_RAPT, UNIT_TREX, UnitClass, UnitTypeClass, VISUAL_HIDDEN, WINDOW_TACTICAL,
  type ObjectClass,
} from '../../engine/all.ts'
import { CC_Draw_Shape, Retrieve, SHAPE_CENTER, SHAPE_FADING, SHAPE_GHOST, SHAPE_WIN_REL, UnitShadow } from './shared.ts'

/** The frames of a harvester at work, by the stage of its animation. */
const _hstage = [0, 1, 2, 3, 2, 1]

/** Whether the gunboat is drawn as sailing to the right. */
const Sails_East = (unit: UnitClass): boolean => {
  const facing = Dir_Facing(unit.PrimaryFacing.Current())
  return facing === FACING_NE || facing === FACING_E || facing === FACING_SE
}

/** The frame of the unit's body. That of the gunboat has the turret on it. */
function Body_Shape(unit: UnitClass): number {
  const Class = unit.Class
  const body = unit.PrimaryFacing.Current()
  const stage = unit.Stage.Fetch_Stage()

  /*
  **	Some units have only four facings, but are equipped with a turret
  **	that has 32 facings.
  */
  if (Class.IsChunkyShape) {
    /*
    **	Special hovercraft shape is ALWAYS N/S.
    */
    if (Class.Type !== UNIT_GUNBOAT) return 0

    let shapenum = TechnoClass.BodyShape[Facing_To_32(unit.SecondaryFacing.Current())]!
    if (Sails_East(unit)) shapenum += 96
    if (unit.Health_Ratio() < 0x0080) shapenum += 32
    if (unit.Health_Ratio() < 0x0040) shapenum += 32
    return shapenum
  }

  /*
  **	For eight facing units, adjust the facing number accordingly.
  */
  const facing = Class.IsPieceOfEight ? Dir_Facing(body) : Facing_To_32(body)

  /*
  **	Fetch the harvesting animation stage as appropriate.
  */
  if (unit.IsHarvesting && !unit.PrimaryFacing.Is_Rotating() && !unit.NavCom && !unit.IsDriving) {
    return 32 + ((TechnoClass.BodyShape[facing]! + 2) >> 2) * 4 + _hstage[stage % _hstage.length]!
  }

  if (Class.IsPieceOfEight) {
    let shapenum = facing ? TechnoClass.BodyShape[24 + facing]! : 0
    if (unit.IsDriving) shapenum = stage + 16 + shapenum * 8
    if (unit.IsFiring) shapenum = stage + 80 + shapenum * (Class.Type === UNIT_TREX || Class.Type === UNIT_RAPT ? 8 : 12)
    return shapenum
  }

  /*
  **	Door opening and closing animation must be handled carefully. There are only
  **	certain directions where this door animation will work.
  */
  if (!unit.Door.Is_Door_Closed()) {
    if (body === DIR_NE) return 32 + unit.Door.Door_Stage()
    if (body === DIR_NW) return 35 + unit.Door.Door_Stage()
  }
  return Class.IsAnimating ? stage : TechnoClass.BodyShape[facing]!
}

UnitClass.prototype.Draw_It = function (this: UnitClass, x, y, window) {
  const Class = this.Class

  /*
  **	Verify the legality of the unit class.
  */
  const shapefile = Class.Get_Image_Data()
  if (!shapefile) return

  /*
  **	If drawing of this unit is not explicitly prohibited, then proceed
  **	with the render process.
  */
  if (this.Visual_Character() !== VISUAL_HIDDEN) {
    const body = this.PrimaryFacing.Current()

    /*
    **	Special wake drawing occurs here.
    */
    if (Class.Type === UNIT_GUNBOAT) {
      const [shapestart, xx] = Sails_East(this) ? [0, x - 1] : [6, x + 3]
      CC_Draw_Shape(UnitTypeClass.WakeShapes, shapestart + (this.Stage.Fetch_Stage() % 6), xx, y + 3, window, SHAPE_CENTER | SHAPE_WIN_REL)
    }

    /*
    **	The artillery unit should have its entire body recoil when it fires.
    */
    if (Class.Type === UNIT_ARTY && this.IsInRecoilState) {
      const [xx, yy] = [{ Value: x }, { Value: y }]
      Recoil_Adjust(body, xx, yy)
      x = xx.Value
      y = yy.Value
    }

    /*
    **	Actually perform the draw. Overlay an optional shimmer effect as necessary.
    */
    this.Techno_Draw_Object(shapefile, Body_Shape(this), x, y, window)

    /*
    **	If there is a rotating radar dish, draw it now.
    */
    if (Class.IsRadarEquipped) {
      this.Techno_Draw_Object(shapefile, 32 + (Frame % 32), x, y - 5, window)
    }

    /*
    **	If there is a turret, then it must be rendered as well. This may include
    **	firing animation if required.
    */
    if (!Class.IsChunkyShape && Class.IsTurretEquipped) {
      const turret = this.SecondaryFacing.Current()
      const [x1, y1] = [{ Value: x }, { Value: y }]

      /*
      **	Determine which turret shape to use. This depends on if there
      **	is any firing animation in progress.
      */
      let shapenum = TechnoClass.BodyShape[Facing_To_32(turret)]! + 32

      /*
      **	The shape to use for the rocket launcher is dependant on the
      **	ammo remaining.
      */
      if (Class.Type === UNIT_MSAM) {
        if (this.Ammo === 0) shapenum += 64
        if (this.Ammo === 1) shapenum += 32
      }

      /*
      **	A recoiling turret moves "backward" one pixel.
      */
      if (this.IsInRecoilState) {
        Recoil_Adjust(turret, x1, y1)
      }

      /*
      ** The Mobile SAM and the Missile Launchers need their turrets moved based
      ** on the facing of the vehicle.
      */
      if (Class.Type === UNIT_MSAM || Class.Type === UNIT_MLRS) {
        Turret_Adjust(body, x1, y1)
      }
      if (Class.Type === UNIT_JEEP || Class.Type === UNIT_BUGGY) {
        y1.Value -= 4
      }

      /*
      **	Actually perform the draw. Overlay an optional shimmer effect as necessary.
      */
      this.Techno_Draw_Object(shapefile, shapenum, x1.Value, y1.Value, window)
    }

    /*
    **	If this unit has "piggy back" unit(s), then render it at the same time.
    */
    if (Class.Type === UNIT_HOVER) {
      let counter = 0
      for (let u: ObjectClass | null = this.Cargo.Attached_Object(); u !== null; u = u.Next) {
        const [x1, y1] = [{ Value: 0 }, { Value: 0 }]
        if (Map.Coord_To_Pixel(Coord_Add(Coord_Add(this.Coord, 0xFF80FF80 | 0), StoppingCoordAbs[counter++]!), x1, y1)) {
          u.Draw_It(x1.Value, y1.Value, WINDOW_TACTICAL)
        }
      }
    }
  }

  /*
  **	If this unit is carrying the flag, then draw that on top of everything else.
  */
  if (this.Flagged !== HOUSE_NONE) {
    const remap = HouseClass.As_Pointer(this.Flagged)!.Remap_Table(false, false)
    CC_Draw_Shape(Retrieve('FLAGFLY.SHP'), Frame % 14, x, y, window, SHAPE_CENTER | SHAPE_FADING | SHAPE_GHOST, remap, UnitShadow)
  }

  TarComClass.prototype.Draw_It.call(this, x, y, window)
}

/**
 * The colors to draw the unit in. The MCV and the harvester take those of the buildings, since these units become part of the building
 * animation.
 */
UnitClass.prototype.Remap_Table = function (this: UnitClass) {
  if (this.Class.Type === UNIT_MCV || this.Class.Type === UNIT_HARVESTER) {
    return this.House.Remap_Table(this.Flasher.IsBlushing, false)
  }
  return TarComClass.prototype.Remap_Table.call(this)
}

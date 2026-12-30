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

// Translated to TypeScript and changed: what TD/bullet.cpp draws.

import { BULLET_GRENADE, BULLET_NAPALM, BulletClass, Facing_To_32, Frame, Lepton_To_Pixel, TechnoClass } from '../../engine/all.ts'
import { CC_Draw_Shape, FadingShade, SHAPE_CENTER, SHAPE_FADING, SHAPE_GHOST, SHAPE_NORMAL, SHAPE_PREDATOR, SHAPE_WIN_REL, UnitShadow } from './shared.ts'

BulletClass.prototype.Draw_It = function (this: BulletClass, x, y, window) {
  /*
  **	Certain projectiles aren't visible. This includes small bullets (which are actually
  **	invisible) and flame thrower flames (which are rendered as an animation instead of a projectile).
  */
  if (this.Class.IsInvisible) return

  /*
  **	If there is no shape loaded for this object, then
  **	it obviously can't be rendered -- just bail.
  */
  const shapeptr = this.Class.Get_Image_Data()
  if (shapeptr === null) return

  /*
  **	Get the basic shape number for this projectile.
  */
  let shapenum = 0
  if (!this.Class.IsFaceless) {
    shapenum = TechnoClass.BodyShape[Facing_To_32(this.PrimaryFacing.Current())]!
  }

  /*
  **	For tumbling projectiles, fetch offset stage.
  */
  if (this.Class.Type === BULLET_NAPALM) {
    shapenum += Frame % 6
  }

  if (this.Class.Type === BULLET_GRENADE) {
    shapenum += Frame % 8
  }

  /*
  **	For flying projectiles, draw the shadow and adjust the actual projectile body
  **	render position.
  */
  if (this.Altitude) {
    CC_Draw_Shape(shapeptr, shapenum, x, y, window, SHAPE_PREDATOR | SHAPE_CENTER | SHAPE_WIN_REL | SHAPE_FADING, null, FadingShade)
    y -= Lepton_To_Pixel(this.Altitude)
  }

  /*
  **	Draw the main body of the projectile.
  */
  const flags = this.Class.IsTranslucent ? SHAPE_GHOST : SHAPE_NORMAL
  CC_Draw_Shape(shapeptr, shapenum, x, y, window, flags | SHAPE_CENTER | SHAPE_WIN_REL, null, UnitShadow)
}

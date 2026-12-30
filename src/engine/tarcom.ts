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

// Translated to TypeScript and changed: TARCOM.CPP and its header.

import {
  Dir_Facing, FIRE_CLOAKED, FIRE_FACING, FIRE_OK, Facing_Dir, RTTI_UNIT, SPEED_TRACK, Sound_Effect_Voctype_Coordinate_Int, Target_Legal, TurretClass,
  UNIT_BIKE, UNIT_FTANK, WEAPON_NONE, Weapons,
} from './all.ts'

/** A vehicle that aims and fires at its target. */
export class TarComClass extends TurretClass {
  Construct_TarCom_Void(): void {
    this.Construct_Turret_Void()
  }

  Construct_TarCom(classid: number, house: number): void {
    this.Construct_Turret(classid, house)
  }

  Destruct_TarCom(): void {
    this.Destruct_Turret()
  }

  override AI(): void {
    super.AI()

    if (this.Class.Primary !== WEAPON_NONE) {
      /*
      **	Determine which weapon can fire. First check for the primary weapon. If that weapon
      **	cannot fire, then check any secondary weapon. If neither weapon can fire, then the
      **	failure code returned is that from the primary weapon.
      */
      let weapon = Weapons[this.Class.Primary]!
      let primary = 0
      let ok = this.Can_Fire(this.TarCom, 0)
      if (ok !== FIRE_OK) {
        if (this.Can_Fire(this.TarCom, 1) === FIRE_OK) {
          ok = FIRE_OK
          primary = 1
          weapon = Weapons[this.Class.Secondary]!
        }
      }

      switch (ok) {
        case FIRE_OK:
          if (this.What_Am_I() !== RTTI_UNIT) {
            this.IsFiring = false
          } else {
            if (!this.Class.IsFireAnim) {
              this.IsFiring = false
            }
          }

          if (super.Fire_At(this.TarCom, primary)) {
            Sound_Effect_Voctype_Coordinate_Int(weapon.Sound, this.Coord)
          }
          break

        case FIRE_FACING:
          if (this.Class.IsLockTurret) {
            if (!Target_Legal(this.NavCom) && !this.IsDriving) {
              this.PrimaryFacing.Set_Desired(this.Direction_Target(this.TarCom))
              this.SecondaryFacing.Set_Desired(this.PrimaryFacing.Desired())
            }
          } else {
            if (this.Class.Type === UNIT_FTANK) {
              this.SecondaryFacing.Set_Desired(Facing_Dir(Dir_Facing(this.Direction_Target(this.TarCom))))
            } else {
              this.SecondaryFacing.Set_Desired(this.Direction_Target(this.TarCom))
            }
          }
          break

        case FIRE_CLOAKED:
          this.IsFiring = false
          this.Do_Uncloak()
          break
      }
    }

    if (Target_Legal(this.TarCom) && !this.IsRotating) {
      const dir = this.Direction_Target(this.TarCom)

      if (this.Class.IsTurretEquipped) {
        this.SecondaryFacing.Set_Desired(dir)
      } else {
        /*
        **	Non turret equipped vehicles will rotate their body to face the target only
        **	if the vehicle isn't currently moving or facing the correct direction. This
        **	applies only to tracked vehicles. Wheeled vehicles never rotate to face the
        **	target, since they aren't maneuverable enough.
        */
        if (
          (this.Class.Speed === SPEED_TRACK || this.Class.Type === UNIT_BIKE) && !Target_Legal(this.NavCom) && !this.IsDriving &&
          this.PrimaryFacing.Difference(dir)
        ) {
          if (this.Class.Type === UNIT_FTANK) {
            this.PrimaryFacing.Set_Desired(Facing_Dir(Dir_Facing(dir)))
          } else {
            this.PrimaryFacing.Set_Desired(dir)
          }
        }
      }
    }
  }
}

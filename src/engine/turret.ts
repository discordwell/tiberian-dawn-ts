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

// Translated to TypeScript and changed: TURRET.CPP and its header.

import {
  BULLET_FLAME, BulletTypeClass, Coord_Move, DIR_E, DIR_N, DIR_W, Dir_Facing, DriveClass, FIRE_FACING, FIRE_MOVING, FIRE_OK, FIRE_ROTATING, FacingClass,
  Fixed_To_Cardinal, MARK_CHANGE, Pixel_To_Lepton, TCountDownTimerClass, TICKS_PER_SECOND, Target_Legal, UNIT_APC, UNIT_ARTY, UNIT_BUGGY, UNIT_FTANK,
  UNIT_GUNBOAT, UNIT_HTANK, UNIT_JEEP, UNIT_LTANK, UNIT_MSAM, UNIT_MTANK, Weapons, type BulletClass,
} from './all.ts'

/** A vehicle whose turret, if it has one, turns apart from the body. */
export class TurretClass extends DriveClass {
  /** How long the rocket launcher takes to reload. */
  Reload = new TCountDownTimerClass()
  /** Where the turret points. */
  SecondaryFacing = new FacingClass()

  Construct_Turret(classid: number, house: number): void {
    this.Construct_Drive(classid, house)
    this.Reload.Set(0)
  }

  Construct_Turret_Void(): void {
    this.Construct_Drive_Void()
    this.Reload.Set(0)
  }

  Destruct_Turret(): void {
    this.Destruct_Drive()
  }

  /** The turret starts out facing as the body does. */
  override Unlimbo(coord: number, dir: number = DIR_N): boolean {
    if (super.Unlimbo(coord, dir)) {
      this.SecondaryFacing.Set(dir)
      return true
    }
    return false
  }

  /** Fires if that is legal. Returns the projectile. */
  override Fire_At(target: number, which: number = 0): BulletClass | null {
    let bullet: BulletClass | null = null

    if (this.Can_Fire(target, which) === FIRE_OK) {
      bullet = super.Fire_At(target, which)

      if (bullet) {
        /*
        **	Possible reload timer set.
        */
        if (this.Class.Type === UNIT_MSAM && this.Reload.Time() === 0) {
          this.Reload.Set(TICKS_PER_SECOND * 30)
        }
      }
    }

    return bullet
  }

  /** The direction that a projectile would travel if it was fired now. */
  override Fire_Direction(): number {
    if (!this.IsActive) return super.Fire_Direction()

    if (this.Class.IsTurretEquipped) {
      if (this.Class.Type === UNIT_MSAM) {
        const diff1 = Math.abs(this.SecondaryFacing.Difference(DIR_E))
        const diff2 = Math.abs(this.SecondaryFacing.Difference(DIR_W))
        const diff = Math.min(diff1, diff2)
        const adj = Fixed_To_Cardinal(Math.abs(this.SecondaryFacing.Difference(DIR_N)), 64 - diff)
        if (this.SecondaryFacing.Difference(DIR_N) < 0) {
          return (this.SecondaryFacing.Current() - adj) & 0xFF
        } else {
          return (this.SecondaryFacing.Current() + adj) & 0xFF
        }
      }
      return this.SecondaryFacing.Current()
    }

    return this.PrimaryFacing.Current()
  }

  /** Whether the turret can fire upon the target, and if not, why (FIRE_...). */
  override Can_Fire(target: number, which: number = 0): number {
    const fire = super.Can_Fire(target, which)

    if (fire === FIRE_OK && this.IsActive) {
      const weapon = Weapons[which === 0 ? this.Class.Primary : this.Class.Secondary]!

      /*
      **	If this unit cannot fire while moving, then bail.
      */
      if ((!this.Class.IsTurretEquipped || this.Class.IsLockTurret) && Target_Legal(this.NavCom)) {
        return FIRE_MOVING
      }

      /*
      **	If the turret is rotating and the projectile isn't a homing type, then
      **	firing must be delayed until the rotation stops.
      */
      if (!this.IsFiring && this.IsRotating && !BulletTypeClass.As_Reference(weapon.Fires).IsHoming) {
        return FIRE_ROTATING
      }

      const dir = this.Direction_Target(target) // The facing to impart upon the projectile.

      /*
      **	Determine if the turret facing isn't too far off of facing the target.
      */
      let diff = Math.abs((this.Class.IsTurretEquipped ? this.SecondaryFacing : this.PrimaryFacing).Difference(dir))

      /*
      **	Special flame tank logic.
      */
      if (weapon.Fires === BULLET_FLAME) {
        if (Dir_Facing(dir) === Dir_Facing(this.PrimaryFacing.Current())) {
          diff = 0
        }
      }

      if (BulletTypeClass.As_Reference(weapon.Fires).IsHoming) {
        diff >>= 2
      }
      if (diff < 8) {
        return super.Can_Fire(target, which)
      }
      return FIRE_FACING
    }
    return fire
  }

  /** Whether the vehicle can start: some have to turn the turret to the front first. Nothing calls it. */
  override Ok_To_Move(dir: number): boolean {
    if (this.Class.IsLockTurret) {
      if (this.IsRotating) {
        return false
      } else {
        if (this.SecondaryFacing.Difference(dir)) {
          this.SecondaryFacing.Set_Desired(dir)
          return false
        }
      }
    }
    return true
  }

  /** Turns the turret or the radar dish. */
  override AI(): void {
    super.AI()

    /*
    **	A unit with a constant rotating radar dish is handled here.
    */
    if (this.Class.IsRadarEquipped) {
      this.SecondaryFacing.Set(this.SecondaryFacing.Current() + 8)
      this.Mark(MARK_CHANGE)
    } else {
      this.IsRotating = false
      if (this.Class.IsTurretEquipped) {
        if (this.IsTurretLockedDown) {
          this.SecondaryFacing.Set_Desired(this.PrimaryFacing.Current())
        }

        if (this.SecondaryFacing.Is_Rotating()) {
          if (this.SecondaryFacing.Rotation_Adjust(this.Class.ROT + 1)) {
            this.Mark(MARK_CHANGE)
          }

          /*
          **	If no further rotation is necessary, flag that the rotation
          **	has stopped.
          */
          this.IsRotating = this.SecondaryFacing.Is_Rotating()
        } else {
          if (!this.IsTurretLockedDown && !Target_Legal(this.TarCom)) {
            if (!Target_Legal(this.NavCom)) {
              this.SecondaryFacing.Set_Desired(this.PrimaryFacing.Current())
            } else {
              this.SecondaryFacing.Set_Desired(this.Direction_Target(this.NavCom))
            }
          }
        }
      }
    }
  }

  /** Where a projectile would appear if it was fired now: with a turret usually at the end of the barrel. */
  override Fire_Coord(which: number): number {
    if (!this.IsActive) return super.Fire_Coord(which)

    let coord = this.Center_Coord()
    let dist = 0
    let lateral = 0
    let dir = this.PrimaryFacing.Current()

    if (this.Class.IsTurretEquipped) {
      dir = this.SecondaryFacing.Current()
    }

    switch (this.Class.Type) {
      case UNIT_GUNBOAT:
        coord = Coord_Move(coord, this.PrimaryFacing.Current(), Pixel_To_Lepton(this.Class.TurretOffset))
        dist = 0x0060
        break

      case UNIT_ARTY:
        coord = Coord_Move(coord, DIR_N, 0x0040)
        dist = 0x0060
        break

      case UNIT_FTANK:
        dist = 0x30
        if (this.IsSecondShot) {
          coord = Coord_Move(coord, dir + DIR_E, 0x20)
        } else {
          coord = Coord_Move(coord, dir + DIR_W, 0x20)
        }
        break

      case UNIT_HTANK:
        coord = Coord_Move(coord, DIR_N, 0x0040)
        if (which === 0) {
          dist = 0x00C0
          lateral = 0x0028
        } else {
          dist = 0x0008
          lateral = 0x0040
        }
        if (this.IsSecondShot) {
          coord = Coord_Move(coord, dir + DIR_E, lateral)
        } else {
          coord = Coord_Move(coord, dir + DIR_W, lateral)
        }
        break

      case UNIT_LTANK:
        coord = Coord_Move(coord, DIR_N, 0x0020)
        dist = 0x00C0
        break

      case UNIT_MTANK:
        coord = Coord_Move(coord, DIR_N, 0x0030)
        dist = 0x00C0
        break

      case UNIT_APC:
      case UNIT_JEEP:
      case UNIT_BUGGY:
        coord = Coord_Move(coord, DIR_N, 0x0030)
        dist = 0x0030
        break
    }

    if (dist) {
      coord = Coord_Move(coord, dir, dist)
    }

    return coord
  }
}

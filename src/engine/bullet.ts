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

// Translated to TypeScript and changed: BULLET.CPP and its header.

import {
  ANIM_NONE, ANIM_SMOKE_PUFF, AnimClass, As_Aircraft, As_Coord, As_Object, BULLET_BULLET, BULLET_FLAME, BULLET_GRENADE, BULLET_NUKE_DOWN, BULLET_NUKE_UP, BULLET_TOW, Build_Target, BulletTypeClass,
  Bullets, Cell_Coord, Coord_Cell, Coord_Move, Coord_Scatter, Coord_Spillage_List, Coord_Sub, DIR_N, Direction, Distance, Explosion_Damage, FacingClass, FlyClass, Frame, FuseClass, G, IMPACT_EDGE,
  Is_Target_Aircraft, Is_Target_Cell, Is_Target_Infantry, KIND_BULLET, LAYER_GROUND, LAYER_TOP, MAP_CELL_TOTAL, MARK_CHANGE, MPH_IMMOBILE, MPH_LIGHT_SPEED, Map, OVERLAY_NONE, ObjectClass,
  OverlayTypeClass, Pixel_To_Lepton, REFRESH_EOL, RTTI_BULLET, Random_Pick, TARGET_NONE, Target_Legal, Untranslated, WARHEAD_AP, XY_Coord, type ObjectTypeClass, type Ref, type TechnoClass,
} from './all.ts'

const GRAVITY = 3

const _list: number[] = new Array(10).fill(0)

/** A projectile, from the shot to the explosion. */
export class BulletClass extends ObjectClass {
  Fly = new FlyClass()
  Fuse = new FuseClass()
  Class: BulletTypeClass = null!
  /** Who fired it. */
  Payback: TechnoClass | null = null
  /** The direction it flies in. */
  PrimaryFacing = new FacingClass()
  /** Something outside makes it miss, such as a shot by a moving tank. */
  IsInaccurate: boolean = false
  /** Leaves smoke in every other tick. */
  IsToAnimate: boolean = false
  /**
   * Leptons above the ground. It starts low, rises and then drops to explode upon impact. It moves the picture up, and the projectile
   * explodes when it is back at 0.
   */
  Altitude: number = 0
  /** What Altitude rises by in a tick. Each tick takes a bit away, so that the projectile slows and then drops. */
  Riser: number = 0 // 8 bits, with a sign
  /** What it is fired at. */
  TarCom: number = 0 // TARGET
  /** Nothing reads it. */
  IsLocked: boolean = false

  /** C++ new: null when the heap is full. The C++ then does not evaluate the arguments: where one draws a random number, the caller asks Bullets.Avail() first. */
  static New(id: number): BulletClass | null {
    const object = Bullets.Allocate()
    if (object === null) return null
    object.IsActive = true
    object.Construct_Bullet(id)
    return object
  }

  Construct_Bullet(id: number): void {
    this.Construct_Object()
    this.Class = BulletTypeClass.As_Reference(id)
    this.Altitude = 0
    this.IsInaccurate = false
    this.IsLocked = true
    this.IsToAnimate = false
    this.Payback = null
    this.Riser = 0
    this.Strength = this.Class.MaxStrength
    this.TarCom = TARGET_NONE
  }

  Destruct_Bullet(): void {
    if (G.GameActive) this.Limbo()
    this.Destruct_Object()
  }

  /** C++ delete. */
  override Delete(): void {
    this.Destruct_Bullet()
    this.IsActive = false
    Bullets.Free(this)
  }

  override What_Am_I(): number {
    return RTTI_BULLET
  }

  static override Init(): void {
    Bullets.Free_All()
  }

  Assign_Target(target: number): void {
    this.TarCom = target
  }

  override In_Which_Layer(): number {
    return LAYER_TOP
  }

  override Class_Of(): ObjectTypeClass {
    return this.Class
  }

  /** The cells that it is over, and for one in the air also those below its shadow. As in C++, the next call can overwrite the list. */
  Occupy_List_Void(): readonly number[] | null {
    switch (this.Class.Type) {
      case BULLET_FLAME:
        return Coord_Spillage_List(this.Coord, 25)

      case BULLET_NUKE_UP:
      case BULLET_NUKE_DOWN:
        return Coord_Spillage_List(this.Coord, 48)

      default:
        if (this.Altitude) {
          let ptr = Coord_Spillage_List(this.Coord, 5)
          let index = 0
          const cell1 = Coord_Cell(this.Coord)

          while (ptr[index] !== REFRESH_EOL) {
            _list[index] = ptr[index]!
            index++
          }

          let coord = XY_Coord(0, this.Altitude)
          coord = Coord_Sub(this.Coord, coord)
          const cell2 = Coord_Cell(coord)
          ptr = Coord_Spillage_List(coord, 5)
          for (let i = 0; ptr[i] !== REFRESH_EOL; i++) {
            _list[index++] = ((ptr[i]! + (cell2 - cell1)) << 16) >> 16
          }
          _list[index] = REFRESH_EOL
          return _list
        }
    }
    return Coord_Spillage_List(this.Coord, 10)
  }

  // Never: it overrides nothing, so nobody calls it
  override Overlap_List(): readonly number[] | null {
    return this.Occupy_List_Void()
  }

  override Mark(mark: number = MARK_CHANGE): boolean {
    if (super.Mark(mark)) {
      if (!this.Class.IsInvisible) {
        Map.Refresh_Cells(Coord_Cell(this.Coord), this.Occupy_List_Void())
      }
      return true
    }
    return false
  }

  override AI(): void {
    super.AI()

    /*
    **	Balistic objects are handled here.
    */
    let forced = false // Forced explosion.
    if (this.Class.IsArcing) {
      this.Altitude += this.Riser

      if (this.Altitude <= 0) {
        forced = true
      }
      if (this.Riser > -100) {
        this.Riser -= GRAVITY
      }
    }
    if (this.Class.IsDropping) {
      this.Altitude += this.Riser

      if (this.Altitude <= 0) {
        forced = true
      }
      if (this.Riser > -100) {
        this.Riser -= 1
      }
    }

    /*
    **	Homing projectiles constantly change facing to face toward the target but
    **	they only do so every other game frame (improves game speed and makes
    **	missiles not so deadly).
    */
    if (Frame & 0x01 && this.Class.IsHoming && Target_Legal(this.TarCom)) {
      this.PrimaryFacing.Set_Desired(Direction(this.Coord, As_Coord(this.TarCom)))
    }

    /*
    **	Move the projectile forward according to its speed
    **	and direction.
    */
    const coord: Ref<number> = { Value: this.Coord }
    if (this.Class.IsFlameEquipped) {
      if (this.IsToAnimate) {
        AnimClass.New(ANIM_SMOKE_PUFF, coord.Value, 1)
      }
      this.IsToAnimate = !this.IsToAnimate
    }

    /*
    **	Handle any body rotation at this time. This process must
    **	occur every game fame in order to achieve smooth rotation.
    */
    if (this.PrimaryFacing.Is_Rotating()) {
      this.PrimaryFacing.Rotation_Adjust(this.Class.ROT)
    }

    switch (this.Fly.Physics(coord, this.PrimaryFacing.Current())) {
      /*
      **	When a projectile reaches the edge of the world, it
      **	vanishes from existence -- presumed to explode off
      **	map.
      */
      case IMPACT_EDGE:
        this.Mark()
        this.Delete()
        break

      /*
      **	The projectile has moved. Check its fuse. If detonation
      **	is signaled, then do so. Otherwise, just move.
      */
      default:
        this.Mark()
        // A bullet as fast as light that misses can be up to a cell beside the map. The C++ then reads what lies behind the cells.
        if (!this.Class.IsHigh && Coord_Cell(coord.Value) < MAP_CELL_TOTAL) {
          const cellptr = Map.Cell(Coord_Cell(coord.Value))
          if (cellptr.Overlay !== OVERLAY_NONE && OverlayTypeClass.As_Reference(cellptr.Overlay).IsHigh) {
            forced = true
            this.Coord = coord.Value = Cell_Coord(Coord_Cell(coord.Value))
          }
        }

        /*
        **	Bullets are generaly more effective when they are fired at aircraft.
        */
        if (this.Class.IsAntiAircraft && As_Aircraft(this.TarCom) !== null && this.Distance_Target(this.TarCom) < 0x0080) {
          forced = true

          if (this.Class.Type === BULLET_TOW) {
            this.Strength += Math.trunc(this.Strength / 3)
          } else {
            this.Strength += Math.trunc(this.Strength / 2)
          }
        }

        if (!forced && (this.Class.IsDropping || !this.Fuse.Fuse_Checkup(coord.Value))) {
          this.Coord = coord.Value
          this.Mark()

          /*
          **	Certain projectiles loose strength when they travel.
          */
          if (this.Class.Type === BULLET_BULLET) {
            if (this.Strength > 5) this.Strength--
          }
        } else {
          /*
          **	When the target is reached, explode and do the damage
          **	required of it. For homing objects, don't force the explosion to
          **	match the target position. Non-homing projectiles adjust position so
          **	that they hit the target. This compensates for the error in line of
          **	flight logic.
          */
          this.Mark()
          if (!forced && !this.Class.IsArcing && !this.Class.IsHoming && this.Fuse.Fuse_Target()) {
            this.Coord = this.Fuse.Fuse_Target()
          }

          /*
          **	Non-aircraft targets apply damage to the ground.
          */
          if (!Is_Target_Aircraft(this.TarCom) || As_Aircraft(this.TarCom)!.In_Which_Layer() === LAYER_GROUND) {
            Explosion_Damage(this.Coord, this.Strength, this.Payback, this.Class.Warhead)
          } else {
            /*
            **	Special damage apply for SAM missiles. This is the only way that missile
            **	damage affects the aircraft target.
            */
            if (this.Distance_Target(this.TarCom) < 0x0080) {
              const object = As_Aircraft(this.TarCom)

              const str = this.Strength
              if (object !== null) object.Take_Damage({ Value: str }, 0, this.Class.Warhead, this.Payback)
            }
          }

          /*
          **	For projectiles that are invisible while travelling toward the target,
          **	allow scatter effect for the impact animation.
          */
          if (this.Class.IsInvisible) {
            this.Coord = Coord_Scatter(this.Coord, 0x0020)
          }
          if (this.Class.Explosion !== ANIM_NONE) {
            AnimClass.New(this.Class.Explosion, this.Coord)
          }
          this.Delete()
          return
        }
        break
    }
  }

  override Draw_It(x: number, y: number, window: number): void {
    throw new Untranslated('BulletClass::Draw_It') // drawing
  }

  override Detach(target: number, all: boolean): void {
    const obj = As_Object(target)

    if (obj === this.Payback) {
      this.Payback = null
    }

    if (all && target === this.TarCom) {
      this.TarCom = TARGET_NONE
    }
  }

  /** Fires the projectile. Its target, its strength and who fired it are set before. */
  override Unlimbo(coord: number, dir: number = DIR_N): boolean {
    /*
    **	Try to unlimbo the bullet as far as the base class is concerned. Use the already
    **	set direction and strength if the "punt" values were passed in. This allows a bullet
    **	to be setup prior to being launched.
    */
    if (super.Unlimbo(coord)) {
      let tcoord = As_Coord(this.TarCom)

      /*
      **	Homing projectiles (missiles) do NOT override facing. They just fire in the
      **	direction specified and let the chips fall where they may.
      */
      if (!this.Class.IsHoming && !this.Class.IsDropping) {
        dir = this.Direction_Coordinate(tcoord)
      }

      /*
      **	Possibly adjust the target if this projectile is inaccurate. This occurs whenever
      **	certain weapons are trained upon targets they were never designed to attack. Example: when
      **	turrets or anti-tank missiles are fired at infantry. Indirect
      **	fire is inherently inaccurate.
      */
      if (this.IsInaccurate || this.Class.IsInaccurate ||
        ((Is_Target_Cell(this.TarCom) || Is_Target_Infantry(this.TarCom)) && (this.Class.Warhead === WARHEAD_AP || this.Class.IsFueled))) {
        /*
        **	Inaccuracy for low velocity or homing projectiles manifests itself as a standard
        **	Cicular Error of Probability (CEP) algorithm. High speed projectiles usually
        **	just overshoot the target by extending the straight line flight.
        */
        if (this.Class.IsHoming || this.Class.IsArcing) {
          let scatterdist = Math.trunc(Distance(coord, tcoord) / 3)
          scatterdist = Math.min(scatterdist, 0x0200)

          if (this.Class.Type === BULLET_GRENADE) {
            scatterdist = Math.trunc(Distance(coord, tcoord) / 4)
            scatterdist = Math.min(scatterdist, 0x0080)
          }

          dir = (dir + (Random_Pick(0, 10) - 5)) & 0x00FF
          tcoord = Coord_Scatter(tcoord, Random_Pick(0, scatterdist))
        } else {
          tcoord = Coord_Move(tcoord, dir, Random_Pick(0, 0x0100))
        }

        /*
        **	Limit scatter to the weapon range of the firer.
        */
        if (this.Payback !== null) {
          if (!this.Payback.In_Range_Coordinate_Int(tcoord, 0) && !this.Payback.In_Range_Coordinate_Int(tcoord, 1)) {
            tcoord = Coord_Move(tcoord, Direction(tcoord, this.Coord), this.Distance_Coordinate(tcoord) - Math.max(this.Payback.Weapon_Range(0), this.Payback.Weapon_Range(1)))
          }
        }
      }

      /*
      **	For very fast and invisible projectiles, just make the projectile exist at the target
      **	location and dispense with the actual flight.
      */
      if (this.Class.MaxSpeed === MPH_LIGHT_SPEED && this.Class.IsInvisible) {
        this.Coord = tcoord
      }

      /*
      **	Set the range equal to either the class defined range or the calculated
      **	number of game frames it would take for the projectile to reach the target.
      */
      let range = 0xFF
      if (!this.Class.Range) {
        if (!this.Class.IsDropping) {
          range = Math.trunc(Distance(tcoord, this.Coord) / this.Class.MaxSpeed) + 4
        }
      } else {
        range = this.Class.Range
      }

      /*
      **	Projectile speed is usually the default value for that projectile, but
      **	certian projectiles alter speed according to the distance to the
      **	target.
      */
      let speed = this.Class.MaxSpeed
      if (speed === MPH_LIGHT_SPEED) speed = MPH_IMMOBILE
      if (this.Class.IsArcing) {
        speed = this.Class.MaxSpeed + (this.Distance_Coordinate(tcoord) >> 5)

        /*
        **	Set minimum speed (i.e., distance) for arcing projectiles.
        */
        speed = Math.max(speed, 25)
      }
      if (!this.Class.IsDropping) {
        this.Fly.Fly_Speed(255, speed & 0xFF) // an MPHType has one byte
      }

      /*
      **	Arm the fuse.
      */
      this.Fuse.Arm_Fuse(this.Coord, tcoord, range, As_Aircraft(this.TarCom) !== null ? 0 : this.Class.Arming)

      /*
      **	Projectiles that make a ballistic flight to impact point must determine a
      **	vertical component for the projectile launch. This is crudely simulated
      **	by biasing ground speed according to target distance and then giving
      **	enough vertical velocity to keep the projectile airborne for the
      **	desired amount of time. The mathematically correct solution would be to
      **	calculate launch angle (given fixed projectile velocity) and then derive
      **	the vertical and horizontal components. This solution would require a
      **	of square root and an arcsine lookup table. OUCH!
      */
      this.Altitude = 0
      this.Riser = 0
      if (this.Class.IsArcing) {
        this.Altitude = 1
        // At most 45: the speed grows with the distance.
        this.Riser = Math.trunc(Math.trunc(this.Distance_Coordinate(tcoord) / 2) / (speed + 1)) * GRAVITY
        this.Riser = Math.max(this.Riser, 10)
      }
      if (this.Class.IsDropping) {
        this.Altitude = Pixel_To_Lepton(24)
        this.Riser = 0
      }

      this.PrimaryFacing.Set(dir)
      return true
    }
    return false
  }

  override As_Target(): number {
    return Build_Target(KIND_BULLET, Bullets.ID(this))
  }
}

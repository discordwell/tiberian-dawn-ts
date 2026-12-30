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

// Translated to TypeScript and changed: SUPER.CPP and its header.

import {
  Cardinal_To_Fixed, Fixed_To_Cardinal, Speak, TCountDownTimerClass, VOX_NONE,
} from './all.ts'

const ANIMATION_STAGES = 102

/** A special weapon of a house: the ion cannon, the air strike and the nuclear bomb. */
export class SuperClass {
  IsPresent: boolean = false
  IsOneTime: boolean = false
  IsReady: boolean = false
  IsSuspended: boolean = false
  Control = new TCountDownTimerClass()
  OldStage: number = 0
  SuspendTime: number = 0
  VoxRecharge: number = 0 // VoxType, 1 byte
  VoxCharging: number = 0 // VoxType, 1 byte
  VoxImpatient: number = 0 // VoxType, 1 byte
  VoxSuspend: number = 0 // VoxType, 1 byte
  RechargeTime: number = 0

  /** The order of the parameters is the one of SUPER.CPP. The header has the names of the second and the third the other way round. */
  Construct_Super(recharge: number = 0, ready: number = VOX_NONE, charging: number = VOX_NONE, impatient: number = VOX_NONE, suspend: number = VOX_NONE): void {
    this.IsPresent = false
    this.IsOneTime = false
    this.IsReady = false
    this.IsSuspended = false
    this.OldStage = -1
    this.Control.Set(0)
    this.RechargeTime = recharge
    this.SuspendTime = 0
    this.VoxRecharge = ready
    this.VoxCharging = charging
    this.VoxImpatient = impatient
    this.VoxSuspend = suspend
  }

  /** Puts the charging on hold or lets it go on. Returns whether that changed anything. */
  Suspend(on: boolean): boolean {
    if (this.IsPresent && !this.IsReady && !this.IsOneTime) {
      if (on !== this.IsSuspended) {
        if (on) {
          this.SuspendTime = this.Control.Time()
        } else {
          this.Control.Set(this.SuspendTime)
        }
        this.IsSuspended = on
        return true
      }
    }
    return false
  }

  Enable(onetime: boolean = false, player: boolean = false, quiet: boolean = false): boolean {
    if (!this.IsPresent) {
      this.IsPresent = true
      this.IsOneTime = onetime
      const retval = this.Recharge(player && !quiet)
      if (quiet) this.Suspend(true)
      return retval
    }
    return false
  }

  /** A weapon for one time only goes when it is discharged, or when `forced`. */
  Remove(forced: boolean = false): boolean {
    if (this.IsPresent && (!this.IsOneTime || forced)) {
      this.IsReady = false
      this.IsPresent = false
      return true
    }
    return false
  }

  Recharge(player: boolean = false): boolean {
    if (this.IsPresent && !this.IsReady) {
      this.IsSuspended = false
      this.OldStage = -1
      this.Control.Set(this.RechargeTime)
      if (player && this.VoxCharging !== VOX_NONE) {
        Speak(this.VoxCharging)
      }
      return true
    }
    return false
  }

  /** Returns whether the weapon is gone, so that the sidebar has to be built anew. */
  Discharged(player: boolean): boolean {
    if (!this.IsSuspended && this.IsPresent && this.IsReady) {
      this.IsReady = false
      if (this.IsOneTime) {
        this.IsOneTime = false
        return this.Remove()
      } else {
        this.Recharge(player)
      }
    }
    return false
  }

  /** Returns whether the picture on the sidebar changes. */
  AI(player: boolean = false): boolean {
    if (this.IsPresent && !this.IsReady) {
      if (this.IsSuspended) {
        if (this.OldStage !== -1) {
          this.OldStage = -1
          return true
        }
      } else {
        if (this.Control.Expired()) {
          this.IsReady = true
          if (player && this.VoxRecharge !== VOX_NONE) {
            Speak(this.VoxRecharge)
          }
          return true
        } else {
          if (this.Anim_Stage() !== this.OldStage) {
            this.OldStage = this.Anim_Stage()
            return true
          }
        }
      }
    }
    return false
  }

  /** How far the weapon is charged, from 0 to ANIMATION_STAGES. */
  Anim_Stage(): number {
    if (this.IsPresent) {
      if (this.IsReady) {
        return ANIMATION_STAGES
      }
      let time = this.Control.Time()
      if (this.IsSuspended) {
        time = this.SuspendTime
      }

      return Fixed_To_Cardinal(ANIMATION_STAGES, Cardinal_To_Fixed(this.RechargeTime, (this.RechargeTime - time) | 0))
    }
    return 0
  }

  Impatient_Click(): void {
    if (this.IsSuspended) {
      if (this.VoxSuspend !== VOX_NONE) {
        Speak(this.VoxSuspend)
      }
    } else {
      if (this.VoxImpatient !== VOX_NONE) {
        Speak(this.VoxImpatient)
      }
    }
  }

  Forced_Charge(player: boolean = false): void {
    if (this.IsPresent) {
      this.IsReady = true
      this.IsSuspended = false
      if (player && this.VoxRecharge !== VOX_NONE) {
        Speak(this.VoxRecharge)
      }
    }
  }

  Is_Ready(): boolean {
    return this.IsReady
  }

  Is_Present(): boolean {
    return this.IsPresent
  }

  Is_One_Time(): boolean {
    return this.IsOneTime && this.IsPresent
  }
}

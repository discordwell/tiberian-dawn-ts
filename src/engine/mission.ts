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

// Translated to TypeScript and changed: MISSION.CPP and its header.

import {
  ObjectClass, TCountDownTimerClass, TICKS_PER_SECOND,
  MISSION_AMBUSH, MISSION_ATTACK, MISSION_CAPTURE, MISSION_CONSTRUCTION, MISSION_COUNT, MISSION_DECONSTRUCTION, MISSION_ENTER, MISSION_FIRST, MISSION_GUARD, MISSION_GUARD_AREA, MISSION_HARVEST, MISSION_HUNT, MISSION_MISSILE, MISSION_MOVE, MISSION_NONE, MISSION_REPAIR, MISSION_RESCUE, MISSION_RETREAT, MISSION_RETURN, MISSION_SABOTAGE, MISSION_SLEEP, MISSION_STICKY, MISSION_STOP, MISSION_TIMED_HUNT, MISSION_UNLOAD,
} from './all.ts'

/** Handles the assignment and tracking of orders. The order guides the overall AI processing. */
export class MissionClass extends ObjectClass {
  /** A MissionType, 1 byte, as are the next two. It is the order that the object follows now. */
  Mission: number = 0
  SuspendedMission: number = 0
  /** An order that takes effect when the object can change its order, such as in the center of a cell. */
  MissionQueue: number = 0
  /** 8 bits, with a sign. */
  Status: number = 0
  /** The mission is processed again when this has counted down to zero. */
  Timer = new TCountDownTimerClass()

  /** The names of the orders in the INI files. */
  static readonly Missions: readonly string[] = [
    'Sleep',
    'Attack',
    'Move',
    'Retreat',
    'Guard',
    'Sticky',
    'Enter',
    'Capture',
    'Harvest',
    'Area Guard',
    'Return',
    'Stop',
    'Ambush',
    'Hunt',
    'Timed Hunt',
    'Unload',
    'Sabotage',
    'Construction',
    'Selling',
    'Repair',
    'Rescue',
    'Missile',
  ]

  Construct_Mission(): void {
    this.Construct_Object()
    this.Status = 0
    this.Timer.Set(0)
    this.Mission = MISSION_NONE
    this.SuspendedMission = MISSION_NONE
    this.MissionQueue = MISSION_NONE
  }

  Destruct_Mission(): void {
    this.Destruct_Object()
  }

  /*
  **	What the missions do. They return the number of ticks to wait before the mission is processed again.
  */
  Mission_Sleep(): number { return TICKS_PER_SECOND * 30 }
  // Never: each kind of object has its own for the missions that it can get
  Mission_Ambush(): number { return TICKS_PER_SECOND * 30 }
  Mission_Attack(): number { return TICKS_PER_SECOND * 30 }
  Mission_Capture(): number { return TICKS_PER_SECOND * 30 }
  Mission_Guard(): number { return TICKS_PER_SECOND * 30 }
  Mission_Guard_Area(): number { return TICKS_PER_SECOND * 30 }
  Mission_Harvest(): number { return TICKS_PER_SECOND * 30 }
  Mission_Hunt(): number { return TICKS_PER_SECOND * 30 }
  Mission_Timed_Hunt(): number { return TICKS_PER_SECOND * 30 }
  Mission_Move(): number { return TICKS_PER_SECOND * 30 }
  Mission_Retreat(): number { return TICKS_PER_SECOND * 30 }
  Mission_Return(): number { return TICKS_PER_SECOND * 30 }
  Mission_Stop(): number { return TICKS_PER_SECOND * 30 }
  Mission_Unload(): number { return TICKS_PER_SECOND * 30 }
  Mission_Enter(): number { return TICKS_PER_SECOND * 30 }
  Mission_Construction(): number { return TICKS_PER_SECOND * 30 }
  Mission_Deconstruction(): number { return TICKS_PER_SECOND * 30 }
  Mission_Repair(): number { return TICKS_PER_SECOND * 30 }
  Mission_Missile(): number { return TICKS_PER_SECOND * 30 }

  /** Sets the mission at once, past the queue. The timer and the status stay as they are. */
  Set_Mission(mission: number): void {
    this.Mission = mission
    this.MissionQueue = MISSION_NONE
  }

  /** The current mission. The queued one counts only when there is no other. */
  override Get_Mission(): number {
    return this.Mission === MISSION_NONE ? this.MissionQueue : this.Mission
  }

  override AI(): void {
    super.AI()

    /*
    **	This is the script AI equivalent processing.
    */
    if (this.Timer.Expired() && this.Strength > 0) {
      const delay = this.Process_Mission()

      // Not this.Timer.Set(this.Process_Mission()): JavaScript would take the timer before the call, and the call can give this place to a new object.
      this.Timer.Set(delay)
    }
  }

  /** The switch of the C++ MissionClass::AI. */
  private Process_Mission(): number {
    switch (this.Mission) {
      default:
      case MISSION_STICKY:
      case MISSION_SLEEP:
        return this.Mission_Sleep()

      case MISSION_GUARD:
        return this.Mission_Guard()

      case MISSION_ENTER:
        return this.Mission_Enter()

      case MISSION_CONSTRUCTION:
        return this.Mission_Construction()

      case MISSION_DECONSTRUCTION:
        return this.Mission_Deconstruction()

      case MISSION_CAPTURE:
      case MISSION_SABOTAGE:
        return this.Mission_Capture()

      case MISSION_MOVE:
        return this.Mission_Move()

      case MISSION_ATTACK:
        return this.Mission_Attack()

      case MISSION_RETREAT:
        return this.Mission_Retreat()

      case MISSION_HARVEST:
        return this.Mission_Harvest()

      case MISSION_GUARD_AREA:
        return this.Mission_Guard_Area()

      case MISSION_RETURN:
        return this.Mission_Return()

      // Never: nobody gives this mission
      case MISSION_STOP:
        return this.Mission_Stop()

      case MISSION_AMBUSH:
        return this.Mission_Ambush()

      case MISSION_HUNT:
      case MISSION_RESCUE:
        return this.Mission_Hunt()

      case MISSION_TIMED_HUNT:
        return this.Mission_Timed_Hunt()

      case MISSION_UNLOAD:
        return this.Mission_Unload()

      case MISSION_REPAIR:
        return this.Mission_Repair()

      case MISSION_MISSILE:
        return this.Mission_Missile()
    }
  }

  /** Starts the queued mission. Returns whether there was one. */
  Commence(): boolean {
    if (this.MissionQueue !== MISSION_NONE) {
      this.Mission = this.MissionQueue
      this.MissionQueue = MISSION_NONE

      /*
      **	Force immediate state machine processing at the first state machine state value.
      */
      this.Timer.Set(0)
      this.Status = 0
      return true
    }
    return false
  }

  /** Queues a mission. The one that the object already follows is not queued, and what is in the queue then stays there. */
  Assign_Mission(order: number): void {
    if (order === MISSION_NONE || this.Mission === order) return

    this.MissionQueue = order
  }

  static Mission_From_Name(name: string | null): number {
    if (name !== null) {
      for (let order = MISSION_FIRST; order < MISSION_COUNT; order++) {
        if (MissionClass.Missions[order]!.toLowerCase() === name.toLowerCase()) {
          return order
        }
      }
    }
    return MISSION_NONE // Never: no mission of the discs has an unknown name
  }

  static Mission_Name(mission: number): string {
    return mission === MISSION_NONE ? 'None' : MissionClass.Missions[mission]!
  }

  /** Assigns another mission, and remembers the queued or the current one for Restore_Mission. */
  Override_Mission(mission: number, _tarcom: number, _navcom: number): void {
    if (this.MissionQueue !== MISSION_NONE) {
      this.SuspendedMission = this.MissionQueue
    } else {
      this.SuspendedMission = this.Mission
    }

    this.Assign_Mission(mission)
  }

  /** Returns whether a mission had been overridden. */
  Restore_Mission(): boolean {
    if (this.SuspendedMission !== MISSION_NONE) {
      this.Assign_Mission(this.SuspendedMission)
      this.SuspendedMission = MISSION_NONE
      return true
    }
    return false
  }
}

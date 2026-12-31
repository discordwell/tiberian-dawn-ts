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

// Translated to TypeScript and changed: FOOT.CPP and its header. The search for a path is in findpath.ts.

import {
  ACTION_ATTACK, ACTION_CAPTURE, ACTION_ENTER, ACTION_GUARD_AREA, ACTION_HARVEST, ACTION_MOVE, ACTION_NOMOVE, ACTION_SABOTAGE, ACTION_SELF,
  ANIM_MOVE_FLASH, CLOAKED, CONQUER_PATH_MAX, DIR_N, EVENT_PLAYER_ENTERED, FACING_COUNT, FACING_N, FACING_NONE, FootClass_PATH_DELAY, FootClass_PATH_RETRY,
  GAME_NORMAL, HOUSE_BAD, HOUSE_GOOD, INFANTRY_E7, INFANTRY_RAMBO, MARK_DOWN, MARK_UP,
  MISSION_AMBUSH, MISSION_ATTACK, MISSION_CAPTURE, MISSION_ENTER, MISSION_GUARD, MISSION_GUARD_AREA, MISSION_HARVEST, MISSION_HUNT, MISSION_MOVE, MISSION_NONE, MISSION_RESCUE, MISSION_SABOTAGE, MISSION_STICKY,
  MISSION_TIMED_HUNT, MISSION_UNLOAD,
  MOVE_CLOAK, MOVE_DESTROYABLE, MOVE_MOVING_BLOCK, MOVE_NO, MOVE_OK, MOVE_TEMP,
  RADIO_DOCKING, RADIO_HELLO, RADIO_MOVE_HERE, RADIO_NEED_TO_MOVE, RADIO_NEGATIVE, RADIO_OVER_OUT, RADIO_REPAIR, RADIO_ROGER, RADIO_RUN_AWAY, RADIO_TRYING_TO_LOAD, RADIO_YEA_NOW_WHAT,
  RESULT_DESTROYED, RESULT_NONE, RTTI_AIRCRAFT, RTTI_BUILDING, RTTI_INFANTRY, RTTI_UNIT, STRUCT_REPAIR, TARGET_NONE, THREAT_AIR, THREAT_AREA, THREAT_GROUND, THREAT_NORMAL, THREAT_RANGE, TICKS_PER_SECOND,
  UNIT_GUNBOAT, VOC_CASHTURN, VOX_DEAD_CIV, VOX_DEAD_GDI, VOX_DEAD_NOD, VOX_ENEMY_UNIT, VOX_UNIT_LOST, WEAPON_NIKE, WEAPON_NONE,
  Adjacent_Cell, As_Building, As_Cell, As_Coord, As_Target_Cell, As_Techno, Coord_Add, Coord_Cell, Coord_Move, Direction, Direction_Cell, Distance, Target_Legal,
  EventClass_Anim, Find_Path, Get_Mouse_X, Get_Mouse_Y, IRandom, Random_Pick, Sound_Effect_Voctype_Coordinate_Int, Speak,
  BulletTypeClass, G, Map, Options, OutList, PathType, Special, TCountDownTimerClass, TechnoClass, Weapons,
  type BuildingClass, type InfantryClass, type InfantryTypeClass, type ObjectClass, type RadioClass, type Ref, type TeamClass, type UnitClass,
} from './all.ts'

const _faceadjust: readonly number[] = [0, 1, -1, 2, -2, 3, -3, 4]
const _angles: readonly number[] = [0, 8, -8, 16, -16, 24, -24, 32, -32, 48, -48, 64, -64]

/** Everything that moves: infantry, vehicles and aircraft. */
export class FootClass extends TechnoClass {
  /** Has reached its team. Until then it does not count as a part of it. */
  IsInitiated: boolean = false
  /** The player gave it a destination and it has not moved yet. */
  IsNewNavCom: boolean = false
  IsPlanningToLook: boolean = false
  IsDeploying: boolean = false
  IsFiring: boolean = false
  IsRotating: boolean = false
  /** On its way to HeadToCoord. */
  IsDriving: boolean = false
  IsUnloading: boolean = false
  /** The throttle: 0 stands still, 255 is full speed. */
  Speed: number = 0 // 8 bits, no sign
  /** The home of a unit that guards an area, the transport that a passenger waits for, or the field that a harvester returns to. */
  ArchiveTarget: number = 0 // TARGET
  /** Where it wants to go. */
  NavCom: number = 0 // TARGET
  SuspendedNavCom: number = 0 // TARGET
  Team: TeamClass | null = null
  /** The group that the player put it in, 255 for none. */
  Group: number = 0 // 8 bits, no sign
  /** The next member of its team. */
  Member: FootClass | null = null
  /** The next steps, as facings. FACING_NONE ends them. */
  Path = new Int8Array(CONQUER_PATH_MAX)
  PathDelay = new TCountDownTimerClass()
  TryTryAgain: number = 0
  BaseAttackTimer = new TCountDownTimerClass()
  /** The next cell or the end of the current track, 0 for none. */
  HeadToCoord: number = 0 // COORDINATE

  Construct_Foot_Void(): void {
    this.Construct_Techno_Void()
    this.BaseAttackTimer.Set(0)
    this.Speed = 0
    this.ArchiveTarget = TARGET_NONE
    this.IsDriving = false
    this.IsInitiated = false
    this.IsPlanningToLook = false
    this.IsDeploying = false
    this.IsNewNavCom = false
    this.IsFiring = false
    this.IsRotating = false
    this.IsUnloading = false
    this.NavCom = TARGET_NONE
    this.SuspendedNavCom = TARGET_NONE
    this.Path[0] = FACING_NONE
    this.HeadToCoord = 0
    this.Member = null
    this.Team = null
    this.PathDelay.Set(0)
    this.TryTryAgain = FootClass_PATH_RETRY
    if (this.House) {
      this.House.CurUnits = (this.House.CurUnits + 1) >>> 0
    }
    this.Group = 255
  }

  Construct_Foot(house: number): void {
    this.Construct_Techno(house)
    this.BaseAttackTimer.Set(0)
    this.Speed = 0
    this.ArchiveTarget = TARGET_NONE
    this.Member = null
    this.Team = null
    this.Path[0] = FACING_NONE
    this.NavCom = TARGET_NONE
    this.SuspendedNavCom = TARGET_NONE
    this.IsUnloading = false
    this.IsDriving = false
    this.IsInitiated = false
    this.IsRotating = false
    this.IsFiring = false
    this.IsDeploying = false
    this.IsNewNavCom = false
    this.IsPlanningToLook = false
    this.HeadToCoord = 0
    this.PathDelay.Set(0)
    this.Group = 255
    this.TryTryAgain = FootClass_PATH_RETRY
    this.House.CurUnits = (this.House.CurUnits + 1) >>> 0
  }

  Destruct_Foot(): void {
    if (G.GameActive && this.House) {
      this.House.CurUnits = (this.House.CurUnits - 1) >>> 0
    }
    this.Destruct_Techno()
  }

  /** `speed` is the throttle: 0 stops, 255 is full speed. */
  Set_Speed(speed: number): void {
    this.Speed = speed & 0xFF
  }

  override Mark(mark: number): boolean {
    if (super.Mark(mark)) {
      const cell = Coord_Cell(this.Coord)

      /*
      **	Inform the map of the refresh, occupation, and overlap
      **	request.
      */
      switch (mark) {
        case MARK_UP:
          Map.Pick_Up(cell, this)
          break

        case MARK_DOWN:
          Map.Place_Down(cell, this)
          break

        default:
          Map.Refresh_Cells(cell, this.Overlap_List())
          Map.Refresh_Cells(cell, this.Occupy_List_Bool())
          break
      }
      return true
    }
    return false
  }

  /**
   * Finds the first steps to the destination and puts them into Path.
   *
   * Returns false when there is no way, or no destination.
   */
  Basic_Path(): boolean {
    this.Path[0] = FACING_NONE

    if (Target_Legal(this.NavCom)) {
      let cell = As_Cell(this.NavCom)

      /*
      **	When the navigation computer is set to a location that is impassible, then
      **	find a nearby cell that can be entered and try to head toward that instead.
      **	EXCEPT when that cell is very close -- then just bail.
      */
      if (this.Can_Enter_Cell(cell) === MOVE_NO && this.Distance_Target(this.NavCom) > 0x0300) {
        const f2 = Direction_Cell(cell, Coord_Cell(this.Coord)) >> 5

        for (let index = 0; index < _faceadjust.length; index++) {
          const cell2 = Adjacent_Cell(cell, (f2 + _faceadjust[index]!) & 0x7)
          if (this.Can_Enter_Cell(cell2, FACING_NONE) <= MOVE_CLOAK) {
            cell = cell2
            break
          }
        }
      }

      this.Mark(MARK_UP)
      this.Path[0] = FACING_NONE // Probably not necessary, but...

      /*
      **	Try to find a path to the destination. If a failure occurs, then keep trying
      **	with greater determination until either a complete failure occurs, or a decent
      **	path was found.
      */
      let found1 = false // Found a best path yet?
      const path1 = new PathType()
      const workpath1 = new Int32Array(200) // Staging area for path list.
      const workpath2 = new Int32Array(200) // Staging area for path list.
      let maxtype = MOVE_TEMP
      if (!this.House.IsHuman) {
        maxtype = MOVE_DESTROYABLE
      } else {
        /*
        **	For simple movement missions by the human player, then don't
        **	consider friendly units as passable if close to the destination.
        **	This will prevent a human controlled unit from just sitting next
        **	to a destination just because there is another friendly unit
        **	occupying the destination location.
        */
        if (this.Mission === MISSION_MOVE && this.Distance_Target(this.NavCom) < 0x0280) {
          maxtype = MOVE_DESTROYABLE
        }
      }

      /*
      **	Determine if ANY path could be calculated by first examining the most
      **	aggressive case. If this fails, then no path will succeed. Further
      **	scanning is unnecessary.
      */
      let path = Find_Path(this, cell, workpath1, workpath1.length, maxtype)
      if (path && path.Cost) {
        Object.assign(path1, path)
        found1 = true

        /*
        **	Scan for the best path possible. If this succeeds, then do a simple
        **	comparison with the most agressive path. If they are very close, then
        **	go with the best (easiest) path method.
        */
        path = Find_Path(this, cell, workpath2, workpath2.length, MOVE_CLOAK)
        if (path && path.Cost && path.Cost < Math.max(path1.Cost + ((path1.Cost / 2) | 0), 3)) {
          Object.assign(path1, path)
          workpath1.set(workpath2)
        } else {
          /*
          **	The easiest path method didn't result in a satisfactory path. Scan through
          **	the rest of the path options, looking for the best one.
          */
          for (let move = MOVE_MOVING_BLOCK; move < maxtype; move++) {
            path = Find_Path(this, cell, workpath2, workpath2.length, move)
            if (path && path.Cost && path.Cost < Math.max(path1.Cost + ((path1.Cost / 2) | 0), 3)) {
              Object.assign(path1, path)
              workpath1.set(workpath2)
            }
          }
        }
      }

      /*
      **	If a good path was found, then record it in the object's path
      **	list. Two errors of the C++ show here. path1.Command still points to workpath2 when the
      **	path came from there, so the fixup is lost. And the length is the one of the last search,
      **	also when that one failed: what lies behind it in Path stays as it was.
      */
      if (found1) {
        this.Fixup_Path(path1)
        this.Path.set(workpath1.subarray(0, Math.min(path!.Length, this.Path.length)))
      }

      this.Mark(MARK_DOWN)

      this.PathDelay.Set(FootClass_PATH_DELAY)
      if (this.Path[0] !== FACING_NONE) return true

      /*
      **	If a basic path couldn't be determined, then abort the navigation process.
      */
      this.Stop_Driver()
    }
    return false
  }

  /** Waits until the destination is reached. The movement itself is not made here. */
  override Mission_Move(): number {
    if (!Target_Legal(this.NavCom) && !this.IsDriving && this.MissionQueue === MISSION_NONE) {
      this.Enter_Idle_Mode()
    }
    if (!Target_Legal(this.TarCom) && !this.House.IsHuman) {
      this.Target_Something_Nearby(THREAT_RANGE)
    }
    return TICKS_PER_SECOND + 3
  }

  /** Like Mission_Move, but the destination is a building to walk into. */
  override Mission_Capture(): number {
    if (!Target_Legal(this.NavCom) && !this.In_Radio_Contact()) {
      this.Enter_Idle_Mode()
      if (Map.Cell(Coord_Cell(this.Center_Coord())).Cell_Building()) {
        this.Scatter(0, true)
      }
    }
    return TICKS_PER_SECOND - 2
  }

  override Mission_Attack(): number {
    if (Target_Legal(this.TarCom)) {
      this.Approach_Target()
    } else {
      this.Enter_Idle_Mode()
    }
    return TICKS_PER_SECOND + 2
  }

  /** Stands still and takes targets that come within range. */
  override Mission_Guard(): number {
    if (!this.Target_Something_Nearby(THREAT_RANGE)) {
      this.Random_Animate()
    }
    return TICKS_PER_SECOND + Random_Pick(0, 4)
  }

  /** Looks for a target on the whole map and goes there. */
  override Mission_Hunt(): number {
    if (!this.Target_Something_Nearby(THREAT_NORMAL)) {
      this.Random_Animate()
    } else {
      if (this.What_Am_I() === RTTI_INFANTRY && (this.Class_Of() as InfantryTypeClass).Type === INFANTRY_E7) {
        this.Assign_Destination(this.TarCom)
        this.Assign_Mission(MISSION_CAPTURE)
      } else {
        this.Approach_Target()
      }
    }
    return TICKS_PER_SECOND + 5
  }

  /** Guards its area until it is time to hunt. Only the computer's units in a game of several houses have this mission. */
  override Mission_Timed_Hunt(): number {
    let changed = false // has the unit changed into Hunt mode?

    if (!this.House.IsHuman) {
      /*
      ** Jump into HUNT mode if we're supposed to Blitz, and the EndCountDown
      ** has expired, or if our owning house has lost more than 1/4 of its units
      ** (it gets mad at you)
      */
      if ((G.MPlayerBlitz && this.House.BlitzTime.Time() === 0) || this.House.CurUnits < Math.trunc((Math.imul(this.House.MaxUnit, 4) >>> 0) / 5)) {
        this.Assign_Mission(MISSION_HUNT)
        changed = true
      }

      /*
      ** Jump into HUNT mode on a random die roll; the computer units will periodically
      ** "snap out" of their daze, and begin hunting.  Try to time it so that all
      ** units will be hunting within 10 minutes (600 calls to this routine).
      */
      const rndmax = G.MPlayerBases ? 5000 : 1000

      if (IRandom(0, rndmax) === 1) {
        this.Assign_Mission(MISSION_HUNT)
        changed = true
      }

      /*
      ** If this unit is still just sitting in Timed Hunt mode, call Guard Area
      ** so it doesn't just sit there stupidly.
      */
      if (!changed) {
        this.Mission_Guard_Area()
      }
    }

    return TICKS_PER_SECOND + Random_Pick(0, 4) // call me back in 1 second.
  }

  /** Returns whether it was driving. */
  Stop_Driver(): boolean {
    if (this.HeadToCoord) {
      this.HeadToCoord = 0
      this.Set_Speed(0)
      this.IsDriving = false
      return true
    }
    return false
  }

  /** Starts to drive to `headto`, which is at most one cell or track away. Returns whether it drives. */
  Start_Driver(headto: Ref<number>): boolean {
    this.Stop_Driver()
    if (headto.Value) {
      this.HeadToCoord = headto.Value
      this.IsDriving = true

      /*
      **	Check for crate goodie finder here.
      */
      if (Map.Cell(Coord_Cell(headto.Value)).Goodie_Check(this)) {
        return true
      }

      this.HeadToCoord = 0
      this.IsDriving = false
    }
    return false
  }

  /** What leaves a transport is drawn on top of it. */
  override Sort_Y(): number {
    if (this.IsUnloading) {
      return Coord_Add(this.Coord, 0x01000000)
    }
    if (this.In_Radio_Contact() && this.IsTethered && this.Contact_With_Whom()!.What_Am_I() === RTTI_UNIT) {
      return Coord_Add(this.Coord, 0x01000000)
    }
    return Coord_Add(this.Coord, 0x00300000)
  }

  /** Prepares for the removal from the game. */
  override Stun(): void {
    this.Assign_Destination(TARGET_NONE)
    this.Path[0] = FACING_NONE
    this.Stop_Driver()
    super.Stun()
  }

  /** Sets a destination from which the target is in range. */
  Approach_Target(): void {
    /*
    **	Determine that if there is an existing target it is still legal
    **	and within range.
    */
    if (Target_Legal(this.TarCom)) {
      /*
      **	If the target is too far away then head toward it.
      */
      let maxrange = Math.max(this.Weapon_Range(0), this.Weapon_Range(1))

      if (!Target_Legal(this.NavCom) && (!this.In_Range_Target_Int(this.TarCom) || !this.IsLocked)) {
        /*
        ** If the object that we are attacking is a building adjust the units
        ** max range so that people can stand far away from the buildings and
        ** hit them.
        */
        const obj = As_Building(this.TarCom)
        if (obj) {
          maxrange += (obj.Class.Width() + obj.Class.Height()) * (0x100 / 4)
        }

        /*
        ** Adjust the max range of an infantry unit for where he is standing
        ** in the room.
        */
        maxrange -= 0x00B7
        maxrange = Math.max(maxrange, 0)

        const tcoord = As_Coord(this.TarCom)
        let trycell = Coord_Cell(tcoord)
        const dir = Direction(tcoord, this.Center_Coord())
        let found = false

        /*
        **	Sweep through the cells between the target and the unit, looking for
        **	a cell that the unit can enter but which is also within weapon range
        **	of the target. If after a reasonable search, no appropriate cell could
        **	be found, then the target will be assigned as the movement destination
        **	and let "the chips fall where they may."
        */
        for (let range = maxrange; range > 0x0080; range -= 0x0100) {
          for (let index = 0; index < _angles.length; index++) {
            const trycoord = Coord_Move(tcoord, (dir + _angles[index]!) & 0xFF, range)

            if (Distance(trycoord, tcoord) < range) {
              trycell = Coord_Cell(trycoord)
              if (this.Can_Enter_Cell(trycell) <= MOVE_CLOAK && Map.In_Radar(trycell)) {
                found = true
                break
              }
            }
          }
          if (found) break
        }

        /*
        **	If a suitable intermediate location was found, then head toward it.
        **	Otherwise, head toward the enemy unit directly.
        */
        if (found) {
          this.Assign_Destination(As_Target_Cell(trycell))
        } else {
          this.Assign_Destination(this.TarCom)
        }
      }
    }
  }

  /** Attacks what comes near its home, which is ArchiveTarget, and goes back there. */
  override Mission_Guard_Area(): number {
    if (this.What_Am_I() === RTTI_UNIT && (this as unknown as UnitClass).Class.IsToHarvest) {
      this.Assign_Mission(MISSION_HARVEST)
      return 1 + Random_Pick(1, 10)
    }

    /*
    **	Ensure that the archive target is valid.
    */
    if (!Target_Legal(this.ArchiveTarget)) {
      this.ArchiveTarget = As_Target_Cell(Coord_Cell(this.Coord))
    }

    /*
    **	Make sure that the unit has not strayed too far from the home position.
    **	If it has, then race back to it.
    */
    const maxrange = Math.max(this.Weapon_Range(0), this.Weapon_Range(1)) + 0x0100
    if (!Target_Legal(this.NavCom) && (this.Distance_Target(this.ArchiveTarget) > maxrange || (!Target_Legal(this.TarCom) && this.Distance_Target(this.ArchiveTarget) > 0x0200))) {
      this.Assign_Target(TARGET_NONE)
      this.Assign_Destination(this.ArchiveTarget)
    }

    if (!Target_Legal(this.TarCom)) {
      const old = this.Coord
      this.Coord = As_Coord(this.ArchiveTarget)
      this.Target_Something_Nearby(THREAT_AREA)
      this.Coord = old
      if (Target_Legal(this.TarCom)) return 1
    } else {
      this.Approach_Target()
    }
    return TICKS_PER_SECOND + Random_Pick(0, 4)
  }

  override Unlimbo(coord: number, dir: number = DIR_N): boolean {
    /*
    **	Try to unlimbo the unit.
    */
    if (super.Unlimbo(coord, dir)) {
      /*
      **	Mobile units are always revealed to the house that owns them.
      */
      this.Revealed(this.House)

      /*
      **	Start in a still (non-moving) state.
      */
      this.Path[0] = FACING_NONE
      return true
    }
    return false
  }

  override Assign_Mission(order: number): void {
    if (this.What_Am_I() !== RTTI_UNIT || (this as unknown as UnitClass).Class.Type !== UNIT_GUNBOAT) {
      this.Path[0] = FACING_NONE
    }
    super.Assign_Mission(order)
  }

  override Limbo(): boolean {
    if (!this.IsInLimbo) {
      if (this.Team) {
        this.Team.Remove(this)
      }
    }
    return super.Limbo()
  }

  /** Its team decides what follows. Without one it strikes back or scatters. */
  override Take_Damage(damage: Ref<number>, distance: number, warhead: number, source: TechnoClass | null = null): number {
    const result = super.Take_Damage(damage, distance, warhead, source)

    if (result !== RESULT_NONE && this.Team) {
      if (G.GameToPlay !== GAME_NORMAL || (source && !this.House.Is_Ally_Object(source))) {
        this.Team.Took_Damage(this, result, source)
      }
    } else {
      if (result !== RESULT_DESTROYED) {
        /*
        **	Determine if the target that is current being attacked has a weapon that can
        **	do harm to a ground based unit. This information is needed so that an appropriate
        **	response will occur when damage is taken.
        */
        let weap = WEAPON_NONE
        const target = As_Techno(this.TarCom)
        if (target) {
          weap = target.Techno_Type_Class()!.Primary
        }
        const tweap = weap !== WEAPON_NONE && weap !== WEAPON_NIKE

        /*
        **	This ensures that if a unit is in sticky mode, then it will snap out of
        **	it when it takes damage.
        */
        if (source && this.Mission === MISSION_STICKY) {
          this.Enter_Idle_Mode()
        }

        /*
        **	If this object is not part of a team and it can retaliate for the damage, then have
        **	it try to do so. This prevents it from just sitting there and taking damage.
        **	The source can be gone already, when the same explosion has ended it. The original
        **	goes on with it: it is no aircraft any more and has no target value.
        */
        if (
          source &&
          !this.House.Is_Ally_Object(source) &&
          this.Techno_Type_Class()!.Primary !== WEAPON_NONE &&
          (source.What_Am_I() !== RTTI_AIRCRAFT || BulletTypeClass.As_Reference(Weapons[this.Techno_Type_Class()!.Primary]!.Fires).IsAntiAircraft) &&
          (!Target_Legal(this.TarCom) || ((!this.House.IsHuman || Special.IsSmartDefense) && (!tweap || !this.In_Range_Target_Int(this.TarCom)))) &&
          (this.Mission === MISSION_AMBUSH ||
            this.Mission === MISSION_GUARD ||
            this.Mission === MISSION_RESCUE ||
            this.Mission === MISSION_GUARD_AREA ||
            this.Mission === MISSION_ATTACK ||
            this.Mission === MISSION_TIMED_HUNT)
        ) {
          /*
          **	Assign the source of the damage as the new target. This occurs for the computer
          **	controled units. For the player, this only occurs if the source of the damage
          **	is within range.
          */
          if (!this.House.IsHuman) {
            /*
            ** If this unit is in TIMED_HUNT (multiplayer computer-controlled)
            ** mode, "snap out of it" into HUNT mode; otherwise, assign
            ** HUNT as the next mission through the normal mission queue.
            */
            if (this.Mission === MISSION_TIMED_HUNT) {
              this.Set_Mission(MISSION_HUNT)
            } else {
              this.Assign_Mission(MISSION_HUNT)
            }
            this.Assign_Target(source.As_Target())
          } else {
            if (this.In_Range_Object_Int(source)) {
              this.Assign_Target(source.As_Target())
            } else {
              /*
              **	Simple retaliation cannot occur because the source of the damage
              **	is too far away. If scatter logic is enabled, then scatter now.
              */
              if (Special.IsScatter) {
                this.Scatter(0, true)
              }
            }
          }
        } else {
          /*
          **	If this object isn't doing anything important, then scatter.
          */
          if (!this.IsDriving && !Target_Legal(this.TarCom) && !Target_Legal(this.NavCom) && Special.IsScatter && this.What_Am_I() !== RTTI_AIRCRAFT) {
            this.Scatter(0, true)
          }
        }
      }
    }
    return result
  }

  /** Gives the order that belongs to a click on `object`. */
  override Active_Click_With_Actiontype_Object(action: number, object: ObjectClass | null): void {
    switch (action) {
      case ACTION_GUARD_AREA:
        if (this.Can_Player_Fire() && this.Can_Player_Move()) {
          this.Player_Assign_Mission(MISSION_GUARD_AREA, object!.As_Target())
        }
        break

      case ACTION_SELF:
        this.Player_Assign_Mission(MISSION_UNLOAD)
        break

      case ACTION_ATTACK:
        if (this.Can_Player_Fire()) {
          this.Player_Assign_Mission(MISSION_ATTACK, object!.As_Target())
        }
        break

      case ACTION_ENTER:
        if (this.Can_Player_Move() && object && object.Is_Techno() && !(object as RadioClass).In_Radio_Contact()) {
          this.Player_Assign_Mission(MISSION_ENTER, TARGET_NONE, object.As_Target())
        }
        break

      case ACTION_CAPTURE:
        if (this.Can_Player_Move()) {
          this.Player_Assign_Mission(MISSION_CAPTURE, TARGET_NONE, object!.As_Target())
        }
        break

      case ACTION_SABOTAGE:
        if (this.Can_Player_Move()) {
          this.Player_Assign_Mission(MISSION_SABOTAGE, TARGET_NONE, object!.As_Target())
        }
        break

      // Never: the pointer gives no order then
      case ACTION_NOMOVE:
      case ACTION_MOVE:
        if (this.Can_Player_Move()) {
          this.Player_Assign_Mission(MISSION_MOVE, TARGET_NONE, object!.As_Target())
        }
        break

      default:
        break
    }
  }

  /** Gives the order that belongs to a click on `cell`. */
  override Active_Click_With_Actiontype_Cell(action: number, cell: number): void {
    switch (action) {
      case ACTION_HARVEST:
        this.Player_Assign_Mission(MISSION_HARVEST, TARGET_NONE, As_Target_Cell(cell))
        break

      case ACTION_MOVE:
        if (G.AllowVoice) {
          const coord = Map.Pixel_To_Coord(Get_Mouse_X(), Get_Mouse_Y())
          OutList.Add(EventClass_Anim(ANIM_MOVE_FLASH, G.PlayerPtr!.Class.House, coord))
        }
        // Fall into next case.

      case ACTION_NOMOVE:
        if (this.What_Am_I() !== RTTI_AIRCRAFT || Map.Cell(cell).IsVisible) {
          this.Player_Assign_Mission(MISSION_MOVE, TARGET_NONE, As_Target_Cell(cell))
        }
        break

      case ACTION_ATTACK:
        this.Player_Assign_Mission(MISSION_ATTACK, As_Target_Cell(cell))
        break
    }
  }

  /** Springs the trigger of the cell that it has reached, and stops when the target is in range. A trigger can end this object. */
  override Per_Cell_Process(center: boolean): void {
    /*
    **	Clear any unloading flag if necessary.
    */
    this.IsUnloading = false

    /*
    **	If adjacent to an enemy building that has the ability to reveal a stealth tank,
    **	then shimmer the cloaked object.
    */
    if (this.Cloak === CLOAKED) {
      for (let face = FACING_N; face < FACING_COUNT; face++) {
        const cell = Adjacent_Cell(Coord_Cell(this.Coord), face)

        if (Map.In_Radar(cell)) {
          const techno = Map.Cell(cell).Cell_Techno()

          if (techno && !this.House.Is_Ally_Object(techno) && techno.Techno_Type_Class()!.IsScanner) {
            this.Do_Shimmer()
            break
          }
        }
      }
    }

    /*
    **	Shorten the path if the target is now within weapon range of this
    **	unit and this unit is on an attack type mission.
    */
    if (this.What_Am_I() !== RTTI_UNIT || (this as unknown as UnitClass).Class.Type !== UNIT_GUNBOAT) {
      let inrange = this.In_Range_Target_Int(this.TarCom)
      const techno = As_Techno(this.TarCom)
      if (techno && techno.What_Am_I() !== RTTI_BUILDING) {
        inrange = this.In_Range_Coordinate_Int((techno as FootClass).Likely_Coord())
      }

      if (Target_Legal(this.TarCom) && (this.Mission === MISSION_RESCUE || this.Mission === MISSION_GUARD_AREA || this.Mission === MISSION_ATTACK || this.Mission === MISSION_HUNT) && inrange) {
        this.Assign_Destination(TARGET_NONE)
        this.Path[0] = FACING_NONE
      }
    }

    /*
    **	Trigger event associated with the player entering the cell.
    */
    const trigger = Map.Cell(Coord_Cell(this.Coord)).Get_Trigger()
    if (this.Cloak !== CLOAKED && trigger && trigger.House === this.Owner()) {
      trigger.Spring_Eventtype_Cell(EVENT_PLAYER_ENTERED, Coord_Cell(this.Coord))
    }

    super.Per_Cell_Process(center)
  }

  /** Puts another mission before the current one, which Restore_Mission brings back. */
  override Override_Mission(mission: number, tarcom: number, navcom: number): void {
    this.SuspendedNavCom = this.NavCom
    super.Override_Mission(mission, tarcom, navcom)

    this.Assign_Destination(navcom)
  }

  override Restore_Mission(): boolean {
    if (super.Restore_Mission()) {
      this.Assign_Destination(this.SuspendedNavCom)
      return true
    }
    return false
  }

  override Receive_Message(from: RadioClass | null, message: number, param: Ref<number>): number {
    switch (message) {
      /*
      **	Intercept the repair request and if this object is moving, then no repair
      **	is possible.
      */
      case RADIO_REPAIR:
        if (Target_Legal(this.NavCom)) return RADIO_NEGATIVE
        break

      /*
      **	Something bad has happened to the object in contact with. Abort any coordinated
      **	activity with this object. Basically, ... run away! Run away!
      */
      case RADIO_RUN_AWAY:
        if (this.In_Radio_Contact()) {
          if (this.NavCom === this.Contact_With_Whom()!.As_Target()) {
            this.Assign_Destination(TARGET_NONE)
          }
        }
        break

      /*
      **	Checks to see if this unit needs to move somewhere. If it is already in motion,
      **	then it doesn't need furthur movement instructions.
      */
      case RADIO_NEED_TO_MOVE:
        param.Value = this.NavCom
        if (!Target_Legal(this.NavCom)) {
          return RADIO_ROGER
        }
        return RADIO_NEGATIVE

      /*
      **	Radio request to move to location specified. Typically this is used
      **	for complex loading and unloading missions.
      */
      case RADIO_MOVE_HERE:
        if (this.NavCom !== (param.Value & 0xFFFF)) {
          if (As_Target_Cell(Coord_Cell(this.Coord)) === (param.Value & 0xFFFF)) {
            return RADIO_YEA_NOW_WHAT
          } else {
            if (this.Mission === MISSION_GUARD && this.MissionQueue === MISSION_NONE) {
              this.Assign_Mission(MISSION_MOVE)
            }
            this.Assign_Destination(param.Value & 0xFFFF)
          }
        }
        return RADIO_ROGER

      /*
      ** Requests if this unit is trying to cooperatively load up. Typically, this occurs
      **	for passengers and when vehicles need to be repaired.
      */
      case RADIO_TRYING_TO_LOAD:
        if (this.Mission === MISSION_ENTER || this.MissionQueue === MISSION_ENTER) {
          super.Receive_Message(from, message, param)
          return RADIO_ROGER
        }
        break
    }
    return super.Receive_Message(from, message, param)
  }

  /** Enters the transport or the building that it is in contact with, which tells it where to go. */
  override Mission_Enter(): number {
    /*
    **	If radio contact has not yet been established with the transport, try to
    **	establish contact now.
    */
    if (!this.In_Radio_Contact()) {
      let techno = As_Techno(this.ArchiveTarget)
      if (!techno) techno = As_Techno(this.NavCom)
      if (techno) {
        /*
        **	If the transport is already in radio contact, do nothing. Try to
        **	establish radio contact later.
        */
        if (this.Transmit_Message_Radiomessagetype_Radio(RADIO_HELLO, techno) !== RADIO_ROGER) {
          this.ArchiveTarget = TARGET_NONE
          this.Enter_Idle_Mode()
        } else {
          this.Assign_Destination(TARGET_NONE)
        }
      } else {
        this.ArchiveTarget = TARGET_NONE
        this.Enter_Idle_Mode()
      }
    } else {
      /*
      **	Since radio contact exists with the transport, maintain a dialogue so that
      **	the transport can give proper instructions to the passenger.
      */
      if (this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_DOCKING) !== RADIO_ROGER) {
        this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_OVER_OUT)
        this.Enter_Idle_Mode()
      }
    }
    return (TICKS_PER_SECOND / 2) | 0
  }

  override Assign_Destination(target: number): void {
    this.NavCom = target
  }

  /** Called before this object is deleted. */
  override Detach_All(all: boolean = true): void {
    if (this.Team) this.Team.Remove(this)
    this.Team = null

    super.Detach_All(all)
  }

  /** The strength that it can bring against `tarcom`: 0 when it is not free, and negative when it already attacks it. */
  Rescue_Mission(tarcom: number): number {
    /*
    **	If the target specified is not legal, then it cannot be attacked. Always return
    **	zero in this case.
    */
    if (!Target_Legal(tarcom)) return 0

    /*
    ** If the unit is already assigned to destroy the tarcom then we need
    ** to return a negative value which tells the computer to lower the
    ** desired threat rating.
    */
    if (this.TarCom === tarcom) {
      return -this.Risk() | 0
    }

    /*
    ** If the unit is currently attacking a target that has a weapon then we
    ** cannot abandon it as it will destroy us if we return to base.
    */
    if (Target_Legal(this.TarCom)) {
      const techno = As_Techno(this.TarCom)
      if (techno && techno.Techno_Type_Class()!.Primary !== WEAPON_NONE) {
        return 0
      }
    }

    /*
    ** If the unit is in a harvest mission or is currently attacking
    ** something, or is not very effective, then it will be of no help
    ** at all.
    */
    if (this.Team || this.Mission === MISSION_HARVEST || !this.Risk()) {
      return 0
    }

    /*
    ** Find the distance to the target modified by the range.  If the
    ** the distance is 0, then things are ok.
    */
    const dist = this.Distance_Target(tarcom) - this.Weapon_Range(0)
    let threat = Math.imul(this.Risk(), 256)
    if (dist > 0) {
      /*
      ** Next we need to figure out how fast the unit moves because this
      ** decreases the distance penalty.
      */
      const speed = Math.max(this.Techno_Type_Class()!.MaxSpeed, 1)

      const ratio = Math.max((dist / speed) | 0, 1)

      /*
      ** Finally modify the threat by the distance the unit is away.
      */
      threat = Math.max((threat / ratio) | 0, 1)
    }
    return threat
  }

  override Death_Announcement(source: TechnoClass | null = null): void {
    if (this.IsDiscoveredByPlayer || this.IsOwnedByPlayer) {
      // A source that is already deleted is no infantry any more in the original.
      if (!source || source.What_Am_I() !== RTTI_INFANTRY || (source as InfantryClass).Class.Type !== INFANTRY_RAMBO) {
        if (this.What_Am_I() === RTTI_INFANTRY && (this.Class_Of() as InfantryTypeClass).IsCivilian && !(this as unknown as InfantryClass).IsTechnician) {
          // Page: DeathAnnounce of CONQUER.INI changes only what is said
          if (Options.IsDeathAnnounce) Speak(VOX_DEAD_CIV)
        } else {
          if (this.House !== G.PlayerPtr && G.GameToPlay !== GAME_NORMAL) {
            // Page: DeathAnnounce of CONQUER.INI changes only what is said
            if (Options.IsDeathAnnounce) Speak(VOX_ENEMY_UNIT)
          } else {
            if (this.House === G.PlayerPtr || Options.IsDeathAnnounce) {
              if (!Options.IsDeathAnnounce) {
                Speak(VOX_UNIT_LOST)
              } else {
                // Page: DeathAnnounce of CONQUER.INI changes only what is said
                switch (this.House.ActLike) {
                  case HOUSE_GOOD:
                    Speak(VOX_DEAD_GDI)
                    break

                  case HOUSE_BAD:
                    Speak(VOX_DEAD_NOD)
                    break

                  default:
                    break
                }
              }
            }
          }
        }
      }
    }
  }

  /** The best target. `method` is a set of the THREAT_ flags. */
  override Greatest_Threat(method: number): number {
    /*
    **	If this object can cloak, then it won't select a target automatically.
    */
    if (this.House.IsHuman && this.IsCloakable && this.Mission === MISSION_GUARD) {
      return TARGET_NONE
    }

    const type = this.Techno_Type_Class()!
    if (type.Primary !== WEAPON_NONE && BulletTypeClass.As_Reference(Weapons[type.Primary]!.Fires).IsAntiAircraft) {
      method = method | THREAT_AIR
    }
    if (type.Secondary !== WEAPON_NONE && BulletTypeClass.As_Reference(Weapons[type.Secondary]!.Fires).IsAntiAircraft) {
      method = method | THREAT_AIR
    }

    return super.Greatest_Threat(method | THREAT_GROUND)
  }

  /** Lets go of a target. */
  override Detach(target: number, all: boolean): void {
    super.Detach(target, all)

    if (!G.SpecialFlag) {
      if (this.ArchiveTarget === target) {
        this.ArchiveTarget = TARGET_NONE
      }
    }

    if (this.SuspendedNavCom === target) {
      this.SuspendedNavCom = TARGET_NONE
      this.SuspendedMission = MISSION_NONE
    }

    /*
    **	If the navigation computer is assigned to the target, then the navigation
    **	computer must be cleared.
    */
    if (this.NavCom === target) {
      this.NavCom = TARGET_NONE
      this.Path[0] = FACING_NONE
      this.Restore_Mission()
    }

    /*
    **	If targeting the specified object and this unit is obviously heading
    **	toward the target to get within range, then abort the path.
    */
    if (this.TarCom === target && this.House.IsHuman) {
      this.Path[0] = FACING_NONE
    }
  }

  /** The Tiberium that it unloads in one step. */
  // Never: only a harvester is asked
  Offload_Tiberium_Bail(): number {
    return 0
  }

  // Never: every kind has its own
  override Can_Enter_Cell(_cell: number, _facing: number = FACING_NONE): number {
    return MOVE_OK
  }

  /** Whether it can be sold: a vehicle or an aircraft can on a repair bay. */
  override Can_Demolish(): boolean {
    switch (this.What_Am_I()) {
      case RTTI_UNIT:
      case RTTI_AIRCRAFT:
        if (
          this.In_Radio_Contact() &&
          this.Contact_With_Whom()!.What_Am_I() === RTTI_BUILDING &&
          (this.Contact_With_Whom() as BuildingClass).Class.Type === STRUCT_REPAIR &&
          this.Distance_Abstract(this.Contact_With_Whom()) < 0x0080
        ) {
          return true
        }
        break

      default:
        break
    }
    return super.Can_Demolish()
  }

  override Sell_Back(control: number): void {
    if (control !== 0) {
      if (this.House === G.PlayerPtr) {
        Sound_Effect_Voctype_Coordinate_Int(VOC_CASHTURN)
      }
      this.House.Refund_Money(this.Refund_Amount())
      this.Stun()
      this.Limbo()
      this.Delete()
    }
  }

  /** Where it will be shortly. */
  Likely_Coord(): number {
    if (this.Head_To_Coord()) {
      return this.Head_To_Coord()
    }
    return this.Target_Coord()
  }

  Head_To_Coord(): number {
    return this.HeadToCoord
  }

  Fixup_Path(_path: PathType | null): void {}
}

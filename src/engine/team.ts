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

// Translated to TypeScript and changed: TEAM.CPP and its header.

import {
  AbstractClass, As_Cell, As_Target_Cell, As_Techno, Build_Target, Buildings, Cell_Coord, Cell_X, Cell_Y, Coord_Cell, DO_GESTURE1, DO_GESTURE2, Distance_Cell, G, HOUSE_COUNT, HouseTriggers,
  ICON_LEPTON_W, Infantry, KIND_TEAM, MISSION_ATTACK, MISSION_CAPTURE, MISSION_ENTER, MISSION_GUARD, MISSION_GUARD_AREA, MISSION_HARVEST, MISSION_HUNT, MISSION_MOVE, MISSION_SLEEP, MISSION_STICKY,
  MISSION_UNLOAD, Map, RESULT_NONE, RTTI_AIRCRAFT, RTTI_INFANTRY, RTTI_INFANTRYTYPE, RTTI_TEAM, RTTI_UNITTYPE, Random_Pick, STRAY_DISTANCE, STRUCT_REPAIR, Safety_Point, TARGET_NONE,
  TCountDownTimerClass, THREAT_BUILDINGS, THREAT_CIVILIANS, THREAT_INFANTRY, THREAT_NORMAL, THREAT_VEHICLES, TICKS_PER_MINUTE, TMISSION_ATTACKBASE, TMISSION_ATTACKCIVILIANS, TMISSION_ATTACKTARCOM,
  TMISSION_ATTACKUNITS, TMISSION_DEFENDBASE, TMISSION_GUARD, TMISSION_LOOP, TMISSION_MOVE, TMISSION_MOVECELL, TMISSION_RAMPAGE, TMISSION_RETREAT, TMISSION_UNLOAD, Target_Legal, TeamTypes, Teams,
  Units, WEAPON_NONE, Waypoint, XY_Cell,
  type AircraftClass, type FootClass, type HouseClass, type InfantryClass, type TeamTypeClass, type TechnoClass, type TechnoTypeClass,
} from './all.ts'

/** What the C++ constructor of a DynamicVectorClass gives its GrowthStep. Nothing changes it. */
const GROWTH_STEP = 10

/**
 * C++ `Waypoint[index]`. Some teams are sent to a waypoint with a number below 0, down to -16. The C++ then reads what lies in front of the list, and that is
 * HouseTriggers: 24 bytes for the vector of each house, the last 8 of them its ActiveCount and its GrowthStep.
 *
 * The plane that brings a vehicle to an airstrip has the TARGET of the building as its number, 0x4000 and more. The C++ then reads 32 KB behind the list, in a
 * table of colours for films, which is 0 until a film has colours of its own.
 */
function Waypoint_At(index: number): number {
  if (index >= 0) return Waypoint[index] ?? 0
  const vector = Math.floor(index / 12)
  const triggers = HouseTriggers[HOUSE_COUNT + vector]
  const word = index - vector * 12
  if (triggers === undefined || word < 8) throw new Error(`waypoint ${index}: the original reads a part of a pointer here`)
  return [(triggers.length << 16) >> 16, triggers.length >> 16, GROWTH_STEP, 0][word - 8]!
}

/** C++ `Class->MissionList[index].Mission`. The index can be 20, one behind the last mission of a full list. There lies ClassCount. */
const Mission_At = (teamtype: TeamTypeClass, index: number): number => (index === teamtype.MissionList.length ? teamtype.ClassCount : teamtype.MissionList[index]!.Mission)

export class TeamClass extends AbstractClass {
  Class: TeamTypeClass = null!
  House: HouseClass = null!
  IsForcedActive: boolean = false
  IsHasBeen: boolean = false
  IsFullStrength: boolean = false
  IsUnderStrength: boolean = false
  IsReforming: boolean = false
  IsLagging: boolean = false
  IsAltered: boolean = false
  IsMoving: boolean = false
  IsNextMission: boolean = false
  Suspended: boolean = false
  Center: number = 0 // CELL
  ObjectiveCenter: number = 0 // CELL
  MissionTarget: number = 0 // TARGET
  Target: number = 0 // TARGET
  Total: number = 0
  Risk: number = 0
  SuspendTimer = new TCountDownTimerClass()
  /** How many teams of each type there are, by the place of the type in its heap. */
  static Number = new Uint8Array(40)
  CurrentMission: number = 0
  TimeOut = new TCountDownTimerClass()
  Member: FootClass | null = null
  Quantity = new Uint8Array(5)
  static Success = new Uint8Array(40)

  /** C++ new: null when the heap is full. The C++ then does not evaluate the arguments: where one draws a random number, the caller asks Teams.Avail() first. */
  static New(type: TeamTypeClass | null, owner: HouseClass | null): TeamClass | null {
    const object = Teams.Allocate()
    if (object === null) return null
    object.IsActive = true
    object.Construct_Team(type, owner)
    return object
  }

  Construct_Team(type: TeamTypeClass | null, owner: HouseClass | null): void {
    this.Construct_Abstract()
    this.Class = type!
    this.House = owner!
    this.Quantity.fill(0)
    this.IsAltered = true
    this.IsForcedActive = false
    this.IsFullStrength = false
    this.IsUnderStrength = true
    this.IsReforming = false
    this.IsLagging = false
    this.IsMoving = false
    this.IsHasBeen = false
    this.Center = 0
    this.Target = TARGET_NONE
    this.ObjectiveCenter = 0
    this.MissionTarget = TARGET_NONE
    this.Member = null
    this.Total = 0
    this.Risk = 0
    this.CurrentMission = -1
    this.IsNextMission = true
    this.TimeOut.Set(0)
    this.SuspendTimer.Clear()
    this.Suspended = false
    TeamClass.Number[TeamTypes.ID(this.Class)]!++
  }

  Destruct_Team(): void {
    if (G.GameActive && this.Class !== null) {
      TeamClass.Number[TeamTypes.ID(this.Class)]!--
      while (this.Member !== null) {
        this.Remove(this.Member)
      }

      if (this.Class.IsTransient && !TeamClass.Number[TeamTypes.ID(this.Class)]) {
        this.Class.Delete()
      }
    }
    this.Destruct_Abstract()
  }

  /** C++ delete. */
  override Delete(): void {
    this.Destruct_Team()
    this.IsActive = false
    Teams.Free(this)
  }

  // Never: nobody asks what a team is
  What_Am_I(): number {
    return RTTI_TEAM
  }

  /** Clears all teams before a mission is set up. The C++ also makes one and deletes it, only to learn the address of its virtual functions for saved games. */
  static Init(): void {
    Teams.Free_All()
    TeamClass.Number.fill(0)
    TeamClass.Success.fill(0)
  }

  /** Takes the members from all teams of low priority, and lets these teams rest for two minutes. */
  static Suspend_Teams(priority: number): void {
    for (let index = 0; index < Teams.Count(); index++) {
      const team = Teams.Ptr(index)

      /*
      **	If a team is below the "survival priority level", then it gets
      **	destroyed. The team members are then free to be reassigned.
      */
      if (team !== null && team.Class.RecruitPriority < priority) {
        while (team.Member !== null) {
          team.Remove(team.Member)
        }
        team.IsAltered = true
        team.SuspendTimer.Set(TICKS_PER_MINUTE * 2)
        team.Suspended = true
      }
    }
  }

  // Never: nobody aims at a team
  As_Target(): number {
    return Build_Target(KIND_TEAM, Teams.ID(this))
  }

  Force_Active(): void {
    this.IsForcedActive = true
    this.IsUnderStrength = false
  }

  /** Takes an object out of the team. Without `typeindex` its type is looked up. True also if it was no member. */
  Remove(obj: FootClass | null, typeindex: number = -1): boolean {
    /*
    **	Make sure that the object is in fact a member of this team. If not, then it can't
    **	be removed. Return success because the end result is the same.
    */
    if (obj!.Team !== this) {
      return true
    }

    /*
    **	If the proper team index was not provided, then find it in the type type class. The
    **	team type class will not be set if the appropriate type could not be found
    **	for this object. This indicates that the object was illegally added. Continue to
    **	process however, since removing this object from the team is a good idea.
    */
    if (typeindex === -1) {
      for (typeindex = 0; typeindex < this.Class.ClassCount; typeindex++) {
        if (this.Class.Class[typeindex] === obj!.Class_Of()) {
          break
        }
      }
    }

    /*
    **	Decrement the counter for the team class. There is now one less of this object type.
    */
    if (typeindex >>> 0 < this.Class.ClassCount) {
      this.Quantity[typeindex]!--
    }

    /*
    **	Actually remove the object from the team. Scan through the team members
    **	looking for the one that matches the one specified. If it is found, it
    **	is unlinked from the member chain. During this scan, a check is made to
    **	ensure that at least one remaining member is still initiated. If not, then
    **	a new team captain must be chosen.
    */
    let initiated = false
    let prev: FootClass | null = null
    let curr = this.Member
    let found = false
    while (curr !== null && (!found || !initiated)) {
      if (curr === obj) {
        if (prev !== null) {
          prev.Member = curr.Member
        } else {
          this.Member = curr.Member
        }
        const temp: FootClass | null = curr.Member
        curr.Member = null
        curr.Team = null
        curr = temp
        this.Total--
        found = true
        this.Risk = (this.Risk - obj.Risk()) | 0
        continue
      }

      /*
      **	If this (remaining) member is initiated, then keep a record of this.
      */
      initiated ||= curr.IsInitiated

      prev = curr
      curr = curr.Member
    }

    /*
    **	If, after removing the team member, there are no initiated members left
    **	in the team, then just make the first remaining member of the team the
    **	team captain. Mark the center location of the team as invalid so that
    **	it will be centered around the captain.
    */
    if (!initiated && this.Member !== null) {
      this.Member.IsInitiated = true
      this.Center = 0
    }

    /*
    **	Must record that the team composition has changed. At the next opportunity,
    **	the team members will be counted and appropriate AI adjustments made.
    */
    this.IsAltered = true
    return true
  }

  /** The target is about to leave the game. */
  Detach(target: number, all: boolean): void {
    /*
    **	If the target to detatch matches the target of this team, then remove
    **	the target from this team's Tar/Nav com and let the chips fall
    **	where they may.
    */
    if (this.Target === target) {
      this.Target = TARGET_NONE
    }
    if (this.MissionTarget === target) {
      this.MissionTarget = TARGET_NONE
    }
  }

  /** The team's turn in each tick: it recruits, gathers, and carries out its list of missions. */
  override AI(): void {
    let desired = 0
    const old_under = this.IsUnderStrength

    /*
    ** If the team has been suspended then we need to check if its time for
    ** us to reactivate the team.  If not, no team logic will be processed
    ** for this team.
    */
    if (this.Suspended) {
      if (!this.SuspendTimer.Expired()) {
        return
      }
      this.Suspended = false
    }

    /*
    **	If this team senses that its composition has been altered, then it should
    **	recalculate the under strength and full strength flags.
    */
    if (this.IsAltered) {
      for (let index = 0; index < this.Class.ClassCount; index++) {
        desired += this.Class.DesiredNum[index]!
      }

      if (this.Total) {
        this.IsFullStrength = this.Total === desired

        /*
        **	Human controlled teams are always considered full strength. This ensures
        **	that no new team members will be recruited and the team won't go into
        **	regroup logic.
        */
        if (this.House.IsHuman) {
          this.IsUnderStrength = false
        } else {
          /*
          **	Reinforcable teams will revert (or snap out of) the under strength
          **	mode when the members transition the magic 1/3 strength threshhold.
          */
          if (this.Class.IsReinforcable) {
            this.IsUnderStrength = this.Total <= Math.trunc(desired / 3)
          } else {
            /*
            **	Teams that are not flagged as reinforcable are never considered under
            **	strength if the team has already started its main mission. This
            **	ensures that once the team has started, it won't dally to pick up
            **	new members.
            */
            this.IsUnderStrength = !this.IsHasBeen
          }
        }
        this.IsAltered = false
      } else {
        this.IsUnderStrength = true
        this.IsFullStrength = false
        this.Center = 0

        /*
        **	A team that exists on the player's side is automatically destroyed
        **	when there are no team members left. This team was created as a
        **	result of reinforcement logic and no longer needs to exist when there
        **	are no more team members.
        */
        if (this.House.IsHuman || this.IsHasBeen) {
          this.Delete()
          return
        }
      }

      /*
      ** If the team has gone from under strength to no longer under
      ** strength than the team needs to reform.
      */
      if (old_under !== this.IsUnderStrength) {
        this.IsReforming = true
      }
    }

    /*
    **	If the team is under strength, then flag it to regroup.
    */
    if (this.IsMoving && this.IsUnderStrength) {
      this.IsMoving = false
      this.CurrentMission = -1
      if (this.Total) {
        this.Calc_Center()

        /*
        ** When a team is badly damaged and needs to regroup it should
        ** pick a friendly building to go and regroup at.  Its first preference
        ** should be somewhere near repair factory.  If it cannot find a repair
        ** factory then it should pick another structure that is friendly to
        ** its side.
        */
        let dest = this.Center
        let max = 0x7FFFFFFF

        for (let index = 0; index < Buildings.Count(); index++) {
          const b = Buildings.Ptr(index)

          if (b !== null && !b.IsInLimbo && b.House === this.House && b.Class.Primary === WEAPON_NONE) {
            let cell = Coord_Cell(b.Center_Coord())
            let dist = Math.imul(Map.Cell_Distance(cell, this.Center), Map.Cell_Threat(cell, this.House.Class.House) + 1)

            if (b.Class.Type === STRUCT_REPAIR) {
              dist >>= 1
            }
            if (dist < max) {
              cell = Safety_Point(this.Member!, this.Center, cell, 2, 4)
              if (cell !== -1) {
                max = dist
                dest = cell
              }
            }
          }
        }

        // Should calculate a regroup location.
        this.Target = As_Target_Cell(dest)
        this.Coordinate_Move()
        return
      } else {
        this.Center = 0
      }
    }

    /*
    **	Flag this team into action when it gets to full strength. Human owned teams are only
    **	used for reinforcement purposes -- always consider them at full strength.
    */
    if (!this.IsMoving && (this.IsFullStrength || this.IsForcedActive)) {
      this.IsMoving = true
      this.IsHasBeen = true
      this.IsUnderStrength = false

      /*
      **	Infantry can do a gesture when they start their mission. Pick
      **	a gesture at random.
      */
      let techno = this.Member
      const doaction = Random_Pick(1, 2) === 1 ? DO_GESTURE1 : DO_GESTURE2
      while (techno !== null) {
        if (!techno.IsInLimbo && techno.What_Am_I() === RTTI_INFANTRY) {
          (techno as InfantryClass).Do_Action(doaction)
        }

        if (this.IsReforming || this.IsForcedActive) {
          techno.IsInitiated = true
        }

        techno = techno.Member
      }
      this.CurrentMission = -1
      this.IsNextMission = true
      this.IsForcedActive = false
    }

    /*
    **	If the team is moving or if there is no center position for
    **	the team, then the center position must be recalculated.
    */
    if (this.IsReforming || this.IsMoving || this.Center === 0) {
      this.Calc_Center()
    }

    /*
    **	Try to recruit members if there is room to do so for this team.
    **	Only try to recruit members for a non player controlled team.
    */
    if (!this.IsMoving || (!this.IsFullStrength && this.Class.IsReinforcable && !this.House.IsHuman)) {
      for (let index = 0; index < this.Class.ClassCount; index++) {
        if (this.Quantity[index]! < this.Class.DesiredNum[index]!) {
          this.Recruit(index)
        }
      }
    }

    /*
    **	If there are no members of the team and the team has reached
    **	full strength at one time, then delete the team.
    */
    if (this.Member === null && this.IsHasBeen) {
      this.Delete()
      return
    }

    /*
    **	If the mission should be advanced to the next entry, then do so at
    **	this time. Various events may cause the mission to advance, but it
    **	all boils down to the following change-mission code.
    */
    if (this.IsMoving && !this.IsReforming && this.IsNextMission) {
      this.IsNextMission = false
      this.CurrentMission++
      if (this.CurrentMission < this.Class.MissionCount) {
        const mission = this.Class.MissionList[this.CurrentMission]!

        this.TimeOut.Set(Math.imul(mission.Argument, TICKS_PER_MINUTE / 10))
        this.Target = TARGET_NONE
        switch (mission.Mission) {
          case TMISSION_MOVECELL:
            this.Assign_Mission_Target(As_Target_Cell((mission.Argument << 16) >> 16))
            break

          case TMISSION_MOVE:
          case TMISSION_UNLOAD:
            this.Assign_Mission_Target(As_Target_Cell(Waypoint_At(mission.Argument)))
            break

          case TMISSION_ATTACKTARCOM:
            this.Assign_Mission_Target(mission.Argument & 0xFFFF)
            break

          default:
            this.Assign_Mission_Target(TARGET_NONE)
            break
        }
      } else {
        this.Delete()
        return
      }
    }

    /*
    **	Perform mission of the team. This depends on the mission list.
    */
    if (this.Member !== null && this.IsMoving && !this.IsReforming && !this.IsUnderStrength) {
      /*
      ** If the current Target has been dealt with but the mission target
      ** has not, then the current target needs to be reset to the mission
      ** target.
      */
      if (!Target_Legal(this.Target)) {
        this.Target = this.MissionTarget
      }

      /*
      **	If the current mission is one that times out, then check for
      **	this case. If it has timed out then advance to the next
      **	mission in the list or disband the team. TMISSION_MOVECELL is not here:
      **	a team whose list comes to it gets no orders any more, and never goes on to the next entry.
      */
      const mission = this.Class.MissionList[this.CurrentMission]!
      switch (mission.Mission) {
        case TMISSION_ATTACKBASE:
          this.Attack_Greatest_Threat(THREAT_BUILDINGS)
          break

        case TMISSION_ATTACKUNITS:
          this.Attack_Greatest_Threat(THREAT_VEHICLES | THREAT_INFANTRY)
          break

        case TMISSION_ATTACKCIVILIANS:
          this.Attack_Greatest_Threat(THREAT_CIVILIANS)
          break

        case TMISSION_ATTACKTARCOM:
        case TMISSION_RAMPAGE:
          this.Attack_Greatest_Threat(THREAT_NORMAL)
          break

        case TMISSION_DEFENDBASE:
          this.Coordinate_Move()
          break

        case TMISSION_UNLOAD:
          this.Coordinate_Unload()
          break

        case TMISSION_MOVE:
          this.Coordinate_Move()
          break

        case TMISSION_RETREAT:
          this.Coordinate_Move()
          break

        case TMISSION_GUARD:
          this.Coordinate_Regroup()
          break

        case TMISSION_LOOP:
          this.CurrentMission = (mission.Argument - 1) | 0
          this.IsNextMission = true
          break
      }

      /*
      **	Check for mission time out condition. If the mission does in fact time out, then
      **	flag it so that the team mission list will advance.
      */
      switch (mission.Mission) {
        case TMISSION_ATTACKBASE:
        case TMISSION_ATTACKUNITS:
        case TMISSION_ATTACKCIVILIANS:
        case TMISSION_RAMPAGE:
        case TMISSION_DEFENDBASE:
        case TMISSION_UNLOAD:
        case TMISSION_RETREAT:
        case TMISSION_GUARD:
          if (this.TimeOut.Expired()) {
            this.IsNextMission = true
          }
          break
      }
    } else {
      if (this.IsMoving) {
        this.IsReforming = !this.Coordinate_Regroup()
      } else {
        this.Coordinate_Move()
      }
    }
  }

  /** Written out four times in the C++ `AI`: a team without a target attacks what its first member finds the greatest threat of this kind. */
  private Attack_Greatest_Threat(method: number): void {
    if (!Target_Legal(this.MissionTarget)) {
      this.Assign_Mission_Target(this.Member!.Greatest_Threat(method))
      if (!Target_Legal(this.MissionTarget)) this.IsNextMission = true
    }
    this.Coordinate_Attack()
  }

  /** A member was damaged. The team may take the attacker as its target. */
  Took_Damage(obj: FootClass | null, result: number, source: TechnoClass | null): void {
    if (result !== RESULT_NONE && !this.Class.IsSuicide) {
      if (!this.IsMoving) {
        // Should run to a better hiding place or disband into a group of hunting units.
      } else {
        if (source !== null && !this.Is_A_Member(source) && this.Member !== null && this.Member.What_Am_I() !== RTTI_AIRCRAFT) {
          if (this.Target !== source.As_Target()) {
            /*
            **	Don't change target if the team's target is one that can fire as well. There is
            **	no point in endlessly shuffling between targets that have firepower.
            */
            if (Target_Legal(this.Target)) {
              const techno = As_Techno(this.Target)

              if (techno !== null && (techno.Class_Of() as TechnoTypeClass).Primary !== WEAPON_NONE) {
                if (techno.In_Range_Coordinate_Int(Cell_Coord(this.Center), 0)) {
                  return
                }
              }
            }
            this.Target = source.As_Target()
          }
        }
      }
    }
  }

  /** Puts an object into the team if it is allowed to join, and returns whether it is a member now. Without `typeindex` its type is looked up. */
  Add(obj: FootClass | null, typeindex: number = -1): boolean {
    if (obj === null || !obj.Strength || (obj.IsInLimbo && !G.ScenarioInit) || obj.In_Radio_Contact() || obj.House !== this.House) {
      return false
    }

    const team = obj.Team

    /*
    **	Trying to add the team member to itself is an error condition. Just return
    **	with success, since the end result is the same.
    */
    if (team === this) {
      return true
    }

    /*
    **	If the object is doing some mission that precludes it from joining
    **	a team then don't add it.
    */
    if (
      obj.Mission === MISSION_STICKY || obj.Mission === MISSION_SLEEP || obj.Mission === MISSION_GUARD_AREA || obj.Mission === MISSION_HUNT || obj.Mission === MISSION_HARVEST
    ) {
      return false
    }

    /*
    **	If this object is part of another team, then check to make sure that it
    **	is permitted to leave the other team in order to join this one. If not,
    **	then no further processing is allowed -- bail.
    */
    if (team !== null && team.Class.RecruitPriority >= this.Class.RecruitPriority) {
      return false
    }

    /*
    **	If the proper team index was not provided, then find it in the type type class.
    **	On the chance that a match could not be found, then it is illegal to add this
    **	object to this team -- return with failure flag.
    */
    if (typeindex === -1) {
      for (typeindex = 0; typeindex < this.Class.ClassCount; typeindex++) {
        if (this.Class.Class[typeindex] === obj.Class_Of()) {
          break
        }
      }
    }

    /*
    **	If the team is already full of this type, then adding the object is not allowed.
    **	Return with a failure flag in this case. A type that was not found is wanted 0 times.
    **	With five types in the team the C++ looks for that behind the arrays.
    */
    if ((this.Quantity[typeindex] ?? 0) >= (this.Class.DesiredNum[typeindex] ?? 0)) {
      return false
    }

    /*
    **	All is ok to add the object to the team, but if the object is already part of
    **	another team, then it must be removed from that team first.
    */
    if (team !== null) {
      team.Remove(obj)
    }

    /*
    **	Actually add the object to the team.
    */
    this.Quantity[typeindex]!++
    obj.IsInitiated = this.Member === null
    obj.Member = this.Member
    this.Member = obj
    obj.Team = this
    this.Total++
    this.Risk = (this.Risk + obj.Risk()) | 0
    if (!this.Center) {
      this.Calc_Center()
    }

    /*
    **	Return with success, since the object was added to the team.
    */
    this.IsAltered = true
    return true
  }

  /** Gives the team another target, and stops the members that are after the old one. Where the old one is none, that is each member without a target or without a destination. */
  Assign_Mission_Target(new_target: number): void {
    /*
    ** First go through and find anyone who is currently targetting
    ** the old mission target and clear their Tarcom.
    */
    let unit = this.Member
    while (unit !== null) {
      const tar = unit.TarCom === this.MissionTarget
      const nav = unit.NavCom === this.MissionTarget
      if (tar || nav) {
        /*
        ** If the unit was doing something related to the team mission
        ** then we kick him into guard mode so that he is easy to change
        ** missions for.
        */
        unit.Assign_Mission(MISSION_GUARD)

        /*
        ** If the unit's navcom is set to the old mission target, then
        ** clear it, so that it will be reset by whatever happens next.
        */
        if (nav) {
          unit.Assign_Destination(TARGET_NONE)
        }

        /*
        ** If the unit's tarcom is set to the old mission target, then
        ** clear it, so that it will be reset by whatever happens next.
        */
        if (tar) {
          unit.Assign_Target(TARGET_NONE)
        }
      }
      unit = unit.Member
    }

    /*
    **	If there is not currently an override on the current mission target
    ** then assign both MissionTarget and Target to the new target.  If
    ** there is an overide, allow the team to keep fighting the overide but
    ** make sure they pick up on the new mission when they are ready.
    */
    if (this.Target === this.MissionTarget || !Target_Legal(this.Target)) {
      this.MissionTarget = this.Target = new_target
    } else {
      this.MissionTarget = new_target
    }
  }

  /** Tells the members that carry others to unload. */
  Coordinate_Unload(): void {
    let unit = this.Member
    let finished = true

    while (unit !== null) {
      this.Coordinate_Conscript(unit)

      if (unit.IsInitiated && !unit.IsInLimbo) {
        if (unit.Cargo.Is_Something_Attached()) {
          /*
          **	Loaner transports will break off of the team at this time. The normal
          **	unload logic for the transport will proceed normally. The rest of the team
          **	members will be in a dormant state until they are unloaded.
          **	Remove clears the transport's Member, so the loop ends with it, and the members behind it get no order this time.
          */
          if (unit.IsALoaner) {
            this.Remove(unit)
            unit.Commence()
            unit.Assign_Mission(MISSION_UNLOAD)
            unit.Assign_Destination(this.Target)
          } else {
            if (unit.Mission !== MISSION_UNLOAD) {
              unit.Assign_Mission(MISSION_UNLOAD)
              unit.Assign_Destination(this.Target)
            }
          }
          finished = false
        }
      }

      unit = unit.Member
    }

    if (finished) {
      this.IsNextMission = true
    }
  }

  /** Calls the members to the center of the team, and returns whether all are there. */
  Coordinate_Regroup(): boolean {
    let unit = this.Member
    let retval = true

    /*
    **	Regroup default logic.
    */
    while (unit !== null) {
      this.Coordinate_Conscript(unit)

      if (unit.IsInitiated && !unit.IsInLimbo) {
        if (unit.Distance_Cell(this.Center) > STRAY_DISTANCE && (unit.Mission !== MISSION_GUARD_AREA || !Target_Legal(unit.TarCom))) {
          if (unit.Mission !== MISSION_MOVE || !Target_Legal(unit.NavCom) || Distance_Cell(As_Cell(unit.NavCom), this.Center) > STRAY_DISTANCE) {
            unit.Assign_Mission(MISSION_MOVE)
            unit.Assign_Destination(As_Target_Cell(this.Center))
          }
          retval = false
        } else {
          /*
          **	This unit has gotten close enough to the team center so that it is
          **	now considered intiated. An initiated unit is considered when calculating
          **	the center of the team.
          */
          unit.IsInitiated = true

          /*
          **	The team is regrouping, so just sit here and wait.
          */
          if (unit.Mission !== MISSION_GUARD_AREA) {
            unit.Assign_Mission(MISSION_GUARD)
            unit.Assign_Destination(TARGET_NONE)
          }
        }
      }

      unit = unit.Member
    }
    return retval
  }

  /** Sends the members against the target. */
  Coordinate_Attack(): void {
    if (!Target_Legal(this.Target)) {
      this.Target = this.MissionTarget
    }

    if (!Target_Legal(this.Target)) {
      this.IsNextMission = true
    } else {
      let unit = this.Member
      while (unit !== null) {
        this.Coordinate_Conscript(unit)

        if (unit.IsInitiated && !unit.IsInLimbo) {
          if (unit.Mission !== MISSION_ATTACK && unit.Mission !== MISSION_ENTER && unit.Mission !== MISSION_CAPTURE) {
            unit.Assign_Mission(MISSION_ATTACK)
            unit.Assign_Target(TARGET_NONE)
            unit.Assign_Destination(TARGET_NONE)
          }

          if (unit.TarCom !== this.Target) {
            unit.Assign_Target(this.Target)
          }
        }

        unit = unit.Member
      }
    }
  }

  /** Sends the members to the target, together. */
  Coordinate_Move(): void {
    let unit = this.Member
    let finished = true

    if (!Target_Legal(this.Target)) {
      this.Target = this.MissionTarget
    }

    if (Target_Legal(this.Target)) {
      if (!this.Lagging_Units()) {
        while (unit !== null) {
          this.Coordinate_Conscript(unit)

          if (unit.IsInitiated && !unit.IsInLimbo) {
            if (unit.What_Am_I() !== RTTI_AIRCRAFT && unit.Distance_Cell(this.Center) > STRAY_DISTANCE) {
              this.IsLagging = true
              finished = false
            } else {
              if (
                Math.trunc(unit.Distance_Target(this.Target) / ICON_LEPTON_W) > STRAY_DISTANCE ||
                (unit.What_Am_I() === RTTI_AIRCRAFT && (unit as AircraftClass).Altitude > 0 && Mission_At(this.Class, this.CurrentMission + 1) !== TMISSION_MOVE)
              ) {
                if (unit.Mission !== MISSION_MOVE) {
                  unit.Assign_Mission(MISSION_MOVE)
                }
                if (unit.NavCom !== this.Target) {
                  unit.Assign_Destination(this.Target)
                }
                finished = false
              } else {
                if (unit.Mission === MISSION_MOVE && !Target_Legal(unit.NavCom)) {
                  unit.Enter_Idle_Mode()
                }
              }
            }
          }

          unit = unit.Member
        }
      } else {
        finished = false
      }
    }

    /*
    **	If all the team members are close enough to the desired destination, then
    **	move to the next mission.
    */
    if (finished && this.IsMoving) {
      this.IsNextMission = true
    }
  }

  /** Calls a new member to the team. It counts as one that has arrived when it is close to the center. */
  Coordinate_Conscript(unit: FootClass | null): void {
    if (unit !== null && !unit.IsInitiated && !unit.IsInLimbo) {
      if (unit.Distance_Cell(this.Center) > STRAY_DISTANCE) {
        if (!Target_Legal(unit.NavCom)) {
          unit.Assign_Mission(MISSION_MOVE)
          unit.Assign_Target(TARGET_NONE)
          unit.Assign_Destination(As_Target_Cell(this.Center))
        }
      } else {
        /*
        **	This unit has gotten close enough to the team center so that it is
        **	now considered intiated. An initiated unit is considered when calculating
        **	the center of the team.
        */
        unit.IsInitiated = true
      }
    }
  }

  /**
   * Sets Center to the average cell of the members that have arrived, and ObjectiveCenter to the cell of the one that is nearest to the target. Both are 0 when there is none.
   * The C++ gets the two by reference, and each call passes these fields.
   */
  Calc_Center(): void {
    let x = 0
    let y = 0
    let dist = 0x7FFFFFFF
    let quantity = 0

    this.ObjectiveCenter = 0
    this.Center = 0

    let unit = this.Member
    while (unit !== null) {
      if (unit.IsInitiated && !unit.IsInLimbo) {
        const c = Coord_Cell(unit.Center_Coord())
        if (unit.Distance_Target(this.Target) < dist) {
          dist = unit.Distance_Target(this.Target)
          this.ObjectiveCenter = c
        }
        x += Cell_X(c)
        y += Cell_Y(c)
        quantity++
      }
      unit = unit.Member
    }
    if (quantity) {
      x = Math.trunc(x / quantity)
      y = Math.trunc(y / quantity)
      this.Center = XY_Cell(x, y)
    }
  }

  /** Looks for objects of one type of the team's list until there are enough, and returns how many joined. */
  Recruit(typeindex: number): number {
    let added = 0 // Total number added to team.

    /*
    **	Quick check to see if recruiting is really allowed for this index or not.
    */
    if (this.Class.DesiredNum[typeindex]! > this.Quantity[typeindex]!) {
      /*
      **	For infantry objects, sweep through the infantry in the game looking for
      **	ones owned by the house that owns the team. When found, try to add.
      */
      if (this.Class.Class[typeindex]!.What_Am_I() === RTTI_INFANTRYTYPE) {
        for (let index = 0; index < Infantry.Count(); index++) {
          const infantry = Infantry.Ptr(index)

          if (infantry.House === this.House && infantry.Class === this.Class.Class[typeindex]) {
            if (this.Add(infantry, typeindex)) {
              added++
            }
          }

          /*
          **	If there is sufficient quantity of this type of object recruited to the
          **	team, then abort further scanning for members.
          */
          if (this.Quantity[typeindex]! >= this.Class.DesiredNum[typeindex]!) {
            break
          }
        }
      }

      if (this.Class.Class[typeindex]!.What_Am_I() === RTTI_UNITTYPE) {
        for (let index = 0; index < Units.Count(); index++) {
          const unit = Units.Ptr(index)

          if (unit.House === this.House && unit.Class === this.Class.Class[typeindex]) {
            if (this.Add(unit, typeindex)) {
              added++

              /*
              **	If a transport is added to the team, the occupants
              **	are added by default.
              */
              let f = unit.Cargo.Attached_Object()
              while (f !== null) {
                this.Add(f)
                f = f.Next as FootClass | null
              }
            }
          }

          /*
          **	If there is sufficient quantity of this type of object recruited to the
          **	team, then abort further scanning for members.
          */
          if (this.Quantity[typeindex]! >= this.Class.DesiredNum[typeindex]!) {
            break
          }
        }
      }
    }

    return added
  }

  Is_A_Member(who: TechnoClass | null): boolean {
    let unit = this.Member
    while (unit !== null) {
      if (unit === who) {
        return true
      }
      unit = unit.Member
    }
    return false
  }

  /** Calls the members that have fallen behind to the one that is nearest to the target, stops the others, and returns whether there are any. */
  Lagging_Units(): boolean {
    let unit = this.Member
    let lag = false

    /*
    ** If the IsLagging bit is not set, then obviously there are no lagging
    ** units.
    */
    if (!this.IsLagging) return false

    /*
    **	Scan through all of the units, searching for units who are having
    ** trouble keeping up with the pack.
    */
    while (unit !== null) {
      if (!unit.IsInLimbo) {
        /*
        ** If we find a unit who has fallen to far away from the center of
        ** the pack, then we need to order that unit to catch up with the
        ** first unit.
        */
        if (unit.Distance_Cell(this.ObjectiveCenter) > STRAY_DISTANCE) {
          if (unit.Mission !== MISSION_MOVE || !Target_Legal(unit.NavCom) || Distance_Cell(As_Cell(unit.NavCom), this.ObjectiveCenter) > STRAY_DISTANCE) {
            unit.Assign_Mission(MISSION_MOVE)
            unit.Assign_Destination(As_Target_Cell(this.ObjectiveCenter))
          }
          lag = true
        } else {
          /*
          ** We need to order all of the other units to hold there
          ** position until all lagging units catch up.
          */
          unit.Assign_Mission(MISSION_GUARD)
          unit.Assign_Destination(TARGET_NONE)
        }
      }
      unit = unit.Member
    }

    /*
    ** Once we have handled the loop we know whether there are any lagging
    ** units or not.
    */
    this.IsLagging = lag
    return lag
  }
}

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

// Translated to TypeScript and changed: INFANTRY.CPP and its header.

import {
  ACTION_ATTACK, ACTION_CAPTURE, ACTION_ENTER, ACTION_MOVE, ACTION_NONE, ACTION_SABOTAGE, ACTION_SELF, AIRCRAFT_TRANSPORT, ANIM_ART_EXP1, ANIM_CHEM_BALL,
  ANIM_NAPALM1, CLOAKED, CONQUER_PATH_MAX, DIR_N, DIR_S, DO_CRAWL, DO_EXPLOSION2_DEATH, DO_EXPLOSION_DEATH, DO_FIRE_DEATH, DO_FIRE_PRONE, DO_FIRE_WEAPON, DO_GESTURE1,
  DO_GESTURE2, DO_GET_UP, DO_GRENADE_DEATH, DO_GUN_DEATH, DO_IDLE1, DO_IDLE2, DO_KICK_DEATH, DO_LIE_DOWN, DO_NOTHING, DO_ON_GUARD, DO_PRONE, DO_PUNCH_DEATH,
  DO_READY_WEAPON, DO_SALUTE1, DO_SALUTE2, DO_STAND_GUARD, DO_STAND_READY, DO_WALK, FACING_COUNT, FACING_N, FACING_NONE, FACING_NW, FEAR_ANXIOUS, FEAR_MAXIMUM,
  FEAR_PANIC, FEAR_SCARED, FIRE_CLOAKED, FIRE_ILLEGAL, FIRE_MOVING, FIRE_OK, FIRE_REARM, FootClass_PATH_RETRY, G, GAME_NORMAL, HOUSE_GOOD, HOUSE_NONE,
  INFANTRY_C10, INFANTRY_E2, INFANTRY_E4, INFANTRY_E5, INFANTRY_E7, INFANTRY_MOEBIUS, INFANTRY_NONE, INFANTRY_RAMBO, KIND_INFANTRY, LAND_TIBERIUM,
  MAP_CELL_TOTAL, MARK_CHANGE, MARK_DOWN, MARK_UP, MISSION_ATTACK, MISSION_CAPTURE, MISSION_ENTER, MISSION_GUARD, MISSION_GUARD_AREA, MISSION_HUNT,
  MISSION_MOVE, MISSION_NONE, MISSION_SABOTAGE, MOVE_CLOAK, MOVE_DESTROYABLE, MOVE_MOVING_BLOCK, MOVE_NO, MOVE_OK, MOVE_TEMP, OVERLAY_NONE, RADIO_ATTACH,
  RADIO_CAN_LOAD, RADIO_DOCKING, RADIO_HELLO, RADIO_IM_IN, RADIO_KICK, RADIO_NEGATIVE, RADIO_OVER_OUT, RADIO_PREPARE_TO_BOX, RADIO_PUNCH, RADIO_REDRAW,
  RADIO_ROGER, RADIO_STATIC, RADIO_UNLOADED, RESULT_DESTROYED, RESULT_NONE, RTTI_AIRCRAFT, RTTI_BUILDING, RTTI_INFANTRY, RTTI_TERRAIN, RTTI_UNIT,
  SHAPE_BUFFER_SIZE, SPEED_FOOT, STRUCT_EYE, TARGET_NONE, THREAT_AIR, THREAT_BUILDINGS, THREAT_CAPTURE, THREAT_INFANTRY, TICKS_PER_SECOND, TXT_TECHNICIAN,
  VOC_ACKNOWL, VOC_AFFIRM, VOC_AWAIT, VOC_COMMANDER, VOC_EXCELLENT3, VOC_GIRL_OKAY, VOC_GIRL_YEAH, VOC_GUY_OKAY, VOC_GUY_YEAH, VOC_HELLO, VOC_HMMM, VOC_MOVEOUT,
  VOC_NO_PROB, VOC_OF_COURSE, VOC_QUIP1, VOC_RAMBO_CMON, VOC_RAMBO_COMIN, VOC_RAMBO_LAUGH, VOC_RAMBO_LEFTY, VOC_RAMBO_NOPROB, VOC_RAMBO_ONIT, VOC_RAMBO_PRESENT,
  VOC_RAMBO_ROCK, VOC_RAMBO_TUFF, VOC_RAMBO_UGOTIT, VOC_RAMBO_YEA, VOC_RAMBO_YELL, VOC_RAMBO_YES, VOC_RAMBO_YO, VOC_READY, VOC_REPORT, VOC_RIGHT_AWAY,
  VOC_ROGER, VOC_SCOLD, VOC_SCREAM1, VOC_SCREAM5, VOC_UGOTIT, VOC_YELL1, VOC_YES, VOC_YESSIR, VOC_YESYES, WARHEAD_AP, WARHEAD_FEEDME, WARHEAD_FIRE,
  WARHEAD_FIST, WARHEAD_FOOT, WARHEAD_HE, WARHEAD_HEADBUTT, WARHEAD_HOLLOW_POINT, WARHEAD_LASER, WARHEAD_PB, WARHEAD_SA, WARHEAD_SPORE, WEAPON_GRENADE,
  WEAPON_NONE, WEAPON_RIFLE, XYP_COORD, AnimClass, BulletTypeClass, CellClass, FootClass, HouseTypeClass, InfantryTypeClass, MissionClass, OverlayTypeClass,
  TCountDownTimerClass, TechnoClass, TriggerClass, Adjacent_Cell, Adjacent_Coord, As_Building, As_Cell, As_Coord, As_Target_Cell, As_Techno, Build_Target,
  Cell_Coord, Coord_Add, Coord_Cell, Coord_Move, Coord_Spillage_List, Coord_X, Coord_Y, Desired_Facing8, Dir_Facing, Direction8, Explosion_Damage, Facing_Dir,
  Fixed_To_Cardinal, Ground, Infantry, Lepton_To_Cell, Map, Options, Random_Pick, Sim_Random_Pick, Sound_Effect_Voctype_Coordinate_Int, Special,
  StoppingCoordAbs, Target_Legal, Tokens, Undrawn, WWGetPrivateProfileEntries, WWGetPrivateProfileString, Weapons, atoi, type AircraftClass, type BuildingClass,
  type BulletClass, type ObjectClass, type RadioClass, type Ref, type TerrainClass, type UnitClass,
} from './all.ts'

/**
 * What a kick and a punch do. The C++ draws the index from 0 to 2, one too far, and reads what lies behind: in the original program that is
 * the first punch behind the kicks, and the first number of MasterDoControls, 1, behind the punches. Nothing sends either: see IsBoxing.
 */
const Infantry_Kick_Damage: readonly number[] = [10, 15, 4]
const Infantry_Punch_Damage: readonly number[] = [4, 7, 1]

/** DoStruct of DEFINES.H: how an infantry action is played. */
export interface DoStruct {
  readonly Interrupt: boolean
  readonly IsMobile: boolean
  readonly RandomStart: boolean
  readonly Rate: number
}

export class InfantryClass extends FootClass {
  Class: InfantryTypeClass = null!
  /*
  **	If the infantry is undergoing some choreographed animation sequence, then
  **	this holds the particular sequence number. The frame of animation is kept
  **	track of by the regular frame tracking system. When performing an animation
  **	sequence, the infantry cannot perform anything else (even move).
  */
  Doing: number = 0 // DoType, 1 byte
  /*
  **	Certain infantry will either perform some comment or say something after an
  **	amount of time has expired subsequent to a significant event. This is the
  **	timer that counts down.
  */
  Comment = new TCountDownTimerClass()
  /*
  **	If this civilian is actually a technician, then this flag will be true.
  **	It should only be set for the civilian type infantry. Typically, the
  **	technician appears after a building is destroyed.
  */
  IsTechnician: boolean = false
  /*
  **	If the infantry just performed some feat, then it may respond with an action.
  **	This flag will be true if an action is to be performed when the Comment timer
  **	has expired.
  */
  IsStoked: boolean = false
  /*
  **	This flag indicates if the infantry unit is prone. Prone infantry become that way
  **	when they are fired upon. Infantry in the prone position are less vulnerable to
  **	combat.
  */
  IsProne: boolean = false
  /** For hand-to-hand combat, which the original was built without. Nothing asks for it. */
  IsBoxing: boolean = false
  /*
  **	The fear rating of this infantry unit. The more afraid the infantry, the more
  **	likely it is to panic and seek cover.
  */
  Fear: number = 0 // 8 bits, no sign

  /** By one of 32 facings: which of the 8 drawn ones is shown. */
  static HumanShape = Int32Array.of(0, 0, 7, 7, 7, 7, 6, 6, 6, 6, 5, 5, 5, 5, 5, 4, 4, 4, 3, 3, 3, 3, 2, 2, 2, 2, 1, 1, 1, 1, 1, 0)

  /** By DoType: whether another action may take its place, and how many ticks a frame lasts. */
  static readonly MasterDoControls: readonly DoStruct[] = [
    { Interrupt: true, IsMobile: false, RandomStart: false, Rate: 0 }, // DO_STAND_READY
    { Interrupt: true, IsMobile: false, RandomStart: false, Rate: 0 }, // DO_STAND_GUARD
    { Interrupt: true, IsMobile: false, RandomStart: false, Rate: 0 }, // DO_PRONE
    { Interrupt: true, IsMobile: true, RandomStart: true, Rate: 2 }, // DO_WALK
    { Interrupt: true, IsMobile: false, RandomStart: false, Rate: 1 }, // DO_FIRE_WEAPON
    { Interrupt: false, IsMobile: true, RandomStart: false, Rate: 2 }, // DO_LIE_DOWN
    { Interrupt: true, IsMobile: true, RandomStart: true, Rate: 2 }, // DO_CRAWL
    { Interrupt: false, IsMobile: false, RandomStart: false, Rate: 3 }, // DO_GET_UP
    { Interrupt: true, IsMobile: false, RandomStart: false, Rate: 1 }, // DO_FIRE_PRONE
    { Interrupt: true, IsMobile: false, RandomStart: false, Rate: 2 }, // DO_IDLE1
    { Interrupt: true, IsMobile: false, RandomStart: false, Rate: 2 }, // DO_IDLE2
    { Interrupt: false, IsMobile: false, RandomStart: false, Rate: 2 }, // DO_ON_GUARD
    { Interrupt: true, IsMobile: false, RandomStart: false, Rate: 2 }, // DO_FIGHT_READY
    { Interrupt: false, IsMobile: false, RandomStart: false, Rate: 2 }, // DO_PUNCH
    { Interrupt: false, IsMobile: false, RandomStart: false, Rate: 2 }, // DO_KICK
    { Interrupt: false, IsMobile: false, RandomStart: false, Rate: 2 }, // DO_PUNCH_HIT1
    { Interrupt: false, IsMobile: false, RandomStart: false, Rate: 2 }, // DO_PUNCH_HIT2
    { Interrupt: false, IsMobile: false, RandomStart: false, Rate: 1 }, // DO_PUNCH_DEATH
    { Interrupt: false, IsMobile: false, RandomStart: false, Rate: 2 }, // DO_KICK_HIT1
    { Interrupt: false, IsMobile: false, RandomStart: false, Rate: 2 }, // DO_KICK_HIT2
    { Interrupt: false, IsMobile: false, RandomStart: false, Rate: 1 }, // DO_KICK_DEATH
    { Interrupt: false, IsMobile: false, RandomStart: false, Rate: 2 }, // DO_READY_WEAPON
    { Interrupt: false, IsMobile: false, RandomStart: false, Rate: 2 }, // DO_GUN_DEATH
    { Interrupt: false, IsMobile: false, RandomStart: false, Rate: 2 }, // DO_EXPLOSION_DEATH
    { Interrupt: false, IsMobile: false, RandomStart: false, Rate: 2 }, // DO_EXPLOSION2_DEATH
    { Interrupt: false, IsMobile: false, RandomStart: false, Rate: 2 }, // DO_GRENADE_DEATH
    { Interrupt: false, IsMobile: false, RandomStart: false, Rate: 2 }, // DO_FIRE_DEATH
    { Interrupt: false, IsMobile: false, RandomStart: false, Rate: 2 }, // DO_GESTURE1
    { Interrupt: false, IsMobile: false, RandomStart: false, Rate: 2 }, // DO_SALUTE1
    { Interrupt: false, IsMobile: false, RandomStart: false, Rate: 2 }, // DO_GESTURE2
    { Interrupt: false, IsMobile: false, RandomStart: false, Rate: 2 }, // DO_SALUTE2
    { Interrupt: true, IsMobile: false, RandomStart: false, Rate: 2 }, // DO_PULL_GUN
    { Interrupt: true, IsMobile: false, RandomStart: false, Rate: 2 }, // DO_PLEAD
    { Interrupt: true, IsMobile: false, RandomStart: false, Rate: 2 }, // DO_PLEAD_DEATH
  ]

  /** C++ new: null when the heap is full. The C++ then does not evaluate the arguments: where one draws a random number, the caller asks Infantry.Avail() first. */
  static New(classid: number, house: number): InfantryClass | null {
    const object = Infantry.Allocate()
    if (object === null) return null
    object.IsActive = true
    object.Construct_Infantry(classid, house)
    return object
  }

  Construct_Infantry(classid: number, house: number): void {
    this.Construct_Foot(house)
    this.Class = InfantryTypeClass.As_Reference(classid)
    this.Comment.Set(0)

    /*
    **	For two shooters, clear out the second shot flag -- it will be set the first time
    **	the object fires. For non two shooters, set the flag since it will never be cleared
    **	and the second shot flag tells the system that normal rearm times apply -- this is
    **	what is desired for non two shooters.
    */
    if (this.Class.IsTwoShooter) {
      this.IsSecondShot = false
    } else {
      this.IsSecondShot = true
    }
    this.Doing = DO_NOTHING
    this.Fear = 0 // Starts completely brave.
    this.IsProne = false
    this.IsStoked = false
    this.IsBoxing = false
    this.IsTechnician = false
    this.Strength = this.Class.MaxStrength

    /*
    **	Civilians carry much less ammo than soldiers do.
    */
    this.Ammo = this.Class.MaxAmmo
  }

  Destruct_Infantry(): void {
    if (G.GameActive && this.Class !== null) {
      this.Limbo()
    }
    if (G.GameActive && this.Team !== null) this.Team.Remove(this)
    this.Destruct_Foot()
  }

  /** C++ delete. A second time only the destructor of FootClass runs, as with a vehicle. */
  override Delete(): void {
    if (!this.IsActive) return this.Destruct_Foot()
    this.Destruct_Infantry()
    this.IsActive = false
    Infantry.Free(this)
  }

  override What_Am_I(): number {
    return this.IsActive ? RTTI_INFANTRY : super.What_Am_I()
  }

  /** The C++ also makes and deletes one object here, only to learn where its table of virtual functions is. */
  static override Init(): void {
    Infantry.Free_All()
  }

  override Assign_Destination(target: number): void {
    /*
    **	Special flag so that infantry will start heading in the right direction immediately.
    */
    if (Target_Legal(target)) {
      this.Stop_Driver()
    }

    /*
    **	When telling an infantry soldier to move to a location twice, then this
    **	means that movement is more important than safety. Get up and run!
    */
    if (this.House.IsHuman && Target_Legal(target) && this.NavCom === target && this.IsProne && !this.Class.IsFraidyCat) {
      this.Do_Action(DO_GET_UP)
    }

    /*
    **	Handle entry logic here.
    */
    if (this.Mission === MISSION_ENTER || this.MissionQueue === MISSION_ENTER) {
      /*
      **	If not already in radio contact (presumed with the transport), then
      **	either try to establish contact if allowed, or just move close and
      **	wait until radio contact can be established.
      */
      if (!this.In_Radio_Contact()) {
        const techno = As_Techno(target)

        if (techno !== null) {
          /*
          **	Determine if the transport is already in radio contact. If so, then just move
          **	toward the transport and try to establish contact at a later time.
          */
          if (techno.In_Radio_Contact()) {
            this.ArchiveTarget = target
          } else {
            if (this.Transmit_Message_Radiomessagetype_Radio(RADIO_HELLO, techno) === RADIO_ROGER) {
              if (this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_DOCKING) !== RADIO_ROGER) {
                this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_OVER_OUT)
                this.Assign_Mission(MISSION_MOVE)
              }
            } else {
              this.Assign_Mission(MISSION_MOVE)
            }
          }
        }
      } else {
        this.Path[0] = FACING_NONE
      }
    } else {
      this.Path[0] = FACING_NONE
    }
    super.Assign_Destination(target)
  }

  override Is_Infantry(): boolean {
    return this.IsActive
  }

  override Class_Of(): InfantryTypeClass {
    return this.Class
  }

  /** As a number of a text. */
  override Full_Name(): number {
    if (this.IsTechnician) {
      return TXT_TECHNICIAN
    }
    return this.Class.Full_Name()
  }

  override Fire_Coord(which: number): number {
    if (this.Class.Type === INFANTRY_E4) {
      return this.Coord // special case for flame thrower guy
    } else {
      return Coord_Add(this.Coord, XYP_COORD(0, -5))
    }
  }

  override Unlimbo(coord: number, facing: number = DIR_N): boolean {
    /*
    **	Make sure that the infantry start in a legal position on the map.
    */
    coord = Map.Cell(Coord_Cell(coord)).Closest_Free_Spot(coord, G.ScenarioInit !== 0)
    if (coord === 0) {
      return false
    }

    if (super.Unlimbo(coord, facing)) {
      /*
      **	Ensure that the owning house knows about the
      **	new object.
      */
      this.House.IScan |= 1 << this.Class.Type
      this.House.ActiveIScan |= 1 << this.Class.Type

      /*
      **	If there is no sight range, then this object isn't discovered by the player unless
      **	it actually appears in a cell mapped by the player.
      */
      if (this.Class.SightRange === 0) {
        this.IsDiscoveredByPlayer = false
      }

      this.Set_Occupy_Bit_Coordinate(coord)
      return true
    }
    return false
  }

  override Limbo(): boolean {
    if (!this.IsInLimbo) {
      this.Stop_Driver()

      this.Clear_Occupy_Bit_Coordinate(this.Coord)
    }
    return super.Limbo()
  }

  override Detach(target: number, all: boolean): void {
    if (this.TarCom === target) {
      this.IsFiring = false
    }
    super.Detach(target, all)
  }

  override Overlap_List(): readonly number[] | null {
    return Coord_Spillage_List(this.Coord, 24 + (this.Doing > DO_WALK || this.IsSelected ? 12 : 0))
  }

  override Draw_It(x: number, y: number, window: number): void {
    throw new Undrawn('InfantryClass::Draw_It')
  }

  override Look(incremental: boolean = false): void {
    if (!this.IsInLimbo) {
      if (this.IsOwnedByPlayer) {
        const sight = this.Class.SightRange // Number of cells to sight.

        if (sight) {
          Map.Sight_From(Coord_Cell(this.Coord), sight, incremental)
        }
      }
    }
  }

  override Response_Select(): void {
    let response: number
    if (this.Class.Type === INFANTRY_RAMBO) {
      const _response = [VOC_RAMBO_YEA, VOC_RAMBO_YES, VOC_RAMBO_YO]
      response = _response[Sim_Random_Pick(0, _response.length - 1)]!
    } else {
      if (this.Class.IsCivilian) {
        if (this.Class.Type === INFANTRY_MOEBIUS) {
          const _response = [VOC_YES, VOC_COMMANDER, VOC_HELLO, VOC_HMMM]
          response = _response[Sim_Random_Pick(0, _response.length - 1)]!
        } else {
          if (this.Class.IsFemale) {
            response = VOC_GIRL_YEAH
          } else {
            response = VOC_GUY_YEAH
          }
        }
      } else {
        const _response = [VOC_ACKNOWL, VOC_REPORT, VOC_REPORT, VOC_YESSIR, VOC_YESSIR, VOC_READY, VOC_AWAIT]
        response = _response[Sim_Random_Pick(0, _response.length - 1)]!
      }
    }
    if (G.AllowVoice) {
      Sound_Effect_Voctype_Coordinate_Int(response, 0, Infantry.ID(this) + 1)
    }
  }

  override Response_Move(): void {
    let response: number
    if (this.Class.Type === INFANTRY_RAMBO) {
      const _response = [VOC_RAMBO_UGOTIT, VOC_RAMBO_ONIT, VOC_RAMBO_NOPROB]
      response = _response[Sim_Random_Pick(0, _response.length - 1)]!
    } else {
      if (this.Class.IsCivilian) {
        if (this.Class.Type === INFANTRY_MOEBIUS) {
          const _response = [VOC_OF_COURSE, VOC_YESYES]
          response = _response[Sim_Random_Pick(0, _response.length - 1)]!
        } else {
          if (this.Class.IsFemale) {
            response = VOC_GIRL_OKAY
          } else {
            response = VOC_GUY_OKAY
          }
        }
      } else {
        const _response = [VOC_MOVEOUT, VOC_MOVEOUT, VOC_MOVEOUT, VOC_ROGER, VOC_RIGHT_AWAY, VOC_UGOTIT, VOC_AFFIRM, VOC_AFFIRM]
        response = _response[Sim_Random_Pick(0, _response.length - 1)]!
      }
    }
    if (G.AllowVoice) {
      Sound_Effect_Voctype_Coordinate_Int(response, 0, Infantry.ID(this) + 1)
    }
  }

  override Response_Attack(): void {
    let response: number
    if (this.Class.Type === INFANTRY_RAMBO) {
      const _response = [VOC_RAMBO_NOPROB, VOC_RAMBO_UGOTIT, VOC_RAMBO_NOPROB, VOC_RAMBO_ONIT]
      response = _response[Sim_Random_Pick(0, _response.length - 1)]!
    } else {
      if (this.Class.IsCivilian) {
        if (this.Class.IsFemale) {
          response = VOC_GIRL_OKAY
        } else {
          response = VOC_GUY_OKAY
        }
      } else {
        const _response = [VOC_RIGHT_AWAY, VOC_AFFIRM, VOC_AFFIRM, VOC_UGOTIT, VOC_NO_PROB, VOC_YESSIR, VOC_YESSIR, VOC_YESSIR]
        response = _response[Sim_Random_Pick(0, _response.length - 1)]!
      }
    }

    if (G.AllowVoice) {
      Sound_Effect_Voctype_Coordinate_Int(response, 0, Infantry.ID(this) + 1)
    }
  }

  override Active_Click_With_Actiontype_Object(action: number, object: ObjectClass | null): void {
    if (this.What_Action_Object(object) !== action) {
      // Never: each one is asked for his own answer first
      switch (action) {
        case ACTION_SABOTAGE:
        case ACTION_CAPTURE:
          action = ACTION_ATTACK
          break

        case ACTION_ENTER:
          action = ACTION_MOVE
          break

        default:
          action = ACTION_NONE
          break
      }
    }

    super.Active_Click_With_Actiontype_Object(action, object)
  }

  Made_A_Kill(): number {
    if (this.Class.Type === INFANTRY_RAMBO || Random_Pick(0, 5) < this.Crew.Kills) {
      this.IsStoked = true
      this.Comment.Set(TICKS_PER_SECOND * 2)
    }
    return this.Crew.Made_A_Kill()
  }

  override What_Action_Object(object: ObjectClass | null): number {
    let action = super.What_Action_Object(object)

    /*
    **	First see if it's a commando, and if he's attacking a building, have him return ACTION_SABOTAGE instead
    */
    if (this.Class.Type === INFANTRY_RAMBO && action === ACTION_ATTACK && object!.What_Am_I() === RTTI_BUILDING) {
      return ACTION_SABOTAGE
    }

    /*
    **	There is no self-select action available for infantry types.
    */
    if (action === ACTION_SELF) {
      action = ACTION_NONE
    }

    /*
    **	Check to see if it can enter a transporter.
    */
    if (
      this.House.Is_Ally_Object(object) &&
      this.IsOwnedByPlayer &&
      object!.Is_Techno() &&
      this.Transmit_Message_Radiomessagetype_Radio(RADIO_CAN_LOAD, object as TechnoClass) === RADIO_ROGER
    ) {
      action = ACTION_ENTER
    }

    if (this.Class.IsCapture && action === ACTION_ATTACK) {
      if (
        object!.Owner() !== this.Owner() &&
        ((object!.What_Am_I() === RTTI_AIRCRAFT && (object as AircraftClass).Pip_Count() === 0 && (object as AircraftClass).Class.Type === AIRCRAFT_TRANSPORT) ||
          (object!.What_Am_I() === RTTI_BUILDING &&
            (object as BuildingClass).Class.IsCaptureable &&
            (G.GameToPlay !== GAME_NORMAL || (object as BuildingClass).Class.Type !== STRUCT_EYE || G.Scenario < 13)))
      ) {
        action = ACTION_CAPTURE
      } else {
        if (this.Class.Primary === WEAPON_NONE) {
          action = ACTION_NONE
        }
      }
    }
    return action
  }

  override What_Action_Cell(cell: number): number {
    return super.What_Action_Cell(cell)
  }

  override Assign_Mission(order: number): void {
    if (order === MISSION_SABOTAGE) {
      Sound_Effect_Voctype_Coordinate_Int(VOC_RAMBO_PRESENT, this.Coord)
    }

    this.IsBoxing = false
    super.Assign_Mission(order)
  }

  override Fire_At(target: number, which: number = 0): BulletClass | null {
    this.IsFiring = false

    const bullet = super.Fire_At(target, which)
    if (bullet !== null) {
      /*
      **	For fraidycat infantry that run out of ammo, always go into
      **	a maximum fear state at that time.
      */
      if (this.Class.IsFraidyCat && !this.Ammo) {
        this.Fear = FEAR_MAXIMUM
        if (this.Mission === MISSION_ATTACK || this.Mission === MISSION_HUNT) {
          this.Assign_Mission(MISSION_GUARD)
        }
      }

      const weapon = which === 0 ? Weapons[this.Class.Primary]! : Weapons[this.Class.Secondary]! // Never: no soldier has a second weapon
      Sound_Effect_Voctype_Coordinate_Int(weapon.Sound, this.Coord)
    }
    return bullet
  }

  override Take_Damage(damage: Ref<number>, distance: number, warhead: number, source: TechnoClass | null = null): number {
    this.IsFiring = false

    /*
    **	Prone infantry take only half damage.
    */
    if (this.IsProne && damage.Value) {
      damage.Value >>= 1
    }

    let res = super.Take_Damage(damage, distance, warhead, source)

    /*
    **	Flame thrower guys take more damage because of the exposed pilot light
    **	on their flame gun.
    */
    if (damage.Value && res !== RESULT_DESTROYED && this.Class.Type === INFANTRY_E4) {
      damage.Value = 5
      const newres = super.Take_Damage(damage, distance, warhead, source)
      res = Math.max(res, newres)
    }

    if (res === RESULT_NONE) return res

    if (res === RESULT_DESTROYED) {
      this.Death_Announcement(source)
      this.Stop_Driver()
      this.Stun()
      this.Mission = MISSION_NONE
      this.Assign_Mission(MISSION_GUARD)
      this.Commence()

      /*
      **	Flame thrower infantry always go out with a bang.
      */
      if (this.Class.Type === INFANTRY_E4) {
        AnimClass.New(ANIM_NAPALM1, this.Coord)
        Explosion_Damage(this.Coord, 80, null, WARHEAD_FIRE)
      }

      if (this.Class.Type === INFANTRY_E2) {
        AnimClass.New(ANIM_ART_EXP1, this.Coord)
        Explosion_Damage(this.Coord, 30, null, WARHEAD_HE)
      }

      if (this.Class.Type === INFANTRY_E5) {
        AnimClass.New(ANIM_CHEM_BALL, this.Coord)
        Explosion_Damage(this.Coord, 80, null, WARHEAD_HE)
      }

      let sound: number
      let altsound: number
      if (this.Class.Type === INFANTRY_RAMBO) {
        sound = VOC_RAMBO_YELL
        altsound = sound
      } else {
        sound = Sim_Random_Pick(VOC_SCREAM1, VOC_SCREAM5)
        altsound = VOC_YELL1
      }

      /*
      **	The type of warhead determines the animation the infantry
      **	will perform when killed.
      */
      switch (warhead) {
        case WARHEAD_FEEDME:
          if (source !== null) {
            source.Strength += 30
            if (source.Strength > source.Class_Of().MaxStrength) {
              source.Strength = source.Class_Of().MaxStrength
            }
          }
        // Fall thru to WARHEAD_SA:

        case WARHEAD_HEADBUTT:
        case WARHEAD_SPORE:
        case WARHEAD_HOLLOW_POINT:
        case WARHEAD_SA:
          Sound_Effect_Voctype_Coordinate_Int(sound, this.Coord)
          this.Do_Action(DO_GUN_DEATH, true)
          break

        case WARHEAD_HE:
          Sound_Effect_Voctype_Coordinate_Int(sound, this.Coord)
          this.Do_Action(DO_EXPLOSION_DEATH, true)
          break

        case WARHEAD_AP:
          Sound_Effect_Voctype_Coordinate_Int(sound, this.Coord)
          this.Do_Action(DO_GRENADE_DEATH, true)
          break

        case WARHEAD_PB:
        case WARHEAD_LASER:
        case WARHEAD_FIRE:
          Sound_Effect_Voctype_Coordinate_Int(altsound, this.Coord)
          this.Do_Action(DO_FIRE_DEATH, true)
          break

        // Never: nobody boxes, in the original neither
        case WARHEAD_FIST:
          Sound_Effect_Voctype_Coordinate_Int(sound, this.Coord)
          this.Do_Action(DO_PUNCH_DEATH, true)
          break

        // Never: nobody boxes, in the original neither
        case WARHEAD_FOOT:
          Sound_Effect_Voctype_Coordinate_Int(sound, this.Coord)
          this.Do_Action(DO_KICK_DEATH, true)
          break
      }

      return res
    }

    /*
    **	When infantry gets hit, it gets scared.
    */
    if (source !== null) {
      this.Scatter(source.Coord)
    }

    if (source !== null && this.Fear < FEAR_SCARED) {
      if (this.Class.IsFraidyCat) {
        this.Fear = FEAR_PANIC
      } else {
        this.Fear = FEAR_SCARED
      }
    } else {
      let morefear = FEAR_ANXIOUS
      if (this.Health_Ratio() > 0x0080) morefear = (morefear / 4) | 0
      this.Fear = Math.min(this.Fear + morefear, FEAR_MAXIMUM)
    }
    return res
  }

  override As_Target(): number {
    return this.IsActive ? Build_Target(KIND_INFANTRY, Infantry.ID(this)) : super.As_Target()
  }

  override Can_Fire(target: number, which: number = 0): number {
    /*
    **	Don't allow firing if the turret is not ready.
    */
    if (this.IsFiring) return FIRE_REARM

    /*
    **	The target must still be legal.
    */
    if (!Target_Legal(target)) {
      return FIRE_ILLEGAL
    }

    /*
    **	If this unit cannot fire while moving, then bail.
    */
    if ((this.IsDriving && Special.IsDefenderAdvantage) || (this.Doing !== DO_NOTHING && !InfantryClass.MasterDoControls[this.Doing]!.Interrupt)) {
      return FIRE_MOVING
    }

    /*
    ** If we're moving, but not facing the right direction, then exit.
    */
    if (!Special.IsDefenderAdvantage && this.IsDriving) {
      const diff = this.PrimaryFacing.Difference(this.Direction_Target(this.TarCom))
      if (Math.abs(diff) >= 32) {
        return FIRE_MOVING
      }
    }

    return super.Can_Fire(target, which)
  }

  override Assign_Target(target: number): void {
    this.Path[0] = FACING_NONE
    super.Assign_Target(target)

    /*
    **	If this is an infantry that can only capture, then also assign its destination to the
    **	target specified.
    */
    if (!Target_Legal(this.NavCom) && this.Class.IsCapture && this.Class.Primary === WEAPON_NONE) {
      const building = As_Building(target)
      if (building !== null && building.Class.IsCaptureable && (G.GameToPlay !== GAME_NORMAL || (building.Class.Type !== STRUCT_EYE && G.Scenario < 13))) {
        this.Assign_Destination(target)
      }
    }
  }

  override Receive_Message(from: RadioClass | null, message: number, param: Ref<number>): number {
    if (!this.IsActive) return super.Receive_Message(from, message, param)

    switch (message) {
      case RADIO_OVER_OUT:
        break

      /*
      **	Request a fisticuff fight.
      */
      // Never: nobody boxes, in the original neither
      case RADIO_PREPARE_TO_BOX:
        if (this.Contact_With_Whom() === from) {
          this.Do_Action(DO_ON_GUARD, true)
          this.Assign_Target(this.Contact_With_Whom()!.As_Target())
          return RADIO_ROGER
        }
        return RADIO_NEGATIVE

      /*
      **	Just received a kick! Take some damage.
      */
      // Never: nobody boxes, in the original neither
      case RADIO_KICK: {
        const damage = { Value: Infantry_Kick_Damage[Random_Pick(0, 2)]! }
        if (this.Take_Damage(damage, 0, WARHEAD_FOOT, this) === RESULT_DESTROYED) return RADIO_STATIC
        return RADIO_ROGER
      }

      /*
      **	Just received a punch! Take some damage.
      */
      // Never: nobody boxes, in the original neither
      case RADIO_PUNCH: {
        const damage = { Value: Infantry_Punch_Damage[Random_Pick(0, 2)]! }
        if (this.Take_Damage(damage, 0, WARHEAD_FIST, this) === RESULT_DESTROYED) return RADIO_STATIC
        return RADIO_ROGER
      }
    }
    return super.Receive_Message(from, message, param)
  }

  override Rearm_Delay(second: boolean = true): number {
    return super.Rearm_Delay(second)
  }

  Set_Occupy_Bit_Coordinate(coord: number): void {
    this.Set_Occupy_Bit_Cell_Int(Coord_Cell(coord), CellClass.Spot_Index(coord))
  }

  Set_Occupy_Bit_Cell_Int(cell: number, spot_index: number): void {
    const cellptr = Map.Cell(cell)

    /*
    ** Set the occupy position for the spot that we passed in
    */
    cellptr.Flag |= 1 << spot_index

    /*
    ** Record the type of infantry that now owns the cell
    */
    cellptr.InfType = this.Owner()
  }

  Clear_Occupy_Bit_Coordinate(coord: number): void {
    this.Clear_Occupy_Bit_Cell_Int(Coord_Cell(coord), CellClass.Spot_Index(coord))
  }

  Clear_Occupy_Bit_Cell_Int(cell: number, spot_index: number): void {
    const cellptr = Map.Cell(cell)

    /*
    ** Clear the occupy bit for the infantry in that cell
    */
    cellptr.Flag &= ~(1 << spot_index)

    /*
    ** If he was the last infantry recorded in the cell then
    ** remove the infantry ownership flag.
    */
    if (!(cellptr.Flag & 0x1F)) {
      cellptr.InfType = HOUSE_NONE
    }
  }

  override Stop_Driver(): boolean {
    if (this.Head_To_Coord()) {
      /*
      **	Remove the "reservation" bit in the destination location.
      */
      this.Clear_Occupy_Bit_Coordinate(this.Head_To_Coord())
    }

    /*
    **	Set the occupation bit at the current location.
    */
    this.Set_Occupy_Bit_Coordinate(this.Coord)

    if (this.IsProne) {
      this.Do_Action(DO_PRONE)
    } else {
      this.Do_Action(DO_STAND_READY)
    }

    return super.Stop_Driver()
  }

  override Start_Driver(headto: Ref<number>): boolean {
    const old = headto.Value

    /*
    **	Convert the head to coordinate to a legal sub-position location.
    */
    headto.Value = Map.Cell(Coord_Cell(headto.Value)).Closest_Free_Spot(Coord_Move(headto.Value, (this.Direction_Coordinate(headto.Value) + DIR_S) & 0xFF, 0x007C))
    if (!headto.Value && this.Can_Enter_Cell(Coord_Cell(old)) === MOVE_OK) {
      // Here headto is 0, so the C++ takes the direction to the corner of the map.
      headto.Value = Map.Cell(Coord_Cell(old)).Closest_Free_Spot(Coord_Move(old, (this.Direction_Coordinate(headto.Value) + DIR_S) & 0xFF, 0x0080), true)
    }

    /*
    **	If the infantry started moving, then fixup the occupation bits.
    */
    if (headto.Value && super.Start_Driver(headto)) {
      /*
      **	Remove the occupation bit from the infantry's current location.
      */
      this.Clear_Occupy_Bit_Coordinate(this.Coord)

      /*
      **	Set the occupation bit for the new headto location.
      */
      this.Set_Occupy_Bit_Coordinate(headto.Value)
      return true
    }

    return false
  }

  override AI(): void {
    super.AI()

    if (this.IsUnloading) this.Mark(MARK_CHANGE)

    /*
    **	Special hack to make sure that if this infantry is in firing animation, but the
    **	stage class isn't set, then abort the firing flag.
    */
    if (this.IsFiring && !this.Stage.Fetch_Rate()) {
      this.IsFiring = false
    }

    /*
    **	Delete this unit if it finds itself off the edge of the map and it is in
    **	guard or other static mission mode.
    */
    if (this.Team === null && this.Mission === MISSION_GUARD && !Map.In_Radar(Coord_Cell(this.Coord))) {
      this.Stun()
      this.Delete()
      return
    }

    /*
    **	Act on new orders if the unit is at a good position to do so.
    */
    if (!this.IsDriving && (this.Doing === DO_NOTHING || InfantryClass.MasterDoControls[this.Doing]!.Interrupt)) {
      this.Commence()
    }

    /*
    **	After a time, the infantry will gain courage.
    */
    if (this.Fear) {
      /*
      **	Nikumba is really a coward at heart. He never becomes un-afraid.
      */
      if (this.Class.Type !== INFANTRY_C10) {
        this.Fear--

        /*
        **	When an armed civilian becomes unafraid, he will then reload
        **	another clip into his pistol.
        */
        if (this.Fear === 0 && this.Ammo === 0 && this.Class.Primary !== WEAPON_NONE) {
          this.Ammo = this.Class.MaxAmmo
        }
      }

      /*
      **	Stand up if brave and lie down if afraid.
      */
      if (this.IsProne) {
        if (this.Fear < FEAR_ANXIOUS) {
          this.Do_Action(DO_GET_UP)
        }
      } else {
        /*
        **	Drop to the ground if anxious. Don't drop to the ground while moving
        **	and the special elite flag is active.
        */
        if (this.Fear >= FEAR_ANXIOUS && ((!Target_Legal(this.NavCom) && !this.IsDriving) || !Special.IsDefenderAdvantage)) {
          this.Do_Action(DO_LIE_DOWN)
        }
      }
    }

    /*
    **	When in darkness or in doubt,
    **		run in circles, scream, and shout.
    */
    if (this.Class.IsFraidyCat && this.Fear > FEAR_ANXIOUS && !this.IsDriving && !Target_Legal(this.NavCom)) {
      // The C++ passes `true` for the coordinate of the threat: he runs from the corner of the map, and is not forced to.
      this.Scatter(1)
    }

    /*
    **	Special victory dance action.
    */
    if (!Target_Legal(this.NavCom) && !this.IsProne && this.IsStoked && this.Comment.Expired()) {
      this.IsStoked = false
      this.Do_Action(Random_Pick(0, 1) === 0 ? DO_GESTURE1 : DO_GESTURE2)
      if (this.Class.Type === INFANTRY_RAMBO) {
        const _response = [VOC_RAMBO_LEFTY, VOC_RAMBO_LAUGH, VOC_RAMBO_COMIN, VOC_RAMBO_TUFF]
        Sound_Effect_Voctype_Coordinate_Int(_response[Sim_Random_Pick(0, _response.length - 1)]!, this.Coord)
      }
    }

    /*
    **	Determine if this infantry unit should fire off an
    **	attack or not.
    */
    switch (this.Can_Fire(this.TarCom, 0)) {
      case FIRE_CLOAKED:
        this.Do_Uncloak()
        break

      case FIRE_OK:
        /*
        **	Start firing animation.
        */
        if (this.IsProne) {
          this.Do_Action(DO_FIRE_PRONE)
          this.IsFiring = true
        } else {
          this.Do_Action(DO_FIRE_WEAPON)
          this.IsFiring = true
        }

        this.PrimaryFacing.Set(Direction8(this.Center_Coord(), As_Coord(this.TarCom)))

        /*
        **	If the target is in range, and the NavCom is the same, then just
        **	stop and keep firing.
        */
        if (this.TarCom === this.NavCom) {
          this.NavCom = TARGET_NONE
          this.Path[0] = FACING_NONE
        }
        break
    }

    /*
    **	If in the middle of firing animation, then only
    **	process that. Infantry cannot fire and move simultaneously.
    **	At some point in the firing animation process, a projectile
    **	will be launched. When the required animation frames have
    **	been completed, the firing animation stops.
    */
    let firestage = this.Class.FireLaunch
    if (this.IsProne) firestage = this.Class.ProneLaunch

    if (this.IsFiring && this.Stage.Fetch_Stage() === firestage) {
      this.Fire_At(this.TarCom, 0)

      if (this.Class.Primary === WEAPON_GRENADE) {
        Map.Cell(As_Cell(this.TarCom)).Incoming(this.Coord, true)
      }
    }

    /*
    **	Handle the completion of the animation sequence.
    */
    if (this.Doing === DO_NOTHING || this.Stage.Fetch_Stage() >= this.Class.DoControls[this.Doing]!.Count) {
      switch (this.Doing) {
        default:
          if (this.IsDriving) {
            if (this.IsProne) {
              this.Do_Action(DO_CRAWL, true)
            } else {
              this.Do_Action(DO_WALK, true)
            }
          } else {
            if (this.IsProne) {
              this.Do_Action(DO_PRONE, true)
            } else {
              this.Do_Action(DO_STAND_READY, true)
            }
          }
          break

        /*
        **	When death is due to hand-to-hand combat, use the gunfire death
        **	decay animation since there is no custom animation available - yet.
        */
        // Never: nobody boxes, in the original neither
        case DO_PUNCH_DEATH:
        case DO_KICK_DEATH:
        // Fall into next case.

        case DO_GUN_DEATH:
        case DO_EXPLOSION_DEATH:
        case DO_EXPLOSION2_DEATH:
        case DO_GRENADE_DEATH:
        case DO_FIRE_DEATH:
          this.Delete()
          return
      }
    }

    /*
    **	Perform movement operations at this time.
    */
    if (!this.IsFiring) {
      if (!this.IsDriving) {
        /*
        **	When in guard mode, never allow a valid navcom.
        */
        if (this.Mission === MISSION_GUARD && this.MissionQueue === MISSION_NONE && Target_Legal(this.NavCom)) {
          this.Assign_Destination(TARGET_NONE)
        }

        /*
        **	A head to coordinate is needed. If there is no path
        **	available, then create one.
        */
        if (Target_Legal(this.NavCom) && this.Strength && this.Mission !== MISSION_GUARD) {
          /*
          **	Determine if the next cell in the list is available
          **	to be entered. If not, then abort the path and try
          **	again.
          */
          if (this.Path[0] !== FACING_NONE && this.Can_Enter_Cell(Adjacent_Cell(Coord_Cell(this.Center_Coord()), this.Path[0]!)) !== MOVE_OK) {
            this.Path[0] = FACING_NONE
          }

          /*
          **	Check to see if the target is closer than expected. This occurs
          **	when heading toward a moving object and that object is heading
          **	toward the unit. Shorten the precalculated path to be no longer
          **	than the distance to the target.
          */
          const d = Lepton_To_Cell(this.Distance_Target(this.NavCom))
          if (d < CONQUER_PATH_MAX) {
            this.Path[d] = FACING_NONE
          }

          /*
          **	Find a path to follow if one isn't already calculated.
          */
          if (this.Path[0] === FACING_NONE) {
            /*
            **	Calculate the path from the current location to the
            **	destination indicated by the navigation computer. If there
            **	was a fundamental error with finding a path, then this
            **	indicates that basic path & movement logic needs to be
            **	aborted.
            */
            if (!this.PathDelay.Expired()) {
              return
            }
            if (!this.Basic_Path()) {
              if (this.Distance_Target(this.NavCom) < 0x0280 && !this.IsTethered) {
                this.Assign_Destination(TARGET_NONE)
              } else {
                if (this.TryTryAgain) {
                  this.TryTryAgain--
                } else {
                  if (this.IsNewNavCom) Sound_Effect_Voctype_Coordinate_Int(VOC_SCOLD) // Never: nobody sets it, in the original neither
                  this.IsNewNavCom = false
                }
              }
              this.Stop_Driver()
              return
            }
            this.TryTryAgain = FootClass_PATH_RETRY
          }

          /*
          **	Determine the coordinate to head to based on the infantry's
          **	current location and the next location in the path.
          */
          const acoord = { Value: Adjacent_Coord(this.Coord, this.Path[0]!) }
          const acell = Coord_Cell(acoord.Value)

          if (this.Can_Enter_Cell(acell) !== MOVE_OK) {
            if ((this.Mission === MISSION_MOVE || this.Mission === MISSION_ENTER) && !this.IsTethered && this.House.IsHuman && this.Distance_Target(this.NavCom) < 0x0200) {
              this.Assign_Destination(TARGET_NONE)
            }

            /*
            ** If blocked by a moving block then just exit start of move and
            ** try again next tick.
            */
            if (this.Can_Enter_Cell(acell) === MOVE_DESTROYABLE) {
              if (Map.Cell(acell).Cell_Object() !== null) {
                if (!this.House.Is_Ally_Object(Map.Cell(acell).Cell_Object())) {
                  this.Override_Mission(MISSION_ATTACK, Map.Cell(acell).Cell_Object()!.As_Target(), TARGET_NONE)
                }
              } else {
                if (Map.Cell(acell).Overlay !== OVERLAY_NONE && OverlayTypeClass.As_Reference(Map.Cell(acell).Overlay).IsWall) {
                  this.Override_Mission(MISSION_ATTACK, As_Target_Cell(acell), TARGET_NONE)
                }
              }
            }

            this.Path[0] = FACING_NONE
            this.Stop_Driver()
            if (this.IsNewNavCom) Sound_Effect_Voctype_Coordinate_Int(VOC_SCOLD) // Never: nobody sets it, in the original neither
            this.IsNewNavCom = false
          } else {
            if (this.Start_Driver(acoord)) {
              this.PrimaryFacing.Set(Direction8(this.Center_Coord(), this.Head_To_Coord()))
              this.Set_Speed(0xFF)
              if (this.IsProne) {
                this.Do_Action(DO_CRAWL)
              } else {
                this.Do_Action(DO_WALK)
              }
            }
          }
        }
      } else {
        /*
        **	The infantry knows where it should be headed, so head there. Check
        **	to see if the infantry is "close enough" to the desired location that
        **	it should just consider itself to have arrived. In this case, force
        **	the infantry to the destination location and mark this path step
        **	as complete.
        */
        this.Mark(MARK_UP)
        if (this.Distance_Coordinate(this.Head_To_Coord()) < 0x0010) {
          this.Path.copyWithin(0, 1)
          this.Path[this.Path.length - 1] = FACING_NONE
          this.Coord = this.Head_To_Coord()
          this.Stop_Driver()
          this.Per_Cell_Process(true)

          if (!this.IsActive || this.IsInLimbo) return

          if (Coord_Cell(this.Coord) === As_Cell(this.NavCom)) {
            this.NavCom = TARGET_NONE
            if (this.Mission === MISSION_MOVE) {
              this.Enter_Idle_Mode()
            }
            this.Path[0] = FACING_NONE
          }
        } else {
          let movespeed = this.Speed

          /*
          **	When prone, the infantry moves at half speed or double
          **	speed. This depends on whether the infantry actually has
          **	prone animation stages. Civilians don't, and so they
          **	run instead.
          */
          if (this.IsProne) {
            if (this.Class.IsFraidyCat && !this.Class.IsCrawling) {
              movespeed = this.Speed * 2
            } else {
              movespeed = this.Speed >> 1
            }
          }

          if (this.IsTethered) {
            this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_REDRAW)
          }

          /*
          **	Advance the infantry as far as it should go.
          */
          this.Coord = Coord_Move(this.Coord, this.Direction_Coordinate(this.Head_To_Coord()), Fixed_To_Cardinal(this.Class.MaxSpeed, movespeed))
        }
        this.Mark(MARK_DOWN)
      }
      this.IsNewNavCom = false
    }
  }

  override Greatest_Threat(threat: number): number {
    /*
    **	Engineers consider only buildings that can be captures as being a threat. All others
    **	are ignored.
    */
    if (this.Class.IsCapture && this.Class.Primary === WEAPON_NONE) {
      threat = threat | THREAT_CAPTURE
    }

    switch (this.Class.Primary) {
      case WEAPON_NONE:
        if (this.Class.Type !== INFANTRY_E7) {
          return TARGET_NONE
        }
      // fall into next case.

      /*
      **	Dragon missile equipped soldiers are also assumed to carry a Stinger missile. As such,
      **	they will consider aircraft a legal target.
      */
      default:
        // The first release does not ask for WEAPON_NONE. For the engineer it reads the 0 in front of the table, a sniper's bullet: no THREAT_AIR either.
        if (this.Class.Primary !== WEAPON_NONE && BulletTypeClass.As_Reference(Weapons[this.Class.Primary]!.Fires).IsAntiAircraft) {
          threat = threat | THREAT_AIR
        }
        break

      /*
      **	The sniper rifle equipped soldier doesn't go hunting for targets
      **	unless specifically in hunt mode.
      */
      case WEAPON_RIFLE:
        if (this.House.IsHuman && (this.Mission === MISSION_GUARD || this.Mission === MISSION_GUARD_AREA)) {
          return TARGET_NONE
        }
        // TechnoClass's, past the one of FootClass.
        return TechnoClass.prototype.Greatest_Threat.call(this, threat | THREAT_INFANTRY | THREAT_BUILDINGS)
    }
    return super.Greatest_Threat(threat)
  }

  override Mission_Attack(): number {
    if (this.Class.Type === INFANTRY_E7 && As_Building(this.TarCom) !== null) {
      this.Assign_Destination(this.TarCom)
      this.Assign_Mission(MISSION_CAPTURE)
      return 1
    }
    return super.Mission_Attack()
  }

  /**
   * INI entry format:
   *   Housename, Typename, Strength, Cellnum, CellSublocation, Missionname, Facingnum, Triggername
   */
  static Read_INI(buffer: string): void {
    const len = buffer.length + 2

    for (const entry of WWGetPrivateProfileEntries(InfantryClass.INI_Name(), SHAPE_BUFFER_SIZE - len, buffer)) {
      /*
      **	Get an infantry entry. For one without a value the C++ finds in its buffer what strtok left of the entry before, the
      **	name of a house. That makes no infantry.
      */
      const buf = WWGetPrivateProfileString(InfantryClass.INI_Name(), entry, null, 127, buffer) ?? ''
      const strtok = Tokens(buf)

      /*
      **	1st token: house name.
      */
      const inhouse = HouseTypeClass.From_Name(strtok(',\n\r'))
      if (inhouse !== HOUSE_NONE) {
        /*
        **	2nd token: infantry type name.
        */
        const classid = InfantryTypeClass.From_Name(strtok(',\n\r'))

        if (classid !== INFANTRY_NONE) {
          const infantry = InfantryClass.New(classid, inhouse)
          if (infantry !== null) {
            /*
            **	3rd token: strength.
            */
            const strength = atoi(strtok(',\n\r')!)

            /*
            **	4th token: cell #.
            */
            let coord = Cell_Coord(atoi(strtok(',\n\r')!))

            /*
            **	5th token: cell sub-location.
            */
            coord = Coord_Add(coord & 0xFF00FF00, StoppingCoordAbs[atoi(strtok(',\n\r')!)]!)

            /*
            **	Fetch the mission and facing.
            */
            const mission = MissionClass.Mission_From_Name(strtok(',\n\r'))
            const dir = atoi(strtok(',\n\r')!) & 0xFF
            infantry.Trigger = TriggerClass.As_Pointer(strtok(',\n\r'))
            if (infantry.Trigger !== null) {
              infantry.Trigger.AttachCount++
            }

            if (infantry.Unlimbo(coord, dir)) {
              infantry.Strength = Fixed_To_Cardinal(infantry.Class_Of().MaxStrength, strength)
              if (G.GameToPlay === GAME_NORMAL || infantry.House.IsHuman) {
                infantry.Assign_Mission(mission)
                infantry.Commence()
              } else {
                infantry.Enter_Idle_Mode()
              }
            } else {
              /*
              **	If the infantry could not be unlimboed, then this is a big error.
              **	Delete the infantry.
              */
              infantry.Delete()
            }
          }
        }
      }
    }
  }

  static INI_Name(): string {
    return 'INFANTRY'
  }

  /**
   * Launches the infantry into an animation sequence. `force` starts it even if the current one is flagged as uninterruptible, which death
   * needs. Returns whether it was started.
   */
  Do_Action(todo: number, force: boolean = false): boolean {
    if (todo !== this.Doing && (this.Doing === DO_NOTHING || force || InfantryClass.MasterDoControls[this.Doing]!.Interrupt)) {
      this.Mark(MARK_CHANGE)
      this.Doing = todo
      if (todo === DO_IDLE1 || todo === DO_IDLE2) {
        this.Stage.Set_Rate(Options.Normalize_Delay(InfantryClass.MasterDoControls[this.Doing]!.Rate))
      } else {
        this.Stage.Set_Rate(InfantryClass.MasterDoControls[this.Doing]!.Rate)
      }
      this.Stage.Set_Stage(0)

      /*
      **	Kludge to make sure that if infantry is in the dying animation, it isn't still
      **	moving as well.
      */
      if (!this.Strength) {
        this.Stop_Driver()
      }

      /*
      **	Since the animation sequence might be interrupted. Set any flags
      **	necessary so that if interrupted, the affect on the infantry is
      **	still accomplished.
      */
      switch (todo) {
        case DO_LIE_DOWN:
          this.IsProne = true
          break

        case DO_GET_UP:
          this.IsProne = false
          break

        // Never: nobody boxes, in the original neither
        case DO_READY_WEAPON:
          this.IsBoxing = false
          break

        // Never: nobody boxes, in the original neither
        case DO_ON_GUARD:
          this.IsBoxing = true
          this.PrimaryFacing.Set(Direction8(this.Center_Coord(), As_Coord(this.TarCom)))
          this.Path[0] = FACING_NONE
          break

        default:
          break
      }

      return true
    }

    return false
  }

  override Random_Animate(): void {
    if (!this.IsDriving && !this.IsProne && (this.Doing === DO_STAND_GUARD || this.Doing === DO_STAND_READY) && !this.IsFiring) {
      /*
      **	Scared infantry will always follow the golden rule of civilians;
      **		"When in darkness or in doubt, run in circles, scream, and shout!"
      */
      if (this.Class.IsFraidyCat && !this.House.IsHuman && this.Fear > FEAR_ANXIOUS) {
        this.Scatter(0, true)
        return
      }

      /*
      **	If Nikoomba is not scared, then he will be doing his thing with random animations.
      */
      if (this.Class.Type === INFANTRY_C10) {
        switch (Random_Pick(0, 3)) {
          case 0:
            this.Do_Action(DO_IDLE2)
            break

          default:
            break
        }
      }

      switch (Random_Pick(0, 55)) {
        case 10:
          this.Do_Action(DO_SALUTE1)
          break

        case 11:
          this.Do_Action(DO_SALUTE2)
          break

        case 12:
          this.Do_Action(DO_GESTURE1)
          break

        case 13:
          this.Do_Action(DO_GESTURE2)
          break

        case 4:
        case 3:
        case 0:
          this.PrimaryFacing.Set(Facing_Dir(Random_Pick(FACING_N, FACING_NW)))
          this.Mark(MARK_CHANGE)
          break

        case 1:
          this.Do_Action(DO_IDLE1)
          this.PrimaryFacing.Set(Facing_Dir(Random_Pick(FACING_N, FACING_NW)))
          if (Sim_Random_Pick(1, 20) === 1 && !this.IsSelected && this.Class.Type === INFANTRY_MOEBIUS && this.IsDiscoveredByPlayer) {
            const _response = [VOC_EXCELLENT3, VOC_QUIP1]
            Sound_Effect_Voctype_Coordinate_Int(_response[Sim_Random_Pick(0, _response.length - 1)]!, this.Coord)
          }
          break

        case 2:
          this.Do_Action(DO_IDLE2)
          this.PrimaryFacing.Set(Facing_Dir(Random_Pick(FACING_N, FACING_NW)))
          if (!this.IsSelected && this.IsOwnedByPlayer && this.Class.Type === INFANTRY_RAMBO && Sim_Random_Pick(0, 2) === 0) {
            Sound_Effect_Voctype_Coordinate_Int(VOC_RAMBO_CMON, this.Coord)
          }
          break

        /*
        **	On occasion, civilian types will wander about.
        */
        case 5:
        case 6:
        case 7:
        case 8:
        case 9:
          if (!this.House.IsHuman && this.Class.IsFraidyCat) {
            this.Scatter(0, true)
          }
          break
      }
    }
  }

  override Can_Enter_Cell(cell: number, _facing: number = FACING_NONE): number {
    /*
    ** If we are moving into an illegal cell, then we can't do that.
    */
    if (cell >>> 0 >= MAP_CELL_TOTAL) return MOVE_NO

    /*
    **	If moving off the edge of the map, then consider that an illegal move.
    */
    if (this.IsLocked && !this.IsALoaner && !G.ScenarioInit && !Map.In_Radar(cell)) {
      return MOVE_NO
    }
    const cellptr = Map.Cell(cell)

    /*
    **	Walls are considered impassable for infantry UNLESS the wall has a hole
    **	in it.
    */
    if (cellptr.Overlay !== OVERLAY_NONE) {
      const otype = OverlayTypeClass.As_Reference(cellptr.Overlay)

      if (otype.IsCrate && !this.House.IsHuman) {
        return MOVE_NO
      }

      if (otype.IsWall) {
        if (cellptr.OverlayData >> 4 !== otype.DamageLevels) {
          return MOVE_NO
        }
      }
    }

    /*
    ** Loop through all of the objects in the square setting a bit
    ** for how they affect movement.
    */
    let retval: number = MOVE_OK
    let obj = cellptr.Cell_Occupier()
    while (obj !== null) {
      if (obj !== this) {
        /*
        **	Special case check so that a landed aircraft that is in radio contact, will not block
        **	a capture attempt. It is presumed that this case happens when a helicopter is landed
        **	at a helipad.
        */
        if ((this.Mission !== MISSION_CAPTURE && this.Mission !== MISSION_SABOTAGE) || obj.What_Am_I() !== RTTI_AIRCRAFT || !(obj as AircraftClass).In_Radio_Contact()) {
          /*
          **	Special check to always allow entry into the building that this infantry
          **	is trying to capture.
          */
          if (obj.What_Am_I() === RTTI_BUILDING || obj.What_Am_I() === RTTI_AIRCRAFT) {
            if ((this.Mission === MISSION_CAPTURE || this.Mission === MISSION_SABOTAGE) && (obj.As_Target() === this.NavCom || obj.As_Target() === this.TarCom)) {
              return MOVE_OK
            }
          }

          /*
          **	Special check to always allow entry into the building that this infantry
          **	is trying to capture.
          */
          if (this.Mission === MISSION_ENTER && obj.As_Target() === this.NavCom && this.IsTethered) {
            return MOVE_OK
          }

          /*
          **	Allied objects block movement using different rules than for enemy
          **	objects.
          */
          if (this.House.Is_Ally_Object(obj)) {
            switch (obj.What_Am_I()) {
              /*
              **	A unit blocks as either a moving blockage or a stationary temp blockage.
              **	This depends on whether the unit is currently moving or not.
              */
              case RTTI_UNIT:
                if ((obj as UnitClass).IsDriving || Target_Legal((obj as UnitClass).NavCom)) {
                  if (retval < MOVE_MOVING_BLOCK) retval = MOVE_MOVING_BLOCK
                } else {
                  if (retval < MOVE_TEMP) retval = MOVE_TEMP
                }
                break

              /*
              **	Aircraft and buildings always block movement. If for some reason there is an
              **	allied terrain object, that blocks movement as well.
              */
              case RTTI_TERRAIN:
              case RTTI_AIRCRAFT:
              case RTTI_BUILDING:
                return MOVE_NO

              default:
                break
            }
          } else {
            /*
            **	Cloaked enemy objects are not considered if this is a Find_Path()
            **	call.
            */
            if (!obj.Is_Techno() || (obj as TechnoClass).Cloak !== CLOAKED) {
              /*
              **	Any non-allied blockage is considered impassible if the infantry
              **	is not equipped with a weapon.
              */
              if (this.Class.Primary === WEAPON_NONE) return MOVE_NO

              /*
              **	Some kinds of terrain are considered destroyable if the infantry is equipped
              **	with the weapon that can destroy it. Otherwise, the terrain is considered
              **	impassable.
              */
              switch (obj.What_Am_I()) {
                case RTTI_TERRAIN:
                  if ((obj as TerrainClass).Class.IsFlammable && BulletTypeClass.As_Reference(Weapons[this.Class.Primary]!.Fires).Warhead === WARHEAD_FIRE) {
                    if (retval < MOVE_DESTROYABLE) retval = MOVE_DESTROYABLE
                  } else {
                    return MOVE_NO
                  }
                  break

                default:
                  if (retval < MOVE_DESTROYABLE) retval = MOVE_DESTROYABLE
                  break
              }
            } else {
              if (retval < MOVE_CLOAK) retval = MOVE_CLOAK
            }
          }
        }
      }

      /*
      **	Move to next object in chain.
      */
      obj = obj.Next
    }

    /*
    **	If foot soldiers cannot travel on the cell -- consider it impassible.
    */
    if (retval === MOVE_OK && !this.IsTethered && !Ground[cellptr.Land_Type()]!.Cost[SPEED_FOOT]) {
      return MOVE_NO
    }

    /*
    ** if a unit has the cell reserved then we just can't go in there.
    */
    if (retval === MOVE_OK && cellptr.Flag & 0x20) {
      return MOVE_NO
    }

    /*
    ** if a block of infantry has the cell reserved then there are two
    ** possibilities...
    */
    if (cellptr.InfType !== HOUSE_NONE) {
      if (this.House.Is_Ally_Housestype(cellptr.InfType)) {
        if ((cellptr.Flag & 0x1F) === 0x1F) {
          if (retval < MOVE_MOVING_BLOCK) retval = MOVE_MOVING_BLOCK
        }
      } else {
        if (this.Class.Primary !== WEAPON_NONE) {
          if (retval < MOVE_DESTROYABLE) retval = MOVE_DESTROYABLE
        } else {
          return MOVE_NO
        }
      }
    }

    /*
    **	If it is still ok to move the infantry, then perform the last check
    **	to see if the cell is already full of infantry.
    */
    if (retval === MOVE_OK && (cellptr.Flag & 0x1F) === 0x1F) {
      return MOVE_NO
    }

    /*
    **	Return with the most severe reason why this cell would be impassable.
    */
    return retval
  }

  override Per_Cell_Process(center: boolean): void {
    const cellptr = Map.Cell(Coord_Cell(this.Coord))

    /*
    **	If the infantry unit is entering a cell that contains the building it is trying to
    **	capture, then capture it.
    */
    if (center && this.Mission === MISSION_CAPTURE) {
      const tech = cellptr.Cell_Techno()
      if (tech !== null && tech.As_Target() === this.NavCom) {
        tech.Captured(this.House)
        this.Delete()
        return
      } else {
        if (!Target_Legal(this.NavCom)) {
          this.Enter_Idle_Mode()
          if (Map.Cell(Coord_Cell(this.Coord)).Cell_Building() !== null) {
            this.Scatter(0, true)
          }
        }
      }
    }

    /*
    **	Infantry entering a transport vehicle will break radio contact
    **	at attach itself to the transporter.
    */
    const techno = this.Contact_With_Whom()
    if (center && this.Mission === MISSION_ENTER && techno !== null && Coord_Cell(this.Coord) === Coord_Cell(techno.Coord) && techno === As_Techno(this.NavCom)) {
      if (this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_IM_IN) === RADIO_ATTACH) {
        this.Limbo()
        techno.Cargo.Attach(this)
      }
      return
    }

    /*
    **	If the infantry unit is entering a cell that contains the building it is trying to
    **	sabotage, then sabotage it.
    */
    if (center && this.Mission === MISSION_SABOTAGE) {
      const building = cellptr.Cell_Building()
      if (building !== null && building.As_Target() === this.NavCom) {
        const temp = Special.IsScatter

        building.IsGoingToBlow = true
        building.Clicked_As_Target(20)
        building.CountDown.Set(20)
        building.WhomToRepay = this.As_Target()
        Special.IsScatter = true
        this.NavCom = TARGET_NONE
        this.Do_Uncloak()
        this.Arm = this.Rearm_Delay(true) & 0xFF
        this.Scatter(building.Center_Coord(), true) // RUN AWAY!
        Special.IsScatter = temp
        return
      }
    }

    /*
    **	If this unit is on a teather, then cut it at this time so that
    **	the "parent" unit is free to proceed. Note that the parent
    **	unit might actually be a building.
    */
    if (center && this.IsTethered) {
      this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_UNLOADED)
      if (this.House.Class.House === HOUSE_GOOD) {
        this.Do_Action(DO_GESTURE1)
      } else {
        this.Do_Action(DO_GESTURE2)
      }

      /*
      **	Rambo types give a gung-ho comment when unloaded.
      */
      if (this.Class.Type === INFANTRY_RAMBO) {
        Sound_Effect_Voctype_Coordinate_Int(VOC_RAMBO_ROCK, this.Coord)
      }

      /*
      **	If the cell is now full of infantry, tell them all to scatter
      **	in order to make room for more.
      */
      if ((cellptr.Flag & 0x1F) === 0x1F) {
        cellptr.Incoming(0, true)
      }
    }

    /*
    **	When the infantry reaches the center of the cell, it may begin a new mission.
    */
    if (center) {
      this.Commence()
    }

    this.Look(true)
    super.Per_Cell_Process(center)

    /*
    **	If over Tiberium, then this infantry unit will take damage.
    */
    if (this.IsActive && !this.IsInLimbo && center && cellptr.Land_Type() === LAND_TIBERIUM && this.Class.Type !== INFANTRY_E5) {
      this.Take_Damage({ Value: 2 }, 0, WARHEAD_FIRE)
    }
  }

  override Enter_Idle_Mode(_initial: boolean = false): void {
    let order: number

    if (Target_Legal(this.TarCom)) {
      order = MISSION_ATTACK
    } else {
      if (Target_Legal(this.NavCom)) {
        order = MISSION_MOVE
      } else {
        if (G.GameToPlay === GAME_NORMAL || this.House.IsHuman) {
          order = MISSION_GUARD
        } else {
          order = MISSION_HUNT
        }
      }
    }
    this.Assign_Mission(order)
  }

  override Scatter(threat: number = 0, forced: boolean = false): void {
    if (!this.IsActive) return super.Scatter(threat, forced)

    /*
    **	A unit that is in the process of going somewhere will never scatter.
    */
    if (this.IsDriving || Target_Legal(this.NavCom)) forced = false

    /*
    **	If the infantry is currently engaged in legitimate combat, then don't
    **	scatter unless forced to.
    */
    if (!this.Class.IsFraidyCat && Target_Legal(this.TarCom) && !forced) return

    /*
    **	Don't scatter if performing an action that can't be interrupted.
    */
    if (this.Doing !== DO_NOTHING && !InfantryClass.MasterDoControls[this.Doing]!.Interrupt) return

    /*
    **	For human players, don't scatter the infantry, if the special
    **	flag has not been enabled that allows infantry scatter.
    */
    if (!Special.IsScatter && this.House.IsHuman && !forced && this.Team === null) return

    if (forced || this.Class.IsFraidyCat) {
      let toface: number

      if (threat) {
        toface = Dir_Facing(Direction8(threat, this.Coord))
        toface = (toface + (Random_Pick(0, 4) - 2)) & 0x07
      } else {
        const coord = this.Coord & 0x00FF00FF

        if (coord !== 0x00800080) {
          toface = Dir_Facing(Desired_Facing8(0x0080, 0x0080, Coord_X(coord), Coord_Y(coord)))
        } else {
          toface = Dir_Facing(this.PrimaryFacing.Current())
        }
        toface = (toface + (Random_Pick(0, 4) - 2)) & 0x07
      }

      /*
      **	There is no break: of all the free cells around, the last one is where the infantry goes.
      */
      for (let face: number = FACING_N; face < FACING_COUNT; face++) {
        const newface = (toface + face) & 0x07
        const newcell = Adjacent_Cell(Coord_Cell(this.Coord), newface)

        if (Map.In_Radar(newcell) && this.Can_Enter_Cell(newcell) === MOVE_OK) {
          this.Assign_Mission(MISSION_MOVE)
          this.Assign_Destination(As_Target_Cell(newcell))
        }
      }
    }
  }
}

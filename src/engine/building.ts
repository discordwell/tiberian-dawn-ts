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

// Translated to TypeScript and changed: BUILDING.CPP and its header.

import {
  ACTION_ATTACK, ACTION_MOVE, ACTION_NONE, ACTION_SELF, AIRCRAFT_CARGO, AIRCRAFT_COUNT, AIRCRAFT_FIRST, AIRCRAFT_HELICOPTER, AIRCRAFT_ORCA,
  ANIM_ATOM_DOOR, ANIM_FBALL1, ANIM_FIRE_MED, ANIM_FIRE_SMALL, ANIM_GUN_N, ANIM_MUZZLE_FLASH, ANIM_OILFIELD_BURN, ANIM_ON_FIRE_BIG, ANIM_ON_FIRE_MED,
  ANIM_ON_FIRE_SMALL, ANIM_SAM_N, ANIM_SMOKE_M, BSTATE_ACTIVE, BSTATE_AUX1, BSTATE_AUX2, BSTATE_CONSTRUCTION, BSTATE_FULL, BSTATE_IDLE, BSTATE_NONE,
  BULLET_BULLET, BULLET_LASER, BULLET_NUKE_DOWN, BULLET_NUKE_UP, DIR_MAX, DIR_N, DIR_S, DIR_SE, DIR_SW, DIR_SW_X2, DIR_W, DriveClass_OUT_OF_REFINERY,
  DriveClass_OUT_OF_WEAPON_FACTORY, EventClass_PRIMARY, FACING_COUNT, FACING_N, FACING_NONE, FACING_SW, FIRE_AMMO, FIRE_BUSY, FIRE_CANT,
  FIRE_CLOAKED, FIRE_FACING, FIRE_ILLEGAL, FIRE_OK, FIRE_RANGE, FIRE_REARM, FIRE_ROTATING, G, GAME_NORMAL, HOUSE_BAD, HOUSE_GOOD, HOUSE_NONE,
  INFANTRY_C1, INFANTRY_C7, INFANTRY_CHAN, INFANTRY_COUNT, INFANTRY_E7, INFANTRY_FIRST, KIND_BUILDING, MARK_CHANGE, MARK_DOWN, MARK_UP,
  MISSION_ATTACK, MISSION_CONSTRUCTION, MISSION_DECONSTRUCTION, MISSION_ENTER, MISSION_GUARD, MISSION_GUARD_AREA, MISSION_HARVEST, MISSION_HUNT,
  MISSION_MOVE, MISSION_REPAIR, MISSION_SLEEP, MISSION_UNLOAD, MOVE_NO, MOVE_OK, OBELISK_ANIMATION_RATE, OVERLAY_BARBWIRE_WALL, OVERLAY_BRICK_WALL,
  OVERLAY_CYCLONE_WALL, OVERLAY_NONE, OVERLAY_SANDBAG_WALL, OVERLAY_WOOD_WALL, RADIO_ARE_REFINERY, RADIO_ATTACH, RADIO_BACKUP_NOW, RADIO_BUILDING,
  RADIO_CAN_LOAD, RADIO_COMPLETE, RADIO_DOCKING, RADIO_HELLO, RADIO_IM_IN, RADIO_MOVE_HERE, RADIO_NEED_TO_MOVE, RADIO_NEGATIVE, RADIO_OVER_OUT,
  RADIO_PREPARED, RADIO_RELOAD, RADIO_REPAIR, RADIO_ROGER, RADIO_RUN_AWAY, RADIO_TETHER, RADIO_UNLOAD, RADIO_UNLOADED, RADIO_YEA_NOW_WHAT,
  REFRESH_EOL, REPAIR_THRESHHOLD, RESULT_DESTROYED, RESULT_HALF, RESULT_MAJOR, RESULT_NONE, RTTI_AIRCRAFT, RTTI_AIRCRAFTTYPE, RTTI_BUILDING,
  RTTI_BUILDINGTYPE, RTTI_INFANTRY, RTTI_INFANTRYTYPE, RTTI_NONE, RTTI_SPECIAL, RTTI_UNIT, RTTI_UNITTYPE, SDLG_NONE, SHAPE_BUFFER_SIZE,
  SMUDGE_CRATER1, SMUDGE_CRATER6, SMUDGE_NONE, SMUDGE_SCORCH1, SMUDGE_SCORCH6, STRUCT_AIRSTRIP, STRUCT_ATOWER, STRUCT_BARBWIRE_WALL, STRUCT_BARRACKS,
  STRUCT_BRICK_WALL, STRUCT_CONST, STRUCT_COUNT, STRUCT_CYCLONE_WALL, STRUCT_FIRST, STRUCT_GTOWER, STRUCT_HAND, STRUCT_HELIPAD, STRUCT_MISSION,
  STRUCT_NONE, STRUCT_OBELISK, STRUCT_PUMP, STRUCT_REFINERY, STRUCT_REPAIR, STRUCT_SAM, STRUCT_SANDBAG_WALL, STRUCT_STORAGE, STRUCT_TEMPLE,
  STRUCT_TURRET, STRUCT_WEAP, STRUCT_WOOD_WALL, TARGET_NONE, THREAT_AIR, THREAT_AREA, THREAT_BOATS, THREAT_BUILDINGS, THREAT_INFANTRY, THREAT_NORMAL,
  THREAT_RANGE, THREAT_VEHICLES, TICKS_PER_SECOND, TMISSION_UNLOAD, UNIT_COUNT, UNIT_FIRST, UNIT_HARVESTER, UNIT_MCV, VOC_BUTTON, VOC_CASHTURN,
  VOC_CONSTRUCTION, VOC_CRUMBLE, VOC_LASER_POWER, VOC_NONE, VOC_NUKE_FIRE, VOC_SCOLD, VOC_XPLOBIG4, VOX_ENEMY_STRUCTURE, VOX_GDI_CAPTURED,
  VOX_GDI_STRUCTURE, VOX_INCOMING_NUKE, VOX_NOD_CAPTURED, VOX_NOD_STRUCTURE, VOX_NUKE_LAUNCHED, VOX_PRIMARY_SELECTED, VOX_STRUCTURE_LOST,
  WARHEAD_FIRE, WARHEAD_PB, WEAPON_NONE, WEAPON_OBELISK_LASER, XYP_COORD,
  Adjacent_Cell, Adjacent_Coord, AircraftClass, AircraftTypeClass, AnimClass, Anims, As_Aircraft, As_Coord, As_Object, As_Target_Cell, As_Techno,
  Base, Bound, Build_Target, BuildingTypeClass, Buildings, BulletClass, BulletTypeClass, Cardinal_To_Fixed, Cell_Coord, Cell_X, Coord_Add,
  Coord_Cell, Coord_Move, Coord_Scatter, Coord_Snap, Create_Special_Reinforcement, Dir_Facing, Direction, Distance, EventClass_Target, Factories,
  FactoryClass, Fixed_To_Cardinal, Frame, HouseTypeClass, Infantry, InfantryClass, Is_Target_Aircraft, Map, Options, OutList, OverlayClass,
  OverlayTypeClass, Random_Pick, SmudgeClass, Smudges, Sound_Effect_Voctype_Coordinate_Int, Speak, Special, TCountDownTimerClass, Target_Legal,
  TechnoClass, TriggerClass, UnitClass, UnitTypeClass, Untranslated, WWGetPrivateProfileEntries, WWGetPrivateProfileString, Weapons, XY_Cell,
  XY_Coord, atoi,
  type AnimControlType, type HouseClass, type ObjectClass, type ObjectTypeClass, type RadioClass, type Ref, type TechnoTypeClass,
} from './all.ts'

/*
**	SAMState: what the Status of a SAM site means in its attack mission.
*/
/** Launcher is underground and awaiting orders. */
export const SAM_UNDERGROUND = 0
/** Doors open and launcher rises to normal locked down position. */
export const SAM_RISING = 1
/** Launcher can be facing any direction tracking targets. */
export const SAM_READY = 2
/** Stationary while missile is being fired. */
export const SAM_FIRING = 3
/** Launcher can be facing any direction tracking targets. */
export const SAM_READY2 = 4
/** Stationary while missile is being fired. */
export const SAM_FIRING2 = 5
/** Rotating to locked position in preparation for lowering. */
export const SAM_LOCKING = 6
/** Launcher is lowering into the ground. */
export const SAM_LOWERING = 7

export class BuildingClass extends TechnoClass {
  Class: BuildingTypeClass = null!

  /** If this building is in the process of producing something, then this will point to the factory manager. */
  Factory: FactoryClass | null = null

  /** HousesType, 1 byte. Objects buildable by this house type will be produced from this factory, regardless of who the current owner is. */
  ActLike: number = 0

  /** If the building is at a good point to change orders, then this flag will be set to true. */
  IsReadyToCommence: boolean = false

  /** Spends money to repair itself. It ends at full strength, without money, or when the player stops it. */
  IsRepairing: boolean = false

  /** If repair is currently in progress and this flag is true, then a wrench graphic will be overlaid on the building. */
  IsWrenchVisible: boolean = false

  /** A commando has planted plastic explosives. When CountDown expires, the building takes massive damage. */
  IsGoingToBlow: boolean = false

  /** If this building was destroyed by some method that would prevent survivors, then this flag will be true. */
  IsSurvivorless: boolean = false

  /** These control the charging animation of the obelisk. */
  IsCharging: boolean = false
  IsCharged: boolean = false

  /** A building that has been captured will not contain the full complement of crew, even if it subsequently gets captured back. */
  IsCaptured: boolean = false

  /** If the building is destroyed, it won't actually be removed from the map until this reaches zero. This delay is for cosmetic reasons. */
  CountDown = new TCountDownTimerClass()

  /** BStateType, 1 byte: the animation that the building is in, and the one that it shall change to. */
  BState: number = 0
  QueueBState: number = 0

  /** HousesType, 1 byte: the last house to damage this building. It gets the credit if the building burns to death. */
  WhoLastHurtMe: number = 0

  /** TARGET: the saboteur responsible for this building's destruction. */
  WhomToRepay: number = 0

  /** The strength when the power of the owner was last adjusted. */
  LastStrength: number = 0

  /** Regulates placement retry logic for factory type buildings. */
  PlacementDelay = new TCountDownTimerClass()

  /** By BSizeType: from the upper left corner to the center of the building. */
  static readonly CenterOffset: readonly number[] = [
    0x00800080,
    0x008000FF,
    0x00FF0080,
    0x00FF00FF,
    0x018000FF,
    0x00FF0180,
    0x01800180,
    0x00FF0200,
    0x02800280,
  ]

  /** C++ new: null when the heap is full. The C++ then does not evaluate the arguments: where one draws a random number, the caller asks Buildings.Avail() first. */
  static New(type: number, house: number): BuildingClass | null {
    const object = Buildings.Allocate()
    if (object === null) return null
    object.IsActive = true
    object.Construct_Building(type, house)
    return object
  }

  Construct_Building(type: number, house: number): void {
    this.Construct_Techno(house)
    this.Class = BuildingTypeClass.As_Reference(type)
    this.PlacementDelay.Set(0)
    this.LastStrength = 0
    this.ActLike = this.House.ActLike
    this.BState = BSTATE_NONE
    this.CountDown.Set(0)
    this.Factory = null
    this.House.CurBuildings++
    this.WhomToRepay = TARGET_NONE
    this.IsCaptured = false
    this.IsCharged = false
    this.IsCharging = false
    this.IsSurvivorless = false
    this.IsGoingToBlow = false
    this.IsReadyToCommence = false
    this.IsRepairing = false
    this.IsSecondShot = !this.Class.IsTwoShooter
    this.IsWrenchVisible = false
    this.QueueBState = BSTATE_NONE
    this.Strength = this.Class.MaxStrength
    this.WhoLastHurtMe = house
    this.Ammo = this.Class.MaxAmmo

    /*
    **	Make sure that newly built house specific building types will act like
    **	the house they are supposed to act like, regardless of who the current
    **	owner may happen to be.
    */
    if ((type === STRUCT_AIRSTRIP || type === STRUCT_HAND) && house !== HOUSE_BAD) {
      this.ActLike = HOUSE_BAD
      this.IsCaptured = true
    }
    if ((type === STRUCT_WEAP || type === STRUCT_BARRACKS) && house !== HOUSE_GOOD) {
      this.ActLike = HOUSE_GOOD
      this.IsCaptured = true
    }
  }

  /** Puts the building in limbo if possible. */
  Destruct_Building(): void {
    if (G.GameActive && this.Class !== null) {
      if (this.House !== null) {
        this.House.CurBuildings--
      }
      this.Limbo()
    }
    this.Destruct_Techno()
  }

  /** C++ delete. */
  override Delete(): void {
    this.Destruct_Building()
    this.IsActive = false
    Buildings.Free(this)
  }

  override What_Am_I(): number {
    return RTTI_BUILDING
  }

  static override Init(): void {
    Buildings.Free_All()
  }

  Fetch_Anim_Control(): AnimControlType {
    return this.Class.Anims[this.BState]!
  }

  override Can_Player_Move(): boolean {
    return false
  }

  override Class_Of(): ObjectTypeClass {
    return this.Class
  }

  override Target_Coord(): number {
    return this.Center_Coord()
  }

  static INI_Name(): string {
    return 'STRUCTURES'
  }

  /** Messages regulate the various cooperative ventures between buildings and units, such as construction, docking and unloading. */
  override Receive_Message(from: RadioClass | null, message: number, param: Ref<number>): number {
    switch (message) {
      /*
      **	This message is received as a request to attach/load/dock with this building.
      **	Verify that this is allowed and return the appropriate response.
      */
      case RADIO_CAN_LOAD:
        super.Receive_Message(from, message, param)
        if (this.BState === BSTATE_CONSTRUCTION || (!G.ScenarioInit && this.In_Radio_Contact())) return RADIO_NEGATIVE
        switch (this.Class.Type) {
          case STRUCT_AIRSTRIP:
            if (from!.What_Am_I() === RTTI_AIRCRAFT && (from as AircraftClass).Class.Type === AIRCRAFT_CARGO) {
              return RADIO_ROGER
            }
            break

          case STRUCT_HELIPAD:
            if (from!.What_Am_I() === RTTI_AIRCRAFT && !(from as AircraftClass).Class.IsFixedWing) {
              return RADIO_ROGER
            }
            break

          case STRUCT_REPAIR:
            if (from!.What_Am_I() === RTTI_UNIT || from!.What_Am_I() === RTTI_AIRCRAFT) {
              return RADIO_ROGER
            }
            return RADIO_NEGATIVE

          case STRUCT_REFINERY:
            if (from!.What_Am_I() === RTTI_UNIT &&
              (from as UnitClass).Class.Type === UNIT_HARVESTER &&
              (G.ScenarioInit || !this.Cargo.Is_Something_Attached())) {

              return RADIO_ROGER
            }
            break

          default:
            break
        }
        return RADIO_NEGATIVE

      /*
      **	This message is received when the object has attached itself to this
      **	building.
      */
      case RADIO_IM_IN:
        if (this.Mission === MISSION_DECONSTRUCTION) {
          return RADIO_NEGATIVE
        }
        switch (this.Class.Type) {
          case STRUCT_REPAIR:
            this.IsReadyToCommence = true
            this.Assign_Mission(MISSION_REPAIR)
            from!.Assign_Mission(MISSION_SLEEP)
            return RADIO_ROGER

          case STRUCT_HELIPAD:
            this.Assign_Mission(MISSION_REPAIR)
            from!.Assign_Mission(MISSION_SLEEP)
            return RADIO_ROGER

          case STRUCT_REFINERY:
            G.ScenarioInit++
            this.Begin_Mode(BSTATE_ACTIVE)
            G.ScenarioInit--
            this.Mark(MARK_CHANGE)
            this.Assign_Mission(MISSION_HARVEST)
            return RADIO_ATTACH
        }
        break

      /*
      **	Docking maneuver maintenance message. See if new order should be given to the
      **	unit trying to dock.
      */
      case RADIO_DOCKING:
        super.Receive_Message(from, message, param)

        /*
        **	When in radio contact for loading, the refinery starts
        **	flashing the lights.
        */
        if (this.Class.Type === STRUCT_REFINERY && this.BState !== BSTATE_FULL) {
          this.Begin_Mode(BSTATE_FULL)
        }

        if (this.Transmit_Message_Radiomessagetype_Radio(RADIO_NEED_TO_MOVE, from) === RADIO_ROGER) {
          if (this.Class.Type === STRUCT_HELIPAD) {
            param.Value = this.As_Target()
          } else {
            if (this.Class.Type === STRUCT_REPAIR) {
              this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_TETHER)
              param.Value = As_Target_Cell(Coord_Cell(this.Center_Coord()))
            } else {
              param.Value = As_Target_Cell(Coord_Cell(Adjacent_Coord(this.Center_Coord(), Dir_Facing(DIR_SW))))
            }
          }

          /*
          **	Tell the harvester to move to the docking pad of the refinery.
          */
          if (this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_MOVE_HERE, param, from) === RADIO_YEA_NOW_WHAT) {
            /*
            **	Since the harvester is already there, tell it to begin the backup
            **	procedure now. If it can't, then tell it to get outta here.
            */
            this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_TETHER)
            if (this.Class.Type === STRUCT_REFINERY && this.Transmit_Message_Radiomessagetype_Radio(RADIO_BACKUP_NOW, from) !== RADIO_ROGER) {
              from!.Scatter(0, true)
            }
          }
        }
        return RADIO_ROGER

      /*
      **	If a transport or harvester is requesting permission to head toward, dock
      **	and load/unload, check to make sure that this is allowed given the current
      **	state of the building.
      */
      // Never: nobody asks this by radio
      case RADIO_ARE_REFINERY:
        if (this.Cargo.Is_Something_Attached() || this.In_Radio_Contact() || this.IsInLimbo || this.House.Class.House !== from!.Owner() || this.Class.Type !== STRUCT_REFINERY) {
          return RADIO_NEGATIVE
        }
        return RADIO_ROGER

      /*
      **	Someone is telling us that it is starting construction. This should only
      **	occur if this is a construction yard and a building was just placed on
      **	the map.
      */
      case RADIO_BUILDING:
        this.Assign_Mission(MISSION_REPAIR)
        super.Receive_Message(from, message, param)
        return RADIO_ROGER

      /*
      **	Someone is telling us that they have finished construction. This should
      **	only occur if this is a construction yard and the building that was being
      **	constructed has finished. In this case, stop the construction yard
      **	animation.
      */
      case RADIO_COMPLETE:
        if (this.Mission !== MISSION_DECONSTRUCTION) {
          this.Assign_Mission(MISSION_GUARD)
        }
        super.Receive_Message(from, message, param)
        return RADIO_ROGER

      /*
      **	This message may occur unexpectedly if the unit in contact with this
      **	building is suddenly destroyed. Handle any cleanup necessary. For example,
      **	a construction yard should stop its construction animation in this case.
      */
      case RADIO_OVER_OUT:
        this.Begin_Mode(BSTATE_IDLE)
        super.Receive_Message(from, message, param)
        return RADIO_ROGER

      /*
      **	This message is received when an object has completely left
      ** building. Sometimes special cleanup action is required when
      **	this event occurs.
      */
      case RADIO_UNLOADED:
        if (this.Class.Type === STRUCT_REPAIR) {
          if (this.Distance_Abstract(from) < 0x0180) {
            return RADIO_ROGER
          }
        }
        super.Receive_Message(from, message, param)
        if (this.Class.Type === STRUCT_WEAP || this.Class.Type === STRUCT_AIRSTRIP || this.Class.Type === STRUCT_REPAIR) return RADIO_RUN_AWAY
        return RADIO_ROGER
    }

    /*
    **	Pass along the message to the default message handler in the radio itself.
    */
    return super.Receive_Message(from, message, param)
  }

  override Draw_It(x: number, y: number, window: number): void {
    throw new Untranslated('BuildingClass::Draw_It') // drawing
  }

  /** Marks the cells under the building, so that they are drawn again. Placed down, a wall becomes an overlay and other buildings get their bib. */
  override Mark(mark: number): boolean {
    if (super.Mark(mark)) {
      const offset = this.Overlap_List()
      const occupy = this.Occupy_List_Bool()
      const cell: Ref<number> = { Value: Coord_Cell(this.Coord) }
      const bib: Ref<number> = { Value: SMUDGE_NONE }

      switch (mark) {
        case MARK_UP:
          Map.Pick_Up(cell.Value, this)
          if (this.Class.Bib_And_Offset(bib, cell)) {
            const smudge = SmudgeClass.New(bib.Value)
            if (smudge !== null) {
              smudge.Disown(cell.Value)
              smudge.Delete()
            }
          }
          break

        case MARK_DOWN:
          /*
          **	Special wall logic is handled here. A building that is really a wall
          **	gets converted into an overlay wall type when it is placed down. The
          **	actual building object itself is destroyed.
          */
          // Never: a wall never stands as a building: Unlimbo makes it an overlay
          if (this.Class.IsWall) {
            switch (this.Class.Type) {
              case STRUCT_BRICK_WALL:
                OverlayClass.New(OVERLAY_BRICK_WALL, cell.Value, this.House.Class.House)
                break

              case STRUCT_BARBWIRE_WALL:
                OverlayClass.New(OVERLAY_BARBWIRE_WALL, cell.Value, this.House.Class.House)
                break

              case STRUCT_SANDBAG_WALL:
                OverlayClass.New(OVERLAY_SANDBAG_WALL, cell.Value, this.House.Class.House)
                break

              case STRUCT_WOOD_WALL:
                OverlayClass.New(OVERLAY_WOOD_WALL, cell.Value, this.House.Class.House)
                break

              case STRUCT_CYCLONE_WALL:
                OverlayClass.New(OVERLAY_CYCLONE_WALL, cell.Value, this.House.Class.House)
                break
            }
            this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_OVER_OUT)
            this.Delete()
          } else {
            if (this.Can_Enter_Cell(cell.Value) === MOVE_OK) {
              /*
              **	Determine if a bib is required for this building. If one is, then
              **	create and place it.
              */
              const newcell: Ref<number> = { Value: cell.Value }
              if (this.Class.Bib_And_Offset(bib, newcell)) {
                SmudgeClass.New(bib.Value, Cell_Coord(newcell.Value), this.House.Class.House)
              }

              Map.Place_Down(cell.Value, this)
            } else {
              return false
            }
          }
          break

        default:
          Map.Refresh_Cells(cell.Value, offset)
          Map.Refresh_Cells(cell.Value, occupy)
          break
      }
      return true
    }
    return false
  }

  /** Fires the weapon at the target. The building must have rotated into position before. Returns the projectile just launched. */
  override Fire_At(target: number, which: number = 0): BulletClass | null {
    const weapon = Weapons[which === 0 ? this.Class.Primary : this.Class.Secondary]! // Never: no building has a second weapon

    const bullet = super.Fire_At(target, which)
    if (bullet !== null) {
      if (this.Class.Type === STRUCT_SAM) {
        const anim = AnimClass.New(ANIM_SAM_N + Dir_Facing(this.PrimaryFacing.Current()), this.Center_Coord())
        if (anim !== null) {
          anim.Attach_To(this)
        }
      } else {
        /*
        **	Flash the muzzle, play sound, and perform any firing animation.
        */
        Sound_Effect_Voctype_Coordinate_Int(weapon.Sound, this.Coord)

        if (weapon.Fires === BULLET_BULLET) {
          AnimClass.New(ANIM_GUN_N + Dir_Facing(this.PrimaryFacing.Current()), this.Fire_Coord(which))
        } else {
          if (weapon.Fires === BULLET_LASER) {
            const source: Ref<number> = { Value: this.Fire_Coord(which) }
            const dest: Ref<number> = { Value: As_Coord(target) }
            this.IsCharging = false
            this.IsCharged = false
            this.Stage.Set_Stage(0)
            this.Stage.Set_Rate(0)

            if (Map.Push_Onto_TacMap(source, dest) && G.SpecialDialog === SDLG_NONE) {
              this.Draw_Laser(source.Value, dest.Value)
              Map.Flag_To_Redraw(true)
            }
            if (Smudges.Avail() > 0) {
              SmudgeClass.New(Random_Pick(SMUDGE_SCORCH1, SMUDGE_SCORCH6), As_Coord(target))
            }
          } else {
            AnimClass.New(ANIM_MUZZLE_FLASH, this.Fire_Coord(which))
          }
        }
        this.Mark(MARK_CHANGE)
      }
    }

    return bullet
  }

  /**
   * The beam of the obelisk between two coordinates that are in view. The C++ draws it straight to the screen in the middle of Fire_At and waits a moment.
   * src/browser/draw/building.ts does that. Without it nothing is drawn.
   */
  Draw_Laser(_source: number, _dest: number): void {}

  /** The logic of the building for one tick. */
  override AI(): void {
    /*
    **	Process building animation state changes. Transition to a following state
    **	if there is one specified and the current animation sequence has expired.
    **	This process must occur before mission AI since the mission AI relies on
    **	the bstate change to occur immediately before the MissionClass::AI.
    */
    const stagechange = this.Stage.Graphic_Logic()
    let toloop = false

    /*
    **	Always refresh the SAM site if it has an animation change.
    */
    if (this.Class.Type === STRUCT_SAM && stagechange) this.Mark(MARK_CHANGE)

    if ((!this.Class.IsTurretEquipped && this.Class.Type !== STRUCT_OBELISK) || this.Mission === MISSION_CONSTRUCTION || this.Mission === MISSION_DECONSTRUCTION) {
      if (stagechange) {
        /*
        **	Check for animation end or if special case of MCV deconstructing when it is allowed
        **	to convert back into an MCV.
        */
        const ctrl = this.Fetch_Anim_Control()

        /*
        **	When the last frame of the current animation sequence is reached, flag that
        **	a new mission may be started. This must occur before the animation actually
        **	loops so that if a mission change does occur, it will have a chance to change
        **	the building graphic before the last frame is replaced by the first frame of
        **	the loop.
        */
        if (this.Stage.Fetch_Stage() === ctrl.Start + ctrl.Count - 1 ||
          (Special.IsMCVDeploy && this.Class.Type === STRUCT_CONST && this.Mission === MISSION_DECONSTRUCTION && this.Stage.Fetch_Stage() === 42 - 19)) {

          this.IsReadyToCommence = true
        }

        /*
        **	If the animation advances beyond the last frame, then start the animation
        **	sequence over from the beginning.
        */
        if (this.Stage.Fetch_Stage() >= ctrl.Start + ctrl.Count) {
          toloop = true
        }
        this.Mark(MARK_CHANGE)
      } else {
        if (this.BState === BSTATE_NONE || this.Stage.Fetch_Rate() === 0) {
          this.IsReadyToCommence = true
        }
      }
    }

    /*
    **	If there is a door that is animating, then it might cause this building
    **	to be redrawn. Check for and flag to redraw as necessary.
    */
    if (this.Door.Time_To_Redraw()) {
      this.Door.Clear_Redraw_Flag()
      this.Mark(MARK_CHANGE)
    }

    /*
    **	The animation sequence has looped. Restart it and flag this loop condition.
    **	This is used to tell the mission system that the animation has completed. It
    **	also signals that now is a good time to act on any pending mission.
    */
    if (toloop) {
      const ctrl = this.Fetch_Anim_Control()
      if (this.BState === BSTATE_CONSTRUCTION || this.BState === BSTATE_IDLE) {
        this.Stage.Set_Rate(Options.Normalize_Delay(ctrl.Rate))
      } else {
        this.Stage.Set_Rate(ctrl.Rate)
      }
      this.Stage.Set_Stage(ctrl.Start)
      this.Mark(MARK_CHANGE)
    }

    /*
    **	If now is a good time to act on a new mission, then do so. This process occurs
    **	here because some outside event may have requested a mission change for the building.
    **	Such outside requests (player input) must be initiated BEFORE the normal AI process.
    */
    if (this.IsReadyToCommence && this.BState !== BSTATE_CONSTRUCTION) {
      /*
      **	Clear the commencement flag ONLY if something actually occurred. By acting
      **	this way, a building can set the IsReadyToCommence flag before it goes
      **	to "sleep" knowing that it will wake up as soon as a new mission comes
      **	along.
      */
      if (this.Commence()) {
        this.IsReadyToCommence = false
      }
    }

    /*
    **	Proceed with normal logic processing. This is where the mission processing
    **	occurs. This call must be located after the animation sequence makes the
    **	transition to the next frame (see above) in order for the mission logic to
    **	act at the exact moment of graphic transition BEFORE it has a chance to
    **	be displayed.
    **
    **	A building that has been sold is deleted in there, and the original goes on with it all the same. So if it was hit since its last AI,
    **	the power of the house is adjusted once more below, although Limbo has taken off all that the building gave.
    */
    super.AI()

    /*
    **	If now is a good time to act on a new mission, then do so. This occurs here because
    **	some AI event may have requested a mission change (usually from another mission
    **	state machine). This must occur here before it has a chance to render.
    */
    if (this.IsReadyToCommence) {
      if (this.Commence()) {
        this.IsReadyToCommence = false
      }
    }

    /*
    **	If a change of animation was requested, then make the change
    **	now. The building animation system acts independently but subordinate
    **	to the mission state machine system. By performing the animation change-up
    **	here, the mission AI system is ensured of immediate visual affect when it
    **	decides to change the animation state of the building.
    */
    if (this.QueueBState !== BSTATE_NONE) {
      if (this.BState !== this.QueueBState) {
        this.BState = this.QueueBState
        const ctrl = this.Fetch_Anim_Control()
        if (this.BState === BSTATE_CONSTRUCTION || this.BState === BSTATE_IDLE) {
          this.Stage.Set_Rate(Options.Normalize_Delay(ctrl.Rate))
        } else {
          this.Stage.Set_Rate(ctrl.Rate)
        }
        this.Stage.Set_Stage(ctrl.Start)
      }
      this.QueueBState = BSTATE_NONE
    }

    /*
    **	If the building's strength has changed, then update the power
    **	accordingly.
    */
    if (this.Strength !== this.LastStrength) {
      const oldpower = this.Power_Output()
      this.LastStrength = this.Strength
      const newpower = this.Power_Output()
      this.House.Adjust_Power(newpower - oldpower)
    }

    /*
    **	Check to see if the destruction countdown timer is active. If so, then decrement it.
    **	When this timer reaches zero, the building is removed from the map. All the explosions
    **	are presumed to be in progress at this time.
    */
    if (!this.Strength) {
      if (this.CountDown.Expired()) {
        this.Limbo()
        this.Drop_Debris(this.WhomToRepay)
        this.Delete()
      }
      return
    }

    /*
    **	Obelisk charging logic.
    */
    if (this.Class.Type === STRUCT_OBELISK && this.BState !== BSTATE_CONSTRUCTION) {
      if (Target_Legal(this.TarCom) && this.House.Power_Fraction() >= 0x0100) {
        if (!this.IsCharged) {
          if (this.IsCharging) {
            if (stagechange) {
              this.Mark(MARK_CHANGE)
              if (this.Stage.Fetch_Stage() >= 4) {
                this.IsCharged = true
                this.IsCharging = false
                this.Stage.Set_Rate(0)
              }
            }
          } else {
            this.IsCharged = false
            this.IsCharging = true
            this.Stage.Set_Stage(0)
            this.Stage.Set_Rate(OBELISK_ANIMATION_RATE)
            Sound_Effect_Voctype_Coordinate_Int(VOC_LASER_POWER, this.Coord)
          }
        }
      } else {
        if (this.IsCharging || this.IsCharged) {
          this.Mark(MARK_CHANGE)
          this.IsCharging = false
          this.IsCharged = false
          this.Stage.Set_Stage(0)
          this.Stage.Set_Rate(0)
        }
      }
    }

    /*
    **	Handle any repair process that may be going on.
    */
    if (this.IsRepairing) {
      if (Frame % 15 === 0) {
        this.IsWrenchVisible = !this.IsWrenchVisible
        this.Mark(MARK_CHANGE)
        const cost = this.Class.Repair_Cost()
        const step = this.Class.Repair_Step()

        /*
        **	Check for and expend any necessary monies to continue the repair.
        */
        if (this.House.Available_Money() >= cost) {
          this.House.Spend_Money(cost)
          this.Strength = ((this.Strength + step) << 16) >> 16

          if (this.Strength >= this.Class.MaxStrength) {
            this.Strength = this.Class.MaxStrength
            this.IsRepairing = false
          }
        } else {
          this.IsRepairing = false
        }
      }
    }

    /*
    **	Handle any production tied to this building. Only computer controlled buildings have
    **	production attached to the building itself. The player uses the sidebar interface for
    **	all production control.
    */
    if (this.Factory !== null && this.Factory.Has_Completed() && this.PlacementDelay.Expired()) {
      switch (this.Exit_Object(this.Factory.Get_Object())) {
        /*
        **	If the object could not leave the factory, then either request
        **	a transport, place the (what must be a) building using another method, or
        **	abort the production and refund money.
        */
        case 0:
          this.Factory.Abandon()
          this.Factory.Delete()
          this.Factory = null
          break

        case 1:
          this.PlacementDelay.Set(TICKS_PER_SECOND * 3)
          break

        case 2:
          this.Factory.Completed()
          this.Factory.Delete()
          this.Factory = null
          break
      }
    }

    /*
    **	For computer controlled buildings, determine what should be produced and start
    **	production accordingly.
    */
    if (!this.House.IsHuman && this.Mission !== MISSION_CONSTRUCTION && this.Mission !== MISSION_DECONSTRUCTION) {
      /*
      **	Possibly start repair process if the building is below half strength.
      */
      let ratio = 0x0040
      if (G.Scenario > 6) ratio = 0x0080
      if (G.Scenario > 10) ratio = 0x00C0
      if (this.Class.IsRepairable && this.Health_Ratio() <= ratio) {
        if (this.House.Available_Money() >= REPAIR_THRESHHOLD) {
          this.Repair(1)
        } else {
          if (this.IsTickedOff && G.Scenario > 2 && Random_Pick(0, 50) < G.Scenario && this.Trigger === null) {
            this.Sell_Back(1)
          }
        }
      }

      /*
      **	Buildings that produce other objects have special factory logic handled here.
      */
      if (this.Class.ToBuild !== RTTI_NONE) {
        if (this.Factory !== null) {
          /*
          **	If production has halted, then just abort production and make the
          **	funds available for something else.
          */
          if (this.PlacementDelay.Expired() && !this.Factory.Is_Building()) {
            this.Factory.Abandon()
            this.Factory.Delete()
            this.Factory = null
          }
        } else {
          /*
          **	Only look to start production if there is at least a small amount of
          **	money available. In cases where there is no practical money left, then
          **	production can never complete -- don't bother starting it.
          */
          if (this.House.IsStarted && this.House.Available_Money() > 10) {
            const techno = this.House.Suggest_New_Object(this.Class.ToBuild)

            /*
            **	If a suitable object type was selected for production, then start
            **	producing it now.
            */
            if (techno !== null) {
              this.Factory = FactoryClass.New()
              if (this.Factory !== null) {
                if (!this.Factory.Set_Technotype_House(techno, this.House)) {
                  this.Factory.Delete()
                  this.Factory = null
                } else {
                  this.Factory.Start()
                }
              }
            }
          }
        }
      }
    }

    /*
    **	Check for demolition timeout. When timeout has expired, the building explodes.
    */
    if (this.IsGoingToBlow && this.CountDown.Expired()) {
      G.SabotagedType = this.Class.Type
      const damage: Ref<number> = { Value: 5000 }
      this.Take_Damage(damage, 0, WARHEAD_FIRE, As_Techno(this.WhomToRepay))
      this.Mark(MARK_CHANGE)
    }

    /*
    **	If the building was in a recoil state (as it would be just as it fires), then
    **	restore the building.
    */
    if (this.IsInRecoilState) {
      this.IsInRecoilState = false
      this.Mark(MARK_CHANGE)
    }

    /*
    **	Turret equipped buildings must handle turret rotation logic here. This entails
    **	rotating the turret to the desired facing as well as figuring out what that
    **	desired facing should be.
    */
    if (this.Class.IsTurretEquipped && this.Mission !== MISSION_CONSTRUCTION && this.Mission !== MISSION_DECONSTRUCTION) {
      /*
      **	Rotate turret to match desired facing.
      */
      if (this.PrimaryFacing.Is_Rotating()) {
        if (this.Class.Type === STRUCT_SAM) {
          if (this.PrimaryFacing.Rotation_Adjust(15)) {
            this.Mark(MARK_CHANGE)
          }
        } else {
          if (this.PrimaryFacing.Rotation_Adjust(12)) {
            this.Mark(MARK_CHANGE)
          }
        }
      }
    }
  }

  /** Places the building on the map. This fails if there is no room for it. A wall becomes an overlay instead. */
  override Unlimbo(coord: number, dir: number = DIR_N): boolean {
    /*
    **	If this is a wall type building, then it never gets unlimboed. Instead, it gets
    **	converted to an overlay type.
    */
    if (this.Class.IsWall) {
      if (this.Can_Enter_Cell(Coord_Cell(coord), FACING_NONE) === MOVE_OK) {
        let otype = OVERLAY_NONE
        switch (this.Class.Type) {
          case STRUCT_SANDBAG_WALL:
            otype = OVERLAY_SANDBAG_WALL
            break

          case STRUCT_CYCLONE_WALL:
            otype = OVERLAY_CYCLONE_WALL
            break

          case STRUCT_BRICK_WALL:
            otype = OVERLAY_BRICK_WALL
            break

          case STRUCT_BARBWIRE_WALL:
            otype = OVERLAY_BARBWIRE_WALL
            break

          case STRUCT_WOOD_WALL:
            otype = OVERLAY_WOOD_WALL
            break
        }
        if (otype !== OVERLAY_NONE) {
          const o = OverlayTypeClass.As_Reference(otype).Create_One_Of(this.House)
          if (o !== null && o.Unlimbo(coord)) {
            Map.Cell(Coord_Cell(coord)).Owner = this.House.Class.House
            this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_OVER_OUT)
            this.Delete()
            return true
          }
        }
      }
      return false
    }

    /*
    **	Normal building unlimbo process.
    */
    if (super.Unlimbo(coord, dir)) {
      /*
      **	Ensure that the owning house knows about the
      **	new object. The shift takes the lowest five bits of the type, so the types from 32 on share the bits of the others.
      */
      this.House.BScan = (this.House.BScan | (1 << this.Class.Type)) >>> 0
      this.House.ActiveBScan = (this.House.ActiveBScan | (1 << this.Class.Type)) >>> 0

      /*
      **	Update the total factory type, assuming this building has a factory.
      */
      switch (this.Class.ToBuild) {
        case RTTI_AIRCRAFTTYPE:
          this.House.AircraftFactories++
          break

        case RTTI_INFANTRYTYPE:
          this.House.InfantryFactories++
          break

        case RTTI_UNITTYPE:
          this.House.UnitFactories++
          break

        case RTTI_BUILDINGTYPE:
          this.House.BuildingFactories++
          break

        default:
          break
      }

      /*
      **	Possibly the sidebar will be affected by this addition.
      */
      this.House.IsRecalcNeeded = true
      this.LastStrength = 0

      if ((!this.IsDiscoveredByPlayer && Map.Cell(Coord_Cell(coord)).IsVisible) || G.GameToPlay !== GAME_NORMAL) {
        this.Revealed(G.PlayerPtr)
      }
      if (!this.House.IsHuman) {
        this.Revealed(this.House)
      }

      if (this.IsOwnedByPlayer) {
        Map.IsToRedraw_Power = true
        Map.Flag_To_Redraw(false)
      }
      return true
    }
    return false
  }

  /** Inflicts damage points, with the damage animation and the destruction of the building. */
  override Take_Damage(damage: Ref<number>, distance: number, warhead: number, source: TechnoClass | null = null): number {
    let res = RESULT_NONE

    if (this !== source) {
      if (source !== null) this.Base_Is_Attacked(source)

      const offset = this.Occupy_List_Bool()!

      /*
      **	SPECIAL CASE:
      **	SAM sites that are closed will take half damage, but never less than one point.
      */
      if (this.Class.Type === STRUCT_SAM && this.Status === SAM_UNDERGROUND) {
        damage.Value = (damage.Value / 2) | 0
        damage.Value++
      }

      /*
      **	Damage from an ion cannon against the Temple of Nod does more damage than
      **	usual.
      */
      if (G.GameToPlay === GAME_NORMAL && this.Class.Type === STRUCT_TEMPLE && warhead === WARHEAD_PB) {
        damage.Value += (damage.Value / 2) | 0
      }

      /*
      **	Perform the low level damage assessment.
      */
      res = super.Take_Damage(damage, distance, warhead, source)

      switch (res) {
        case RESULT_DESTROYED: {
          /*
          **	Destroy all attached objects.
          */
          while (this.Cargo.Attached_Object() !== null) {
            const obj = this.Cargo.Detach_Object()!

            this.Detach_All(true)
            obj.Delete()
          }

          Sound_Effect_Voctype_Coordinate_Int(VOC_XPLOBIG4, this.Coord)
          for (let index = 0; offset[index] !== REFRESH_EOL; index++) {
            const cell = Coord_Cell(this.Coord) + offset[index]!

            /*
            **	If the building is destroyed, then lots of
            **	explosions occur.
            */
            if (Smudges.Avail() > 0) {
              SmudgeClass.New(Random_Pick(SMUDGE_CRATER1, SMUDGE_CRATER6), Cell_Coord(cell))
            }
            if (Random_Pick(0, 1) === 0) {
              if (Anims.Avail() > 0) {
                const loop = Random_Pick(1, 3)
                const timedelay = Random_Pick(0, 7)
                AnimClass.New(ANIM_FIRE_SMALL, Coord_Scatter(Cell_Coord(cell), 0x0080), timedelay, loop)
              }
              if (Random_Pick(0, 1) === 0) {
                if (Anims.Avail() > 0) {
                  const loop = Random_Pick(1, 3)
                  const timedelay = Random_Pick(0, 7)
                  AnimClass.New(ANIM_FIRE_MED, Coord_Scatter(Cell_Coord(cell), 0x0040), timedelay, loop)
                }
              }
            }
            if (Anims.Avail() > 0) {
              const timedelay = Random_Pick(0, 3)
              AnimClass.New(ANIM_FBALL1, Coord_Scatter(Cell_Coord(cell), 0x0040), timedelay)
            }
          }

          // Shake_Screen(Cost_Of() / 400) stands here. It does nothing in the Windows version: its first instructions return.
          Sound_Effect_Voctype_Coordinate_Int(VOC_CRUMBLE, this.Coord)
          if (this.Mission === MISSION_DECONSTRUCTION) {
            this.CountDown.Set(0)
            this.Stage.Set_Rate(0)
          } else {
            this.CountDown.Set(8)
          }

          /*
          **	A destruction of the Temple by an ion cannon requires a global
          **	remembering of this fact. The finale uses this information to
          **	play the correct movie.
          */
          if (this.Class.Type === STRUCT_TEMPLE && warhead === WARHEAD_PB) {
            G.TempleIoned = true
          } else {
            G.TempleIoned = false
          }
          break
        }

        case RESULT_HALF:
          if (this.Class.Type === STRUCT_PUMP) {
            const anim = AnimClass.New(ANIM_OILFIELD_BURN, Coord_Add(this.Coord, 0x00400130), 1)
            if (anim !== null) {
              anim.Attach_To(this)
            }
          }
          // Fall into next case.

        case RESULT_MAJOR:
          Sound_Effect_Voctype_Coordinate_Int(VOC_XPLOBIG4, this.Coord)
          for (let index = 0; offset[index] !== REFRESH_EOL; index++) {
            const cell = Coord_Cell(this.Coord) + offset[index]!
            let anim: AnimClass | null = null

            /*
            **	Show pieces of fire to indicate that a significant change in
            **	damage level has occurred.
            */
            if (warhead === WARHEAD_FIRE) {
              switch (Random_Pick(0, 13)) {
                case 0:
                case 1:
                case 2:
                case 3:
                case 4:
                  if (Anims.Avail() > 0) {
                    const loop = Random_Pick(1, 3)
                    anim = AnimClass.New(ANIM_ON_FIRE_SMALL, Coord_Scatter(Cell_Coord(cell), 0x0060), 0, loop)
                  }
                  break

                case 5:
                case 6:
                case 7:
                  if (Anims.Avail() > 0) {
                    const loop = Random_Pick(1, 3)
                    anim = AnimClass.New(ANIM_ON_FIRE_MED, Coord_Scatter(Cell_Coord(cell), 0x0060), 0, loop)
                  }
                  break

                case 8:
                  if (Anims.Avail() > 0) {
                    anim = AnimClass.New(ANIM_ON_FIRE_BIG, Coord_Scatter(Cell_Coord(cell), 0x0060), 0, 1)
                  }
                  break

                case 9:
                case 10:
                case 11:
                case 12:
                case 13:
                  break
              }
            } else {
              if (Random_Pick(0, 1) === 0) {
                if (Anims.Avail() > 0) {
                  const loop = Random_Pick(1, 3)
                  const timedelay = Random_Pick(0, 7)
                  anim = AnimClass.New(ANIM_FIRE_SMALL, Coord_Scatter(Cell_Coord(cell), 0x0060), timedelay, loop)
                }
              }
            }

            /*
            **	If the animation was created, then attach it to the building.
            */
            if (anim !== null) {
              anim.Attach_To(this)
            }
          }
          break

        case RESULT_NONE:
          break
      }

      if (source !== null && res !== RESULT_NONE) {
        /*
        **	If any damage occurred, then inform the house of this fact. If it is the player's
        **	house, it might announce this fact.
        */
        this.House.Attacked()

        /*
        ** Save the type of the house that's doing the damage, so if the building burns
        ** to death credit can still be given for the kill
        */
        this.WhoLastHurtMe = source.Owner()

        /*
        **	When certain buildings are hit, they "snap out of it" and
        **	return fire if they are able and allowed.
        */
        if (this.Class.Type !== STRUCT_SAM &&
          !this.House.Is_Ally_Object(source) &&
          this.Class.Primary !== WEAPON_NONE &&
          (!Target_Legal(this.TarCom) || !this.In_Range_Target_Int(this.TarCom))) {

          if (source.What_Am_I() !== RTTI_AIRCRAFT && (!this.House.IsHuman || Special.IsSmartDefense)) {
            this.Assign_Target(source.As_Target())
          } else {
            /*
            **	Generate a random rotation effect since there is nothing else that this
            **	building can do.
            */
            if (!this.PrimaryFacing.Is_Rotating()) {
              this.PrimaryFacing.Set_Desired(Random_Pick(DIR_N, DIR_MAX))
            }
          }
        }
      }
    }

    return res
  }

  /** Reveals the cells around the building in accordance with its sighting range. */
  override Look(_incremental: boolean = false): void {
    if (this.IsOwnedByPlayer || this.IsDiscoveredByPlayer) {
      Map.Sight_From(Coord_Cell(this.Center_Coord()), this.Class.SightRange, false)
    }
  }

  /** Places the rubble of a destroyed building, with its survivors, smoke and scars in the ground. */
  Drop_Debris(source: number = TARGET_NONE): void {
    /*
    **	Special case for Moebius to run from destroyed technology
    **	building.
    */
    if (G.GameToPlay === GAME_NORMAL && this.Class.Type === STRUCT_MISSION && G.PlayerPtr!.ActLike === HOUSE_BAD && G.Scenario === 10) {
      const i = InfantryClass.New(INFANTRY_CHAN, this.House.Class.House)

      G.ScenarioInit++
      if (i !== null && i.Unlimbo(this.Center_Coord(), DIR_N)) { // null when 300 soldiers are there already: the original crashes
        i.Trigger = TriggerClass.As_Pointer('CHAN')
        i.Strength = Random_Pick(5, i.Class.MaxStrength)
        G.ScenarioInit--
        i.Scatter(0, true)
        G.ScenarioInit++
        i.Assign_Mission(MISSION_GUARD_AREA)
      } else {
        i?.Delete()
      }
      G.ScenarioInit--
    }

    /*
    **	Generate random survivors from the destroyed building.
    */
    const cell = Coord_Cell(this.Coord)
    const offset = this.Occupy_List_Bool()!
    let odds = 2
    if (Target_Legal(this.WhomToRepay)) odds -= 1
    if (this.IsCaptured) odds += 6
    for (let index = 0; offset[index] !== REFRESH_EOL; index++) {
      const newcell = cell + offset[index]!

      /*
      **	Infantry could run out of a destroyed building.
      */
      if (!this.House.IsToDie && !this.IsSurvivorless) {
        let i: InfantryClass | null = null

        if (Random_Pick(0, odds) === 1) {
          if (Infantry.Avail() > 0) i = InfantryClass.New(this.Crew_Type(), this.House.Class.House)
          if (i !== null) {
            if (this.Class.Get_Buildup_Data() !== null && i.Class.IsNominal) i.IsTechnician = true
            G.ScenarioInit++
            if (i.Unlimbo(Cell_Coord(newcell), DIR_N)) {
              i.Strength = Random_Pick(5, i.Class.MaxStrength)
              i.Scatter(0, true)
              if (source !== TARGET_NONE && !this.House.Is_Ally_Object(As_Object(source))) {
                i.Assign_Mission(MISSION_ATTACK)
                i.Assign_Target(source)
              } else {
                if (this.House.IsHuman) {
                  i.Assign_Mission(MISSION_GUARD)
                } else {
                  i.Assign_Mission(MISSION_HUNT)
                }
              }
            } else {
              i.Delete()
            }
            G.ScenarioInit--
          }
        }
      }

      /*
      **	Possibly add some smoke rising from the ashes of the building.
      */
      switch (Random_Pick(0, 5)) {
        case 0:
        case 1:
        case 2:
          if (Anims.Avail() > 0) {
            const loop = Random_Pick(1, 2)
            const timedelay = Random_Pick(0, 5)
            AnimClass.New(ANIM_SMOKE_M, Coord_Scatter(Cell_Coord(newcell), 0x0050, false), timedelay, loop)
          }
          break

        default:
          break
      }

      /*
      **	The building always scars the ground in some fashion.
      */
      if (Random_Pick(0, 3) === 0) {
        if (Smudges.Avail() > 0) {
          SmudgeClass.New(Random_Pick(SMUDGE_SCORCH1, SMUDGE_SCORCH6), Cell_Coord(newcell))
        }
      } else {
        if (Smudges.Avail() > 0) {
          const pos = Coord_Scatter(Cell_Coord(newcell), 0x0080, false)
          SmudgeClass.New(Random_Pick(SMUDGE_CRATER1, SMUDGE_CRATER6), pos)
        }
      }
    }
  }

  /** The player clicked on an object while this building is selected. */
  override Active_Click_With_Actiontype_Object(action: number, object: ObjectClass | null): void {
    if (action === ACTION_ATTACK) {
      this.Player_Assign_Mission(MISSION_ATTACK, object!.As_Target())
    }

    if (action === ACTION_SELF && this.Class.IsFactory) {
      OutList.Add(EventClass_Target(EventClass_PRIMARY, this.As_Target()))
    }
  }

  /** The player clicked on a cell while this building is selected: the ground is a target too. */
  override Active_Click_With_Actiontype_Cell(action: number, cell: number): void {
    if (action === ACTION_ATTACK) {
      this.Player_Assign_Mission(MISSION_ATTACK, As_Target_Cell(cell))
    }
  }

  /** Assigns a target to a building that can attack. Out of range it gets none, except for a SAM site. */
  override Assign_Target(target: number): void {
    if (this.Class.Type !== STRUCT_SAM && !this.In_Range_Target_Int(target, 0)) {
      target = TARGET_NONE
    }

    super.Assign_Target(target)
  }

  /**
   * Lets an object leave the building, such as a vehicle that the factory has produced. Typically, the object is placed down on the map such that it overlaps
   * the building, and then it is ordered to a free cell beside it. The two are in radio contact and tethered until it gets there.
   *
   * Returns 0 for complete failure (refund money please), 1 for temporarily prevented (try again later please), 2 for success.
   */
  override Exit_Object(base: TechnoClass | null): number {
    if (base === null) return 0

    const ttype = base.Class_Of() as TechnoTypeClass

    /*
    **	A unit exiting a building is always considered to be "locked". That means, it
    **	will be considered as to have legally entered the visible map domain.
    */
    base.IsLocked = true

    /*
    **	Find a good cell to unload the object to. The object, probably a vehicle
    **	will drive/walk to the adjacent free cell.
    */
    switch (base.What_Am_I()) {
      case RTTI_AIRCRAFT: {
        const air = base as AircraftClass
        if (!this.In_Radio_Contact()) {
          air.Altitude = 0
          G.ScenarioInit++
          if (air.Unlimbo(this.Docking_Coord(), air.Pose_Dir())) {
            this.Transmit_Message_Radiomessagetype_Radio(RADIO_HELLO, air)
            this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_TETHER)
            G.ScenarioInit--
            return 2
          }
          G.ScenarioInit--
        } else {
          let cell: number
          if (Cell_X(Coord_Cell(this.Center_Coord())) - Map.MapCellX < ((Map.MapCellWidth / 2) | 0)) {
            cell = XY_Cell(Map.MapCellX - 1, Random_Pick(0, Map.MapCellHeight - 1) + Map.MapCellY)
          } else {
            cell = XY_Cell(Map.MapCellX + Map.MapCellWidth, Random_Pick(0, Map.MapCellHeight - 1) + Map.MapCellY)
          }
          G.ScenarioInit++
          if (air.Unlimbo(Cell_Coord(cell), DIR_N)) {
            air.Assign_Destination(As_Target_Cell(this.Nearby_Location(air)))
            air.Assign_Mission(MISSION_MOVE)
            G.ScenarioInit--
            return 2
          }
          G.ScenarioInit--
        }
        break
      }

      case RTTI_INFANTRY:
      case RTTI_UNIT:
        switch (this.Class.Type) {
          case STRUCT_REFINERY:
            if (base.What_Am_I() === RTTI_UNIT) {
              let cell = Coord_Cell(this.Center_Coord())
              const unit = base as UnitClass

              cell = Adjacent_Cell(cell, FACING_SW)
              G.ScenarioInit++
              if (unit.Unlimbo(Coord_Add(unit.Coord, 0x00550060), DIR_SW_X2)) {
                unit.PrimaryFacing.Set(DIR_SW_X2)
                this.Transmit_Message_Radiomessagetype_Radio(RADIO_HELLO, unit)
                this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_TETHER)
                unit.Assign_Mission(MISSION_HARVEST)
                unit.Force_Track(DriveClass_OUT_OF_REFINERY, Cell_Coord(cell))
                unit.Set_Speed(128)
              }
              G.ScenarioInit--
            } else {
              // The C++ passes `true` for the coordinate of the threat, and so nothing for `forced`.
              base.Scatter(1)
            }
            break

          case STRUCT_AIRSTRIP:
            if (Create_Special_Reinforcement(this.House, AircraftTypeClass.As_Reference(AIRCRAFT_CARGO), ttype, TMISSION_UNLOAD, this.As_Target())) {
              base.Delete()
              return 2
            }
            return 0

          case STRUCT_WEAP:
            G.ScenarioInit++
            if (base.Unlimbo(Coord_Add(this.Coord, this.Class.ExitPoint), DIR_SW)) {
              base.Mark(MARK_UP)
              base.Coord = Coord_Add(this.Coord, this.Class.ExitPoint)
              base.Mark(MARK_DOWN)
              this.Transmit_Message_Radiomessagetype_Radio(RADIO_HELLO, base)
              this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_TETHER)
              this.Assign_Mission(MISSION_UNLOAD)
              G.ScenarioInit--
              return 2
            }
            G.ScenarioInit--
            break

          case STRUCT_BARRACKS:
          case STRUCT_HAND: {
            const cell = this.Find_Exit_Cell(base)
            if (cell) {
              const dir = this.Direction_Cell(cell)
              const start = Coord_Add(this.Coord, this.Class.ExitPoint)

              G.ScenarioInit++
              if (base.Unlimbo(start, dir)) {
                base.Assign_Mission(MISSION_MOVE)
                base.Assign_Destination(As_Target_Cell(cell))

                /*
                **	Establish radio contact so unload coordination can occur. This
                **	radio contact should always succeed.
                */
                if (this.Transmit_Message_Radiomessagetype_Radio(RADIO_HELLO, base) === RADIO_ROGER) {
                  this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_UNLOAD)
                }
                G.ScenarioInit--
                return 2
              }
              G.ScenarioInit--
            }
            break
          }
        }
        break

      case RTTI_BUILDING:
        if (!this.House.IsHuman) {
          /*
          **	Find the next available spot to place this newly created building. If the
          **	building could be placed at the desired location, fine. If not, then this
          **	routine will return failure. The calling routine will probably abandon this
          **	building in preference to building another.
          */
          const node = Base.Next_Buildable((base as BuildingClass).Class.Type)
          if (node !== null) {
            if (this.Flush_For_Placement(base, Coord_Cell(node.Coord))) {
              return 1
            }
            if (base.Unlimbo(node.Coord)) {
              return 2
            }
          }
        }
        break
    }

    /*
    **	Failure to exit the object results in a false return value.
    */
    return 0
  }

  /** Tells the sidebar of the objects that can be built here. */
  Update_Buildables(): void {
    if (this.House === G.PlayerPtr && !this.IsInLimbo && this.IsDiscoveredByPlayer) {
      switch (this.Class.ToBuild) {
        case RTTI_BUILDINGTYPE:
          for (let i = STRUCT_FIRST; i < STRUCT_COUNT; i++) {
            if (G.PlayerPtr.Can_Build_Structtype_Housestype(i, this.ActLike)) {
              Map.Add(RTTI_BUILDINGTYPE, i)
            }
          }
          break

        case RTTI_UNITTYPE:
          for (let u = UNIT_FIRST; u < UNIT_COUNT; u++) {
            if (G.PlayerPtr.Can_Build_Unittype_Housestype(u, this.ActLike)) {
              Map.Add(RTTI_UNITTYPE, u)
            }
          }
          break

        case RTTI_INFANTRYTYPE:
          for (let f = INFANTRY_FIRST; f < INFANTRY_COUNT; f++) {
            if (G.PlayerPtr.Can_Build_Infantrytype_Housestype(f, this.ActLike)) {
              Map.Add(RTTI_INFANTRYTYPE, f)
            }
          }
          break

        case RTTI_AIRCRAFTTYPE:
          for (let a = AIRCRAFT_FIRST; a < AIRCRAFT_COUNT; a++) {
            if (G.PlayerPtr.Can_Build_Aircrafttype_Housestype(a, this.ActLike)) {
              Map.Add(RTTI_AIRCRAFTTYPE, a)
            }
          }
          break
      }
    }
  }

  /** The attached animation has ended: nothing follows from that for a building. */
  override Fire_Out(): void {}

  /** Takes the building off the map. The house loses its power, drain, capacity and factory. */
  override Limbo(): boolean {
    if (!this.IsInLimbo) {
      /*
      **	Update the total factory type, assuming this building has a factory.
      */
      switch (this.Class.ToBuild) {
        case RTTI_AIRCRAFTTYPE:
          this.House.AircraftFactories--
          break

        case RTTI_INFANTRYTYPE:
          this.House.InfantryFactories--
          break

        case RTTI_UNITTYPE:
          this.House.UnitFactories--
          break

        case RTTI_BUILDINGTYPE:
          this.House.BuildingFactories--
          break

        default:
          break
      }

      this.House.IsRecalcNeeded = true

      /*
      **	Update the power status of the owner's house.
      */
      this.House.Adjust_Power(-this.Power_Output())
      this.House.Adjust_Drain(-this.Class.Drain)
      this.House.Adjust_Capacity(-this.Class.Capacity, true)
      if (this.House === G.PlayerPtr) {
        Map.IsToRedraw_Power = true
        Map.Flag_To_Redraw(false)
      }

      /*
      **	This could be a building that builds. If so, then the sidebar may need adjustment.
      ** Set IsInLimbo to true to "fool" the sidebar into knowing that this building
      ** isn't available.  Set it back to false so the rest of the Limbo code works.
      ** Otherwise, the sidebar won't properly remove non-available buildables.
      */
      if (this.IsOwnedByPlayer && !G.ScenarioInit) {
        this.IsInLimbo = true
        Map.Recalc()
        this.IsInLimbo = false
      }
    }
    return super.Limbo()
  }

  /** Where a projectile would appear if this building were to fire. */
  override Fire_Coord(_which: number): number {
    let coord = this.Center_Coord() // Center of firing building.

    /*
    **	Make adjustments to the firing coordinate to account for turret
    **	position. This depends on building type and turret facing.
    */
    switch (this.Class.Type) {
      default:
      case STRUCT_GTOWER:
      case STRUCT_ATOWER:
        coord = Coord_Move(coord, DIR_N, 0x0030)
        if (Target_Legal(this.TarCom)) {
          coord = Coord_Move(coord, Direction(coord, As_Coord(this.TarCom)), 0x0040)
        }
        break

      case STRUCT_OBELISK:
        coord = Coord_Move(coord, DIR_N, 0x00A8)
        coord = Coord_Move(coord, DIR_W, 0x0018)
        break

      case STRUCT_SAM:
      case STRUCT_TURRET:
        coord = Coord_Move(coord, DIR_N, 0x0030)
        coord = Coord_Move(coord, this.PrimaryFacing.Current(), 0x0080)
        break
    }

    return coord
  }

  /** Searches for a target that the building can fire upon. Only a SAM site does not look for ground targets. */
  override Greatest_Threat(threat: number): number {
    if (this.Class.Type !== STRUCT_SAM) {
      threat |= THREAT_INFANTRY | THREAT_BOATS | THREAT_VEHICLES | THREAT_RANGE

      if (!this.House.IsHuman) {
        threat |= THREAT_BUILDINGS
      }
    } else {
      threat |= THREAT_AREA
    }

    if (this.Class.Primary !== WEAPON_NONE && BulletTypeClass.As_Reference(Weapons[this.Class.Primary]!.Fires).IsAntiAircraft) {
      threat |= THREAT_AIR
    }
    return super.Greatest_Threat(threat)
  }

  /** The special operations when construction has finished, or when the building has a new owner. */
  Grand_Opening(captured: boolean = false): void {
    /*
    **	Adjust the owning house according to the power, drain, and Tiberium capacity that
    **	this building has.
    */
    this.House.Adjust_Drain(this.Class.Drain)
    this.House.Adjust_Capacity(this.Class.Capacity)
    this.House.IsRecalcNeeded = true

    /*	SPECIAL CASE:
    **	Refineries get a free harvester. Add a harvester to the reinforcement list
    **	at this time.
    */
    if (this.Class.Type === STRUCT_REFINERY && !G.ScenarioInit && !captured &&
      (!this.House.IsHuman || this.PurchasePrice === 0 || this.PurchasePrice > this.Class.Raw_Cost())) {

      let cell = Coord_Cell(Adjacent_Coord(this.Center_Coord(), Dir_Facing(DIR_SW)))
      const unit = UnitClass.New(UNIT_HARVESTER, this.House.Class.House)
      if (unit !== null) {
        /*
        **	Try to place down the harvesters. If it could not be placed, then try
        **	to place it in a nearby location.
        */
        if (!unit.Unlimbo(Cell_Coord(cell), DIR_SW)) {
          cell = this.Nearby_Location(unit)

          /*
          **	If the harvester could still not be placed, then refund the money
          **	to the owner and then bail.
          */
          if (!unit.Unlimbo(Cell_Coord(cell), DIR_SW)) {
            this.House.Refund_Money(unit.Class.Cost_Of())
            unit.Delete()
          }
        }
      } else {
        /*
        **	If the harvester could not be created in the first place, then give
        **	the full refund price to the owning player.
        */
        this.House.Refund_Money(UnitTypeClass.As_Reference(UNIT_HARVESTER).Cost_Of())
      }
    }

    /*
    **	Helicopter pads get a free attack helicopter.
    */
    if (this.Class.Type === STRUCT_HELIPAD && !captured &&
      (!this.House.IsHuman || this.PurchasePrice === 0 || this.PurchasePrice > this.Class.Raw_Cost())) {

      G.ScenarioInit++
      let air: AircraftClass | null = null
      if (this.House.ActLike === HOUSE_GOOD) {
        air = AircraftClass.New(AIRCRAFT_ORCA, this.House.Class.House)
      } else {
        air = AircraftClass.New(AIRCRAFT_HELICOPTER, this.House.Class.House)
      }
      if (air !== null) {
        air.Altitude = 0
        if (air.Unlimbo(this.Docking_Coord(), air.Pose_Dir())) {
          air.Assign_Mission(MISSION_GUARD)
          air.Transmit_Message_Radiomessagetype_Radio(RADIO_HELLO, this)
          this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_TETHER)
        }
      }
      G.ScenarioInit--
    }
  }

  /** Starts (1), stops (0) or toggles (-1) the repair process, which goes on over time. */
  override Repair(control: number): void {
    switch (control) {
      case -1:
        this.IsRepairing = !this.IsRepairing
        break

      case 1:
        if (this.IsRepairing) return
        this.IsRepairing = true
        break

      case 0:
        if (!this.IsRepairing) return
        this.IsRepairing = false
        break
    }

    /*
    **	At this point, we know that the repair state has changed. Perform
    **	appropriate action.
    */
    let sound = VOC_NONE
    if (this.IsRepairing) {
      if (this.Strength === this.Class.MaxStrength) {
        sound = VOC_SCOLD
      } else {
        sound = VOC_BUTTON
        this.Clicked_As_Target()
        this.IsWrenchVisible = true
      }
    } else {
      sound = VOC_BUTTON
    }
    if (this.IsOwnedByPlayer) {
      Sound_Effect_Voctype_Coordinate_Int(sound, this.Coord)
    }
  }

  /** Starts (1), stops (0) or toggles (-1) the sale of the building. In fact nothing stops it: only the click is heard. */
  override Sell_Back(control: number): void {
    if (this.Class.Get_Buildup_Data() !== null) {
      let decon = false
      switch (control) {
        case -1:
          decon = this.Mission !== MISSION_DECONSTRUCTION
          break

        // Never: everybody asks to turn it round
        case 1:
          if (this.Mission === MISSION_DECONSTRUCTION) return
          decon = true
          break

        // Never: everybody asks to turn it round
        case 0:
          if (this.Mission !== MISSION_DECONSTRUCTION) return
          decon = false
          break
      }

      /*
      **	At this point, we know that the repair state has changed. Perform
      **	appropriate action.
      */
      if (decon) {
        this.Assign_Mission(MISSION_DECONSTRUCTION)
        if (this.IsOwnedByPlayer) {
          this.Clicked_As_Target()
        }
      }
      if (this.IsOwnedByPlayer) {
        Sound_Effect_Voctype_Coordinate_Int(VOC_BUTTON)
      }
    }
  }

  /** What a click on the object does while this building is selected. */
  override What_Action_Object(object: ObjectClass | null): number {
    let action = super.What_Action_Object(object)

    if (action === ACTION_SELF) {
      if (this.Class.IsFactory && G.PlayerPtr === this.House) {
        switch (this.Class.ToBuild) {
          case RTTI_AIRCRAFTTYPE:
            if (this.House.AircraftFactories < 2) {
              action = ACTION_NONE
            }
            break

          case RTTI_INFANTRYTYPE:
            if (this.House.InfantryFactories < 2) {
              action = ACTION_NONE
            }
            break

          case RTTI_UNITTYPE:
            if (this.House.UnitFactories < 2) {
              action = ACTION_NONE
            }
            break

          default:
            action = ACTION_NONE
            break
        }
      } else {
        action = ACTION_NONE
      }
    }

    /*
    **	Don't allow targeting of SAM sites, even if the CTRL key
    **	is held down.
    */
    if (action === ACTION_ATTACK && this.Class.Type === STRUCT_SAM) {
      action = ACTION_NONE
    }

    if (action === ACTION_MOVE) {
      action = ACTION_NONE
    }

    return action
  }

  /** What a click on the cell does while this building is selected. */
  override What_Action_Cell(cell: number): number {
    let action = super.What_Action_Cell(cell)

    if (action === ACTION_MOVE) {
      action = ACTION_NONE
    }

    /*
    **	Don't allow targeting of SAM sites, even if the CTRL key
    **	is held down.
    */
    if (action === ACTION_ATTACK && this.Class.Type === STRUCT_SAM) {
      action = ACTION_NONE
    }

    return action
  }

  /** Starts an animation of the building, which loops until another one starts. */
  Begin_Mode(bstate: number): void {
    this.QueueBState = bstate
    if (this.BState === BSTATE_NONE || bstate === BSTATE_CONSTRUCTION || G.ScenarioInit) {
      this.BState = bstate
      this.QueueBState = BSTATE_NONE
      const ctrl = this.Fetch_Anim_Control()

      let rate = ctrl.Rate
      if (this.Class.IsRegulated && bstate !== BSTATE_CONSTRUCTION) {
        rate = Options.Normalize_Delay(rate)
      }
      this.Stage.Set_Rate(rate)
      this.Stage.Set_Stage(ctrl.Start)
    }
  }

  /**
   * Reads the buildings of a mission from its INI file and places them.
   *
   * INI entry format: Housename, Typename, Strength, Cell, Facing, Triggername
   */
  static Read_INI(buffer: string): void {
    for (const entry of WWGetPrivateProfileEntries(BuildingClass.INI_Name(), SHAPE_BUFFER_SIZE - (buffer.length + 2), buffer)) {
      /*
      **	Get a building entry. As strtok does, this passes over empty tokens.
      */
      const tokens = WWGetPrivateProfileString(BuildingClass.INI_Name(), entry, '', 127, buffer).split(',').filter((token) => token !== '')

      /*
      **	1st token: house name.
      */
      const bhouse = HouseTypeClass.From_Name(tokens[0] ?? null)

      /*
      **	2nd token: building name.
      */
      const classid = BuildingTypeClass.From_Name(tokens[1] ?? null)

      if (bhouse !== HOUSE_NONE && classid !== STRUCT_NONE) {
        /*
        **	3rd token: strength.
        */
        let strength = atoi(tokens[2]!)

        /*
        **	4th token: cell #.
        */
        const cell = (atoi(tokens[3]!) << 16) >> 16

        /*
        **	5th token: facing.
        */
        const facing = atoi(tokens[4]!) & 0xFF

        /*
        **	6th token: triggername (can be NULL).
        */
        const trigname = tokens[5] ?? null

        const b = BuildingClass.New(classid, bhouse)
        if (b !== null) {
          if (b.Unlimbo(Cell_Coord(cell), facing)) {
            strength = Math.min(strength, 0x100)
            strength = Fixed_To_Cardinal(b.Class.MaxStrength, strength)
            b.Strength = (strength << 16) >> 16
            b.IsALemon = false
            b.Trigger = TriggerClass.As_Pointer(trigname)
            if (b.Trigger !== null) {
              b.Trigger.AttachCount++
            }
          } else {
            /*
            **	If the building could not be unlimboed on the map, then this indicates
            **	a serious error. Delete the building.
            */
            b.Delete()
          }
        }
      }
    }
  }

  override As_Target(): number {
    return Build_Target(KIND_BUILDING, Buildings.ID(this))
  }

  override Center_Coord(): number {
    return Coord_Add(this.Coord, BuildingClass.CenterOffset[this.Class.Size]!)
  }

  override Docking_Coord(): number {
    if (this.Class.Type === STRUCT_HELIPAD) {
      return Coord_Add(this.Coord, XYP_COORD(24, 18))
    }
    if (this.Class.Type === STRUCT_AIRSTRIP) {
      return Coord_Add(this.Coord, XYP_COORD(18, 30))
    }
    return super.Docking_Coord()
  }

  /** Whether the building can fire its weapon: a FireErrorType. */
  override Can_Fire(target: number, which: number = 0): number {
    const canfire = super.Can_Fire(target, which)

    if (canfire === FIRE_OK) {
      /*
      **	Double check to make sure that the facing is roughly toward
      **	the target. If the difference is too great, then firing is
      **	temporarily postponed.
      */
      if (this.Class.IsTurretEquipped) {
        /*
        **	If the turret is rotating then firing must be delayed.
        */
        if (this.PrimaryFacing.Is_Rotating()) {
          return FIRE_ROTATING
        }

        const diff = this.PrimaryFacing.Difference(this.Direction_Target(this.TarCom))
        if (Math.abs(diff) > 8) {
          return FIRE_FACING
        }
      }

      /*
      **	Advanced guard towers need power to fire.
      */
      if (this.Class.Type === STRUCT_ATOWER && this.House.Power_Fraction() < 0x0100) {
        return FIRE_BUSY
      }

      /*
      ** An obelisk can only fire when it is charged. AI does the charging.
      */
      if (this.Class.Primary === WEAPON_OBELISK_LASER && !this.IsCharged) {
        return FIRE_BUSY
      }
    }
    return canfire
  }

  /** The primary factory is the one that units will be produced from. Returns whether this building is it now. */
  Toggle_Primary(): boolean {
    if (this.IsLeader) {
      this.IsLeader = false
    } else {
      for (let index = 0; index < Buildings.Count(); index++) {
        const building = Buildings.Ptr(index)

        if (!building.IsInLimbo && building.Owner() === this.Owner() && building.Class.ToBuild === this.Class.ToBuild) {
          building.IsLeader = false
        }
      }
      this.IsLeader = true
      if (this.House === G.PlayerPtr) {
        Speak(VOX_PRIMARY_SELECTED)
      }
    }
    this.Mark(MARK_CHANGE)
    return this.IsLeader
  }

  /** Gives the building to another house. Returns false if that house has it already or if it cannot be captured. */
  override Captured(newowner: HouseClass | null): boolean {
    if (this.Class.IsCaptureable && newowner !== this.House) {
      switch (this.Owner()) {
        case HOUSE_GOOD:
          Speak(VOX_GDI_CAPTURED)
          break

        case HOUSE_BAD:
          Speak(VOX_NOD_CAPTURED)
          break
      }

      if (this.House === G.PlayerPtr) {
        Map.IsToRedraw_Power = true
        Map.Flag_To_Redraw(false)
      }

      this.House.Adjust_Power(-this.Power_Output())
      this.LastStrength = 0
      this.House.Adjust_Drain(-this.Class.Drain)
      const booty = this.House.Adjust_Capacity(-this.Class.Capacity, true)

      /*
      **	If there is something loaded, then it gets captured as well.
      */
      let tech: TechnoClass | null = this.Cargo.Attached_Object()
      if (tech !== null) tech.Captured(newowner)

      /*
      **	If something isn't technically attached, but is sitting on this
      **	building for another reason (e.g., helicopter on helipad), then it
      **	gets captured as well.
      */
      tech = this.Contact_With_Whom()
      if (tech !== null) {
        if (this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_NEED_TO_MOVE) === RADIO_ROGER && Distance(tech.Center_Coord(), this.Docking_Coord()) < 0x0040) {
          tech.Captured(newowner)
        } else {
          this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_RUN_AWAY)
          this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_OVER_OUT)
        }
      }

      /*
      **	Decrement the factory counter for the original owner.
      */
      switch (this.Class.ToBuild) {
        case RTTI_UNITTYPE:
          this.House.UnitFactories--
          break

        case RTTI_INFANTRYTYPE:
          this.House.InfantryFactories--
          break

        case RTTI_BUILDINGTYPE:
          this.House.BuildingFactories--
          break

        case RTTI_AIRCRAFTTYPE:
          this.House.AircraftFactories--
          break

        default:
          break
      }

      /*
      **	Flag that both owners now need to update their buildable lists.
      */
      this.House.IsRecalcNeeded = true
      newowner!.IsRecalcNeeded = true

      this.IsCaptured = true
      super.Captured(newowner)

      const bib: Ref<number> = { Value: SMUDGE_NONE }
      const cell: Ref<number> = { Value: Coord_Cell(this.Coord) }
      if (this.Class.Bib_And_Offset(bib, cell)) {
        const smudge = SmudgeClass.New(bib.Value)
        if (smudge !== null) {
          smudge.Disown(cell.Value)
          smudge.Delete()
        }
        SmudgeClass.New(bib.Value, Cell_Coord(cell.Value), this.House.Class.House)
      }

      this.House.Harvested(booty)

      /*
      **	Increment the factory count for the new owner.
      */
      switch (this.Class.ToBuild) {
        case RTTI_UNITTYPE:
          this.House.UnitFactories++
          break

        case RTTI_INFANTRYTYPE:
          this.House.InfantryFactories++
          break

        case RTTI_BUILDINGTYPE:
          this.House.BuildingFactories++
          break

        case RTTI_AIRCRAFTTYPE:
          this.House.AircraftFactories++
          break

        default:
          break
      }

      this.IsRepairing = false
      this.Grand_Opening(true)

      this.Mark(MARK_CHANGE)

      /*
      **	Perform a look operation when captured if it was the player
      **	that performed the capture.
      */
      if (this.House === G.PlayerPtr) {
        this.Look(false)
      }

      return true
    }
    return false
  }

  /** The coordinate used for sorting, so that vehicles don't overlap (as much). */
  override Sort_Y(): number {
    if (this.Class.Type === STRUCT_REPAIR) {
      return this.Coord
    }
    if (this.Class.Type === STRUCT_BARRACKS) {
      return this.Center_Coord()
    }
    if (this.Class.Type === STRUCT_REFINERY) {
      return this.Center_Coord()
    }
    return Coord_Add(this.Center_Coord(), XY_Coord(0, ((this.Class.Height() * 256) / 3) | 0))
  }

  /** Whether the building can be placed down with its upper left corner at the cell: MOVE_OK or MOVE_NO. */
  override Can_Enter_Cell(cell: number, _facing: number = FACING_NONE): number {
    return this.Class.Legal_Placement(cell) ? MOVE_OK : MOVE_NO
  }

  /** Whether the player can sell the building. */
  override Can_Demolish(): boolean {
    // The C++ also asks for `!Mission != MISSION_DECONSTRUCTION`, which is always true. So a building that waits for its unit to leave before it is sold passes.
    if (this.Class.Get_Buildup_Data() !== null && this.BState !== BSTATE_CONSTRUCTION && this.Mission !== MISSION_CONSTRUCTION) {
      if (this.Class.Type === STRUCT_REFINERY && this.Cargo.Is_Something_Attached()) return false
      return true
    }
    return false
  }

  /** Buildings that can attack wait here until a suitable target comes within range. The others just sit here. */
  override Mission_Guard(): number {
    /*
    **	If this building has a weapon, then search for a target to attack. When
    **	a target is found, switch into attack mode to deal with the threat.
    */
    if (this.Class.Primary !== WEAPON_NONE) {
      /*
      **	Weapon equipped buildings are ALWAYS ready to launch into another mission if
      **	they are sitting around in guard mode.
      */
      this.IsReadyToCommence = true

      /*
      **	If there is no target available, then search for one.
      */
      if (!Target_Legal(this.TarCom)) {
        this.Assign_Target(this.Greatest_Threat(THREAT_NORMAL))
      }

      /*
      **	There is a valid target. Switch into attack mode right away.
      */
      if (Target_Legal(this.TarCom)) {
        this.Assign_Mission(MISSION_ATTACK)
        return 1
      }
    } else {
      /*
      **	This is the very simple state machine that basically does
      **	nothing. This is the mode that non weapon equipped buildings
      **	are normally in.
      */
      const INITIAL_ENTRY = 0
      const IDLE = 1
      switch (this.Status) {
        case INITIAL_ENTRY:
          this.Begin_Mode(BSTATE_IDLE)
          this.Status = IDLE
          break

        case IDLE:
          /*
          **	Special case to break out of guard mode if this is a repair
          **	facility and there is a customer waiting at the grease pit.
          */
          if (this.Class.Type === STRUCT_REPAIR &&
            this.In_Radio_Contact() &&
            this.Contact_With_Whom()!.Is_Techno() &&
            this.Contact_With_Whom()!.Mission === MISSION_ENTER &&
            this.Distance_Abstract(this.Contact_With_Whom()) < 0x0040 &&
            this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_NEED_TO_MOVE) === RADIO_ROGER) {

            this.Assign_Mission(MISSION_REPAIR)
            return 1
          }
          break
      }
      return TICKS_PER_SECOND * 5
    }
    return (TICKS_PER_SECOND / 2) | 0
  }

  /** The building goes up. When this mission is complete, the building will begin normal operation. */
  override Mission_Construction(): number {
    const INITIAL = 0
    const DURING = 1
    switch (this.Status) {
      case INITIAL:
        this.Begin_Mode(BSTATE_CONSTRUCTION)
        this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_BUILDING)
        if (this.IsOwnedByPlayer) {
          Sound_Effect_Voctype_Coordinate_Int(VOC_CONSTRUCTION, this.Coord)
        }
        this.Status = DURING
        break

      case DURING:
        if (this.IsReadyToCommence) {
          /*
          **	When construction is complete, then transmit this
          **	to the construction yard so that it can stop its
          **	construction animation.
          */
          this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_COMPLETE) // "I'm finished."
          this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_OVER_OUT) // "You're free."
          this.Begin_Mode(BSTATE_IDLE)
          this.Grand_Opening()
          this.Assign_Mission(MISSION_GUARD)
          this.PrimaryFacing.Set(this.Class.StartFace)
        }
        break
    }
    return 1
  }

  /** The building is sold. When this mission is finished, the building will no longer exist. */
  override Mission_Deconstruction(): number {
    /*
    **	Always force repair off.
    */
    this.Repair(0)

    const INITIAL = 0
    const HOLDING = 1
    const DURING = 2
    switch (this.Status) {
      case INITIAL:
        /*
        **	Special check for the repair bay which has the ability to sell
        **	whatever is on it. If there is something on the repair bay, then
        **	it will be sold. If there is nothing on the repair bay, then
        **	the repair bay itself will be sold.
        */
        if (this.Class.Type === STRUCT_REPAIR &&
          this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_NEED_TO_MOVE) === RADIO_ROGER && this.Distance_Abstract(this.Contact_With_Whom()) < 0x0080) {

          const tech = this.Contact_With_Whom()!
          this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_OVER_OUT)
          tech.Sell_Back(1)
          this.Assign_Mission(MISSION_GUARD)
          return 1
        }

        this.IsReadyToCommence = false
        this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_RUN_AWAY)
        this.Status = HOLDING
        break

      case HOLDING:
        if (!this.IsTethered) {
          /*
          **	The crew will evacuate from the building. The number of crew
          **	members leaving is equal to the unrecovered cost of the building
          **	divided by 100 (the typical cost of a minigunner infantryman).
          */
          if (!Special.IsMCVDeploy || this.Class.Type !== STRUCT_CONST) {
            let divisor = 200
            if (this.IsCaptured) divisor *= 2
            let count = ((this.Class.Raw_Cost() + (divisor - 1)) / divisor) | 0
            let engine = false
            count = Bound(count, 1, 5)

            while (count) {
              /*
              **	Ensure that the player only gets ONE engineer and not from a captured
              **	construction yard.
              */
              let typ = this.Crew_Type()
              while (typ === INFANTRY_E7 && engine) {
                typ = this.Crew_Type()
              }
              if (typ === INFANTRY_E7) engine = true

              const infantry = InfantryClass.New(typ, this.House.Class.House)
              if (infantry !== null) {
                G.ScenarioInit++
                let coord = Coord_Add(this.Center_Coord(), XYP_COORD(0, -12))
                coord = Map.Cell(Coord_Cell(coord)).Closest_Free_Spot(coord, false)

                if (infantry.Unlimbo(coord, DIR_N)) {
                  if (infantry.Class.IsNominal) infantry.IsTechnician = true
                  G.ScenarioInit--
                  infantry.Scatter(0, true)
                  G.ScenarioInit++
                  infantry.Assign_Mission(MISSION_GUARD_AREA)
                } else {
                  infantry.Delete()
                }
                G.ScenarioInit--
              }
              count--
            }
          }

          if (this.IsOwnedByPlayer) {
            Sound_Effect_Voctype_Coordinate_Int(VOC_CASHTURN, this.Coord)
          }
          this.Status = DURING
          this.Begin_Mode(BSTATE_CONSTRUCTION)
          this.Detach_All(true)
          this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_OVER_OUT)
          this.IsReadyToCommence = false
          break
        }
        this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_RUN_AWAY)
        break

      case DURING:
        if (this.IsReadyToCommence) {
          /*
          **	Construction yards that deconstruct, really just revert back
          **	to an MCV.
          */
          if (Special.IsMCVDeploy && this.Class.Type === STRUCT_CONST && this.House.IsHuman) {
            G.ScenarioInit++
            const unit = UnitClass.New(UNIT_MCV, this.House.Class.House)
            G.ScenarioInit--
            if (unit !== null) {
              /*
              **	Unlimbo the MCV onto the map. The MCV should start in the same
              **	health condition that the construction yard was in.
              */
              const ratio = this.Health_Ratio()
              const money = this.Refund_Amount()

              this.Delete()

              if (unit.Unlimbo(Coord_Snap(Adjacent_Coord(this.Coord, Dir_Facing(DIR_SE))), DIR_SW)) {
                unit.Strength = (Fixed_To_Cardinal(unit.Class_Of().MaxStrength, ratio) << 16) >> 16
              } else {
                /*
                **	If, for some strange reason, the MCV could not be placed on the
                **	map, then give the player some money to compensate.
                */
                this.House.Refund_Money(money)
              }
            } else {
              this.House.Refund_Money(this.Refund_Amount())
              this.Delete()
            }
          } else {
            /*
            **	A sold building still counts as a kill, but it just isn't directly
            **	attributed to the enemy.
            */
            this.WhoLastHurtMe = HOUSE_NONE
            this.Record_The_Kill(null)

            /*
            **	The player gets part of the money back for the sell.
            */
            this.House.Refund_Money(this.Refund_Amount())
            this.Limbo()

            /*
            **	Finally, delete the building from the game.
            */
            this.Delete()
          }
          this.House.IsRecalcNeeded = true
        }
        break
    }
    return 1
  }

  /** Buildings that can attack. A SAM site comes out of the ground, fires twice, and goes back to reload. */
  override Mission_Attack(): number {
    if (this.Class.Type === STRUCT_SAM) {
      switch (this.Status) {
        /*
        **	The launcher is underground and awaiting the acquisition of
        **	a target.
        */
        case SAM_UNDERGROUND:
          this.IsReadyToCommence = true
          if (Target_Legal(this.TarCom)) {
            this.Stage.Set_Rate(2)
            this.Stage.Set_Stage(0)
            this.Status = SAM_RISING
            return 1
          } else {
            this.Assign_Mission(MISSION_GUARD)
          }
          break

        /*
        **	The launcher is rising into the ready position so that it
        **	may rotate to face the target.
        */
        case SAM_RISING:
          if (this.Stage.Fetch_Stage() === 15) {
            this.Stage.Set_Rate(0)
            this.PrimaryFacing.Set(DIR_N)
            if (!Target_Legal(this.TarCom)) {
              this.Status = SAM_LOWERING
            } else {
              this.Status = SAM_READY
            }
          }
          return 1

        /*
        **	This is the target tracking state of the launcher. It will rotate
        **	to face the current TarCom of the launcher.
        */
        case SAM_READY:
          if (!Target_Legal(this.TarCom) || !Is_Target_Aircraft(this.TarCom) || As_Aircraft(this.TarCom)!.Altitude === 0) {
            this.Assign_Target(TARGET_NONE)
            this.Status = SAM_LOCKING
            return TICKS_PER_SECOND
          } else {
            if (!this.PrimaryFacing.Is_Rotating()) {
              const facing = this.Direction_Target(this.TarCom)
              if (this.PrimaryFacing.Difference(facing)) {
                this.PrimaryFacing.Set_Desired(facing)
              } else {
                this.Status = SAM_FIRING
              }
            }
          }
          return 1

        /*
        **	The launcher is in the process of firing.
        */
        case SAM_FIRING:
          if (!Target_Legal(this.TarCom) || !Is_Target_Aircraft(this.TarCom) || As_Aircraft(this.TarCom)!.Altitude === 0) {
            this.Assign_Target(TARGET_NONE)
            this.Status = SAM_LOCKING
          } else {
            const error = this.Can_Fire(this.TarCom, 0)
            if (error === FIRE_ILLEGAL || error === FIRE_CANT || error === FIRE_RANGE) {
              this.Assign_Target(TARGET_NONE)
              this.Status = SAM_LOCKING
            } else {
              if (error === FIRE_FACING) {
                this.Status = SAM_READY
              } else {
                if (error === FIRE_OK) {
                  this.Fire_At(this.TarCom, 0)
                  this.Status = SAM_READY2
                  return 1
                }
              }
            }
          }
          return 1

        case SAM_READY2:
          if (!Target_Legal(this.TarCom) || !Is_Target_Aircraft(this.TarCom) || As_Aircraft(this.TarCom)!.Altitude === 0) {
            this.Assign_Target(TARGET_NONE)
            this.Status = SAM_LOCKING
            return TICKS_PER_SECOND
          } else {
            if (!this.PrimaryFacing.Is_Rotating()) {
              const facing = this.Direction_Target(this.TarCom)
              if (this.PrimaryFacing.Difference(facing)) {
                this.PrimaryFacing.Set_Desired(facing)
              } else {
                this.Status = SAM_FIRING2
              }
            }
          }
          return 1

        case SAM_FIRING2:
          if (!Target_Legal(this.TarCom) || !Is_Target_Aircraft(this.TarCom) || As_Aircraft(this.TarCom)!.Altitude === 0) {
            this.Assign_Target(TARGET_NONE)
            this.Status = SAM_LOCKING
          } else {
            const error = this.Can_Fire(this.TarCom, 0)
            if (error === FIRE_ILLEGAL || error === FIRE_CANT || error === FIRE_RANGE) {
              this.Assign_Target(TARGET_NONE)
              this.Status = SAM_LOCKING
            } else {
              if (error === FIRE_FACING) {
                this.Status = SAM_READY2
              } else {
                if (error === FIRE_OK) {
                  this.Fire_At(this.TarCom, 0)
                  this.Status = SAM_LOCKING
                  return TICKS_PER_SECOND * 3
                }
              }
            }
          }
          return 1

        /*
        **	Rotating to face north in preparation for lowering to reload.
        */
        case SAM_LOCKING:
          if (!this.PrimaryFacing.Is_Rotating()) {
            if (this.PrimaryFacing.Current() === DIR_N) {
              this.Stage.Set_Rate(2)
              this.Stage.Set_Stage(48)
              this.Status = SAM_LOWERING
            } else {
              this.PrimaryFacing.Set_Desired(DIR_N)
            }
          }
          return 1

        /*
        **	Lowering into the ground in order to reload.
        */
        case SAM_LOWERING:
          if (this.Stage.Fetch_Stage() >= 63) {
            this.Stage.Set_Rate(0)
            this.Stage.Set_Stage(0)
            this.Status = SAM_UNDERGROUND
            return TICKS_PER_SECOND
          } else {
            if (this.Stage.Fetch_Rate() === 0) {
              this.Stage.Set_Rate(2)
            }
          }
          return 1

        default:
          break
      }
    } else {
      this.IsReadyToCommence = true
      switch (this.Can_Fire(this.TarCom, 0)) {
        case FIRE_ILLEGAL:
        case FIRE_CANT:
        case FIRE_RANGE:
        case FIRE_AMMO:
          this.Assign_Target(TARGET_NONE)
          this.Assign_Mission(MISSION_GUARD)
          this.Commence()
          break

        case FIRE_FACING:
          this.PrimaryFacing.Set_Desired(this.Direction_Target(this.TarCom))
          return 2

        case FIRE_REARM:
        case FIRE_BUSY:
          return 1

        case FIRE_CLOAKED:
          this.Do_Uncloak()
          break

        case FIRE_OK:
          this.Fire_At(this.TarCom, 0)
          return 1
      }
    }
    return TICKS_PER_SECOND
  }

  /** The refinery unloads the harvester. */
  override Mission_Harvest(): number {
    const INITIAL = 0 // Dock the Tiberium canister.
    const WAIT_FOR_DOCK = 1 // Waiting for docking to complete.
    const MIDDLE = 2 // Offload "bails" of tiberium.
    const WAIT_FOR_UNDOCK = 3 // Waiting for undocking to complete.
    switch (this.Status) {
      case INITIAL:
        this.Begin_Mode(BSTATE_ACTIVE)
        this.Status = WAIT_FOR_DOCK
        break

      case WAIT_FOR_DOCK:
        if (this.IsReadyToCommence) {
          this.IsReadyToCommence = false
          this.Status = MIDDLE
          this.Begin_Mode(BSTATE_AUX1)
        }
        break

      case MIDDLE:
        if (this.IsReadyToCommence) {
          this.IsReadyToCommence = false

          /*
          **	Force any bib squatters to scatter.
          */
          const old = Special.IsScatter
          Special.IsScatter = true
          Map.Cell(Adjacent_Cell(Coord_Cell(this.Center_Coord()), Dir_Facing(DIR_SW))).Incoming(0, true)
          Special.IsScatter = old

          const techno = this.Cargo.Attached_Object()
          if (techno !== null) {
            const bail = techno.Offload_Tiberium_Bail()

            if (bail) {
              this.House.Harvested(bail)
              if (techno.Tiberium_Load()) {
                return 1
              }
            }
          }
          this.Begin_Mode(BSTATE_AUX2)
          this.Status = WAIT_FOR_UNDOCK
        }
        break

      case WAIT_FOR_UNDOCK:
        if (this.IsReadyToCommence) {
          /*
          **	Detach harvester and go back into idle state.
          */
          this.Exit_Object(this.Cargo.Detach_Object())
          this.Assign_Mission(MISSION_GUARD)
        }
        break
    }
    return 1
  }

  /** The construction yard animates, the repair facility repairs what is docked on it, and the helipad reloads its aircraft. */
  override Mission_Repair(): number {
    if (this.Class.Type === STRUCT_CONST) {
      const INITIAL = 0
      const DURING = 1
      switch (this.Status) {
        case INITIAL:
          this.Begin_Mode(BSTATE_ACTIVE)
          this.Status = DURING
          break

        case DURING:
          if (!this.In_Radio_Contact()) {
            this.Assign_Mission(MISSION_GUARD)
          }
          break
      }
      return 1
    }

    if (this.Class.Type === STRUCT_REPAIR) {
      const INITIAL = 0
      const IDLE = 1
      const DURING = 2
      switch (this.Status) {
        case INITIAL:
          if (!this.In_Radio_Contact()) {
            this.Begin_Mode(BSTATE_IDLE)
            this.Assign_Mission(MISSION_GUARD)
            return 1
          }
          this.IsReadyToCommence = false
          if (this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_NEED_TO_MOVE) === RADIO_ROGER && this.Distance_Abstract(this.Contact_With_Whom()) < 0x0010) {
            this.Status = IDLE
            return (TICKS_PER_SECOND / 4) | 0
          }
          break

        case IDLE:
          if (!this.In_Radio_Contact()) {
            this.Assign_Mission(MISSION_GUARD)
            return 1
          }

          if (this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_NEED_TO_MOVE) === RADIO_ROGER) {
            if (this.Contact_With_Whom()!.Health_Ratio() < 0x0100 && this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_REPAIR) === RADIO_ROGER) {
              this.Status = DURING
              this.Begin_Mode(BSTATE_ACTIVE)
              this.IsReadyToCommence = false
            } else {
              if (!this.House.IsHuman) {
                this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_RUN_AWAY)
              }
            }
          }
          break

        case DURING:
          if (!this.In_Radio_Contact()) {
            this.Begin_Mode(BSTATE_IDLE)
            this.Status = IDLE
            return 1
          }
          if (this.IsReadyToCommence && this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_NEED_TO_MOVE) === RADIO_ROGER) {
            this.IsReadyToCommence = false
            const param: Ref<number> = { Value: this.Health_Ratio() }
            if (this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_REPAIR, param) !== RADIO_ROGER) {
              this.Begin_Mode(BSTATE_IDLE)
              this.Status = IDLE
            }
          }
          break
      }
      return (TICKS_PER_SECOND / 2) | 0
    }

    if (this.Class.Type === STRUCT_HELIPAD) {
      const INITIAL = 0
      const DURING = 1
      switch (this.Status) {
        case INITIAL:
          if (this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_NEED_TO_MOVE) === RADIO_ROGER &&
            this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_PREPARED) === RADIO_NEGATIVE) {

            this.Begin_Mode(BSTATE_ACTIVE)
            this.Contact_With_Whom()!.Assign_Mission(MISSION_SLEEP)
            this.Status = DURING
            return 1
          }
          this.Assign_Mission(MISSION_GUARD)
          break

        case DURING:
          if (this.IsReadyToCommence) {
            if (!this.In_Radio_Contact() || this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_NEED_TO_MOVE) === RADIO_NEGATIVE) {
              this.Assign_Mission(MISSION_GUARD)
              return 1
            }

            if (this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_PREPARED) === RADIO_ROGER) {
              this.Contact_With_Whom()!.Assign_Mission(MISSION_GUARD)
              this.Assign_Mission(MISSION_GUARD)
              return 1
            }

            if (this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_RELOAD) !== RADIO_ROGER) {
              this.Assign_Mission(MISSION_GUARD)
              this.Contact_With_Whom()!.Assign_Mission(MISSION_GUARD)
              return 1
            } else {
              let time = Bound(Fixed_To_Cardinal(TICKS_PER_SECOND, this.House.Power_Fraction()), 0, TICKS_PER_SECOND)
              time = (TICKS_PER_SECOND * 3) - time
              this.IsReadyToCommence = false
              return time
            }
          }
          break
      }
      return 3
    }
    return TICKS_PER_SECOND
  }

  /** The Temple of Nod launches its nuclear missile. */
  override Mission_Missile(): number {
    const INITIAL = 0
    const DOOR_OPENING = 1
    const LAUNCH_UP = 2
    const LAUNCH_DOWN = 3
    const DONE_LAUNCH = 4

    if (this.Class.Type === STRUCT_TEMPLE) {
      switch (this.Status) {
        /*
        ** The initial case is responsible for starting the door
        ** opening on the building.
        */
        case INITIAL:
          this.IsReadyToCommence = false
          this.Begin_Mode(BSTATE_ACTIVE)
          this.Status = DOOR_OPENING
          return 1

        /*
        ** This polls for the case when the door is actually open and
        ** then kicks off the missile smoke.
        */
        case DOOR_OPENING:
          if (this.IsReadyToCommence) {
            this.Begin_Mode(BSTATE_IDLE)
            AnimClass.New(ANIM_ATOM_DOOR, this.Center_Coord())
            this.Status = LAUNCH_UP
            return 14
          }
          return 1

        /*
        ** Once the smoke has been going for a little while this
        ** actually handles launching the missile into the air.
        */
        case LAUNCH_UP: {
          let bullet = BulletClass.New(BULLET_NUKE_UP)
          if (bullet !== null) {
            const launch = Coord_Move(this.Center_Coord(), 1, 0x1A0)
            bullet.Assign_Target(TARGET_NONE)
            bullet.Payback = null
            bullet.Strength = 1
            if (!bullet.Unlimbo(launch, DIR_N)) {
              bullet.Delete()
              bullet = null
            } else {
              bullet.PrimaryFacing.Set_Current(DIR_N)
              Sound_Effect_Voctype_Coordinate_Int(VOC_NUKE_FIRE, launch)
              if (this.House === G.PlayerPtr) {
                Speak(VOX_NUKE_LAUNCHED)
              }
            }
          }

          if (bullet !== null) {
            this.Status = LAUNCH_DOWN
            return 8 * TICKS_PER_SECOND
          }
          return 1
        }

        /*
        ** Once the missile is in the air, this handles waiting for
        ** the missile to be off the screen and then launching one down
        ** over the target.
        */
        case LAUNCH_DOWN: {
          const bullet = BulletClass.New(BULLET_NUKE_DOWN)
          if (bullet !== null) {
            const start = Cell_Coord(XY_Cell(Cell_X(this.House.NukeDest), 1))
            bullet.Assign_Target(As_Target_Cell(this.House.NukeDest))
            bullet.Payback = null
            bullet.Strength = 1
            if (!bullet.Unlimbo(start, DIR_S)) {
              bullet.Delete()
            } else {
              bullet.PrimaryFacing.Set_Current(DIR_S)
            }
            Speak(VOX_INCOMING_NUKE)
            Sound_Effect_Voctype_Coordinate_Int(VOC_NUKE_FIRE, start)
          }
          if (bullet !== null) {
            this.Status = DONE_LAUNCH
            return 7 * TICKS_PER_SECOND
          }
          return 1
        }

        /*
        ** Once the missile is done launching this handles allowing
        ** the building to sit there with its door open.
        */
        case DONE_LAUNCH:
          this.Assign_Mission(MISSION_GUARD)
          return 60
      }
    }
    return 60
  }

  /**
   * Reveals the building to the house. A player owned building that hasn't been revealed, is in a state of pseudo-limbo. It cannot be used for any of its
   * special abilities even though it exists on the map for all other purposes.
   */
  override Revealed(house: HouseClass | null): boolean {
    if (super.Revealed(house)) {
      if (!G.ScenarioInit) {
        this.House.JustBuilt = this.Class.Type
      }
      this.House.IsRecalcNeeded = true

      /*
      **	Perform any grand opening here so that in the scenarios where a player
      **	owned house is not yet revealed, it won't be reflected in the sidebar
      **	selection icons.
      */
      if (!this.In_Radio_Contact() && (house === this.House || G.GameToPlay !== GAME_NORMAL) && this.Mission !== MISSION_CONSTRUCTION) {
        this.Grand_Opening()
      }

      return true
    }
    return false
  }

  /** Assigns an appropriate mission to the building. */
  override Enter_Idle_Mode(initial: boolean = false): void {
    /*
    **	Assign an appropriate mission for the building. If the ScenarioInit flag is true, then
    **	this must be an initial building. Start such buildings in idle state. For other buildings
    **	it indicates that it is being placed during game play and thus it must start in
    **	the "construction" mission.
    */
    let mission = MISSION_GUARD
    if (!initial || G.ScenarioInit) {
      this.Begin_Mode(BSTATE_IDLE)
      mission = MISSION_GUARD
    } else {
      this.Begin_Mode(BSTATE_CONSTRUCTION)
      mission = MISSION_CONSTRUCTION
    }
    this.Assign_Mission(mission)
  }

  /** The C++ has nothing in it. */
  Update_Specials(): void {}

  /** The number of pips to display as filled in: how full the silos of the house are. */
  override Pip_Count(): number {
    return Fixed_To_Cardinal(this.Class.Max_Pips(), this.House.Tiberium_Fraction())
  }

  /** Announces the death of the building if the player knows it. */
  // Never: nobody announces it, in the original neither
  override Death_Announcement(_source: TechnoClass | null = null): void {
    if (this.IsDiscoveredByPlayer || this.IsOwnedByPlayer) {
      if (this.House !== G.PlayerPtr && G.GameToPlay !== GAME_NORMAL) {
        if (Options.IsDeathAnnounce) Speak(VOX_ENEMY_STRUCTURE)
      } else {
        if (this.House === G.PlayerPtr || Options.IsDeathAnnounce) {
          if (!Options.IsDeathAnnounce) {
            Speak(VOX_STRUCTURE_LOST)
          } else {
            switch (this.House.ActLike) {
              case HOUSE_GOOD:
                Speak(VOX_GDI_STRUCTURE)
                break

              case HOUSE_BAD:
                Speak(VOX_NOD_STRUCTURE)
                break

              default:
                break
            }
          }
        }
      }
    }
  }

  /** The facing of the turret. A building that has a weapon but no turret, such as a guard tower, faces its target. */
  override Fire_Direction(): number {
    if (this.Class.IsTurretEquipped) {
      return this.PrimaryFacing.Current()
    }
    return this.Direction_Target(this.TarCom)
  }

  override Remap_Table(): Uint8Array | null {
    return this.House.Remap_Table(this.Flasher.IsBlushing, false)
  }

  /** The weapon's factory lets a vehicle out. It needs a mission for that because of the door animation. */
  override Mission_Unload(): number {
    if (this.Class.Type === STRUCT_WEAP) {
      const INITIAL = 0
      const OPEN = 1
      const LEAVE = 2
      const CLOSE = 3
      switch (this.Status) {
        case INITIAL: {
          const unit = this.Contact_With_Whom() as UnitClass | null
          if (unit !== null) {
            unit.Assign_Mission(MISSION_GUARD)
            unit.Commence()
          }
          this.Door.Open_Door(2, 11)
          this.Status = OPEN
          break
        }

        case OPEN:
          if (this.Door.Is_Door_Open()) {
            const unit = this.Contact_With_Whom() as UnitClass | null
            if (unit !== null) {
              unit.Assign_Mission(MISSION_MOVE)
              unit.Force_Track(DriveClass_OUT_OF_WEAPON_FACTORY, Adjacent_Coord(this.Center_Coord(), FACING_SW))
              unit.Set_Speed(128)
              this.Status = LEAVE
            } else {
              this.Door.Close_Door(2, 11)
              this.Status = CLOSE
            }
          }
          break

        case LEAVE:
          if (!this.IsTethered) {
            this.Door.Close_Door(2, 11)
            this.Status = CLOSE
          }
          break

        case CLOSE:
          if (this.Door.Is_Door_Closed()) {
            this.Enter_Idle_Mode()
          }
          break
      }
      return (TICKS_PER_SECOND / 2) | 0
    }
    this.Assign_Mission(MISSION_GUARD)
    return TICKS_PER_SECOND
  }

  /** The current power output of this building, adjusted according to its damage. */
  Power_Output(): number {
    if (this.Class.Power) {
      return Fixed_To_Cardinal(this.Class.Power, Cardinal_To_Fixed(this.Class.MaxStrength, this.LastStrength))
    }
    return 0
  }

  /** The target is about to be removed from the game. */
  override Detach(target: number, all: boolean): void {
    super.Detach(target, all)
    if (target === this.WhomToRepay) {
      this.WhomToRepay = TARGET_NONE
    }
  }

  /** The money that the owner gets when the building is sold. */
  override Refund_Amount(): number {
    let cost = super.Refund_Amount()

    /*
    **	Add in any Tiberium that was stored within the building.
    */
    if (G.IsV107 && this.Class.Capacity > 0) { // Never: IsV107 stands for a game against an older version
      cost += Fixed_To_Cardinal(this.Class.Capacity, Cardinal_To_Fixed(this.House.Capacity, this.House.Tiberium))
    }
    return cost
  }

  /**
   * The infantry type that comes out of this building as a survivor. Very cheap buildings (such as the silo) give a technician, since the player could use
   * minigunners as a loophole to gain an advantage. Draws random numbers.
   */
  override Crew_Type(): number {
    switch (this.Class.Type) {
      case STRUCT_STORAGE:
        if (Random_Pick(0, 1) === 0) {
          return INFANTRY_C1
        } else {
          return INFANTRY_C7
        }

      case STRUCT_CONST:
        if (!this.IsCaptured && this.House.IsHuman && Random_Pick(0, 3) === 0) {
          return INFANTRY_E7
        }
        break

      default:
        break
    }
    return super.Crew_Type()
  }

  /** The building is about to be destroyed or captured. Any production it may be doing must be abandoned. */
  override Detach_All(all: boolean = true): void {
    /*
    **	If it is producing something, then it must be abandoned.
    */
    if (this.Factory !== null) {
      this.Factory.Abandon()
      this.Factory.Delete()
      this.Factory = null
    }

    /*
    ** If the owner HouseClass is building something, and this building can
    ** build that thing, we may be the last building for that house that can
    ** build that thing; if so, abandon production of it.
    */
    if (this.House !== null) {
      let fnum = -1

      switch (this.Class.ToBuild) {
        case RTTI_AIRCRAFTTYPE:
          fnum = this.House.AircraftFactory
          break

        case RTTI_INFANTRYTYPE:
          fnum = this.House.InfantryFactory
          break

        case RTTI_UNITTYPE:
          fnum = this.House.UnitFactory
          break

        case RTTI_BUILDINGTYPE:
          fnum = this.House.BuildingFactory
          break

        // Never: special weapons are not produced
        case RTTI_SPECIAL:
          fnum = this.House.SpecialFactory
          break
      }

      /*
      **	Convert the factory number into a real factory pointer.
      */
      let factory: FactoryClass | null = null
      if (fnum !== -1) {
        factory = Factories.Raw_Ptr(fnum)
      }

      /*
      **	If a factory was found, then temporarily disable this building and then
      **	determine if any object that is being produced can still be produced. If
      **	not, then the object being produced must be abandoned.
      */
      if (factory !== null) {
        const object = factory.Get_Object()
        this.IsInLimbo = true
        if (object !== null && object.Techno_Type_Class()!.Who_Can_Build_Me(true, false, this.House.Class.House) === null) {
          this.House.Abandon_Production(this.Class.ToBuild)
        }
        this.IsInLimbo = false
      }
    }

    super.Detach_All(all)
  }

  /**
   * Clears the way for the placement of an object, usually a building. Friendly units that block the area are told to scatter, and enemy units are attacked.
   * Returns whether something is in the way.
   */
  Flush_For_Placement(techno: TechnoClass | null, cell: number): boolean {
    let again = false
    if (techno !== null && cell > 0) {
      const list = techno.Class_Of().Occupy_List(true)!

      for (let index = 0; list[index] !== REFRESH_EOL; index++) {
        const newcell = cell + list[index]!

        if (Map.In_Radar(newcell)) {
          const occupier = Map.Cell(newcell).Cell_Techno()
          if (occupier !== null) {
            again = true
            if (occupier.House.Is_Ally_Object(this)) {
              Map.Cell(newcell).Incoming(0, true)
            } else {
              this.Base_Is_Attacked(occupier)
            }
          }
        }
      }
    }
    return again
  }

  override Hidden(): void {
    super.Hidden()
  }

  /** The first free cell of the exits, or 0. */
  override Find_Exit_Cell(techno: TechnoClass | null): number {
    const origin = Coord_Cell(this.Coord)

    const ptr = this.Class.ExitList
    if (ptr !== null) {
      for (let index = 0; ptr[index] !== REFRESH_EOL; index++) {
        const cell = origin + ptr[index]!
        if (Map.In_Radar(cell) && techno!.Can_Enter_Cell(cell) === MOVE_OK) {
          return cell
        }
      }
    }
    return 0
  }

  /** Whether the building would be adjacent to something friendly at the cell. Otherwise the player cannot place it there. */
  Passes_Proximity_Check(homecell: number): boolean {
    if (!this.House.IsHuman) {
      return true
    }

    /*
    **	Scan through all cells that the building foundation would cover. If any adjacent
    **	cells to these are of friendly persuasion, then consider the proximity check to
    **	have been a success.
    */
    const ptr = this.Occupy_List_Bool(true)!
    for (let index = 0; ptr[index] !== REFRESH_EOL; index++) {
      const cell = homecell + ptr[index]!

      if (!Map.In_Radar(cell)) return false

      for (let facing = FACING_N; facing < FACING_COUNT; facing++) {
        const newcell = Adjacent_Cell(cell, facing)

        const base = Map.Cell(newcell).Cell_Techno()

        /*
        **	The special cell ownership flag allows building adjacent
        **	to friendly walls and bibs even though there is no official
        **	building located there.
        */
        if (Map.Cell(newcell).Owner === this.House.Class.House) {
          return true
        }

        if (base !== null && base.What_Am_I() === RTTI_BUILDING && base.House.Class.House === this.House.Class.House) {
          return true
        }
      }
    }
    return false
  }
}

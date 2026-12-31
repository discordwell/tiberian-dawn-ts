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

// Translated to TypeScript and changed: UNIT.CPP and its header.
// UnitClass::Write_INI is not here: only the scenario editor writes missions.

import {
  ACTION_ATTACK, ACTION_CAPTURE, ACTION_ENTER, ACTION_HARVEST, ACTION_MOVE, ACTION_NONE, ACTION_SABOTAGE, ACTION_SELECT, ACTION_SELF, ANIM_NAPALM3,
  ANIM_NONE, ANIM_ON_FIRE_MED, ANIM_SMOKE_M, CLOAKED, DIR_E, DIR_N, DIR_NE, DIR_NW, DIR_S, DIR_SE, DIR_SW, DIR_W, FACING_COUNT, FACING_N, FACING_NONE,
  FACING_NW, FACING_S, FACING_SE, FACING_SW, FIRE_BUSY, FIRE_OK, GAME_INTERNET, GAME_NORMAL, HOUSE_NONE, ICON_PIXEL_W, INFANTRY_C1, INFANTRY_C7,
  INFANTRY_E1, KIND_UNIT, LAND_TIBERIUM, LAYER_GROUND, MAP_CELL_TOTAL, MAP_CELL_W, MARK_CHANGE, MARK_DOWN, MARK_UP, MISSION_ATTACK, MISSION_ENTER,
  MISSION_GUARD, MISSION_HARVEST, MISSION_HUNT, MISSION_MOVE, MISSION_RETURN, MISSION_TIMED_HUNT, MISSION_UNLOAD, MOVE_CLOAK, MOVE_DESTROYABLE,
  MOVE_MOVING_BLOCK, MOVE_NO, MOVE_OK, MOVE_TEMP, OVERLAY_NONE, RADIO_ATTACH, RADIO_BACKUP_NOW, RADIO_CAN_LOAD, RADIO_DOCKING, RADIO_HELLO,
  RADIO_IM_IN, RADIO_MOVE_HERE, RADIO_NEED_TO_MOVE, RADIO_NEGATIVE, RADIO_OVER_OUT, RADIO_ROGER, RADIO_RUN_AWAY, RADIO_TETHER, RADIO_TRYING_TO_LOAD,
  RADIO_UNLOAD, RADIO_UNLOADED, RADIO_YEA_NOW_WHAT, REFRESH_EOL, RESULT_DESTROYED, RESULT_HALF, RESULT_NONE, RTTI_BUILDING, RTTI_INFANTRY,
  RTTI_TERRAIN, RTTI_UNIT, SHAPE_BUFFER_SIZE, SOURCE_BEACH, SPEED_FOOT, STRUCT_CONST, STRUCT_REFINERY, STRUCT_REPAIR, TARGET_NONE, THREAT_AREA,
  TICKS_PER_SECOND, UNIT_APC, UNIT_ARTY, UNIT_GUNBOAT, UNIT_HARVESTER, UNIT_HOVER, UNIT_HTANK, UNIT_MCV, UNIT_MHQ, UNIT_MLRS, UNIT_MSAM, UNIT_NONE,
  UNIT_RAPT, UNIT_STEG, UNIT_TREX, UNIT_TRIC, UNIT_VICE, VOC_ACKNOWL, VOC_AFFIRM, VOC_AWAIT, VOC_DINODIE1, VOC_DINOMOUT, VOC_DINOYES, VOC_MOVEOUT,
  VOC_UNIT, VOC_VEHIC, VOC_YESSIR, VOX_DEPLOY, WARHEAD_FIRE, WARHEAD_LASER, WEAPON_NONE, DriveClass_BACKUP_INTO_REFINERY,
  UnitTypeClass_FULL_LOAD_CREDITS, UnitTypeClass_STEP_COUNT,
  Adjacent_Cell, Adjacent_Coord, AnimClass, Anims, As_Target_Cell, Build_Target, BuildingClass, BuildingTypeClass, BulletTypeClass, Cell_Coord, Cell_X,
  Cell_Y, Coord_Add, Coord_Cell, Coord_Move, Coord_Spillage_List, Dir_Diff, Dir_Facing, Direction8, DisplayClass, Explosion_Damage, Facing_Dir,
  Facing_To_32, Fixed_To_Cardinal, Frame, G, Ground, HouseClass, HouseTypeClass, InfantryClass, Map, MissionClass, Options, OverlayTypeClass,
  Random_Pick, Sim_Random_Pick, Sound_Effect_Voctype_Coordinate_Int, Speak, Special, StoppingCoordAbs, TarComClass, Target_Legal, TriggerClass,
  UnitTypeClass, Units, Untranslated, WWGetPrivateProfileEntries, WWGetPrivateProfileString, Warheads, Weapons, XYP_Coord, XY_Cell, atoi,
  type FootClass, type ObjectClass, type RadioClass, type Ref, type TechnoClass, type TerrainClass,
} from './all.ts'
import { Get_Build_Frame_Count } from '../formats/keyframe.ts'

/** One pixel against each of the 32 facings, X and Y. */
const _recoil_adjust: readonly (readonly [number, number])[] = [
  [0, 1], [0, 1], [0, 1], [-1, 1], [-1, 1], [-1, 1], [-1, 0], [-1, 0],
  [-1, 0], [-1, 0], [-1, -1], [-1, -1], [-1, -1], [-1, -1], [-1, -1], [0, -1],
  [0, -1], [0, -1], [0, -1], [1, -1], [1, -1], [1, -1], [1, 0], [1, 0],
  [1, 0], [1, 0], [1, 1], [1, 1], [1, 1], [1, 1], [0, 1], [0, 1],
]

/** Moves a pixel position one pixel back, against the direction, for the recoil. */
export function Recoil_Adjust(dir: number, x: Ref<number>, y: Ref<number>): void {
  const index = Facing_To_32(dir)
  x.Value += _recoil_adjust[index]![0]
  y.Value += _recoil_adjust[index]![1]
}

/** By the 32 facings of the body: where its turret is, X and Y. */
const _turret_adjust: readonly (readonly [number, number])[] = [
  [1, 2], [-1, 1], [-2, 0], [-3, 0], [-3, 1], [-4, -1], [-4, -1], [-5, -2],
  [-5, -3], [-5, -3], [-3, -3], [-3, -4], [-3, -4], [-3, -5], [-2, -5], [-1, -5],
  [0, -5], [1, -6], [2, -5], [3, -5], [4, -5], [6, -4], [6, -3], [6, -3],
  [6, -3], [5, -1], [5, -1], [4, 0], [3, 0], [2, 0], [2, 1], [1, 2],
]

/** Moves a pixel position to where the turret of a rocket launcher (MLRS, MSAM) is, whose body faces `dir`. */
export function Turret_Adjust(dir: number, x: Ref<number>, y: Ref<number>): void {
  const index = Facing_To_32(dir)
  x.Value += _turret_adjust[index]![0]
  y.Value += _turret_adjust[index]![1]
}

/*
**	This scan table is skewed to north scanning only. This should
**	probably be converted to a more flexible method.
*/
const _offsets: readonly number[] = [
  -MAP_CELL_W * 1,
  -MAP_CELL_W * 2,
  -(MAP_CELL_W * 2) + 1,
  -(MAP_CELL_W * 2) - 1,
  -MAP_CELL_W * 3,
  -(MAP_CELL_W * 3) + 1,
  -(MAP_CELL_W * 3) - 1,
  -(MAP_CELL_W * 3) + 2,
  -(MAP_CELL_W * 3) - 2,
  -MAP_CELL_W * 4,
  -(MAP_CELL_W * 4) + 1,
  -(MAP_CELL_W * 4) - 1,
  -(MAP_CELL_W * 4) + 2,
  -(MAP_CELL_W * 4) - 2,
]

const XYCELL = (x: number, y: number): number => y * MAP_CELL_W + x

/** By the facing that the unit has: the first cell to try when it leaves the repair bay. */
const ExitRepair: readonly number[] = [
  XYCELL(0, -2),
  XYCELL(1, -1),
  XYCELL(2, 0),
  XYCELL(1, 1),
  XYCELL(0, 2),
  XYCELL(-1, 1),
  XYCELL(-2, 0),
  XYCELL(-1, -1),
]

/** By the facing of the cell where the passengers wait: how the transport turns. */
const _desired_to_actual: readonly number[] = [DIR_S, DIR_SW, DIR_NW, DIR_NW, DIR_NE, DIR_NE, DIR_NE, DIR_SE]

/** The cells that a gunboat covers besides its own. */
const _gunboat: readonly number[] = [-3, -2, 2, 3, REFRESH_EOL]

const _select_response: readonly number[] = [VOC_VEHIC, VOC_UNIT, VOC_YESSIR, VOC_YESSIR, VOC_YESSIR, VOC_AWAIT]
const _move_response: readonly number[] = [VOC_MOVEOUT, VOC_MOVEOUT, VOC_MOVEOUT, VOC_ACKNOWL, VOC_AFFIRM, VOC_AFFIRM]
const _attack_response: readonly number[] = [VOC_AFFIRM, VOC_ACKNOWL, VOC_YESSIR, VOC_YESSIR, VOC_YESSIR]

// Bits of CellClass::Flag, beside the lowest five for the places of infantry.
const OCCUPY_VEHICLE = 0x20
const OCCUPY_MONOLITH = 0x40
const OCCUPY_BUILDING = 0x80

// Values of Status in Mission_Unload of an APC.
const INITIAL_CHECK = 0
const MANEUVERING = 1
const OPENING_DOOR = 2
const UNLOADING = 3
const CLOSING_DOOR = 4

// Values of Status in Mission_Harvest.
const LOOKING = 0
const HARVESTING = 1
const FINDHOME = 2
const HEADINGHOME = 3
const GOINGTOIDLE = 4

/**
 * A vehicle, also a boat, a hovercraft or a dinosaur.
 *
 * The game still asks a deleted object now and then. In the original a deleted unit has only the functions of FootClass left, so some functions
 * here look at IsActive first.
 */
export class UnitClass extends TarComClass {
  /** The house whose flag this unit carries. */
  Flagged: number = 0 // HousesType, 1 byte

  /** C++ new: null when the heap is full. The C++ then does not evaluate the arguments: where one draws a random number, the caller asks Units.Avail() first. */
  static New(classid: number, house: number): UnitClass | null {
    const object = Units.Allocate()
    if (object === null) return null
    object.IsActive = true
    object.Construct_Unit(classid, house)
    return object
  }

  Construct_Unit(classid: number, house: number): void {
    this.Construct_TarCom(classid, house)
    this.Flagged = HOUSE_NONE
    this.Reload.Set(0)
    this.Ammo = this.Class.MaxAmmo
    this.IsCloakable = this.Class.IsCloakable
    if (this.Class.IsAnimating) this.Stage.Set_Rate(Options.Normalize_Delay(3))

    /*
    ** Keep count of the number of units created.
    */
    if (G.GameToPlay === GAME_INTERNET) {
      this.House.UnitTotals!.Increment_Unit_Total(classid)
    }
  }

  Destruct_Unit(): void {
    if (G.GameActive && this.Class !== null) {
      /*
      **	If there are any cargo members, delete them.
      */
      while (this.Cargo.Is_Something_Attached()) {
        this.Cargo.Detach_Object()?.Delete()
      }

      this.Limbo()
    }
    if (G.GameActive && this.Team !== null) this.Team.Remove(this)
    this.Destruct_TarCom()
  }

  /** C++ delete. A second time only the destructor of FootClass runs, and the house counts one unit less again. */
  override Delete(): void {
    if (!this.IsActive) return this.Destruct_Foot()
    this.Destruct_Unit()
    this.IsActive = false
    Units.Free(this)
  }

  override What_Am_I(): number {
    return this.IsActive ? RTTI_UNIT : super.What_Am_I()
  }

  override As_Target(): number {
    return this.IsActive ? Build_Target(KIND_UNIT, Units.ID(this)) : super.As_Target()
  }

  /** The place in the order from back to front. */
  override Sort_Y(): number {
    if (!this.IsActive) return super.Sort_Y()

    if (this.IsTethered && this.Class.Type === UNIT_HOVER) {
      return Coord_Add(this.Coord, 0xFF800000)
    }
    return Coord_Add(this.Coord, 0x00800000)
  }

  override AI(): void {
    /*
    **	Act on new orders if the unit is at a good position to do so.
    */
    if (!this.IsDriving && this.Door.Is_Door_Closed()) {
      this.Commence()
    }

    super.AI()

    // The unit can be deleted by now. The C++ goes on with it all the same.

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
    **	Rocket launchers will reload every so often.
    */
    if (this.Class.Type === UNIT_MSAM && this.Ammo < this.Class.MaxAmmo) {
      if (this.IsDriving) {
        this.Reload.Set(this.Reload.Time() + 1)
      } else {
        if (this.Reload.Expired()) {
          this.Ammo++
          if (this.Ammo < this.Class.MaxAmmo) {
            this.Reload.Set(TICKS_PER_SECOND * 30)
          }
          this.Mark(MARK_CHANGE)
        }
      }
    }

    /*
    **	Hover landers always are flagged to redraw since they don't record themselves
    **	on the map in the normal fashion.
    */
    if (this.Class.Type === UNIT_HOVER) {
      this.Mark(MARK_CHANGE)
    }

    /*
    **	If this is a vehicle that heals itself (e.g., Mammoth Tank), then it will perform
    **	the heal logic here.
    */
    if (this.Class.Type === UNIT_HTANK && Frame % 16 === 0 && this.Health_Ratio() < 0x0080) {
      this.Strength++
      this.Mark(MARK_CHANGE)
    }
    if (this.Class.Type === UNIT_VICE && Map.Cell(Coord_Cell(this.Coord)).Land_Type() === LAND_TIBERIUM && this.Health_Ratio() < 0x0100 && Frame % 16 === 0) {
      this.Strength++
      this.Mark(MARK_CHANGE)
    }

    /*
    **	Transporters require special logic handled here since there isn't a MISSION_WAIT_FOR_PASSENGERS
    **	mission that they can follow. Passenger loading is merely a part of their normal operation.
    */
    if (this.Class.IsTransporter) {
      /*
      **	Double check that there is a passenger that is trying to load or unload.
      **	If not, then close the door.
      */
      if (!this.Door.Is_Door_Closed() && this.Mission !== MISSION_UNLOAD && this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_TRYING_TO_LOAD) !== RADIO_ROGER) {
        this.APC_Close_Door()
      }
    }

    /*
    **	Don't start a new mission unless the vehicle is in the center of
    **	a cell (not driving) and the door (if any) is closed.
    */
    if (!this.IsDriving && this.Door.Is_Door_Closed()) {
      this.Commence()
    }

    /*
    **	Handle recoil recovery here.
    */
    if (this.IsInRecoilState) {
      this.IsInRecoilState = false
      this.Mark(MARK_CHANGE)
    }

    /*
    ** For animating objects such as Visceroids, max-out their animation
    ** stages here
    */
    if (this.Class.IsAnimating) {
      if (this.Stage.Fetch_Rate() === 0) this.Stage.Set_Rate(2)
      this.Stage.Graphic_Logic()
      const image = this.Class.Get_Image_Data()
      if (this.Stage.Fetch_Stage() >= (image === null ? 0 : Get_Build_Frame_Count(image)) - 1) {
        this.Stage.Set_Stage(0)
      }
    }

    /*
    ** for Jurassic objects, animate them if they're walking
    */
    if (this.Class.IsPieceOfEight && Special.IsJurassic && G.AreThingiesEnabled) {
      if (this.IsDriving || this.IsFiring) {
        if (this.Stage.Fetch_Rate() === 0) {
          this.Stage.Set_Rate(Options.Normalize_Delay(2))
          this.Stage.Set_Stage(0)
        }
        this.Stage.Graphic_Logic()
        if (this.Stage.Fetch_Stage() >= (this.IsDriving || this.Class.Type === UNIT_TREX || this.Class.Type === UNIT_RAPT ? 8 : 12)) {
          this.Stage.Set_Stage(0)
          if (this.IsFiring) {
            this.Stage.Set_Rate(0)
            this.IsFiring = false
          }
        }
      }
    }

    /*
    **	A cloaked object that is carrying the flag will always shimmer.
    */
    if (this.Cloak === CLOAKED && this.Flagged !== HOUSE_NONE) {
      this.Do_Shimmer()
    }
  }

  override Can_Fire(target: number, which: number = 0): number {
    let cf = super.Can_Fire(target, which)
    if (!this.IsActive) return cf

    if (cf === FIRE_OK) {
      /*
      ** If it's a dinosaur, when it's OK to fire we should start the firing
      ** animation, but wait for the proper attack stage before starting the
      ** bullet, so things won't die prematurely.
      */
      if (this.Class.IsFireAnim) {
        if (!this.IsFiring) {
          this.Stage.Set_Rate(Options.Normalize_Delay(2))
          this.Stage.Set_Stage(0)
          this.IsFiring = true
          cf = FIRE_BUSY
        } else {
          if (this.Stage.Fetch_Stage() < 4) cf = FIRE_BUSY
        }
      }
    }
    return cf
  }

  override Receive_Message(from: RadioClass | null, message: number, param: Ref<number>): number {
    if (!this.IsActive) return super.Receive_Message(from, message, param)

    switch (message) {
      /*
      **	Asks if the passenger can load on this transport.
      */
      case RADIO_CAN_LOAD:
        if (this.Class.IsTransporter && this.Cargo.How_Many() < this.Class.Max_Passengers() && from !== null && this.House.Class.House === from.Owner()) {
          return RADIO_ROGER
        }
        return RADIO_NEGATIVE

      /*
      **	The refinery has told this harvester that it should begin the backup procedure
      **	so that proper unloading may take place.
      */
      case RADIO_BACKUP_NOW:
        super.Receive_Message(from, message, param)
        if (!this.IsRotating && this.PrimaryFacing.Current() !== DIR_SW) {
          this.Do_Turn(DIR_SW)
        } else {
          if (!this.IsDriving) {
            this.Force_Track(DriveClass_BACKUP_INTO_REFINERY, Adjacent_Coord(this.Center_Coord(), FACING_N))
            this.Set_Speed(128)
          }
        }
        return RADIO_ROGER

      /*
      **	This message is sent by the passenger when it determines that it has
      **	entered the transport.
      */
      case RADIO_IM_IN:
        if (this.Cargo.How_Many() === this.Class.Max_Passengers()) {
          this.APC_Close_Door()
        }
        return RADIO_ATTACH

      /*
      **	Docking maintenance message received. Check to see if new orders should be given
      **	to the impatient unit.
      */
      case RADIO_DOCKING:
        if (this.Class.IsTransporter && this.Class.Type === UNIT_APC && this.Cargo.How_Many() < this.Class.Max_Passengers()) {
          super.Receive_Message(from, message, param)

          if (!this.IsDriving && !this.IsRotating && !this.IsTethered) {
            /*
            **	If the potential passenger needs someplace to go, then figure out a good
            **	spot and tell it to go.
            */
            if (this.Transmit_Message_Radiomessagetype_Radio(RADIO_NEED_TO_MOVE, from) === RADIO_ROGER) {
              const cell = { Value: 0 }
              const dir = this.Desired_Load_Dir(from, cell)

              /*
              **	If no adjacent free cells are detected, then passenger loading
              **	cannot occur. Break radio contact.
              */
              if (cell.Value === 0) {
                this.Transmit_Message_Radiomessagetype_Radio(RADIO_OVER_OUT, from)
              } else {
                param.Value = As_Target_Cell(cell.Value)
                this.Do_Turn(dir)

                /*
                **	If it is now facing the correct direction, then open the
                **	transport doors. Close the doors if the transport is or needs
                **	to rotate.
                */
                if (this.IsRotating) {
                  if (!this.Door.Is_Door_Closed()) {
                    this.APC_Close_Door()
                  }
                } else {
                  if (!this.Door.Is_Door_Open()) {
                    this.APC_Open_Door()
                  }
                }

                /*
                **	Tell the potential passenger where it should go. If the passenger is
                **	already at the staging location, then tell it to move onto the transport
                **	directly.
                */
                if (this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_MOVE_HERE, param, from) === RADIO_YEA_NOW_WHAT) {
                  if (this.Door.Is_Door_Open()) {
                    param.Value = this.As_Target()
                    this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_TETHER)
                    if (this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_MOVE_HERE, param, from) !== RADIO_ROGER) {
                      this.Transmit_Message_Radiomessagetype_Radio(RADIO_OVER_OUT, from)
                    } else {
                      this.Contact_With_Whom()!.Unselect()
                    }
                  }
                }
              }
            }
          }
          return RADIO_ROGER
        }
        break

      /*
      **	When this message is received, it means that the other object
      **	has already turned its radio off. Turn this radio off as well.
      */
      case RADIO_OVER_OUT:
        if (this.Mission === MISSION_RETURN) {
          this.Assign_Mission(MISSION_GUARD)
        }
        super.Receive_Message(from, message, param)
        return RADIO_ROGER
    }
    return super.Receive_Message(from, message, param)
  }

  override Unlimbo(coord: number, dir: number = DIR_N): boolean {
    /*
    **	All units must start out facing one of the 8 major directions.
    */
    dir = Facing_Dir(Dir_Facing(dir))

    if (super.Unlimbo(coord, dir)) {
      /*
      **	Ensure that the owning house knows about the
      **	new object.
      */
      this.House.UScan |= 1 << this.Class.Type
      this.House.ActiveUScan |= 1 << this.Class.Type

      /*
      **	If it starts off the edge of the map, then it already starts cloaked.
      */
      if (this.IsCloakable && !this.IsLocked) this.Cloak = CLOAKED

      /*
      **	Units default to no special animation.
      */
      this.Stage.Set_Rate(0)
      this.Stage.Set_Stage(0)

      /*
      **	A gun boat and a hover craft are allowed to exit the map thus we
      ** flag them so they can.  This undoes the work of Techno::Unlimbo which
      ** stole their IsALoaner flag.
      */
      if (this.Class.Type === UNIT_GUNBOAT || this.Class.Type === UNIT_HOVER) {
        this.IsALoaner = true
      }

      /*
      **	Start the gunboat animating when it is unlimboed.
      */
      if (this.Class.Type === UNIT_GUNBOAT) {
        this.Stage.Set_Rate(2)
        this.Stage.Set_Stage(0)
      }
      return true
    }
    return false
  }

  /** When the unit is destroyed, it is gone on return. */
  override Take_Damage(damage: Ref<number>, distance: number, warhead: number, source: TechnoClass | null = null): number {
    let res = RESULT_NONE

    /*
    **	Special case: If this is a laser attacking a gunboat, then the gunboat is ALWAYS toasted.
    */
    if (this.Class.Type === UNIT_GUNBOAT && warhead === WARHEAD_LASER) {
      damage.Value = this.Strength * 3
    }

    /*
    **	Remember if this object was selected. If it was and it gets destroyed and it has
    **	passengers that pop out, then the passengers will inherit the select state.
    */
    const select = this.IsSelected && this.IsOwnedByPlayer

    /*
    **	In order for a this to be damaged, it must either be a unit
    **	with a crew or a sandworm.
    */
    res = super.Take_Damage(damage, distance, warhead, source)

    if (res === RESULT_DESTROYED) {
      this.Death_Announcement(source)
      if (this.Class.Explosion !== ANIM_NONE) {
        let anim = this.Class.Explosion

        /*
        **	SSM launchers will really explode big if they are carrying
        **	missiles at the time of the explosion.
        */
        if (this.Class.Type === UNIT_MSAM && this.Ammo !== 0) {
          anim = ANIM_NAPALM3
        }

        if (this.Class.Type === UNIT_TRIC || this.Class.Type === UNIT_TREX || this.Class.Type === UNIT_RAPT || this.Class.Type === UNIT_STEG) {
          Sound_Effect_Voctype_Coordinate_Int(VOC_DINODIE1, this.Coord)
        }

        AnimClass.New(anim, this.Coord)

        /*
        **	When the flame tank blows up, it really blows up. It is
        **	equivalent to a napalm strike.
        */
        if (this.Class.Explosion === ANIM_NAPALM3) {
          Explosion_Damage(this.Coord, 200, source, WARHEAD_FIRE)
        }

        /*
        **	The C++ shakes the screen here for units of more than 400 points. Its Shake_Screen
        **	returns at once.
        */
      }

      /*
      **	Possibly have the crew member run away.
      */
      this.Mark(MARK_UP)
      if (this.Class.IsCrew && !this.Class.IsTransporter) {
        if (Random_Pick(0, 1) === 0) {
          let i: InfantryClass | null = null
          if (this.Class.Primary === WEAPON_NONE) {
            i = InfantryClass.New(INFANTRY_C1, this.House.Class.House)
            if (i !== null) i.IsTechnician = true // 300 soldiers are there already: the original crashes
          } else {
            i = InfantryClass.New(INFANTRY_E1, this.House.Class.House)
          }
          if (i !== null) {
            if (i.Unlimbo(this.Coord, DIR_N)) {
              i.Strength = Random_Pick(5, (i.Class.MaxStrength / 2) | 0)
              i.Scatter(0, true)
              if (!this.House.IsHuman) {
                i.Assign_Mission(MISSION_HUNT)
              } else {
                i.Assign_Mission(MISSION_GUARD)
              }
              if (select) i.Select()
            } else {
              i.Delete()
            }
          }
        }
      } else {
        if (this.Class.Type !== UNIT_HOVER) {
          while (this.Cargo.Is_Something_Attached()) {
            const object = this.Cargo.Detach_Object()

            if (object === null) break // How can this happen?

            /*
            **	Only infantry can run from a destroyed vehicle. Even then, it is not a sure
            **	thing.
            */
            if (object.Is_Infantry() && object.Unlimbo(this.Coord, DIR_N)) {
              object.Scatter(0, true)
              if (select) object.Select()
            } else {
              object.Record_The_Kill(source)
              object.Delete()
            }
          }
        } else {
          this.Kill_Cargo(source)
        }
      }

      /*
      **	When the mobile head quarters blows up, the entire side blows up.
      */
      if (this.Class.Type === UNIT_MHQ) {
        this.House.Flag_To_Die()
      }

      /*
      **	Finally, delete the vehicle.
      */
      this.Delete()
    } else {
      /*
      **	When damaged and below half strength, start smoking if
      **	it isn't already smoking.
      */
      if (
        this.Health_Ratio() < 0x0080 && !this.IsAnimAttached && this.Class.Type !== UNIT_VICE && this.Class.Type !== UNIT_STEG &&
        this.Class.Type !== UNIT_TREX && this.Class.Type !== UNIT_TRIC && this.Class.Type !== UNIT_RAPT
      ) {
        const anim = AnimClass.New(ANIM_SMOKE_M, Coord_Add(this.Coord, XYP_Coord(0, -8)))
        if (anim !== null) anim.Attach_To(this)
      }

      /*
      **	If at half damage, then start smoking or burning as appropriate.
      */
      if (res === RESULT_HALF) {
        if (this.Class.Type === UNIT_GUNBOAT) {
          if (Anims.Avail() > 0) {
            const anim = AnimClass.New(ANIM_ON_FIRE_MED, Coord_Add(this.Coord, XYP_Coord(Random_Pick(0, 16) - 8, -2)))
            if (anim !== null) anim.Attach_To(this)
          }
        }
      }

      /*
      **	Try to crush anyone that fires on this unit if possible. The harvester
      **	typically is the only one that will qualify here.
      */
      if (this.Team === null && source !== null && !this.IsTethered && !this.House.Is_Ally_Object(source) && (!this.House.IsHuman || Special.IsSmartDefense)) {
        /*
        **	Try to crush the attacker if it can be crushed by this unit and this unit is
        **	not equipped with a flame type weapon. If this unit has a weapon and the target
        **	is not very close, then fire on it instead. In easy mode, they never run over the
        **	player. In hard mode, they always do. In normal mode, they only overrun past
        **	mission #8.
        */
        if (
          (this.Class.Primary === WEAPON_NONE ||
            (this.Distance_Abstract(source) < 0x0180 && BulletTypeClass.As_Reference(Weapons[this.Class.Primary]!.Fires).Warhead !== WARHEAD_FIRE)) &&
          (G.GameToPlay !== GAME_NORMAL || this.Class.Type !== UNIT_HARVESTER || G.BuildLevel > 8 || Special.IsDifficult) &&
          !Special.IsEasy &&
          this.Class.IsCrusher && source.Is_Techno() && source.Class_Of().IsCrushable
        ) {
          this.Assign_Destination(source.As_Target())
          this.Assign_Mission(MISSION_MOVE)
        } else {
          /*
          **	Try to return to base if possible.
          */
          if (this.Class.Type === UNIT_HARVESTER && this.Pip_Count() !== 0 && this.Health_Ratio() < 0x0080) {
            /*
            **	Find nearby refinery and head to it?
            */
            const building = this.Find_Docking_Bay(STRUCT_REFINERY, false)

            /*
            **	Since the refinery said it was ok to load, establish radio
            **	contact with the refinery and then await docking orders.
            */
            if (building !== null && this.Transmit_Message_Radiomessagetype_Radio(RADIO_HELLO, building) === RADIO_ROGER) {
              this.Assign_Mission(MISSION_ENTER)
            }
          }
        }
      }

      /*
      **	Computer controlled harvester will radio for help if they are attacked.
      */
      if (this.Class.Type === UNIT_HARVESTER && !this.House.IsHuman && source !== null) {
        this.Base_Is_Attacked(source)
      }
    }
    return res
  }

  /** An MCV that is clicked on deploys. Other clicks go to the lower classes. */
  override Active_Click_With_Actiontype_Object(action: number, object: ObjectClass | null): void {
    if (action !== this.What_Action_Object(object)) {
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

  override Active_Click_With_Actiontype_Cell(action: number, cell: number): void {
    super.Active_Click_With_Actiontype_Cell(action, cell)
  }

  /** What the unit does when a mission is over and nothing follows it. `initial` when it just left a factory or was put on the map. */
  override Enter_Idle_Mode(initial: boolean = false): void {
    let order: number

    /*
    **	A movement mission without a NavCom would be pointless to have a radio contact since
    **	no radio coordination occurs on a just a simple movement mission.
    */
    if (this.Mission === MISSION_MOVE && !Target_Legal(this.NavCom)) {
      this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_OVER_OUT)
    }

    if (this.Class.Primary === WEAPON_NONE) {
      if (this.Class.IsToHarvest) {
        if (!this.In_Radio_Contact() && this.Mission !== MISSION_HARVEST) {
          if (initial || !this.House.IsHuman || Map.Cell(Coord_Cell(this.Coord)).Land_Type() === LAND_TIBERIUM) {
            order = MISSION_HARVEST
          } else {
            order = MISSION_GUARD
          }
          this.Assign_Target(TARGET_NONE)
          this.Assign_Destination(TARGET_NONE)
        } else {
          return
        }
      } else {
        if (this.IsALoaner && this.Class.IsTransporter && this.Cargo.Is_Something_Attached() && this.Team === null) {
          order = MISSION_UNLOAD
        } else {
          order = MISSION_GUARD
          this.Assign_Target(TARGET_NONE)
          this.Assign_Destination(TARGET_NONE)
        }
      }
    } else {
      if (Target_Legal(this.TarCom)) {
        order = MISSION_ATTACK
      } else {
        if (Target_Legal(this.NavCom)) {
          order = MISSION_MOVE
        } else {
          if (G.GameToPlay === GAME_NORMAL || this.House.IsHuman) {
            order = MISSION_GUARD
          } else {
            if (G.GameToPlay !== GAME_NORMAL) {
              order = MISSION_TIMED_HUNT
            } else {
              order = MISSION_HUNT
            }
          }
        }
      }
    }
    this.Assign_Mission(order)
  }

  /** Sends a hovercraft with cargo and no place to go to the beach. */
  Find_LZ(): void {
    if (this.Class.Type === UNIT_HOVER) {
      if (!this.IsRotating && this.Cargo.Is_Something_Attached() && !Target_Legal(this.NavCom)) {
        const cell = Map.Calculated_Cell(SOURCE_BEACH, this.House.Class.House)
        this.Assign_Destination(As_Target_Cell(cell))
      }
    }
  }

  /** Unloads a hovercraft that has reached the beach. Returns whether it is empty and the last unit is off it. */
  Unload_Hovercraft_Process(): boolean {
    const unloaded = false

    /*
    **	If the hovercraft is currently waiting for the last unit
    **	to completely unload, then don't do anything.
    */
    if (this.IsTethered || this.IsRotating) {
      return false
    }

    if (this.Cargo.Is_Something_Attached()) {
      /*
      **	Only unload if the hovercraft has reached the beach.
      */
      if (!Target_Legal(this.NavCom)) {
        const cell = Coord_Cell(Adjacent_Coord(this.Coord, Dir_Facing(this.PrimaryFacing.Current())))

        let unit = this.Cargo.Attached_Object()!

        this.Mark(MARK_UP)
        if (Map.In_Radar(cell) && Map.Cell(cell).Cell_Unit() === null) {
          if (unit.Can_Enter_Cell(cell, FACING_NONE) === MOVE_OK) {
            /*
            **	Place all the transported units onto the map.
            */
            let count = 0
            let first = true
            let secondary: FootClass | null = null
            while (this.Cargo.Attached_Object() !== null) {
              const u = this.Cargo.Detach_Object()!

              if (!first && secondary === null) secondary = u
              first = false

              /*
              **	Place the unit on the map and start it heading in the right direction.
              */
              G.ScenarioInit++
              if (u.Unlimbo(Coord_Add(this.Coord & 0xFF00FF00, StoppingCoordAbs[count]!), DIR_N)) {
                u.Assign_Mission(MISSION_MOVE)
                u.NavCom = As_Target_Cell(cell)
                u.Path[0] = Dir_Facing(u.PrimaryFacing.Current())
                u.Path[1] = FACING_NONE
                u.Set_Speed(0x80)
                u.IsUnloading = true
              } else {
                /*
                **	Couldn't unlimbo for some strange reason. Kill the unit off.
                */
                u.Delete()
              }
              G.ScenarioInit--
              count++
            }
            if (secondary !== null) unit = secondary

            /*
            **	Establish radio contact bond with the transport
            **	hovercraft. This bond tells the hovercraft to
            **	not move until the unit has completely unloaded.
            */
            if (this.Transmit_Message_Radiomessagetype_Radio(RADIO_HELLO, unit) === RADIO_ROGER) {
              this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_UNLOAD)
            }
            this.Mark(MARK_DOWN)
            DisplayClass.Layer[LAYER_GROUND]!.Sort()
            DisplayClass.Layer[LAYER_GROUND]!.Sort()
            DisplayClass.Layer[LAYER_GROUND]!.Sort()
            return false
          } else {
            /*
            **	The attached object cannot unload because the desired destination
            **	cell is impassable. Try again later.
            */
            this.Mark(MARK_DOWN)
            return false
          }
        }

        this.Mark(MARK_DOWN)
      }
    } else {
      return true
    }

    return unloaded
  }

  /** Sends an MCV of the computer to a place where it can deploy. Returns whether it is at one. */
  Goto_Clear_Spot(): boolean {
    this.Mark(MARK_UP)
    if (!Target_Legal(this.NavCom) && BuildingTypeClass.As_Reference(STRUCT_CONST).Legal_Placement(Coord_Cell(this.Coord))) {
      this.Mark(MARK_DOWN)
      return true
    }

    if (!Target_Legal(this.NavCom)) {
      for (const offset of _offsets) {
        const cell = Coord_Cell(this.Coord) + offset

        if (BuildingTypeClass.As_Reference(STRUCT_CONST).Legal_Placement(cell)) {
          this.Assign_Destination(As_Target_Cell(cell))
          break
        }
      }
    }
    this.Mark(MARK_DOWN)

    return false
  }

  /** Turns an MCV into a construction yard. Returns whether that has begun. When it is done, the unit is gone. */
  Try_To_Deploy(): boolean {
    if (!Target_Legal(this.NavCom) && !this.IsRotating) {
      if (this.Class.Type === UNIT_MCV) {
        /*
        **	Determine if it is legal to deploy at this location. If not, tell the
        **	player.
        */
        this.Mark(MARK_UP)
        if (!BuildingTypeClass.As_Reference(STRUCT_CONST).Legal_Placement(Coord_Cell(Adjacent_Coord(this.Center_Coord(), FACING_NW)))) {
          if (G.PlayerPtr === this.House) {
            Speak(VOX_DEPLOY)
          }
          this.Mark(MARK_DOWN)
          this.IsDeploying = false
          return false
        }
        this.Mark(MARK_DOWN)

        /*
        **	If the unit is not facing the correct direction, then start it rotating
        **	toward the right facing, but still flag it as if it had deployed. This is
        **	because it will deploy as soon as it reaches the correct facing.
        */
        if (this.PrimaryFacing.Current() !== DIR_SW) {
          this.Do_Turn(DIR_SW)
          this.IsDeploying = true
          return true
        }

        /*
        **	Since the unit is already facing the correct direction, actually do the
        **	deploy logic. If for some reason this cannot occur, then don't delete the
        **	unit, just mark it as not deploying.
        */
        this.Mark(MARK_UP)
        const building = BuildingClass.New(STRUCT_CONST, this.House.Class.House)
        if (building !== null) {
          if (building.Unlimbo(Adjacent_Coord(this.Coord, FACING_NW))) {
            /*
            **	Always reveal the construction yard to the player that owned the
            **	mobile construction vehicle.
            */
            building.Revealed(this.House)

            /*
            **	Force the newly placed construction yard to be in the same strength
            **	ratio as the MCV that deployed into it.
            */
            const ratio = this.Health_Ratio()
            building.Strength = Fixed_To_Cardinal(building.Class.MaxStrength, ratio)
            /*
            ** Force the MCV to drop any flag it was carrying.  This will also set
            ** the owner house's flag home cell (since the house's FlagHome is
            ** presumably 0 at this point).
            */
            this.Stun()
            this.Delete()
            return true
          } else {
            /*
            **	Could not deploy the construction yard at this location! Just revert
            **	back to normal "just sitting there" mode and await further instructions.
            */
            building.Delete()
          }
        }
        this.Mark(MARK_DOWN)
        this.IsDeploying = false
      }
    }
    return false
  }

  /** What there is to do in a cell. `center` when the unit is at its center and not only close to it. The unit may be gone on return. */
  override Per_Cell_Process(center: boolean): void {
    const cell = Coord_Cell(this.Coord)

    /*
    **	If this is a unit that is driving onto a building then the unit must enter
    **	the building as the final step.
    */
    const whom = this.Contact_With_Whom()
    if (this.IsTethered && whom !== null && center) {
      if (whom.What_Am_I() === RTTI_BUILDING && this.Mission === MISSION_ENTER) {
        if (whom === Map.Cell(cell).Cell_Building()) {
          switch (this.Transmit_Message_Radiomessagetype_Radio(RADIO_IM_IN, whom)) {
            case RADIO_ROGER:
              break

            case RADIO_ATTACH:
              this.Mark(MARK_UP)
              G.SpecialFlag = true
              this.Limbo()
              G.SpecialFlag = false
              whom.Cargo.Attach(this)
              return

            default:
              // The C++ passes `true` for the coordinate of the threat, and does not force the unit.
              this.Scatter(1)
              break
          }
        }
      }
    }

    /*
    **	When breaking away from a transport object or building, possibly
    **	scatter or otherwise begin normal unit operations.
    */
    if (this.IsTethered && center && this.Mission !== MISSION_ENTER) {
      if (this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_UNLOADED) === RADIO_RUN_AWAY) {
        if (!Target_Legal(this.NavCom)) {
          this.Scatter(0, true)
        }
      } else {
        if (this.Class.Type === UNIT_HARVESTER) {
          if (Target_Legal(this.ArchiveTarget)) {
            this.Assign_Mission(MISSION_HARVEST)
            this.Assign_Destination(this.ArchiveTarget)
            this.ArchiveTarget = TARGET_NONE
          } else {
            /*
            **	Since there is no place to go, move away to clear
            **	the pad for another harvester.
            */
            if (!Target_Legal(this.NavCom)) {
              this.Scatter(0, true)
            }
          }
        }
      }
    }

    /*
    **	Check to see if this is merely the end of a rotation for the MCV as it is
    **	preparing to deploy. In this case, it should begin its deploy process.
    */
    if (center && this.IsDeploying) {
      this.Try_To_Deploy()
      if (!this.IsActive) return // Unit no longer exists -- bail.
    }

    /*
    **	If this is a loaner unit and is is off the edge of the
    **	map, then it gets eliminated. That is, unless it is carrying cargo. This means that
    **	it is probably carrying an incoming reinforcement and it should not be eliminated.
    */
    if (center && this.IsALoaner && !Map.In_Radar(cell)) {
      if (this.IsReturning || !this.Cargo.Is_Something_Attached()) {
        if (this.Class.Type === UNIT_GUNBOAT) {
          const cell = Coord_Cell(this.Coord)
          if (Cell_X(cell) <= Map.MapCellX) {
            this.Assign_Mission(MISSION_HUNT)
            this.Assign_Destination(As_Target_Cell(XY_Cell(Map.MapCellX + Map.MapCellWidth, Cell_Y(cell))))
            this.Set_Speed(255)
            this.PrimaryFacing.Set(DIR_E)
          } else {
            this.Assign_Mission(MISSION_HUNT)
            this.Assign_Destination(As_Target_Cell(XY_Cell(Map.MapCellX - 1, Cell_Y(cell))))
            this.Set_Speed(255)
            this.PrimaryFacing.Set(DIR_W)
          }
          this.Mark(MARK_DOWN)
        } else {
          this.Mark(MARK_DOWN)
          this.Stun()
          this.Delete()
          return
        }
      }
    }

    /*
    **	Check to see if crushing of any unfortunate infantry is warranted.
    */
    this.Overrun_Square(Coord_Cell(this.Coord), false)

    /*
    **	The unit performs looking around at this time. If the
    **	unit moved further than one square during the last track
    **	move, don't do an incremental look. Do a full look around
    **	instead.
    */
    if (this.IsPlanningToLook) {
      this.IsPlanningToLook = false
      this.Look(false)
    } else {
      this.Look(true)
    }

    /*
    **	Act on new orders if the unit is at a good position to do so.
    */
    if (center) {
      this.Commence()
    }

    /*
    **	Certain units require some setup time after they come to a halt.
    */
    if (Special.IsDefenderAdvantage && !Target_Legal(this.NavCom) && this.Path[0] === FACING_NONE) {
      if (this.Class.Type === UNIT_MLRS || this.Class.Type === UNIT_ARTY || this.Class.Type === UNIT_MSAM) {
        this.Arm = (this.Rearm_Delay(false) * 2) & 0xFF
      }
    }

    /*
    **	If there is a house flag here, then this unit just might pick it up.
    */
    if (center && this.Flagged === HOUSE_NONE) {
      if (Map.Cell(cell).IsFlagged && Map.Cell(cell).Owner !== this.House.Class.House) {
        HouseClass.As_Pointer(Map.Cell(cell).Owner)!.Flag_Attach_Unit_Bool(this)
      }
    }

    /*
    **	If this is the unit's own flag-home-cell and the unit is carrying
    ** a flag, destroy the house of the flag the unit is carrying.
    */
    if (this.Flagged !== HOUSE_NONE) {
      /*
      **	If this vehicle is carrying your flag, then it will reveal the
      **	map for you as well as itself. This gives you and opportunity to
      **	attack the unit.
      */
      if (!this.IsOwnedByPlayer && this.Flagged === G.PlayerPtr!.Class.House) {
        Map.Sight_From(Coord_Cell(this.Coord), this.Class.SightRange, true)
      }

      /*
      **	If the flag reaches the home cell for the player, then the flag's
      **	owner will be destroyed.
      */
      // Never: only a person has a home for a flag, and a skirmish has one person
      if (cell === HouseClass.As_Pointer(this.Owner())!.FlagHome && center) {
        const house = this.Flagged // Flag_Remove will clear 'Flagged', so save it
        HouseClass.As_Pointer(house)!.Flag_Remove(this.As_Target(), true)
        HouseClass.As_Pointer(house)!.Flag_To_Die()
      }
    }

    super.Per_Cell_Process(center)
  }

  override Draw_It(x: number, y: number, window: number): void {
    throw new Untranslated('UnitClass::Draw_It') // drawing
  }

  /** Moves `center` by the offset. Returns whether there is Tiberium without anybody on it, on the map and known to the player. */
  Tiberium_Check(center: Ref<number>, x: number, y: number): boolean {
    /*
    **	If the specified offset from the origin will cause it
    **	to spill past the map edge, then abort this cell check.
    */
    if (Cell_X(center.Value) + x < Map.MapCellX) return false
    if (Cell_X(center.Value) + x >= Map.MapCellX + Map.MapCellWidth) return false
    if (Cell_Y(center.Value) + y < Map.MapCellY) return false
    if (Cell_Y(center.Value) + y >= Map.MapCellY + Map.MapCellHeight) return false

    center.Value = XY_Cell(Cell_X(center.Value) + x, Cell_Y(center.Value) + y)

    if (G.GameToPlay !== GAME_NORMAL || !this.IsOwnedByPlayer || Map.Cell(center.Value).IsVisible) {
      if (Map.Cell(center.Value).Cell_Techno() === null && Map.Cell(center.Value).Land_Type() === LAND_TIBERIUM) {
        return true
      }
    }
    return false
  }

  /** Sends the harvester to the nearest Tiberium. Returns whether it stands on some. */
  Goto_Tiberium(): boolean {
    if (!Target_Legal(this.NavCom)) {
      const center = Coord_Cell(this.Center_Coord())
      if (Map.Cell(center).Land_Type() === LAND_TIBERIUM) {
        return true
      } else {
        /*
        **	Perform a ring search outward from the center.
        */
        for (let radius = 1; radius < 32; radius++) {
          for (let x = -radius; x <= radius; x++) {
            const cell = { Value: center }
            if (this.Tiberium_Check(cell, x, -radius)) {
              this.Assign_Destination(As_Target_Cell(cell.Value))
              return false
            }

            cell.Value = center
            if (this.Tiberium_Check(cell, x, +radius)) {
              this.Assign_Destination(As_Target_Cell(cell.Value))
              return false
            }

            cell.Value = center
            if (this.Tiberium_Check(cell, -radius, x)) {
              this.Assign_Destination(As_Target_Cell(cell.Value))
              return false
            }

            cell.Value = center
            if (this.Tiberium_Check(cell, +radius, x)) {
              this.Assign_Destination(As_Target_Cell(cell.Value))
              return false
            }
          }
        }
      }
    }

    return false
  }

  /** Harvests at the current location. Returns whether there is more to do here. */
  Harvesting(): boolean {
    const cell = Coord_Cell(this.Coord)
    const ptr = Map.Cell(cell)

    /*
    **	Keep waiting if still heading toward a spot to harvest.
    */
    if (Target_Legal(this.NavCom)) return true

    if (this.Tiberium_Load() < 0x0100 && ptr.Land_Type() === LAND_TIBERIUM) {
      /*
      **	Lift some Tiberium from the ground. Try to lift a complete
      **	"level" of Tiberium. A level happens to be 6 steps. If there
      **	is a partial level, then lift that instead. Never lift more
      **	than the harvester can carry.
      */
      let reducer = (ptr.OverlayData % 6) + 1
      reducer = ptr.Reduce_Tiberium(Math.min(reducer, UnitTypeClass_STEP_COUNT - this.Tiberium))
      this.Tiberium = (this.Tiberium + reducer) & 0xFF
      this.Stage.Set_Stage(0)
      this.Stage.Set_Rate(2)
    } else {
      /*
      **	If the harvester is stopped on a non Tiberium field and the harvester
      **	isn't loaded with Tiberium, then no further action can be performed
      **	by this logic routine. Bail with a failure and thus cause a branch to
      **	a better suited logic processor.
      */
      this.Stage.Set_Stage(0)
      this.Stage.Set_Rate(0)
      return false
    }
    return true
  }

  override Mission_Unload(): number {
    switch (this.Class.Type) {
      case UNIT_APC:
        switch (this.Status) {
          case INITIAL_CHECK: {
            const cell = { Value: 0 }
            const dir = this.Desired_Load_Dir(null, cell)
            if (this.Cargo.How_Many() !== 0 && cell.Value !== 0) {
              this.Do_Turn(dir)
              this.Status = MANEUVERING
              return 1
            } else {
              this.Assign_Mission(MISSION_GUARD)
            }
            break
          }

          case MANEUVERING:
            if (!this.IsRotating) {
              this.APC_Open_Door()
              if (this.Door.Is_Door_Opening()) {
                this.Status = OPENING_DOOR
                return 1
              }
            }
            break

          case OPENING_DOOR:
            if (this.Door.Is_Door_Open()) {
              this.Status = UNLOADING
              return 1
            } else {
              if (!this.Door.Is_Door_Opening()) {
                this.Status = INITIAL_CHECK
              }
            }
            break

          case UNLOADING:
            if (this.Cargo.How_Many() !== 0) {
              const passenger = this.Cargo.Detach_Object()

              if (passenger !== null) {
                const toface = (DIR_S + this.PrimaryFacing.Current()) & 0xFF
                let placed = false

                for (let face = FACING_N; face < FACING_COUNT; face++) {
                  // The C++ adds a facing (0 to 7) to a direction (0 to 255). So all eight tries are nearly the same way.
                  const newface = (toface + face) & 0xFF
                  const newcell = Adjacent_Cell(Coord_Cell(this.Coord), Dir_Facing(newface))

                  if (passenger.Can_Enter_Cell(newcell) === MOVE_OK) {
                    G.ScenarioInit++
                    passenger.Unlimbo(Coord_Move(this.Coord, newface, 0x0080), newface)
                    G.ScenarioInit--
                    passenger.Assign_Mission(MISSION_MOVE)
                    passenger.Assign_Destination(As_Target_Cell(newcell))
                    placed = true
                    break
                  }
                }

                /*
                ** If the attached unit could NOT be deployed, then re-attach
                **	it and then bail out of this deploy process.
                */
                if (!placed) {
                  this.Cargo.Attach(passenger)
                  this.Status = CLOSING_DOOR
                }
              }
            } else {
              this.Status = CLOSING_DOOR
            }
            break

          /*
          **	Close APC door in preparation for normal operation.
          */
          case CLOSING_DOOR:
            if (this.Door.Is_Door_Open()) {
              this.APC_Close_Door()
            }
            if (this.Door.Is_Door_Closed()) {
              this.Assign_Mission(MISSION_GUARD)
            }
            break
        }
        break

      case UNIT_MCV:
        switch (this.Status) {
          case 0:
            this.Path[0] = FACING_NONE
            this.Status = 1
            break

          case 1:
            if (!this.IsDriving) {
              this.Try_To_Deploy()
              // The unit may be gone by now. What the C++ goes on to do with it changes nothing else.
              if (this.IsDeploying) {
                this.Status = 2
              } else {
                this.Assign_Mission(MISSION_GUARD)
              }
            }
            break

          case 2:
            break
        }
        return 1

      case UNIT_HOVER:
        switch (this.Status) {
          case 0:
            if (this.Unload_Hovercraft_Process()) {
              this.Status = 1
            }
            break

          /*
          **	Hovercraft always leave the map when they finish
          **	unloading.
          */
          case 1:
            if (this.Team !== null) {
              this.Team.Remove(this)
            }
            this.Exit_Map()
            break
        }
        break
    }
    return TICKS_PER_SECOND
  }

  override Mission_Harvest(): number {
    /*
    **	A non-harvesting type unit will just sit still if it is given the harvest mission. This
    **	allows combat units to act "brain dead".
    */
    if (!this.Class.IsToHarvest) return TICKS_PER_SECOND * 30 // Never: only harvesters are sent to harvest

    switch (this.Status) {
      /*
      **	Go and find a Tiberium field to harvest.
      */
      case LOOKING:
        this.IsHarvesting = false
        if (this.Goto_Tiberium()) {
          this.IsHarvesting = true
          this.Stage.Set_Rate(2)
          this.Stage.Set_Stage(0)
          this.Status = HARVESTING
          return 1
        } else {
          /*
          **	If the harvester isn't on Tiberium and it is not heading toward Tiberium, then
          **	force it to go into guard mode. This will prevent the harvester from repeatedly
          **	searching for Tiberium.
          */
          if (!Target_Legal(this.NavCom)) {
            this.Status = GOINGTOIDLE
            return TICKS_PER_SECOND * 15
          }
        }
        break

      /*
      **	Harvest at current location until full or Tiberium exhausted.
      */
      case HARVESTING:
        if (!this.Harvesting()) {
          this.IsHarvesting = false
          if (this.Tiberium_Load() === 0x0100) {
            this.Status = FINDHOME
            this.ArchiveTarget = As_Target_Cell(Coord_Cell(this.Coord))
          } else {
            if (!this.Goto_Tiberium() && !Target_Legal(this.NavCom)) {
              this.ArchiveTarget = TARGET_NONE
              this.Status = FINDHOME
            } else {
              this.Status = HARVESTING
              this.IsHarvesting = true
            }
          }
          return 1
        }
        break

      /*
      **	Find and head to refinery.
      */
      case FINDHOME:
        if (!Target_Legal(this.NavCom)) {
          /*
          **	Find nearby refinery and head to it?
          */
          let nearest = this.Find_Docking_Bay(STRUCT_REFINERY, false)

          /*
          **	Since the refinery said it was ok to load, establish radio
          **	contact with the refinery and then await docking orders.
          */
          if (nearest !== null && this.Transmit_Message_Radiomessagetype_Radio(RADIO_HELLO, nearest) === RADIO_ROGER) {
            this.Status = HEADINGHOME
          } else {
            G.ScenarioInit++
            nearest = this.Find_Docking_Bay(STRUCT_REFINERY, false)
            G.ScenarioInit--
            if (nearest !== null) {
              this.Assign_Destination(As_Target_Cell(nearest.Nearby_Location(this)))
            }
          }
        }
        break

      /*
      **	In communication with refinery so that it will successfully dock and
      **	unload. If, for some reason, radio contact was lost, then hunt for
      **	another refinery to unload at.
      */
      case HEADINGHOME:
        this.Assign_Mission(MISSION_ENTER)
        return 1

      case GOINGTOIDLE:
        this.Assign_Mission(MISSION_GUARD)
        break
    }
    return TICKS_PER_SECOND
  }

  override Mission_Hunt(): number {
    if (this.Class.Type === UNIT_MCV) {
      switch (this.Status) {
        /*
        **	This stage handles locating a convenient spot, rotating to face the correct
        **	direction and then commencing the deployment operation.
        */
        case 0:
          if (this.Goto_Clear_Spot()) {
            if (this.Try_To_Deploy()) {
              this.Status = 1
            }
          }
          break

        /*
        **	This stage watchdogs the deployment operation and if for some reason, the deployment
        **	is aborted (the IsDeploying flag becomes false), then it reverts back to hunting for
        **	a convenient spot to deploy.
        */
        case 1:
          if (!this.IsDeploying) {
            this.Status = 0
          }
          break
      }
    } else {
      if (this.Class.Type === UNIT_GUNBOAT) {
        if (!Target_Legal(this.NavCom)) {
          if (this.PrimaryFacing.Current() === DIR_W) {
            this.Assign_Destination(As_Target_Cell(XY_Cell(Map.MapCellX - 1, Cell_Y(Coord_Cell(this.Coord)))))
          } else {
            this.Assign_Destination(As_Target_Cell(XY_Cell(Map.MapCellX + Map.MapCellWidth, Cell_Y(Coord_Cell(this.Coord)))))
          }
          this.Set_Speed(255)
        }
        if (this.Speed === 0) {
          this.Set_Speed(255)
        }
        if (!Target_Legal(this.TarCom) || !this.In_Range_Target_Int(this.TarCom, 0)) {
          this.Target_Something_Nearby(THREAT_AREA)
        }
      } else {
        return super.Mission_Hunt()
      }
    }
    return TICKS_PER_SECOND
  }

  override Look(incremental: boolean = false): void {
    if (!this.IsInLimbo && this.IsOwnedByPlayer) {
      const sight = this.Class.SightRange

      if (sight !== 0) {
        Map.Sight_From(Coord_Cell(this.Coord), sight, this.Class.Type === UNIT_GUNBOAT ? false : incremental)
      }
    }
  }

  override Overlap_List(): readonly number[] | null {
    /*
    **	The gunboat is a special case.
    */
    if (this.Class.Type === UNIT_GUNBOAT) {
      return _gunboat
    }

    let size = ICON_PIXEL_W
    if (this.IsSelected || this.IsFiring) {
      size += 24
    }
    if (this.IsSelected || this.Class.IsGigundo || this.IsAnimAttached) {
      size = ICON_PIXEL_W * 2
    }
    return Behind_First(Coord_Spillage_List(this.Coord, size))
  }

  override Can_Enter_Cell(cell: number, _facing: number = FACING_NONE): number {
    if (cell >>> 0 >= MAP_CELL_TOTAL) return MOVE_NO

    const cellptr = Map.Cell(cell)

    /*
    **	The gunboat can always move. This prevents it from trying to move around possible hover
    **	craft blockage.
    */
    if (this.Class.Type === UNIT_GUNBOAT) return MOVE_OK

    /*
    **	Moving off the edge of the map is not allowed unless
    **	this is a loaner vehicle.
    */
    if (this.IsLocked && !this.IsALoaner && G.ScenarioInit === 0 && !Map.In_Radar(cell)) {
      return MOVE_NO
    }

    let retval = MOVE_OK

    /*
    **	Certain vehicles can drive over walls. Check for this case and
    **	and return the appropriate flag. Other units treat walls as impassable.
    */
    if (cellptr.Overlay !== OVERLAY_NONE) {
      const optr = OverlayTypeClass.As_Reference(cellptr.Overlay)

      if (optr.IsCrate && !this.House.IsHuman) {
        return MOVE_NO
      }

      if (optr.IsWall) {
        if (this.Class.Primary !== WEAPON_NONE) {
          const whead = Warheads[BulletTypeClass.As_Reference(Weapons[this.Class.Primary]!.Fires).Warhead]!

          if (whead.IsWallDestroyer || (whead.IsWoodDestroyer && optr.IsWooden)) {
            if (!this.House.IsHuman && !this.House.Is_Ally_Housestype(cellptr.Owner)) {
              if (retval < MOVE_DESTROYABLE) retval = MOVE_DESTROYABLE
            } else {
              return MOVE_NO
            }
          } else {
            return MOVE_NO
          }
        } else {
          return MOVE_NO
        }
      }
    }

    /*
    **	If the cell is out and out impassable because of underlying terrain, then
    **	return this immutable fact.
    */
    if (Ground[cellptr.Land_Type()]!.Cost[this.Class.Speed] === 0) {
      return MOVE_NO
    }

    /*
    ** Loop through all of the objects in the square setting a bit
    ** for how they affect movement.
    */
    let crushable = false
    let obj = cellptr.Cell_Occupier()
    while (obj !== null) {
      if (obj !== this) {
        /*
        **	Always allow entry if trying to move on a cell with
        **	authorization from the occupier.
        */
        if (obj === this.Contact_With_Whom() && (this.IsTethered || (obj.What_Am_I() === RTTI_BUILDING && (obj as BuildingClass).Class.Type === STRUCT_REPAIR))) {
          return MOVE_OK
        }

        const is_moving = (obj.What_Am_I() === RTTI_INFANTRY || obj.What_Am_I() === RTTI_UNIT) && Target_Legal((obj as FootClass).NavCom)

        if (this.House.Is_Ally_Object(obj)) {
          if (is_moving) {
            const face = Dir_Facing(this.PrimaryFacing.Current())
            const techface = Dir_Facing((obj as FootClass).PrimaryFacing.Current()) ^ 4
            if (face === techface && this.Distance_Abstract(obj) <= 0x1FF) {
              return MOVE_NO
            }
            if (retval < MOVE_MOVING_BLOCK) retval = MOVE_MOVING_BLOCK
          } else {
            if (obj.What_Am_I() === RTTI_BUILDING) return MOVE_NO
            if (retval < MOVE_TEMP) retval = MOVE_TEMP
          }
        } else {
          /*
          **	Cloaked enemy objects are not considered if this is a Find_Path()
          **	call.
          */
          if (!obj.Is_Techno() || (obj as TechnoClass).Cloak !== CLOAKED) {
            /*
            **	If this unit can crush infantry, and there is an enemy infantry in the
            **	cell, don't consider the cell impassible. This is true even if the unit
            **	doesn't contain a legitimate weapon.
            */
            if (!this.Class.IsCrusher || !obj.Class_Of().IsCrushable) {
              /*
              **	Any non-allied blockage is considered impassible if the unit
              **	is not equipped with a weapon.
              */
              if (this.Class.Primary === WEAPON_NONE) return MOVE_NO

              /*
              **	Some kinds of terrain are considered destroyable if the unit is equipped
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
              crushable = true
            }
          } else {
            if (retval < MOVE_CLOAK) retval = MOVE_CLOAK
          }
        }
      }

      /*
      **	Move to next object in chain.
      */
      obj = obj.Next
    }

    /*
    **	If some allied object has reserved the cell, then consider the cell
    **	as blocked by a moving object.
    */
    if (retval === MOVE_OK && !crushable && cellptr.Flag !== 0) {
      /*
      **	If reserved by a vehicle, then consider this blocked terrain.
      */
      if (cellptr.Flag & OCCUPY_VEHICLE) {
        retval = MOVE_MOVING_BLOCK
      } else {
        if (cellptr.InfType !== HOUSE_NONE && this.House.Is_Ally_Housestype(cellptr.InfType)) {
          retval = MOVE_MOVING_BLOCK
        } else {
          /*
          **	Enemy infantry have reserved the cell. If this unit can crush
          **	infantry, consider the cell passable. If not, then consider the
          **	cell destroyable if it has a weapon. If neither case applies, then
          **	this vehicle should avoid the cell altogether.
          */
          if (!this.Class.IsCrusher) {
            if (this.Class.Primary !== WEAPON_NONE) {
              retval = MOVE_DESTROYABLE
            } else {
              return MOVE_NO
            }
          }
        }
      }
    }

    /*
    ** If its ok to move into the cell because we can crush whats in the cell, then
    ** make sure no one else is already moving into the cell to crush something.
    */
    if (retval === MOVE_OK && crushable && cellptr.Flag & OCCUPY_VEHICLE) {
      return MOVE_MOVING_BLOCK
    }

    /*
    **	Return with the most severe reason why this cell would be impassable.
    */
    return retval
  }

  /** The C++ also makes a unit without a type and deletes it at once, to learn the address of its virtual functions. */
  static override Init(): void {
    Units.Free_All()
  }

  override Target_Coord(): number {
    return super.Center_Coord()
  }

  /** Moves the unit to a cell beside it, roughly away from the threat. */
  override Scatter(threat: number = 0, forced: boolean = false): void {
    if (!this.IsActive) return super.Scatter(threat, forced)

    if (this.Class.Type !== UNIT_GUNBOAT && this.Class.Type !== UNIT_HOVER) {
      if ((!Target_Legal(this.TarCom) && !Target_Legal(this.NavCom)) || forced || Random_Pick(1, 4) === 1) {
        let toface: number

        if (threat !== 0) {
          toface = Dir_Facing(Direction8(threat, this.Coord))
          toface = (toface + (Random_Pick(0, 2) - 1)) & 0x07
        } else {
          toface = Dir_Facing(this.PrimaryFacing.Current())
        }

        // The loop goes on behind the first cell that is free. So the last one counts.
        for (let face = FACING_N; face < FACING_COUNT; face++) {
          const newface = (toface + face) & 0x07
          const newcell = Adjacent_Cell(Coord_Cell(this.Coord), newface)

          if (Map.In_Radar(newcell) && this.Can_Enter_Cell(newcell) === MOVE_OK) {
            this.Assign_Destination(As_Target_Cell(newcell))
          }
        }
      }
    }
  }

  override Stop_Driver(): boolean {
    if (!this.IsActive) return super.Stop_Driver()

    /*
    ** We only need to do something if the vehicle is actually going
    ** somewhere.
    */
    if (this.Head_To_Coord() !== 0) {
      /*
      ** Safe off whether the vehicle is down or not so we know whether
      ** we have to put it back down.
      */
      const temp = this.IsDown

      /*
      ** If the vehicle is down, pick it up so it doesnt interfere with
      ** our flags.
      */
      if (temp) {
        this.Mark(MARK_UP)
      }

      /*
      ** Call the drive class function which will let us release the
      ** reserved track.
      */
      this.Mark_Track(this.Head_To_Coord(), MARK_UP)

      /*
      ** If it was down it should be down when we are done.
      */
      if (temp) {
        this.Mark(MARK_DOWN)
      }
    }
    return super.Stop_Driver()
  }

  override Start_Driver(headto: Ref<number>): boolean {
    if (super.Start_Driver(headto)) {
      this.Mark_Track(headto.Value, MARK_DOWN)
      return true
    }
    return false
  }

  override Limbo(): boolean {
    if (!this.IsInLimbo) {
      this.Stop_Driver()
    }
    return super.Limbo()
  }

  override Response_Select(): void {
    let response = _select_response[Sim_Random_Pick(0, _select_response.length - 1)]!

    if (this.Class.Type === UNIT_TRIC || this.Class.Type === UNIT_TREX || this.Class.Type === UNIT_RAPT || this.Class.Type === UNIT_STEG) {
      response = VOC_DINOYES
    }

    if (G.AllowVoice) {
      Sound_Effect_Voctype_Coordinate_Int(response, 0, -(Units.ID(this) + 1))
    }
  }

  override Response_Move(): void {
    let response = _move_response[Sim_Random_Pick(0, _move_response.length - 1)]!

    if (this.Class.Type === UNIT_TRIC || this.Class.Type === UNIT_TREX || this.Class.Type === UNIT_RAPT || this.Class.Type === UNIT_STEG) {
      response = VOC_DINOMOUT
    }

    if (G.AllowVoice) {
      Sound_Effect_Voctype_Coordinate_Int(response, 0, -(Units.ID(this) + 1))
    }
  }

  override Response_Attack(): void {
    let response = _attack_response[Sim_Random_Pick(0, _attack_response.length - 1)]!

    if (this.Class.Type === UNIT_TRIC || this.Class.Type === UNIT_TREX || this.Class.Type === UNIT_RAPT || this.Class.Type === UNIT_STEG) {
      response = VOC_DINOMOUT
    }

    if (G.AllowVoice) {
      Sound_Effect_Voctype_Coordinate_Int(response, 0, -(Units.ID(this) + 1))
    }
  }

  override What_Action_Object(object: ObjectClass | null): number {
    let action = super.What_Action_Object(object)

    /*
    **	If the unit doesn't have a weapon, but can crush the object, then consider
    **	the object as a movable location.
    */
    if (action === ACTION_ATTACK && !this.Can_Player_Fire()) {
      if (this.Class.IsCrusher && object!.Class_Of().IsCrushable) {
        action = ACTION_MOVE
      } else {
        action = ACTION_SELECT
      }
    }

    /*
    **	Don't allow special deploy action unless there is something to deploy.
    */
    if (action === ACTION_SELF) {
      if (this.Class.Type !== UNIT_MCV) {
        if (!this.Class.IsTransporter || this.Cargo.How_Many() === 0) {
          action = ACTION_NONE
        }
      } else {
        this.Mark(MARK_UP)
        if (!BuildingTypeClass.As_Reference(STRUCT_CONST).Legal_Placement(Coord_Cell(Adjacent_Coord(this.Center_Coord(), FACING_NW)))) {
          action = ACTION_NONE
        }
        this.Mark(MARK_DOWN)
      }
    }

    /*
    **	Special return to friendly refinery action.
    */
    if (this.IsOwnedByPlayer && object!.Is_Techno() && (object as TechnoClass).House.Is_Ally_Object(this)) {
      if (object!.What_Am_I() === RTTI_BUILDING && this.Transmit_Message_Radiomessagetype_Radio(RADIO_CAN_LOAD, object as TechnoClass) === RADIO_ROGER) {
        action = ACTION_ENTER
      }
    }

    /*
    **	Special return to friendly repair factory action.
    */
    if (this.IsOwnedByPlayer && action === ACTION_SELECT && object!.What_Am_I() === RTTI_BUILDING) {
      const building = object as BuildingClass
      if (building.Class.Type === STRUCT_REPAIR && !building.In_Radio_Contact() && !building.Cargo.Is_Something_Attached()) {
        action = ACTION_MOVE
      }
    }

    return action
  }

  override What_Action_Cell(cell: number): number {
    const action = super.What_Action_Cell(cell)
    if (action === ACTION_MOVE && Map.Cell(cell).Land_Type() === LAND_TIBERIUM && this.Class.IsToHarvest) {
      return ACTION_HARVEST
    }
    return action
  }

  override Can_Player_Move(): boolean {
    return super.Can_Player_Move() && this.Class.Type !== UNIT_GUNBOAT && this.Class.Type !== UNIT_HOVER
  }

  /** An entry is `name=house,type,strength,cell,facing,mission,trigger`. */
  static Read_INI(buffer: string): void {
    const len = buffer.length + 2

    for (const name of WWGetPrivateProfileEntries(UnitClass.INI_Name(), SHAPE_BUFFER_SIZE - len, buffer)) {
      // Without a value the C++ reads on in what strtok left of the entry before, and finds no type there.
      const strtok = Tokens(WWGetPrivateProfileString(UnitClass.INI_Name(), name, null, 127, buffer) ?? '')
      const inhouse = HouseTypeClass.From_Name(strtok(','))
      if (inhouse !== HOUSE_NONE) {
        const classid = UnitTypeClass.From_Name(strtok(','))

        if (classid !== UNIT_NONE) {
          const unit = UnitClass.New(classid, inhouse)
          if (unit !== null) {
            /*
            **	Read the raw data.
            */
            const strength = atoi(strtok(',\r\n')!)
            const coord = Cell_Coord((atoi(strtok(',\r\n')!) << 16) >> 16)
            const dir = atoi(strtok(',\r\n')!) & 0xFF
            const mission = MissionClass.Mission_From_Name(strtok(',\n\r'))
            unit.Trigger = TriggerClass.As_Pointer(strtok(',\r\n'))
            if (unit.Trigger !== null) {
              unit.Trigger.AttachCount++
            }

            if (unit.Unlimbo(coord, dir)) {
              unit.Strength = Fixed_To_Cardinal(unit.Class.MaxStrength, strength)
              if (G.GameToPlay === GAME_NORMAL || unit.House.IsHuman) {
                unit.Assign_Mission(mission)
                unit.Commence()
              } else {
                unit.Enter_Idle_Mode()
              }

              /*
              **	The gunboat is a special case: It must "drive" off the edge of the map.
              **	Just pick the map edge that it is facing and set that as the destination
              **	of the drive.
              */
              if (unit.Class.Type === UNIT_GUNBOAT) {
                unit.PrimaryFacing.Set_Desired(DIR_W)
                unit.PrimaryFacing.Set_Current(DIR_W)
                unit.Assign_Mission(MISSION_HUNT)
                unit.Commence()
                unit.Assign_Destination(As_Target_Cell(XY_Cell(Map.MapCellX - 1, Cell_Y(Coord_Cell(unit.Coord)))))
              }
            } else {
              /*
              **	If the unit could not be unlimboed, then this is a catastrophic error
              **	condition. Delete the unit.
              */
              unit.Delete()
            }
          }
        }
      }
    }
  }

  static INI_Name(): string {
    return 'UNITS'
  }

  Exit_Repair(): void {
    let found = false

    let cell = ((Coord_Cell(this.Coord) + ExitRepair[Dir_Facing(this.PrimaryFacing.Current())]!) << 16) >> 16
    if (this.Can_Enter_Cell(cell) === MOVE_OK) found = true

    if (!found) {
      for (let i = 0; i < 8; i++) {
        cell = ((Coord_Cell(this.Coord) + ExitRepair[i]!) << 16) >> 16
        if (this.Can_Enter_Cell(cell) === MOVE_OK) {
          found = true
          break
        }
      }
    }
    if (found) {
      this.Assign_Mission(MISSION_MOVE)
      this.Assign_Destination(As_Target_Cell(cell))
    }
  }

  override Mission_Guard(): number {
    if (this.Class.Type === UNIT_HOVER) {
      if (this.Cargo.Is_Something_Attached()) {
        this.Assign_Mission(MISSION_UNLOAD)
        this.Find_LZ()
      } else {
        this.Exit_Map()
      }
      return TICKS_PER_SECOND
    }

    if (this.Class.Type === UNIT_GUNBOAT) {
      this.Assign_Mission(MISSION_HUNT)
      return TICKS_PER_SECOND
    }

    if (this.Class.Type === UNIT_HARVESTER && !this.House.IsHuman) {
      this.Assign_Mission(MISSION_HARVEST)
      return TICKS_PER_SECOND
    }
    return super.Mission_Guard()
  }

  override Mission_Move(): number {
    this.IsHarvesting = false

    /*
    **	Always make sure that that transport door is closed if the vehcile is moving.
    */
    if (!this.Door.Is_Door_Closed()) {
      this.APC_Close_Door()
    }

    /*
    **	Gunboats must always have the hunt mission.
    */
    if (this.Class.Type === UNIT_GUNBOAT) {
      this.Assign_Mission(MISSION_HUNT)
      return TICKS_PER_SECOND
    }
    return super.Mission_Move()
  }

  /**
   * The cell where a passenger should wait or be set down, in `moveto` (0 for none), and how the transport has to turn for it. Without
   * a passenger the transport is about to unload.
   */
  override Desired_Load_Dir(passenger: ObjectClass | null, moveto: Ref<number>): number {
    /*
    **	Determine the ideal facing that provides the least resistance. This would be the direction
    **	of the potential passenger or the current transport facing if it is going to unload.
    */
    let faceto: number
    if (passenger !== null) {
      faceto = this.Direction_Abstract(passenger)
    } else {
      faceto = (this.PrimaryFacing.Current() + DIR_S) & 0xFF
    }

    /*
    **	Sweep through the adjacent cells in order to find the best candidate.
    */
    let bestdir = FACING_N
    let bestval = -1
    for (let face = FACING_N; face < FACING_COUNT; face++) {
      let value = 0
      const cellnum = Adjacent_Cell(Coord_Cell(this.Coord), face)

      /*
      **	Base the initial value of the potential cell according to whether the passenger is
      **	allowed to enter the cell. If it can't, then give such a negative value to the
      **	cell so that it is prevented from ever choosing that cell for load/unload.
      */
      if (passenger !== null) {
        value = passenger.Can_Enter_Cell(cellnum) === MOVE_OK || Coord_Cell(passenger.Coord) === cellnum ? 128 : -128
      } else {
        const cell = Map.Cell(cellnum)
        if (
          Ground[cell.Land_Type()]!.Cost[SPEED_FOOT] === 0 || cell.Flag & OCCUPY_BUILDING || cell.Flag & OCCUPY_VEHICLE ||
          cell.Flag & OCCUPY_MONOLITH || (cell.Flag & 0x01F) === 0x01F
        ) {
          value = -128
        } else {
          if (cell.Cell_Techno() !== null && !this.House.Is_Ally_Object(cell.Cell_Techno())) {
            value = -128
          } else {
            value = 128
          }
        }
      }

      /*
      **	Give more weight to the cells that require the least rotation of the transport or the
      **	least roundabout movement for the potential passenger.
      */
      value -= Math.abs(Dir_Diff(Facing_Dir(face), faceto))
      if (face === FACING_S) {
        value -= 100
      }
      if (face === FACING_SW || face === FACING_SE) value += 64

      /*
      **	If the value for the potiential cell is greater than the last recorded potential
      **	value, then record this cell as the best candidate.
      */
      if (bestval === -1 || value > bestval) {
        bestval = value
        bestdir = face
      }
    }

    /*
    **	If a suitable direction was found, then return with the direction value.
    */
    moveto.Value = 0
    if (bestval > 0) {
      moveto.Value = Adjacent_Cell(Coord_Cell(this.Coord), bestdir)
      return _desired_to_actual[bestdir]!
    }
    return DIR_S
  }

  override Mission_Attack(): number {
    if (this.Class.Type === UNIT_GUNBOAT) {
      this.Assign_Mission(MISSION_HUNT)
      return TICKS_PER_SECOND
    }
    return super.Mission_Attack()
  }

  /** Gives the unit the flag of a house to carry. It can carry only one. */
  Flag_Attach(house: number): boolean {
    if (house !== HOUSE_NONE && this.Flagged === HOUSE_NONE) {
      this.Flagged = house
      this.Mark(MARK_CHANGE)
      return true
    }
    return false
  }

  /** Takes the flag from the unit. The caller has to put it somewhere else, or it is lost. */
  Flag_Remove(): boolean {
    if (this.Flagged !== HOUSE_NONE) {
      this.Flagged = HOUSE_NONE
      this.Mark(MARK_CHANGE)
      return true
    }
    return false
  }

  /** Prepares the removal of the unit. A flag that it carries falls to the ground. */
  override Stun(): void {
    if (this.IsActive && this.Flagged !== HOUSE_NONE) {
      HouseClass.As_Pointer(this.Flagged)!.Flag_Attach_Cell_Bool(Coord_Cell(this.Coord))
    }
    super.Stun()
  }

  /** How full the unit is: the number of passengers, or of 7 parts of a harvester's load. */
  override Pip_Count(): number {
    if (this.Class.IsTransporter) {
      return this.Cargo.How_Many()
    }
    if (this.Class.IsToHarvest) {
      return Fixed_To_Cardinal((UnitTypeClass_FULL_LOAD_CREDITS / 100) | 0, this.Tiberium_Load())
    }
    return 0
  }

  APC_Close_Door(): void {
    this.Door.Close_Door(10, 2)
  }

  APC_Open_Door(): void {
    if (!this.IsDriving && !this.IsRotating) {
      if (this.PrimaryFacing.Current() === DIR_NW || this.PrimaryFacing.Current() === DIR_NE) {
        this.Door.Open_Door(10, 2)
      } else {
        this.Door.Open_Door(1, 2)
      }
    }
  }

  override Remap_Table(): Uint8Array | null {
    throw new Untranslated('UnitClass::Remap_Table') // drawing
  }

  /** The kind of infantry that gets out of the destroyed unit. */
  // Never: nobody asks who comes out of a vehicle, in the original neither
  override Crew_Type(): number {
    if (this.Class.Primary === WEAPON_NONE) {
      if (Random_Pick(0, 1) === 0) {
        return INFANTRY_C1
      } else {
        return INFANTRY_C7
      }
    }
    return super.Crew_Type()
  }
}

const Tails = new WeakMap<readonly number[], readonly number[]>()

/**
 * C++ `list + 1`: a list of cells without its first entry. It reads the list itself and is no copy: the next call of Coord_Spillage_List can
 * change its list while the map still walks along it, and the original then goes on with the new entries.
 */
function Behind_First(list: readonly number[]): readonly number[] {
  let tail = Tails.get(list)
  if (tail === undefined) {
    const entries: PropertyDescriptorMap = {}
    for (let index = 1; index < list.length; index++) entries[index - 1] = { get: () => list[index]!, enumerable: true }
    tail = Object.defineProperties<number[]>([], entries)
    Tails.set(list, tail)
  }
  return tail
}

/** C++ `strtok` over one text, with other delimiters in each call. Null when no token is left. */
function Tokens(text: string): (delimiters: string) => string | null {
  return (delimiters) => {
    const found = new RegExp(`^[${delimiters}]*([^${delimiters}]+)[${delimiters}]?`).exec(text)
    if (found === null) return null
    text = text.slice(found[0].length)
    return found[1]!
  }
}

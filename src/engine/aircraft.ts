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

// Translated to TypeScript and changed: AIRCRAFT.CPP and its header.

import {
  ACTION_ATTACK, ACTION_ENTER, ACTION_MOVE, ACTION_NOMOVE, ACTION_NONE, ACTION_SELF, AIRCRAFT_A10, AIRCRAFT_CARGO, AIRCRAFT_NONE, AIRCRAFT_TRANSPORT, ANIM_FBALL1,
  Adjacent_Cell, Aircraft, AircraftClass_FLIGHT_LEVEL as FLIGHT_LEVEL, AircraftTypeClass, AnimClass, As_Building, As_Cell, As_Coord, As_Movement_Coord, As_Target_Cell, As_Techno,
  Bound, Build_Target, Buildings, CLOAKED, Cardinal_To_Fixed, Cell_Coord, Coord_Add, Coord_Cell, Coord_Move, Coord_Snap, DIR_MAX, DIR_N, DIR_NE, Direction, FACING_COUNT,
  FACING_E, FACING_N, FACING_NE, FACING_NONE, FACING_NW, FACING_S, FACING_SE, FACING_SW, FACING_W, FIRE_CLOAKED, FIRE_OK, FIRE_REARM, FacingClass, Facing_Dir,
  Fixed_To_Cardinal, FlyClass, FootClass, G, GAME_INTERNET, GAME_NORMAL, HOUSE_GOOD, HOUSE_NONE, HouseTypeClass, ICON_LEPTON_W, Is_Target_Building, KIND_AIRCRAFT,
  LAYER_GROUND, LAYER_TOP, MAP_CELL_W, MARK_CHANGE, MISSION_ATTACK, MISSION_ENTER, MISSION_GUARD, MISSION_HUNT, MISSION_MOVE, MISSION_NONE, MISSION_RETREAT, MISSION_UNLOAD,
  MOVE_NO, MOVE_OK, Map, Queue_Mission, RADIO_ATTACH, RADIO_CAN_LOAD, RADIO_DOCKING, RADIO_HELLO, RADIO_IM_IN, RADIO_MOVE_HERE, RADIO_NEED_TO_MOVE, RADIO_NEGATIVE,
  RADIO_OVER_OUT, RADIO_PREPARED, RADIO_ROGER, RADIO_RUN_AWAY, RADIO_TETHER, RADIO_UNLOAD, RADIO_UNTETHER, RADIO_YEA_NOW_WHAT, REFRESH_EOL, RESULT_DESTROYED, RESULT_NONE,
  RTTI_AIRCRAFT, RTTI_BUILDING, RTTI_INFANTRY, Random_Pick, SHAPE_BUFFER_SIZE, STRUCTF_AIRSTRIP, STRUCT_AIRSTRIP, STRUCT_HELIPAD, STRUCT_REPAIR, Sim_Random_Pick,
  Sound_Effect_Voctype_Coordinate_Int, Speak, TARGET_NONE, TCountDownTimerClass, THREAT_NORMAL, TICKS_PER_SECOND, Target_Legal, Untranslated, VOC_ACKNOWL, VOC_AFFIRM,
  VOC_AWAIT, VOC_MOVEOUT, VOC_UNIT, VOC_VEHIC, VOC_YESSIR, VOX_REINFORCEMENTS, WAYPT_REINF, WEAPON_NONE, WWGetPrivateProfileEntries, WWGetPrivateProfileString, Waypoint,
  Weapons, XYP_Coord, atoi, type BuildingClass, type BulletClass, type InfantryClass, type ObjectClass, type ObjectTypeClass, type RadioClass, type Ref, type TechnoClass,
} from './all.ts'

/** The cells that a flying aircraft may cover. */
const _list: readonly number[] = [
  -(MAP_CELL_W - 1), -MAP_CELL_W, -(MAP_CELL_W + 1),
  -1, 0, 1,
  MAP_CELL_W - 1, MAP_CELL_W, MAP_CELL_W + 1,
  -(MAP_CELL_W * 2 - 1), -(MAP_CELL_W * 2), -(MAP_CELL_W * 2 + 1),
  -(MAP_CELL_W * 3 - 1), -(MAP_CELL_W * 3), -(MAP_CELL_W * 3 + 1),
  REFRESH_EOL,
]

/**
 * The directions in which a passenger looks for a free cell. If there is none, the C++ reads the byte behind the table. In the original that is the first
 * sound of _response_attack, and shifted to a direction of 8 bits it gives south.
 */
const _toface: readonly number[] = [FACING_S, FACING_SW, FACING_SE, FACING_NW, FACING_NE, FACING_N, FACING_W, FACING_E, VOC_AFFIRM]

const _response_attack: readonly number[] = [VOC_AFFIRM, VOC_ACKNOWL, VOC_YESSIR, VOC_YESSIR, VOC_YESSIR]
const _response_move: readonly number[] = [VOC_MOVEOUT, VOC_MOVEOUT, VOC_MOVEOUT, VOC_ACKNOWL, VOC_AFFIRM, VOC_AFFIRM]
const _response_select: readonly number[] = [VOC_VEHIC, VOC_UNIT, VOC_YESSIR, VOC_YESSIR, VOC_YESSIR, VOC_AWAIT]

/** C++ `to = from`. */
function Assign_Facing(to: FacingClass, from: FacingClass): void {
  to.Set_Current(from.Current())
  to.Set_Desired(from.Desired())
}

/** Whether this passenger flies out for the trigger of the evacuated civilians. */
const Is_Civilian = (obj: ObjectClass): boolean =>
  obj.What_Am_I() === RTTI_INFANTRY && (obj as InfantryClass).Class.IsCivilian && !(obj as InfantryClass).IsTechnician

/**
 * A helicopter or an airplane.
 *
 * The game still asks a deleted object now and then. In the original a deleted aircraft has only the functions of FootClass left, so some functions
 * here look at IsActive first.
 */
export class AircraftClass extends FootClass {
  Fly = new FlyClass()
  Class: AircraftTypeClass = null!

  /** The facing of the body. It is the same as PrimaryFacing for fixed wing aircraft and can be another for helicopters. */
  SecondaryFacing = new FacingClass()

  /** Landing and taking off are transitions: with neither flag set the aircraft keeps its altitude. */
  IsLanding: boolean = false
  IsTakingOff: boolean = false
  IsHoming: boolean = false
  IsHovering: boolean = false

  /** Counts how often a flying helicopter was drawn, which lets it bob. Only Draw_It uses it. 8 bits, no sign. */
  Jitter: number = 0

  /** In pixels: how far south the shadow is. Zero is landed, FLIGHT_LEVEL is flying. */
  Altitude: number = 0

  /** When the aircraft next reveals the terrain around itself. */
  SightTimer = new TCountDownTimerClass()

  /** How many attack runs are left. 8 bits, with a sign. */
  AttacksRemaining: number = 0

  /** C++ new: null when the heap is full. The C++ then does not evaluate the arguments: where one draws a random number, the caller asks Aircraft.Avail() first. */
  static New(classid: number, house: number): AircraftClass | null {
    const object = Aircraft.Allocate()
    if (object === null) return null
    object.IsActive = true
    object.Construct_Aircraft(classid, house)
    return object
  }

  Construct_Aircraft(classid: number, house: number): void {
    this.Construct_Foot(house)
    this.Class = AircraftTypeClass.As_Reference(classid)
    this.SightTimer.Set(0)

    /*
    **	For two shooters, clear out the second shot flag -- it will be set the first time
    **	the object fires. For non two shooters, set the flag since it will never be cleared
    **	and the second shot flag tells the system that normal rearm times apply -- this is
    **	what is desired for non two shooters.
    */
    this.IsSecondShot = !this.Class.IsTwoShooter
    this.Ammo = this.Class.MaxAmmo
    this.AttacksRemaining = 3
    this.Altitude = FLIGHT_LEVEL
    this.IsLanding = false
    this.IsTakingOff = false
    this.IsHovering = false
    this.IsHoming = false
    this.Strength = this.Class.MaxStrength
    this.NavCom = TARGET_NONE
    Assign_Facing(this.SecondaryFacing, this.PrimaryFacing)
    this.Jitter = 0

    /*
    ** Keep count of the number of units created. Dont track cargo planes as they are created
    ** automatically, not bought.
    */
    if (classid !== AIRCRAFT_CARGO && G.GameToPlay === GAME_INTERNET) {
      // Never: only games over the internet count this
      this.House.AircraftTotals!.Increment_Unit_Total(classid)
    }
  }

  Destruct_Aircraft(): void {
    if (G.GameActive && this.Class !== null) {
      /*
      **	If there are any cargo members, delete them.
      */
      while (this.Cargo.Is_Something_Attached()) {
        this.Cargo.Detach_Object()!.Delete()
      }

      this.Limbo()
    }

    if (G.GameActive && this.Class !== null && this.Team !== null) this.Team.Remove(this)
    this.Destruct_Foot()
  }

  /** C++ delete. A second time only the destructor of FootClass runs, and the house counts one unit less again. */
  override Delete(): void {
    if (!this.IsActive) return this.Destruct_Foot()
    this.Destruct_Aircraft()
    this.IsActive = false
    Aircraft.Free(this)
  }

  override What_Am_I(): number {
    return this.IsActive ? RTTI_AIRCRAFT : super.What_Am_I()
  }

  /** The C++ also makes one object and deletes it, to learn the address of its virtual functions. */
  static override Init(): void {
    Aircraft.Free_All()
  }

  /** Fixed wing aircraft look for a target, fly to it and drop bombs. Helicopters attack, or rest when they are out of ammo. */
  override Mission_Hunt(): number {
    if (this.Class.IsFixedWing) {
      const LOOK_FOR_TARGET = 0
      const FLY_TO_TARGET = 1
      const DROP_BOMBS = 2
      switch (this.Status) {
        /*
        **	Acquiring target stage.
        */
        case LOOK_FOR_TARGET:
          if (Target_Legal(this.TarCom)) {
            this.Status = FLY_TO_TARGET
            return 1
          } else {
            this.Assign_Target(this.Greatest_Threat(THREAT_NORMAL))

            /*
            **	If there is no target, then this aircraft should just do its normal thing.
            */
            if (!Target_Legal(this.TarCom)) {
              this.Enter_Idle_Mode()
            }
          }
          break

        /*
        **	Homing in on target stage.
        */
        case FLY_TO_TARGET:
          if (Target_Legal(this.TarCom)) {
            this.IsHoming = true
            if (!this.PrimaryFacing.Is_Rotating()) {
              this.PrimaryFacing.Set_Desired(this.Direction_Target(this.TarCom))
            }
            if (this.Distance_Target(this.TarCom) < 0x0380) {
              this.IsHoming = false
              this.Status = DROP_BOMBS
              return 1
            }
          } else {
            this.Status = LOOK_FOR_TARGET
          }
          break

        /*
        **	Dropping a stream of bombs phase.
        */
        case DROP_BOMBS:
          if (this.Ammo === 0) {
            this.AttacksRemaining = ((this.AttacksRemaining - 1) << 24) >> 24
            if (this.AttacksRemaining === 0) {
              this.Assign_Mission(MISSION_RETREAT)
              this.Commence()
            } else {
              this.Ammo = this.Class.MaxAmmo
              this.Status = LOOK_FOR_TARGET
            }
          }
          if (!Target_Legal(this.TarCom)) {
            this.Status = LOOK_FOR_TARGET
          } else {
            this.Fire_At(this.TarCom, 0)
            Map.Cell(As_Cell(this.TarCom)).Incoming(this.Coord, true)
            return 5
          }
          break
      }
    } else {
      if (this.Ammo === 0) {
        this.Enter_Idle_Mode()
      } else {
        this.Assign_Mission(MISSION_ATTACK)
        return 1
      }
    }
    return TICKS_PER_SECOND
  }

  override AI(): void {
    /*
    **	A Mission change can always occur if the aircraft is landed or flying.
    */
    if (!this.IsLanding && !this.IsTakingOff) {
      this.Commence()
    }

    super.AI()

    /*
    **	A Mission change can always occur if the aircraft is landed or flying.
    */
    if (!this.IsLanding && !this.IsTakingOff) {
      this.Commence()
    }

    /*
    **	Handle any body rotation at this time. Body rotation can occur even if the
    **	flying object is not actually moving.
    */
    if (this.PrimaryFacing.Is_Rotating()) {
      if (this.PrimaryFacing.Rotation_Adjust(this.Class.ROT)) {
        this.Mark()
      }
    }
    if (this.Class.IsFixedWing) {
      Assign_Facing(this.SecondaryFacing, this.PrimaryFacing)
    }
    if (this.SecondaryFacing.Is_Rotating()) {
      if (this.SecondaryFacing.Rotation_Adjust(this.Class.ROT)) {
        this.Mark()
      }
    }
    const coord = { Value: this.Coord }
    const impact = this.Fly.Physics(coord, this.PrimaryFacing.Current())
    this.Coord = coord.Value
    if (impact !== RESULT_NONE) {
      this.Mark()
    }

    /*
    **	Perform sighting every so often as controlled by the sight timer.
    */
    // Never: no aircraft sees: SightRange is 0 for all
    if (this.IsOwnedByPlayer && this.Class.SightRange !== 0 && this.SightTimer.Expired()) {
      Map.Sight_From(Coord_Cell(this.Coord), this.Class.SightRange, false)
      this.SightTimer.Set(TICKS_PER_SECOND)
    }

    /*
    **	Handle landing and taking off logic. Helicopters are prime users of this technique. The
    **	aircraft will either gain or lose altitude as appropriate. As the aircraft transitions
    **	between flying level and ground level, it will be moved into the appropriate render
    **	layer.
    */
    if (this.Door.Is_Door_Closed() && (this.IsLanding || this.IsTakingOff)) {
      this.Mark()
      const layer = this.In_Which_Layer()

      if (this.IsLanding) {
        if (this.Altitude !== 0) this.Altitude--
        if (this.Altitude === 0) {
          this.IsLanding = false
          this.Set_Speed(0)
          if (Target_Legal(this.NavCom) && As_Techno(this.NavCom) === this.Contact_With_Whom()) {
            if (this.In_Radio_Contact() && this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_IM_IN) !== RADIO_ROGER) {
              this.Scatter(0, true)
            }
          }
        }
      }
      if (this.IsTakingOff) {
        this.Altitude++
        if (this.Altitude >= FLIGHT_LEVEL) {
          this.Altitude = FLIGHT_LEVEL
          this.IsTakingOff = false
        }
      }

      /*
      **	Make adjustments for altitude by moving from one layer to another as
      **	necessary.
      */
      if (layer !== this.In_Which_Layer()) {
        /*
        **	When the aircraft is about to enter the ground layer, perform on last
        **	check to see if it is legal to enter that location. If not, then
        **	start the take off process. Let the normal logic handle this
        **	change of plans.
        */
        let ok = true
        if (this.In_Which_Layer() === LAYER_GROUND) {
          if (!this.Is_LZ_Clear(As_Target_Cell(Coord_Cell(this.Coord)))) {
            this.IsTakingOff = true
            this.Altitude++
            ok = false
          }
        }

        if (ok) {
          Map.Remove(this, layer)
          Map.Submit(this, this.In_Which_Layer())

          /*
          **	When the aircraft is close to the ground, it should exist as a ground object.
          **	This aspect is controlled by the Place_Down and Pick_Up functions.
          */
          if (this.In_Which_Layer() === LAYER_GROUND) {
            this.Assign_Destination(TARGET_NONE) // Clear the navcom.
            this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_TETHER)
            Map.Place_Down(Coord_Cell(this.Coord), this)
            if (this.IsOwnedByPlayer) {
              Map.Sight_From(Coord_Cell(this.Coord), 1, false)
            }
          } else {
            this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_UNTETHER)
            Map.Pick_Up(Coord_Cell(this.Coord), this)

            /*
            **	If the navigation computer is not attached to the object this
            **	aircraft is in radio contact with, then assume that radio
            **	contact is now superfluous. Break radio contact.
            */
            if (this.In_Radio_Contact() && Target_Legal(this.NavCom) && this.NavCom !== this.Contact_With_Whom()!.As_Target()) {
              this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_OVER_OUT)
            }
          }
        }
      }
    }

    /*
    **	Always flag the map draw process to occur if there is an aircraft in the view.
    **	This ensures that it will be rendered even if there is nothing else that flagged
    **	the map to be redrawn.
    */
    if (Map.In_View(Coord_Cell(this.Coord))) {
      Map.Flag_To_Redraw(false)
      Map.IsToRedraw_Display = true
    }

    /*
    **	When aircraft leave the edge of the map, they might get destroyed. This occurs if the
    **	aircraft is a non-player produced unit and it has completed its mission. A transport
    **	helicopter that has already delivered reinforcements is a good example of this.
    */
    if (!Map.In_Radar(Coord_Cell(this.Coord))) {
      if (this.Mission === MISSION_RETREAT) {
        /*
        **	Check to see if there are any civilians aboard. If so, then flag the house
        **	that the civilian evacuation trigger event has been fulfilled.
        */
        while (this.Cargo.Is_Something_Attached()) {
          const obj = this.Cargo.Detach_Object()!
          if (Is_Civilian(obj)) {
            this.House.IsCivEvacuated = true
          }

          /*
          **	Transport planes that leave can only be because they carry purchased
          **	equipment and must be have their cost refunded.
          */
          if (this.Class.Type === AIRCRAFT_CARGO) {
            this.House.Refund_Money(obj.Class_Of().Cost_Of())
          }
          obj.Delete()
        }
        this.Stun()
        this.Delete()
        return
      }
    } else {
      this.IsLocked = true
    }
  }

  override Mark(mark: number = MARK_CHANGE): boolean {
    if (!this.IsActive) return super.Mark(mark)

    if (super.Mark(mark)) {
      Map.Refresh_Cells(Coord_Cell(this.Coord), this.Occupy_List_Bool())
      Map.Refresh_Cells(Coord_Cell(this.Coord), this.Overlap_List())
      return true
    }
    return false
  }

  override Overlap_List(): readonly number[] | null {
    if (this.Altitude !== 0) {
      return _list
    }
    return this.Class.Overlap_List()
  }

  /** Cargo planes fly to an airstrip, drop their load there and leave. Helicopters look for a landing zone and unload one passenger after the other. */
  override Mission_Unload(): number {
    if (this.Class.IsFixedWing) {
      const PICK_AIRSTRIP = 0
      const FLY_TO_AIRSTRIP = 1
      const BUG_OUT = 2

      switch (this.Status) {
        /*
        **	Find a suitable airfield to land at.
        */
        case PICK_AIRSTRIP:
          if (!Target_Legal(this.NavCom) || !this.In_Radio_Contact()) {
            const building = this.Find_Docking_Bay(STRUCT_AIRSTRIP, false)
            if (building !== null) {
              if (this.Transmit_Message_Radiomessagetype_Radio(RADIO_HELLO, building) === RADIO_ROGER) {
                this.Set_Speed(0xFF)
                this.Assign_Destination(building.As_Target())
                if (this.Team !== null) {
                  this.Team.Target = this.NavCom
                }
                this.Status = FLY_TO_AIRSTRIP
              }
            }

            /*
            **	If a suitable airfield could not be found, then just randomly change
            **	direction and then try again later.
            */
            if (this.Status === PICK_AIRSTRIP) {
              /*
              **	If there are no more airstrips, regardless of busy state, then
              **	abort this transport plane completely.
              */
              if (!(this.House.ActiveBScan & STRUCTF_AIRSTRIP)) {
                this.Assign_Mission(MISSION_RETREAT)
              }

              /*
              **	Pick a new direction and fly off.
              */
              this.PrimaryFacing.Set_Desired(Random_Pick(DIR_N, DIR_MAX))
              this.SecondaryFacing.Set_Desired(this.PrimaryFacing.Desired())
              return TICKS_PER_SECOND * 3
            }
          } else {
            this.Status = FLY_TO_AIRSTRIP
          }
          break

        /*
        **	Home in on target. When close enough, drop the cargo.
        */
        case FLY_TO_AIRSTRIP:
          if (!Target_Legal(this.NavCom) || !this.In_Radio_Contact()) {
            this.Status = PICK_AIRSTRIP
          } else {
            /*
            **	If, for some reason, there is no cargo, then don't stick around.
            */
            if (!this.Cargo.Is_Something_Attached()) {
              this.Status = BUG_OUT
              return 1
            }

            if (!this.PrimaryFacing.Is_Rotating()) {
              this.PrimaryFacing.Set_Desired(this.Direction_Coordinate(As_Movement_Coord(this.NavCom)))
            }
            this.SecondaryFacing.Set_Desired(this.PrimaryFacing.Desired())

            const navdist = this.Distance_Coordinate(As_Movement_Coord(this.NavCom))
            this.Altitude = FLIGHT_LEVEL
            if (navdist < 0x0600) {
              this.Altitude = Fixed_To_Cardinal(FLIGHT_LEVEL, Cardinal_To_Fixed(0x0600, navdist))
            }

            if (navdist < 0x0080) {
              const unit = this.Cargo.Detach_Object()

              if (unit !== null) {
                const cell = this.Contact_With_Whom()!.Find_Exit_Cell(unit)
                if (cell !== 0) {
                  G.ScenarioInit++
                  if (!unit.Unlimbo(Cell_Coord(cell))) {
                    this.Cargo.Attach(unit)
                  } else {
                    /*
                    **	Cargo planes announce reinforcements when they unload
                    **	their cargo.
                    */
                    if (this.Class.Type === AIRCRAFT_CARGO && this.House === G.PlayerPtr) {
                      Speak(VOX_REINFORCEMENTS)
                    }
                    unit.IsALoaner = false
                    unit.IsLocked = true
                    unit.Scatter(0, true)
                  }
                  G.ScenarioInit--

                  this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_OVER_OUT)
                  this.Assign_Target(TARGET_NONE)
                } else {
                  this.Cargo.Attach(unit)
                }

                this.Status = BUG_OUT
              } else {
                this.Status = BUG_OUT
              }
            }
            return 1
          }
          break

        /*
        **	All cargo unloaded, head off the map.
        */
        case BUG_OUT:
          this.Assign_Mission(MISSION_RETREAT)
          return 1
      }
    } else {
      const SEARCH_FOR_LZ = 0
      const FLY_TO_LZ = 1
      const LAND_ON_LZ = 2
      const UNLOAD_PASSENGERS = 3
      const TAKE_OFF = 4

      switch (this.Status) {
        /*
        **	Search for an appropriate destination spot if one isn't already assigned.
        */
        case SEARCH_FOR_LZ:
          if (this.Altitude === 0 && (Target_Legal(this.NavCom) || this.Coord === As_Coord(this.NavCom))) {
            this.Status = UNLOAD_PASSENGERS
          } else {
            if (!this.Is_LZ_Clear(this.NavCom)) {
              this.Assign_Destination(this.New_LZ(As_Target_Cell(Waypoint[WAYPT_REINF]!)))
            } else {
              if (this.Altitude === FLIGHT_LEVEL) {
                this.Status = FLY_TO_LZ
              } else {
                this.Status = TAKE_OFF
              }
            }
          }
          break

        /*
        **	Fly to destination.
        */
        case FLY_TO_LZ:
          if (this.Is_LZ_Clear(this.NavCom)) {
            const distance = this.Process_Fly_To(true)

            if (distance < 0x0100) {
              this.SecondaryFacing.Set_Desired(this.Pose_Dir())

              if (distance < 0x0010) {
                this.Status = LAND_ON_LZ
              }
              return 1
            } else {
              this.SecondaryFacing.Set_Desired(this.PrimaryFacing.Desired())
              return 5
            }
          } else {
            this.Status = SEARCH_FOR_LZ
          }
          break

        /*
        **	Landing phase. Just delay until landing is complete. At that time,
        **	transition to the unloading phase.
        */
        case LAND_ON_LZ:
          if (this.IsTakingOff) {
            this.Status = TAKE_OFF
          } else {
            if (this.Process_Landing()) {
              this.Status = UNLOAD_PASSENGERS
            }
          }
          return 1

        /*
        **	Hold while unloading passengers. When passengers are unloaded the order for this
        **	transport gets changed to MISSION_RETREAT.
        */
        case UNLOAD_PASSENGERS:
          if (!this.IsTethered) {
            if (this.Cargo.Is_Something_Attached()) {
              const unit = this.Cargo.Detach_Object()!

              /*
              **	First thing is to lift the transport off of the map so that the unlimbo
              **	process for the passengers is more likely to succeed.
              */
              Map.Pick_Up(Coord_Cell(this.Coord), this)

              if (!this.Exit_Object(unit)) {
                unit.Delete()
              }

              /*
              **	Restore the transport back down on the map.
              */
              Map.Place_Down(Coord_Cell(this.Coord), this)

              if (!this.Cargo.Is_Something_Attached()) {
                this.Enter_Idle_Mode()
              }
            } else {
              this.Enter_Idle_Mode()
            }
          }
          break

        /*
        **	Aircraft is now taking off. Once the aircraft reaches flying altitude then it
        **	will either take off or look for another landing spot to try again.
        */
        case TAKE_OFF:
          if (this.Process_Take_Off()) {
            if (this.Cargo.Is_Something_Attached()) {
              this.Status = SEARCH_FOR_LZ

              /*
              **	Break off radio contact with the helipad it is taking off from.
              */
              if (this.In_Radio_Contact() && Map.Cell(Coord_Cell(this.Coord)).Cell_Building() === this.Contact_With_Whom()) {
                this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_OVER_OUT)
              }
            } else {
              this.Enter_Idle_Mode()
            }
          }
          return 1
      }
    }
    return 10
  }

  /** Whether nothing stands on the landing zone but this aircraft itself or the object it is in radio contact with. */
  Is_LZ_Clear(target: number): boolean {
    if (!Target_Legal(target)) return false
    const cell = As_Cell(target)
    if (!Map.In_Radar(cell)) return false

    const object = Map.Cell(cell).Cell_Object()
    if (object !== null) {
      if (object === this) return true

      if (this.In_Radio_Contact() && this.Contact_With_Whom() === object) {
        return true
      }
      return false
    }

    if (!Map.Cell(cell).Is_Generally_Clear()) return false

    return true
  }

  override In_Which_Layer(): number {
    if (!this.IsActive) return super.In_Which_Layer()

    if (this.Class.IsFixedWing) return LAYER_TOP

    if (this.Altitude < FLIGHT_LEVEL - ((FLIGHT_LEVEL / 3) | 0)) {
      return LAYER_GROUND
    }
    return LAYER_TOP
  }

  override Sort_Y(): number {
    if (!this.IsActive) return super.Sort_Y()

    return Coord_Add(this.Coord, 0x00800000)
  }

  override Mission_Retreat(): number {
    if (this.Class.IsFixedWing) {
      if (this.Class.IsFixedWing && this.Altitude < FLIGHT_LEVEL) {
        this.Altitude++
        return 3
      }
      return TICKS_PER_SECOND * 10
    }

    const TAKE_OFF = 0
    const FACE_MAP_EDGE = 1
    const KEEP_FLYING = 2
    switch (this.Status) {
      /*
      **	Take off if landed.
      */
      case TAKE_OFF:
        if (this.Process_Take_Off()) {
          this.Status = FACE_MAP_EDGE
        }
        return 1

      /*
      **	Set facing and speed toward the friendly map edge.
      */
      case FACE_MAP_EDGE:
        this.Set_Speed(0xFF)

        /*
        **	Take advantage of the fact that the source map edge enumerations happen to
        **	occur in a clockwise order and are the first four enumerations of the map
        **	edge default for the house. If this value is masked and then shifted, a
        **	normalized direction value results. Use this value to head the aircraft
        **	toward the "friendly" map edge.
        */
        this.PrimaryFacing.Set_Desired((this.House.Edge & 0x03) << 6)
        this.SecondaryFacing.Set_Desired(this.PrimaryFacing.Desired())
        this.Status = KEEP_FLYING
        break

      /*
      **	Just do nothing since we are headed toward the map edge. When the edge is
      **	reached, the aircraft should be automatically eliminated.
      */
      case KEEP_FLYING:
        break

      default:
        break
    }
    return TICKS_PER_SECOND
  }

  /** Starts to unload a passenger. Radio contact with it lasts until it is clear of the aircraft. */
  override Exit_Object(unit: TechnoClass | null): number {
    /*
    **	Find a free cell to drop the unit off at.
    */
    let cell = 0
    let face: number
    for (face = FACING_N; face < FACING_COUNT; face++) {
      cell = Adjacent_Cell(Coord_Cell(this.Coord), _toface[face]!)
      if (unit!.Can_Enter_Cell(cell) === MOVE_OK) break
    }

    // Should perform a check here to see if no cell could be found.

    /*
    **	If the passenger can be placed on the map, then start it moving toward the
    **	destination cell and establish radio contact with the transport. This is used
    **	to make sure that the transport waits until the passenger is clear before
    **	unloading the next passenger or taking off.
    */
    if (unit!.Unlimbo(this.Coord, Facing_Dir(_toface[face]!))) {
      unit!.Assign_Mission(MISSION_MOVE)
      unit!.Assign_Destination(As_Target_Cell(cell))
      if (this.Transmit_Message_Radiomessagetype_Radio(RADIO_HELLO, unit) === RADIO_ROGER) {
        this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_UNLOAD)
      }
      return 1
    }
    return 0
  }

  override Fire_At(target: number, which: number = 0): BulletClass | null {
    const bullet = super.Fire_At(target, which)

    if (bullet !== null) {
      /*
      **	Play the sound effect associated with this weapon.
      */
      const weapon = which === 0 ? Weapons[this.Class.Primary]! : Weapons[this.Class.Secondary]! // Never: no aircraft has a second weapon
      Sound_Effect_Voctype_Coordinate_Int(weapon.Sound, this.Coord)

      /*
      **	Falling bullets move at a speed proportionate to the delivery craft.
      */
      if (bullet.Class.IsDropping) {
        bullet.Fly.Fly_Speed(40, bullet.Class.MaxSpeed)
      }
    }
    return bullet
  }

  override Take_Damage(damage: Ref<number>, distance: number, warhead: number, source: TechnoClass | null = null): number {
    let res = RESULT_NONE

    /*
    **	Flying aircraft take half damage.
    */
    if (this.Altitude !== 0) {
      damage.Value = (damage.Value / 2) | 0
    }

    res = super.Take_Damage(damage, distance, warhead, source)

    switch (res) {
      case RESULT_DESTROYED:
        this.Kill_Cargo(source)
        this.Death_Announcement()
        AnimClass.New(ANIM_FBALL1, this.Target_Coord())
        this.Delete()
        break

      default:
        break
    }

    return res
  }

  override Mission_Move(): number {
    if (this.Class.IsFixedWing) {
      /*
      **	Force aircraft in movement mission into a retreat
      **	mission so that it leaves the map.
      */
      if (this.Class.Type === AIRCRAFT_A10) {
        this.Assign_Mission(MISSION_RETREAT)
        this.Commence()
        return 1
      }

      const FLY_TO_AIRSTRIP = 0
      const BUG_OUT = 1
      switch (this.Status) {
        /*
        **	Home in on target. When close enough, drop the cargo.
        */
        case FLY_TO_AIRSTRIP:
          if (!Target_Legal(this.NavCom) || !this.In_Radio_Contact()) {
            return TICKS_PER_SECOND
          } else {
            /*
            **	If, for some reason, there is no cargo, then don't stick around.
            */
            if (!this.Cargo.Is_Something_Attached()) {
              this.Status = BUG_OUT
              return 1
            }

            if (!this.PrimaryFacing.Is_Rotating()) {
              this.PrimaryFacing.Set_Desired(this.Direction_Target(this.NavCom))
            }
            this.SecondaryFacing.Set_Desired(this.PrimaryFacing.Desired())
            if (this.Distance_Target(this.NavCom) < 0x0080) {
              const unit = this.Cargo.Detach_Object()

              if (unit !== null) {
                G.ScenarioInit++
                if (!unit.Unlimbo(Coord_Snap(this.Contact_With_Whom()!.Coord))) {
                  this.Cargo.Attach(unit)
                }
                G.ScenarioInit--

                this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_OVER_OUT)
                this.Assign_Target(TARGET_NONE)
              }
              this.Status = BUG_OUT
            }
          }
          return 1

        case BUG_OUT:
          return TICKS_PER_SECOND
      }
      return 5
    }

    const VALIDATE_LZ = 0
    const TAKE_OFF = 1
    const FLY_TO_LZ = 2
    const LAND = 3
    switch (this.Status) {
      /*
      **	Double check and change LZ if necessary.
      */
      case VALIDATE_LZ:
        if (!Target_Legal(this.NavCom)) {
          this.Enter_Idle_Mode()
        } else {
          if (!this.Is_LZ_Clear(this.NavCom) || !this.Cell_Seems_Ok(As_Cell(this.NavCom))) {
            this.Assign_Destination(this.New_LZ(this.NavCom))
          } else {
            this.Status = TAKE_OFF
          }
        }
        break

      /*
      **	Take off if necessary.
      */
      case TAKE_OFF:
        if (!Target_Legal(this.NavCom)) {
          this.Status = VALIDATE_LZ
        } else {
          if (this.Process_Take_Off()) {
            /*
            **	After takeoff is complete, break radio contact with any helipad that this
            **	helicopter is taking off from.
            */
            if (this.In_Radio_Contact() && Map.Cell(Coord_Cell(this.Coord)).Cell_Building() === this.Contact_With_Whom()) {
              this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_OVER_OUT)
            }

            this.Status = FLY_TO_LZ
          }
          return 1
        }
        break

      /*
      **	Fly toward target.
      */
      case FLY_TO_LZ:
        if (this.Is_LZ_Clear(this.NavCom)) {
          const distance = this.Process_Fly_To(true)

          if (distance < 0x0080) {
            if (Target_Legal(this.TarCom)) {
              this.SecondaryFacing.Set_Desired(this.Direction_Target(this.TarCom))
            } else {
              this.SecondaryFacing.Set_Desired(this.Pose_Dir())
            }

            if (distance < 0x0010) {
              this.Status = LAND
            }
            return 1
          }

          this.SecondaryFacing.Set_Desired(Direction(this.Fire_Coord(0), As_Coord(this.NavCom)))
        } else {
          this.Assign_Destination(this.New_LZ(this.NavCom))
          if (!Target_Legal(this.NavCom)) {
            this.Status = LAND
          }
        }
        return 1

      /*
      **	Land on target.
      */
      case LAND:
        if (this.IsTakingOff) {
          this.Assign_Destination(this.New_LZ(this.NavCom))
          this.Status = TAKE_OFF
        }
        if (this.Process_Landing()) {
          if (this.MissionQueue === MISSION_NONE) {
            this.Enter_Idle_Mode()
          }
        }
        return 1
    }

    return TICKS_PER_SECOND
  }

  /** What the aircraft does when it has no orders: rest on the ground, or fly to a place to land. */
  override Enter_Idle_Mode(_initial: boolean = false): void {
    let mission = MISSION_GUARD
    if (this.In_Which_Layer() === LAYER_GROUND) {
      if (this.IsALoaner) {
        if (this.Cargo.Is_Something_Attached()) {
          mission = MISSION_UNLOAD
        } else {
          if (this.Team !== null) {
            this.Team.Remove(this)
          }
          mission = MISSION_RETREAT
        }
      } else {
        this.Assign_Destination(TARGET_NONE)
        this.Assign_Target(TARGET_NONE)
        mission = MISSION_GUARD
      }
    } else {
      if (this.Cargo.Is_Something_Attached()) {
        if (this.IsALoaner) {
          if (this.Team !== null) {
            mission = MISSION_GUARD
          } else {
            mission = MISSION_UNLOAD
            this.Assign_Destination(this.Good_LZ())
          }
        } else {
          this.Assign_Destination(this.Good_LZ())
          mission = MISSION_MOVE
        }
      } else {
        /*
        **	If this transport is a loaner and part of a team, then remove it from
        **	the team it is attached to.
        */
        if (this.IsALoaner) {
          if (this.Team !== null) {
            this.Team.Remove(this)
          }
        }

        if (this.Class.Primary !== WEAPON_NONE) {
          /*
          **	Weapon equipped helicopters that run out of ammo and were
          **	brought in as reinforcements will leave the map.
          */
          if (this.Ammo === 0 && !this.House.IsHuman && this.IsALoaner) {
            mission = MISSION_RETREAT
          } else {
            /*
            **	Normal aircraft try to find a good landing spot to rest.
            */
            const building = this.Find_Docking_Bay(STRUCT_HELIPAD, false)
            this.Assign_Destination(TARGET_NONE)
            if (building !== null && this.Transmit_Message_Radiomessagetype_Radio(RADIO_HELLO, building) === RADIO_ROGER) {
              mission = MISSION_ENTER
            } else {
              this.Assign_Destination(this.Good_LZ())
              mission = MISSION_MOVE
            }
          }
        } else {
          if (this.Team !== null) return

          this.Assign_Destination(this.Good_LZ())
          mission = MISSION_MOVE
        }
      }
    }
    this.Assign_Mission(mission)
    this.Commence()
  }

  /** Flies toward the NavCom and returns the distance to it, 0 when it is reached. */
  Process_Fly_To(slowdown: boolean): number {
    let coord: number
    if (Is_Target_Building(this.NavCom)) {
      coord = As_Building(this.NavCom)!.Docking_Coord()
    } else {
      coord = As_Coord(this.NavCom)
    }
    let distance = this.Distance_Coordinate(coord)

    this.PrimaryFacing.Set_Desired(this.Direction_Coordinate(coord))

    if (slowdown) {
      let speed = Math.min(distance, 0x0300)
      speed = Bound((speed / 3) | 0, 0x0020, 0x00FF)
      if (this.Speed !== speed) {
        this.Set_Speed(speed)
      }
    }

    if (distance < 0x0010) {
      if (slowdown) {
        this.Set_Speed(0)
      }
      distance = 0
    }
    return distance
  }

  override Active_Click_With_Actiontype_Object(action: number, object: ObjectClass | null): void {
    switch (action) {
      case ACTION_ENTER:
        this.Player_Assign_Mission(MISSION_ENTER, TARGET_NONE, object!.As_Target())
        break

      case ACTION_SELF:
        this.Player_Assign_Mission(MISSION_UNLOAD, TARGET_NONE, TARGET_NONE)
        break

      default:
        break
    }
    super.Active_Click_With_Actiontype_Object(action, object)
  }

  override Active_Click_With_Actiontype_Cell(action: number, cell: number): void {
    super.Active_Click_With_Actiontype_Cell(action, cell)
  }

  override Player_Assign_Mission(mission: number, target: number = TARGET_NONE, destination: number = TARGET_NONE): void {
    if (G.AllowVoice) {
      if (mission === MISSION_ATTACK) {
        this.Response_Attack()
      } else {
        this.Response_Move()
      }
    }
    Queue_Mission(this.As_Target(), mission, target, destination)
  }

  override What_Action_Object(target: ObjectClass | null): number {
    let action = super.What_Action_Object(target)

    if (action === ACTION_SELF && this.Cargo.How_Many() === 0) {
      action = ACTION_NONE
    }

    if (action === ACTION_ATTACK && this.Class.Primary === WEAPON_NONE) {
      action = ACTION_NONE
    }

    if (
      this.IsOwnedByPlayer && this.House.Is_Ally_Object(target) && target!.What_Am_I() === RTTI_BUILDING &&
      this.Transmit_Message_Radiomessagetype_Radio(RADIO_CAN_LOAD, target as TechnoClass) === RADIO_ROGER
    ) {
      action = ACTION_ENTER
    }
    return action
  }

  override What_Action_Cell(cell: number): number {
    let action = super.What_Action_Cell(cell)

    if (action === ACTION_MOVE && G.GameToPlay === GAME_NORMAL && !Map.Cell(cell).IsVisible) {
      action = ACTION_NOMOVE
    }

    if (action === ACTION_ATTACK && this.Class.Primary === WEAPON_NONE) {
      action = ACTION_NONE
    }
    return action
  }

  /** The direction in which the aircraft stands when it has landed. */
  Pose_Dir(): number {
    if (this.Class.Type === AIRCRAFT_TRANSPORT) {
      return DIR_N
    }
    return DIR_NE
  }

  override Mission_Attack(): number {
    if (this.Class.IsFixedWing) {
      this.Assign_Mission(MISSION_HUNT)
      return 1
    }

    const VALIDATE_AZ = 0
    const PICK_ATTACK_LOCATION = 1
    const TAKE_OFF = 2
    const FLY_TO_POSITION = 3
    const FIRE_AT_TARGET = 4
    const FIRE_AT_TARGET2 = 5
    const RETURN_TO_BASE = 6
    switch (this.Status) {
      /*
      **	Double check target and validate the attack zone.
      */
      case VALIDATE_AZ:
        if (!Target_Legal(this.TarCom)) {
          this.Status = RETURN_TO_BASE
        } else {
          this.Status = PICK_ATTACK_LOCATION
        }
        break

      /*
      **	Pick a good location to attack from.
      */
      case PICK_ATTACK_LOCATION:
        if (!Target_Legal(this.TarCom)) {
          this.Status = RETURN_TO_BASE
        } else {
          this.Assign_Destination(this.Good_Fire_Location(this.TarCom))
          if (Target_Legal(this.NavCom)) {
            this.Status = TAKE_OFF
          } else {
            this.Status = RETURN_TO_BASE
          }
        }
        break

      /*
      **	Take off (if necessary).
      */
      case TAKE_OFF:
        if (!Target_Legal(this.TarCom)) {
          this.Status = RETURN_TO_BASE
        } else {
          if (this.Process_Take_Off()) {
            this.Status = FLY_TO_POSITION

            /*
            **	Break off radio contact with the helipad it is taking off from.
            */
            if (this.In_Radio_Contact() && Map.Cell(Coord_Cell(this.Coord)).Cell_Building() === this.Contact_With_Whom()) {
              this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_OVER_OUT)
            }

            /*
            **	Start flying toward the destination by skewing at first.
            **	As the flight progresses, the body will rotate to face
            **	the direction of travel.
            */
            let diff = this.SecondaryFacing.Difference(this.Direction_Target(this.NavCom))
            diff = Bound(diff, -128, 128)
            this.PrimaryFacing.Set(this.SecondaryFacing.Current() + diff)
          }
          return 1
        }
        break

      /*
      **	Fly to attack location.
      */
      case FLY_TO_POSITION:
        if (Target_Legal(this.TarCom)) {
          /*
          **	If the navcom was cleared mysteriously, then try to pick
          **	a new attack location. This is a likely event if the player
          **	clicks on a new target while in flight to an existing target.
          */
          if (!Target_Legal(this.NavCom)) {
            this.Status = PICK_ATTACK_LOCATION
            return 1
          }

          const distance = this.Process_Fly_To(true)

          if (distance < 0x0200) {
            this.SecondaryFacing.Set_Desired(this.Direction_Target(this.TarCom))

            if (distance < 0x0010) {
              this.Status = FIRE_AT_TARGET
              this.Assign_Destination(TARGET_NONE)
            }
          } else {
            this.SecondaryFacing.Set_Desired(Direction(this.Fire_Coord(0), As_Coord(this.NavCom)))
            return 1
          }
        } else {
          this.Status = RETURN_TO_BASE
        }
        return 1

      /*
      **	Fire at the target.
      */
      case FIRE_AT_TARGET:
        if (!Target_Legal(this.TarCom)) {
          this.Status = RETURN_TO_BASE
          return 1
        }

        this.PrimaryFacing.Set_Desired(this.Direction_Target(this.TarCom))
        this.SecondaryFacing.Set_Desired(this.Direction_Target(this.TarCom))
        switch (this.Can_Fire(this.TarCom, 0)) {
          case FIRE_CLOAKED:
            this.Do_Uncloak()
            break

          case FIRE_OK:
            this.Fire_At(this.TarCom, 0)
            Map.Cell(As_Cell(this.TarCom)).Incoming(this.Coord, true)
            this.Status = FIRE_AT_TARGET2
            break

          default:
            if (this.Ammo === 0) {
              this.Status = RETURN_TO_BASE
            } else {
              this.Status = FIRE_AT_TARGET2
            }
            break
        }
        return 1

      /*
      **	Fire at the target.
      */
      case FIRE_AT_TARGET2:
        if (!Target_Legal(this.TarCom)) {
          this.Status = RETURN_TO_BASE
          return 1
        }

        this.PrimaryFacing.Set_Desired(this.Direction_Target(this.TarCom))
        this.SecondaryFacing.Set_Desired(this.Direction_Target(this.TarCom))
        switch (this.Can_Fire(this.TarCom, 0)) {
          case FIRE_CLOAKED:
            this.Do_Uncloak()
            break

          case FIRE_REARM:
            break

          case FIRE_OK:
            this.Fire_At(this.TarCom, 0)
            Map.Cell(As_Cell(this.TarCom)).Incoming(this.Coord, true)

            if (this.Ammo !== 0) {
              this.Status = PICK_ATTACK_LOCATION
            } else {
              this.Status = RETURN_TO_BASE
            }
            break

          default:
            if (this.Ammo === 0) {
              this.Status = RETURN_TO_BASE
            } else {
              this.Status = PICK_ATTACK_LOCATION
            }
            break
        }
        break

      /*
      **	Fly back to landing spot.
      */
      case RETURN_TO_BASE:
        this.Assign_Destination(TARGET_NONE)
        this.Enter_Idle_Mode()
        break
    }

    return (TICKS_PER_SECOND / 2) | 0
  }

  /** The landing zone itself if it is free, or else a good cell near it, so that several aircraft with the same orders do not land on each other. */
  New_LZ(oldlz: number): number {
    if (Target_Legal(oldlz) && (!this.Is_LZ_Clear(oldlz) || !this.Cell_Seems_Ok(As_Cell(oldlz)))) {
      const coord = As_Coord(oldlz)

      /*
      **	Scan outward in a series of concentric rings up to certain distance
      **	in cells.
      */
      for (let radius = 0; radius < 16; radius++) {
        const modifier = Random_Pick(FACING_N, FACING_NW)
        let lastcell = -1

        /*
        **	Perform a radius scan out from the original center location. Try to
        **	find a cell that is allowed to be a legal LZ.
        */
        for (let facing = FACING_N; facing < FACING_COUNT; facing++) {
          const newcell = Coord_Cell(Coord_Move(coord, Facing_Dir((facing + modifier) & 0x07), radius * ICON_LEPTON_W))
          if (Map.In_Radar(newcell)) {
            const newtarget = As_Target_Cell(newcell)

            if (newcell !== lastcell && this.Is_LZ_Clear(newtarget) && this.Cell_Seems_Ok(newcell)) {
              return newtarget
            }
            lastcell = newcell
          }
        }
      }
    }
    return oldlz
  }

  override Fire_Coord(_which: number): number {
    return Coord_Move(Coord_Add(XYP_Coord(0, -this.Altitude), this.Coord), this.SecondaryFacing.Current(), 0x040)
  }

  override Target_Coord(): number {
    if (!this.IsActive) return super.Target_Coord()

    return Coord_Add(XYP_Coord(0, -this.Altitude), this.Coord)
  }

  override Receive_Message(from: RadioClass | null, message: number, param: Ref<number>): number {
    if (!this.IsActive) return super.Receive_Message(from, message, param)

    switch (message) {
      case RADIO_PREPARED:
        if (Target_Legal(this.TarCom)) return RADIO_NEGATIVE
        if ((this.Altitude === 0 && this.Ammo === this.Class.MaxAmmo) || (this.Altitude > 0 && this.Ammo > 0)) return RADIO_ROGER
        return RADIO_NEGATIVE

      /*
      **	Something disasterous has happened to the object in contact with. Fall back
      **	and regroup. This means that any landing process is immediately aborted.
      */
      case RADIO_RUN_AWAY:
        if (this.IsLanding) {
          this.IsLanding = false
          this.IsTakingOff = true
        }
        this.Scatter(0, true)
        break

      /*
      **	The ground control requests that this specified landing spot be used.
      */
      case RADIO_MOVE_HERE:
        super.Receive_Message(from, message, param)
        if (Is_Target_Building(param.Value & 0xFFFF)) {
          if (this.Transmit_Message_Radiomessagetype_Radio(RADIO_CAN_LOAD, As_Techno(param.Value & 0xFFFF)) !== RADIO_ROGER) {
            return RADIO_NEGATIVE
          }
          this.Assign_Mission(MISSION_ENTER)
          this.Assign_Destination(param.Value & 0xFFFF)
        } else {
          this.Assign_Mission(MISSION_MOVE)
          this.Assign_Destination(param.Value & 0xFFFF)
        }
        this.Commence()
        return RADIO_ROGER

      /*
      **	Ground control is requesting if the aircraft requires navigation direction.
      */
      case RADIO_NEED_TO_MOVE:
        super.Receive_Message(from, message, param)
        if (!Target_Legal(this.NavCom) && !this.IsTakingOff && !this.IsLanding) {
          return RADIO_ROGER
        }
        return RADIO_NEGATIVE

      /*
      **	This message is sent by the passenger when it determines that it has
      **	entered the transport.
      */
      case RADIO_IM_IN:
        if (this.Cargo.How_Many() === this.Class.Max_Passengers()) {
          this.Door.Close_Door(5, 4)
        }

        /*
        **	If a civilian has entered the transport, then the transport will immediately
        **	fly off the map.
        */
        if (Is_Civilian(from!)) {
          this.Assign_Mission(MISSION_RETREAT)
        }
        return RADIO_ATTACH

      /*
      **	Docking maintenance message received. Check to see if new orders should be given
      **	to the impatient unit.
      */
      case RADIO_DOCKING:
        if (this.Class.IsTransporter && this.Cargo.How_Many() < this.Class.Max_Passengers()) {
          super.Receive_Message(from, message, param)

          if (!this.IsTethered && !this.IsLanding && !this.IsTakingOff && this.Altitude === 0) {
            this.Door.Open_Door(5, 4)

            /*
            **	If the potential passenger needs someplace to go, then figure out a good
            **	spot and tell it to go.
            */
            if (this.Transmit_Message_Radiomessagetype_Radio(RADIO_NEED_TO_MOVE, from) === RADIO_ROGER) {
              const cell = { Value: 0 }
              this.Desired_Load_Dir(from, cell)

              /*
              **	If no adjacent free cells are detected, then passenger loading
              **	cannot occur. Break radio contact.
              */
              if (cell.Value === 0) {
                this.Transmit_Message_Radiomessagetype_Radio(RADIO_OVER_OUT, from)
              } else {
                param.Value = As_Target_Cell(cell.Value)

                /*
                **	Tell the potential passenger where it should go. If the passenger is
                **	already at the staging location, then tell it to move onto the transport
                **	directly.
                */
                if (this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_MOVE_HERE, param, from) === RADIO_YEA_NOW_WHAT) {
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
          return RADIO_ROGER
        }
        break

      /*
      **	Asks if the passenger can load on this transport.
      */
      case RADIO_CAN_LOAD:
        if (
          !this.In_Radio_Contact() && this.Class.IsTransporter && this.Cargo.How_Many() < this.Class.Max_Passengers() &&
          from !== null && this.House.Class.House === from.Owner()
        ) {
          return RADIO_ROGER
        }
        return RADIO_NEGATIVE
    }

    /*
    **	Let the base class take over processing this message.
    */
    return super.Receive_Message(from, message, param)
  }

  /** The cell where a passenger waits before it enters: the first free one, from the south around both sides. `moveto` is always one of the cells beside. */
  override Desired_Load_Dir(object: ObjectClass | null, moveto: Ref<number>): number {
    const center = Coord_Cell(this.Center_Coord())
    for (let sweep = FACING_N; sweep < FACING_S; sweep++) {
      moveto.Value = Adjacent_Cell(center, (FACING_S + sweep) & 0x07)
      if (Map.In_Radar(moveto.Value) && (Coord_Cell(object!.Center_Coord()) === moveto.Value || Map.Cell(moveto.Value).Is_Generally_Clear())) return DIR_N

      moveto.Value = Adjacent_Cell(center, (FACING_S - sweep) & 0x07)
      if (Map.In_Radar(moveto.Value) && (Coord_Cell(object!.Center_Coord()) === moveto.Value || Map.Cell(moveto.Value).Is_Generally_Clear())) return DIR_N
    }
    return DIR_N
  }

  /** Returns whether the aircraft has reached its flying altitude. */
  Process_Take_Off(): boolean {
    this.IsLanding = false
    this.IsTakingOff = true
    switch (this.Altitude) {
      case 0:
        this.Door.Close_Door(5, 4)
        Assign_Facing(this.PrimaryFacing, this.SecondaryFacing)
        break

      case (FLIGHT_LEVEL / 2) | 0:
        this.PrimaryFacing.Set_Desired(this.Direction_Target(this.NavCom))
        break

      case FLIGHT_LEVEL - ((FLIGHT_LEVEL / 3) | 0):
        this.SecondaryFacing.Set_Desired(this.PrimaryFacing.Desired())
        this.Set_Speed(0x20)
        break

      case FLIGHT_LEVEL - ((FLIGHT_LEVEL / 5) | 0):
        this.Set_Speed(0x40)
        break

      case FLIGHT_LEVEL:
        this.Set_Speed(0xFF)
        this.IsTakingOff = false
        return true
    }
    return false
  }

  /** Returns whether the aircraft has landed. */
  Process_Landing(): boolean {
    this.IsTakingOff = false
    this.IsLanding = true
    switch (this.Altitude) {
      case 0:
        this.IsLanding = false
        return true

      case (FLIGHT_LEVEL / 2) | 0:
        this.Set_Speed(0)
        break

      case FLIGHT_LEVEL:
        break
    }
    return false
  }

  override Can_Enter_Cell(cell: number, _facing: number = FACING_NONE): number {
    if (!Map.In_Radar(cell)) return MOVE_NO

    const cellptr = Map.Cell(cell)
    const occupier = cellptr.Cell_Occupier()

    if (
      occupier === null ||
      !occupier.Is_Techno() ||
      (occupier as TechnoClass).House.Is_Ally_House(this.House) ||
      (occupier as TechnoClass).Cloak !== CLOAKED
    ) {
      if (!cellptr.Is_Generally_Clear()) return MOVE_NO
    }

    if (G.GameToPlay === GAME_NORMAL && this.IsOwnedByPlayer && !cellptr.IsVisible) return MOVE_NO

    return MOVE_OK
  }

  /** The nearest of the cells from which the target is in range, or by chance the one that was the nearest before it. */
  Good_Fire_Location(target: number): number {
    if (Target_Legal(target)) {
      const range = this.Weapon_Range(0)
      const tcoord = As_Coord(target)
      let bestcell = 0
      let best2cell = 0
      let bestval = -1
      let best2val = -1

      for (let r = range - 0x0180; r > 0x0180; r -= 0x0100) {
        for (let face = 0; face < 255; face += 16) {
          const newcoord = Coord_Move(tcoord, face, r)
          const newcell = Coord_Cell(newcoord)

          if (Map.In_Radar(newcell) && (G.GameToPlay !== GAME_NORMAL || Map.Cell(newcell).IsVisible) && this.Cell_Seems_Ok(newcell, true)) {
            const dist = this.Distance_Coordinate(newcoord)
            if (bestval === -1 || dist < bestval) {
              best2val = bestval
              best2cell = bestcell
              bestval = dist
              bestcell = newcell
            }
          }
        }
        if (bestval !== -1) break
      }

      if (best2val === -1) {
        best2cell = bestcell
      }

      /*
      **	If it found a good firing location, then return this location as
      **	a target value.
      */
      if (bestval !== -1) {
        if (Random_Pick(0, 1) === 0) {
          return As_Target_Cell(bestcell)
        } else {
          return As_Target_Cell(best2cell)
        }
      }
    }
    return TARGET_NONE
  }

  /** Whether no aircraft is over the cell or on its way there. This one counts only when `strict`. */
  Cell_Seems_Ok(cell: number, strict: boolean = false): boolean {
    /*
    **	Make sure that no other aircraft are heading to the selected location. If they
    **	are, then don't consider the location as valid.
    */
    const astarget = As_Target_Cell(cell)
    for (let index = 0; index < Aircraft.Count(); index++) {
      const air = Aircraft.Ptr(index)
      if ((strict || air !== this) && !air.IsInLimbo) {
        if (Coord_Cell(air.Coord) === cell || air.NavCom === astarget) {
          return false
        }
      }
    }
    return true
  }

  override Pip_Count(): number {
    let retval = 0

    if (this.Class.IsTransporter) {
      retval = this.Cargo.How_Many()
    } else {
      if (this.Ammo !== 0) {
        retval = Cardinal_To_Fixed(this.Class.MaxAmmo, this.Ammo)
        retval = Fixed_To_Cardinal(this.Class.Max_Pips(), retval)
        if (retval === 0) retval = 1
      }
    }
    return retval
  }

  /** Flies to a building and lands on it. */
  override Mission_Enter(): number {
    const INITIAL = 0
    const TAKEOFF = 1
    const ALTITUDE = 2
    const TRAVEL = 3
    const LANDING = 4
    switch (this.Status) {
      case INITIAL:
        if (this.Altitude < FLIGHT_LEVEL || this.IsLanding) {
          this.Status = TAKEOFF
        } else {
          this.Status = ALTITUDE
        }
        break

      case TAKEOFF:
        if (this.Process_Take_Off()) {
          /*
          **	After takeoff is complete, break radio contact with any helipad that this
          **	helicopter is taking off from.
          */
          if (this.In_Radio_Contact() && Map.Cell(Coord_Cell(this.Coord)).Cell_Building() === this.Contact_With_Whom()) {
            this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_OVER_OUT)
          }
          this.Status = ALTITUDE
        }
        break

      case ALTITUDE:
        /*
        **	Establish radio contact with the building this helicopter is trying
        **	to land at.
        */
        if (this.In_Radio_Contact()) {
          this.Status = TRAVEL
        } else {
          const tech = As_Techno(this.NavCom)
          if (tech !== null && this.Transmit_Message_Radiomessagetype_Radio(RADIO_CAN_LOAD, tech) === RADIO_ROGER) {
            this.Transmit_Message_Radiomessagetype_Radio(RADIO_HELLO, tech)
            this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_DOCKING)
            this.Status = TRAVEL
          } else {
            this.Assign_Destination(TARGET_NONE)
            this.Enter_Idle_Mode()
          }
        }
        break

      case TRAVEL:
        this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_DOCKING)
        if (!this.In_Radio_Contact()) {
          this.Assign_Destination(TARGET_NONE)
          this.Enter_Idle_Mode()
        } else {
          const distance = this.Process_Fly_To(true)

          if (distance < 0x0080) {
            if (Target_Legal(this.TarCom)) {
              this.SecondaryFacing.Set_Desired(this.Direction_Target(this.TarCom))
            } else {
              this.SecondaryFacing.Set_Desired(this.Pose_Dir())
            }

            if (distance < 0x0010) {
              this.Status = LANDING
            }
            break
          } else {
            this.SecondaryFacing.Set_Desired(Direction(this.Fire_Coord(0), As_Coord(this.NavCom)))
          }
          return 3
        }
        break

      case LANDING:
        if (this.IsTakingOff) {
          this.Assign_Destination(TARGET_NONE)
          this.Enter_Idle_Mode()
        }
        if (this.Process_Landing()) {
          switch (this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_IM_IN)) {
            case RADIO_ROGER:
              this.Assign_Mission(MISSION_GUARD)
              break

            case RADIO_ATTACH: {
              const whom = this.Contact_With_Whom()! // Limbo ends the contact, and the original crashes
              this.Limbo()
              whom.Cargo.Attach(this)
              break
            }

            default:
              this.Enter_Idle_Mode()
          }
        }
        break
    }
    return 1
  }

  /** The nearest building of the own house, where a helipad counts as four times as near, or else the cell below. */
  Good_LZ(): number {
    /*
    **	Scan through all of the buildings and try to land near
    **	the helipad (if there is one) or the nearest friendly building.
    */
    let bestcell = 0
    let bestdist = -1
    for (let index = 0; index < Buildings.Count(); index++) {
      const building = Buildings.Ptr(index)

      if (!building.IsInLimbo && building.House === this.House) {
        let dist = this.Distance_Abstract(building)
        if (building.Class.Type === STRUCT_HELIPAD) {
          dist = (dist / 4) | 0
        }
        if (bestdist === -1 || dist < bestdist) {
          bestdist = dist
          bestcell = Coord_Cell(building.Center_Coord())
        }
      }
    }

    /*
    **	Return with the suitable location if one was found.
    */
    if (bestdist !== -1) {
      return As_Target_Cell(bestcell)
    }

    /*
    **	No good location was found. Just try to land here.
    */
    return As_Target_Cell(Coord_Cell(this.Coord))
  }

  /** `speed` is a fraction of full speed: 0x00 is stopped, 0xFF is full speed. FootClass has its own Speed, which stays as it is. */
  override Set_Speed(speed: number): void {
    this.Fly.Fly_Speed(speed, this.Class.MaxSpeed)
  }

  override Fire_Direction(): number {
    return this.SecondaryFacing.Current()
  }

  override Scatter(threat: number = 0, forced: boolean = false): void {
    if (!this.IsActive) return super.Scatter(threat, forced)

    if (this.IsLanding || this.Altitude === 0) {
      this.IsLanding = false
      this.IsTakingOff = true
    }
    this.Enter_Idle_Mode()
  }

  override Rearm_Delay(second: boolean = true): number {
    return (super.Rearm_Delay(second) / 2) | 0
  }

  /** How far to look for targets: -1 for everywhere, or 20 cells, and twice that when `control` is 1. */
  override Threat_Range(control: number): number {
    if (control === -1) return -1

    let range = 20 * ICON_LEPTON_W
    if (control === 1) {
      range *= 2
    }
    return range
  }

  override Mission_Guard(): number {
    if (this.Altitude === FLIGHT_LEVEL) {
      /*
      **	If part of a team, then do nothing, since the team
      **	handler will take care of giving this aircraft a
      **	mission.
      */
      if (this.Team !== null) {
        if (Target_Legal(this.NavCom)) {
          this.Assign_Mission(MISSION_MOVE)
        }
        return TICKS_PER_SECOND
      }

      if (this.Class.Primary === WEAPON_NONE) {
        this.Assign_Destination(As_Target_Cell(Coord_Cell(this.Coord)))
        this.Assign_Mission(MISSION_MOVE)
      } else {
        this.Enter_Idle_Mode()
      }
      return 1
    }
    if (this.House.IsHuman) return TICKS_PER_SECOND

    /*
    **	Special case to force the GDI helicopter to be brain dead in the Nod
    **	mission where it is supposed to be captured.
    */
    if (G.GameToPlay === GAME_NORMAL && G.Scenario === 7 && this.House.Class.House === HOUSE_GOOD) {
      return TICKS_PER_SECOND * 20
    }

    /*
    **	If the aircraft is very badly damaged, then it will search for a
    **	repair bay first.
    */
    if (this.House.Available_Money() >= 100 && this.Health_Ratio() <= 0x0080) {
      if (
        !this.In_Radio_Contact() ||
        (this.Altitude === 0 &&
          (this.Contact_With_Whom()!.What_Am_I() !== RTTI_BUILDING || (this.Contact_With_Whom() as BuildingClass).Class.Type !== STRUCT_REPAIR))
      ) {
        const building = this.Find_Docking_Bay(STRUCT_REPAIR, true)
        if (building !== null) {
          this.Assign_Destination(building.As_Target())
          this.Assign_Target(TARGET_NONE)
          this.Assign_Mission(MISSION_ENTER)
          return 1
        }
      }
    }

    /*
    **	If the aircraft cannot attack anything because of lack of ammo,
    **	abort any normal guard logic in order to look for a helipad
    **	to rearm.
    */
    if (this.Ammo === 0 && this.Class.Primary !== WEAPON_NONE) {
      if (!this.In_Radio_Contact()) {
        const building = this.Find_Docking_Bay(STRUCT_HELIPAD, false)
        if (building !== null) {
          this.Assign_Destination(building.As_Target())
          this.Assign_Target(TARGET_NONE)
          this.Assign_Mission(MISSION_ENTER)
          return 1
        }
      }
    }

    /*
    **	If the aircraft already has a target, then attack it if possible.
    */
    if (Target_Legal(this.TarCom)) {
      this.Assign_Mission(MISSION_ATTACK)
      return 1
    }

    /*
    **	Transport helicopters don't really do anything but just sit there.
    */
    if (this.Class.Primary === WEAPON_NONE) {
      return TICKS_PER_SECOND * 3
    }

    /*
    **	Computer controlled helicopters will defend themselves by bouncing around
    **	and looking for a free helipad.
    */
    if (this.Altitude === 0 && !this.In_Radio_Contact()) {
      this.Scatter(0, true)
      return TICKS_PER_SECOND * 3
    }

    return super.Mission_Guard()
  }

  override Mission_Guard_Area(): number {
    if (this.Altitude === FLIGHT_LEVEL) {
      this.Enter_Idle_Mode()
      return 1
    }
    if (this.House.IsHuman) return TICKS_PER_SECOND

    if (this.Altitude === 0 && !this.In_Radio_Contact()) {
      this.Scatter(0, true)
      return TICKS_PER_SECOND * 3
    }

    if (Target_Legal(this.TarCom)) {
      this.Assign_Mission(MISSION_ATTACK)
      return 1
    }
    return super.Mission_Guard_Area()
  }

  override Class_Of(): ObjectTypeClass {
    return this.Class
  }

  override Unlimbo(coord: number, dir: number = DIR_N): boolean {
    if (super.Unlimbo(coord, dir)) {
      /*
      **	Ensure that the owning house knows about the
      **	new object.
      */
      this.House.AScan |= 1 << this.Class.Type
      this.House.ActiveAScan |= 1 << this.Class.Type

      /*
      **	Forces the body of the helicopter to face the correct direction.
      */
      this.SecondaryFacing.Set(dir)

      /*
      **	Start rotor animation.
      */
      this.Stage.Set_Rate(1)
      this.Stage.Set_Stage(0)

      /*
      **	Presume it starts in flight?
      */
      if (this.Altitude === FLIGHT_LEVEL) {
        this.Set_Speed(0xFF)
      } else {
        this.Set_Speed(0)
      }
      return true
    }
    return false
  }

  override Draw_It(x: number, y: number, window: number): void {
    throw new Untranslated('AircraftClass::Draw_It') // drawing
  }

  override Response_Select(): void {
    const response = _response_select[Sim_Random_Pick(0, _response_select.length - 1)]!
    if (G.AllowVoice) {
      Sound_Effect_Voctype_Coordinate_Int(response, 0, -(Aircraft.ID(this) + 1))
    }
  }

  override Response_Move(): void {
    const response = _response_move[Sim_Random_Pick(0, _response_move.length - 1)]!
    if (G.AllowVoice) {
      Sound_Effect_Voctype_Coordinate_Int(response, 0, -(Aircraft.ID(this) + 1))
    }
  }

  override Response_Attack(): void {
    const response = _response_attack[Sim_Random_Pick(0, _response_attack.length - 1)]!
    if (G.AllowVoice) {
      Sound_Effect_Voctype_Coordinate_Int(response, 0, -(Aircraft.ID(this) + 1))
    }
  }

  override As_Target(): number {
    return this.IsActive ? Build_Target(KIND_AIRCRAFT, Aircraft.ID(this)) : super.As_Target()
  }

  /** Lines of the form `number=house,type,strength,cell,facing,mission`. */
  // Never: the original does not read aircraft either: no mission has the section
  static Read_INI(buffer: string): void {
    for (const entry of WWGetPrivateProfileEntries(this.INI_Name(), SHAPE_BUFFER_SIZE - (buffer.length + 2), buffer)) {
      const buf = WWGetPrivateProfileString(this.INI_Name(), entry, null, 127, buffer)
      // Without a value the C++ sees what is left of the line before, which is only its house.
      if (buf === null) continue

      // strtok: commas side by side count as one.
      const token = buf.split(/,+/).filter((part) => part !== '')
      const inhouse = HouseTypeClass.From_Name(token[0] ?? null)
      if (inhouse !== HOUSE_NONE) {
        const classid = AircraftTypeClass.From_Name(token[1] ?? null)

        if (classid !== AIRCRAFT_NONE) {
          const air = AircraftClass.New(classid, inhouse)
          if (air !== null) {
            /*
            **	Read the raw data.
            */
            const strength = atoi(token[2] ?? '')
            const coord = Cell_Coord((atoi(token[3] ?? '') << 16) >> 16)
            const dir = atoi(token[4] ?? '') & 0xFF

            if (!Map.In_Radar(Coord_Cell(coord))) {
              air.Delete()
            } else {
              air.Strength = (Fixed_To_Cardinal(air.Class.MaxStrength, strength) << 16) >> 16
              if (air.Unlimbo(coord, dir)) {
                air.Assign_Mission(AircraftClass.Mission_From_Name(token[5] ?? null))
              } else {
                air.Delete()
              }
            }
          }
        }
      }
    }
  }

  // Never: the original does not read aircraft either: no mission has the section
  static INI_Name(): string {
    return 'AIRCRAFT'
  }
}

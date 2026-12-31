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

// Translated to TypeScript and changed: TECHNO.CPP and its header.

import {
  ACTION_ATTACK, ACTION_GUARD_AREA, ACTION_MOVE, ACTION_NOMOVE, ACTION_NONE, ACTION_SELECT, ACTION_SELF, ACTION_TOGGLE_SELECT,
  ANIM_CHEM_N, ANIM_FLAME_N, ANIM_GUN_N, ANIM_NONE, BULLET_NONE, CLOAKED, CLOAKING, DIR_N,
  EVENT_ATTACKED, EVENT_DESTROYED, EVENT_DISCOVERED, EVENT_PLAYER_ENTERED,
  FIRE_AMMO, FIRE_CANT, FIRE_CLOAKED, FIRE_ILLEGAL, FIRE_OK, FIRE_RANGE, FIRE_REARM, GAME_NORMAL, HOUSE_NEUTRAL, HOUSE_NONE, ICON_LEPTON_W,
  INFANTRY_C1, INFANTRY_C7, INFANTRY_C9, INFANTRY_DELPHI, INFANTRY_E1, KN_LALT, KN_LCTRL, KN_LSHIFT, KN_RALT, KN_RCTRL, KN_RSHIFT, LAYER_GROUND, MAP_CELL_W, MARK_CHANGE,
  MISSION_AMBUSH, MISSION_ATTACK, MISSION_HUNT, MISSION_NONE, MISSION_RESCUE, MISSION_SLEEP, MISSION_STICKY, MOVE_CLOAK, OVERLAY_NONE,
  RADIO_ATTACK_THIS, RADIO_BACKUP_NOW, RADIO_CAN_LOAD, RADIO_HOLD_STILL, RADIO_NEGATIVE, RADIO_OVER_OUT, RADIO_REDRAW, RADIO_RELOAD, RADIO_REPAIR, RADIO_ROGER, RADIO_TETHER, RADIO_UNLOAD, RADIO_UNLOADED, RADIO_UNTETHER,
  RESULT_DESTROYED, RESULT_NONE, RTTI_AIRCRAFT, RTTI_BUILDING, RTTI_INFANTRY, RTTI_TERRAIN, RTTI_UNIT, SPEED_FLOAT, SPEED_HOVER, STRUCT_SAM, TARGET_NONE,
  THREAT_AIR, THREAT_AREA, THREAT_BOATS, THREAT_BUILDINGS, THREAT_CAPTURE, THREAT_CIVILIANS, THREAT_INFANTRY, THREAT_NORMAL, THREAT_RANGE, THREAT_TIBERIUM, THREAT_VEHICLES, TICKS_PER_SECOND,
  UNCLOAKED, UNCLOAKING, UNIT_GUNBOAT, UNIT_HOVER, UnitTypeClass_FULL_LOAD_CREDITS, VISUAL_DARKEN, VISUAL_HIDDEN, VISUAL_INDISTINCT, VISUAL_NORMAL, VISUAL_RIPPLE, VISUAL_SHADOWY, VOC_CLOAK, WEAPON_NIKE, WEAPON_NONE,
  Aircraft, AnimClass, As_Building, As_Coord, As_Object, As_Target_Cell, Bound, Buildings, BulletClass, BulletTypeClass, Cardinal_To_Fixed, CargoClass, Cell_X, Cell_Y, Coord_Cell, CrewClass, CurrentObject, Dir_Facing, Direction,
  DisplayClass, Distance, DoorClass, FacingClass, Fixed_To_Cardinal, FlasherClass, G, HouseClass, Infantry, Keyboard, Map, OverlayTypeClass, Queue_Mission, RadioClass, Random_Pick, Sound_Effect_Voctype_Coordinate_Int, Special,
  StageClass, Target_Legal, TeamClass, Units, Untranslated, Warheads, Weapons, XY_Cell,
  type AircraftClass, type BuildingClass, type BuildingTypeClass, type FootClass, type InfantryClass, type InfantryTypeClass, type ObjectClass, type Ref, type TechnoTypeClass, type UnitClass, type UnitTypeClass,
} from './all.ts'

/***************************************************************************
**	Cloaking control values.
*/
const MAX_UNCLOAK_STAGE = 38
const UNCLOAK_VIS_TIME = 1 * TICKS_PER_SECOND

/** Narrows to 16 bits with a sign, as a CELL and `ObjectClass::Strength` have. */
const Short = (value: number): number => (value << 16) >> 16

/**
 * The common data of buildings and units: targets and threat, firing, cloaking, and what happens at a kill.
 */
export class TechnoClass extends RadioClass {
  Flasher = new FlasherClass()
  Stage = new StageClass()
  Cargo = new CargoClass()
  Door = new DoorClass()
  Crew = new CrewClass()

  /** The object has been damaged with malice. The computer does not sell a building before that. */
  IsTickedOff: boolean = false
  IsCloakable: boolean = false

  /** The primary factory, or the leader of a team. */
  IsLeader: boolean = false

  /** Created only to deliver reinforcements. The player cannot control it, and it leaves the game afterwards. */
  IsALoaner: boolean = false

  /** Set once the object has entered the map, so that it does not leave it again. */
  IsLocked: boolean = false
  IsInRecoilState: boolean = false

  /** Loosely attached to another object, such as while it leaves a transport. */
  IsTethered: boolean = false
  IsOwnedByPlayer: boolean = false
  IsDiscoveredByPlayer: boolean = false
  IsDiscoveredByComputer: boolean = false

  /** Takes damage even when everything is fine. */
  IsALemon: boolean = false

  /** For those that fire two shots in quick succession: the second one is next. */
  IsSecondShot: boolean = false
  House: HouseClass = null!
  Cloak: number = 0 // CloakType, 1 byte
  CloakingDevice = new StageClass()

  /** The targeting computer: what this object should attack. */
  TarCom: number = 0 // TARGET
  SuspendedTarCom: number = 0 // TARGET
  PrimaryFacing = new FacingClass()

  /** Counts down until the weapon is loaded again. */
  Arm: number = 0 // 8 bits, no sign

  /** Shots left, or -1 for no limit. */
  Ammo: number = 0
  PurchasePrice: number = 0

  /** Which picture to use, by a facing of 32. */
  static readonly BodyShape: readonly number[] = [0, 31, 30, 29, 28, 27, 26, 25, 24, 23, 22, 21, 20, 19, 18, 17, 16, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1]

  Construct_Techno_Void(): void {
    this.Construct_Radio()
    this.TarCom = TARGET_NONE
    this.House = null!
    this.Arm = 0
    this.Ammo = -1
    this.PurchasePrice = 0
    this.IsTickedOff = false
    this.Cloak = UNCLOAKED
    this.CloakingDevice.Set_Stage(1)
    this.CloakingDevice.Set_Rate(0)
    this.IsCloakable = false
    this.IsALemon = false
    this.IsALoaner = false
    this.IsDiscoveredByPlayer = false
    this.IsDiscoveredByComputer = false
    this.IsInRecoilState = false
    this.IsLeader = false
    this.IsLocked = false
    this.IsOwnedByPlayer = false
    this.IsSecondShot = true
    this.IsTethered = false
    this.SuspendedTarCom = TARGET_NONE
    this.PrimaryFacing.Set(DIR_N)
  }

  Construct_Techno(house: number): void {
    this.Construct_Radio()
    this.House = HouseClass.As_Pointer(house)!
    this.TarCom = TARGET_NONE
    this.Arm = 0
    this.Ammo = -1
    this.PurchasePrice = 0
    this.IsTickedOff = false
    this.Cloak = UNCLOAKED
    this.CloakingDevice.Set_Stage(1)
    this.CloakingDevice.Set_Rate(0)
    this.IsCloakable = false
    this.IsALemon = false
    this.IsALoaner = false
    this.IsDiscoveredByComputer = false
    this.IsOwnedByPlayer = house === G.PlayerPtr!.Class.House
    this.IsDiscoveredByPlayer = false
    this.IsInRecoilState = false
    this.IsLeader = false
    this.IsLocked = false
    this.IsSecondShot = false
    this.IsTethered = false
    this.SuspendedTarCom = TARGET_NONE
    this.PrimaryFacing.Set(DIR_N)

    /*
    **	There is a chance that a vehicle will be a "lemon".
    */
    if (Random_Pick(0, 255) < this.House.Class.Lemon) {
      this.IsALemon = true
    }
  }

  Destruct_Techno(): void {
    this.Destruct_Radio()
  }

  /** The credits that the owner gets when this object is sold. */
  Refund_Amount(): number {
    let cost = this.Techno_Type_Class().Raw_Cost()

    /*
    **	If the object is carrying Tiberium directly (i.e., the harvester), then
    **	account for the credits of the load.
    */
    cost += (Fixed_To_Cardinal(UnitTypeClass_FULL_LOAD_CREDITS, this.Tiberium_Load()) / 2) | 0

    if (this.House.IsHuman) {
      cost = (cost / 2) | 0
    }
    return cost
  }

  // Never: every kind that lets somebody out has its own
  Find_Exit_Cell(_techno: TechnoClass | null): number {
    return Coord_Cell(this.Docking_Coord())
  }

  /** The closest building of a type that is willing to take this object in. A primary one takes precedence over those before it. */
  Find_Docking_Bay(b: number, friendly: boolean): BuildingClass | null {
    let best: BuildingClass | null = null

    /*
    **	First check to see if there are ANY buildings of the specified
    **	type in this house's inventory. If not, then don't bother to scan
    **	for one.
    */
    if (this.House.BScan & (1 << b)) {
      let bestval = -1

      /*
      **	Loop through all the buildings and find the one that matches the specification
      **	and is willing to dock with this object.
      */
      for (let index = 0; index < Buildings.Count(); index++) {
        const building = Buildings.Ptr(index)

        /*
        **	Check to see if the building qualifies (preliminary scan).
        */
        if (
          building &&
          (friendly ? building.House.Is_Ally_Object(this) : building.House === this.House) &&
          !building.IsInLimbo &&
          building.Class.Type === b &&
          this.Transmit_Message_Radiomessagetype_Radio(RADIO_CAN_LOAD, building) === RADIO_ROGER
        ) {
          /*
          **	If the building qualifies and this building is better than the
          **	last qualifying building (as rated by distance), then record
          **	this building and keep scanning.
          */
          if (bestval === -1 || this.Distance_Abstract(building) < bestval || building.IsLeader) {
            best = building
            bestval = this.Distance_Abstract(building)
          }
        }
      }
    }
    return best
  }

  /**
   * How far to look for enemies: 0 for whatever the weapons reach (control 0), -1 for no limit (control -1), or twice the range of the
   * weapons (control 1).
   */
  Threat_Range(control: number): number {
    if (control === -1) return -1
    if (control === 0) return 0

    let range = Math.max(this.Weapon_Range(0), this.Weapon_Range(1))
    range *= 2
    range = Bound(range, 0x0000, 0x0A00)
    return range
  }

  /** Who gets out when the object is destroyed or sold. It is asked once for each survivor. */
  Crew_Type(): number {
    let infantry = INFANTRY_E1
    if (this.House.ActLike === HOUSE_NEUTRAL) {
      infantry = Random_Pick(INFANTRY_C1, INFANTRY_C9)
    } else {
      if (this.Techno_Type_Class().Primary === WEAPON_NONE && Random_Pick(0, 6) === 1) {
        if (Random_Pick(0, 1) === 0) {
          infantry = INFANTRY_C1
        } else {
          infantry = INFANTRY_C7
        }
      }
    }
    return infantry
  }

  Techno_Type_Class(): TechnoTypeClass {
    return this.Class_Of() as TechnoTypeClass
  }

  /** A clear cell nearby, or 0. Of those that are equally far away the last one found counts. */
  Nearby_Location(_from: TechnoClass | null = null): number {
    /*
    **	Radiate outward from the object's location, looking for the best
    **	target.
    */
    let best = 0
    const cell = Coord_Cell(this.Center_Coord())
    for (let radius = 0; radius < MAP_CELL_W / 2; radius++) {
      /*
      **	Scan the top and bottom rows of the "box".
      */
      for (let x = -radius; x <= radius; x++) {
        let newcell = Short(cell + XY_Cell(x, -radius))
        if (Map.In_Radar(newcell) && Map.Cell(newcell).Is_Generally_Clear()) {
          best = newcell
        }

        newcell = Short(cell + XY_Cell(x, radius))
        if (Map.In_Radar(newcell) && Map.Cell(newcell).Is_Generally_Clear()) {
          best = newcell
        }
      }

      /*
      **	Scan the left and right columns of the "box".
      */
      for (let y = -(radius - 1); y < radius; y++) {
        let newcell = Short(cell + XY_Cell(-radius, y))
        if (Map.In_Radar(newcell) && Map.Cell(newcell).Is_Generally_Clear()) {
          best = newcell
        }

        newcell = Short(cell + XY_Cell(radius, y))
        if (Map.In_Radar(newcell) && Map.Cell(newcell).Is_Generally_Clear()) {
          best = newcell
        }
      }

      if (best) break
    }

    return best
  }

  /** The houses that may own this object, one bit for each. The function is 8 bits wide, although the type has 16. */
  override Get_Ownable(): number {
    return this.Techno_Type_Class().Ownable & 0xFF
  }

  /** Whether the player can give this object an order to fire. */
  override Can_Player_Fire(): boolean {
    if (this.House.IsHuman && this.Is_Techno() && this.Techno_Type_Class().Primary !== WEAPON_NONE) {
      return true
    }
    return false
  }

  /** Whether the player can give this object an order to move. */
  override Can_Player_Move(): boolean {
    return G.PlayerPtr === this.House
  }

  Is_Weapon_Equipped(): boolean {
    return this.Techno_Type_Class().Primary !== WEAPON_NONE
  }

  override Can_Repair(): boolean {
    /*
    **	Temporary hack to disable repair cursor over non-buildings.
    */
    if (this.What_Am_I() === RTTI_UNIT || this.What_Am_I() === RTTI_INFANTRY || this.What_Am_I() === RTTI_AIRCRAFT) {
      return false
    }
    return this.Techno_Type_Class().IsRepairable && this.Strength !== this.Class_Of().MaxStrength
  }

  override Is_Techno(): boolean {
    return true
  }

  override Owner(): number {
    return this.House.Class.House
  }

  Risk(): number {
    return this.Techno_Type_Class().Risk
  }

  /** How good a target this object is, with its passengers. */
  override Value(): number {
    let value = 0

    /*
    **	In early missions, contents of transports are not figured
    **	into the total value. - 8/16/95
    */
    if (G.BuildLevel > 8 || G.GameToPlay !== GAME_NORMAL) {
      if (this.Cargo.Is_Something_Attached()) {
        let object = this.Cargo.Attached_Object()

        while (object) {
          value += object.Value()
          object = object.Next as FootClass | null
        }
      }
    }
    return this.Risk() + this.Techno_Type_Class().Reward + value
  }

  /** In ticks. Those that fire single shots always count theirs as the second one. */
  Rearm_Delay(second: boolean = true): number {
    if (second) {
      return Weapons[this.Techno_Type_Class().Primary]!.ROF + 3
    }
    return 9
  }

  /** What a click on the object would do while this one is selected. */
  override What_Action_Object(object: ObjectClass | null): number {
    if (object) {
      /*
      **	Return the ACTION_SELF flag if clicking on itself. However, if this
      **	object cannot do anything special with itself, then just return with
      **	the no action flag.
      */
      if (object === this && CurrentObject.length === 1 && this.House === G.PlayerPtr) {
        return ACTION_SELF
      }

      const altdown = Keyboard.Down(KN_LALT) || Keyboard.Down(KN_RALT)
      const ctrldown = Keyboard.Down(KN_LCTRL) || Keyboard.Down(KN_RCTRL)
      const shiftdown = Keyboard.Down(KN_LSHIFT) || Keyboard.Down(KN_RSHIFT)

      /*
      **	Special guard area mission is possible if both the control and the
      **	alt keys are held down.
      */
      if (this.IsOwnedByPlayer && ctrldown && altdown && this.Can_Player_Move() && this.Can_Player_Fire()) {
        return ACTION_GUARD_AREA
      }

      /*
      **	Special override to force a move regardless of what is occupying the location.
      */
      if (altdown) {
        if (this.IsOwnedByPlayer && this.Can_Player_Move()) {
          return ACTION_MOVE
        }
      }

      /*
      **	Override so that toggled select state can be performed while the <SHIFT> key
      **	is held down.
      */
      if (shiftdown) {
        if (this.IsOwnedByPlayer && !this.IsALoaner) {
          return ACTION_TOGGLE_SELECT
        }
      }

      /*
      **	If firing is possible and legal, then return this action potential.
      */
      if (
        this.IsOwnedByPlayer &&
        (ctrldown || !this.House.Is_Ally_Object(object)) &&
        (ctrldown || object.Class_Of().IsLegalTarget || (Special.IsTreeTarget && object.What_Am_I() === RTTI_TERRAIN))
      ) {
        if (this.Can_Player_Move() || this.In_Range_Object_Int(object, 0)) {
          return ACTION_ATTACK
        }
      }

      /*
      **	Possibly try to select the specified object, if that is warranted.
      */
      if (!this.Is_Weapon_Equipped() || !this.IsOwnedByPlayer || object.Owner() === this.Owner()) {
        if ((!this.IsALoaner || !this.IsOwnedByPlayer) && object.Class_Of().IsSelectable && !object.IsSelected) {
          return ACTION_SELECT
        }
        return ACTION_NONE
      }
    }
    return ACTION_NONE
  }

  /** What a click on the cell would do while this object is selected. */
  override What_Action_Cell(cell: number): number {
    const cellptr = Map.Cell(cell)
    let optr: OverlayTypeClass | null = null

    let ctrldown = Keyboard.Down(KN_LCTRL) || Keyboard.Down(KN_RCTRL)
    const shiftdown = Keyboard.Down(KN_LSHIFT) || Keyboard.Down(KN_RSHIFT)
    const altdown = Keyboard.Down(KN_LALT) || Keyboard.Down(KN_RALT)

    /*
    **	Disable recognizing the <CTRL> key forced fire option when dealing with buildings.
    */
    if (this.What_Am_I() === RTTI_BUILDING) ctrldown = false

    if (cellptr.Overlay !== OVERLAY_NONE) {
      optr = OverlayTypeClass.As_Reference(cellptr.Overlay)
    }

    /*
    **	Special guard area mission is possible if both the control and the
    **	alt keys are held down.
    */
    if (this.IsOwnedByPlayer && ctrldown && altdown && this.Can_Player_Move() && this.Can_Player_Fire()) {
      return ACTION_GUARD_AREA
    }

    if (this.IsOwnedByPlayer && this.Techno_Type_Class().Primary !== WEAPON_NONE && (ctrldown || (optr && optr.IsLegalTarget))) {
      const whead = Warheads[BulletTypeClass.As_Reference(Weapons[this.Techno_Type_Class().Primary]!.Fires).Warhead]!
      if (!optr || (optr.IsWall && (whead.IsWallDestroyer || (whead.IsWoodDestroyer && optr.IsWooden)))) {
        if (this.Can_Player_Move() || this.In_Range_Target_Int(As_Target_Cell(cell), 0)) {
          return ACTION_ATTACK
        }
      }
    }

    if (this.IsOwnedByPlayer && this.Can_Player_Move()) {
      /*
      **	Special override to force a move regardless of what is occupying the location.
      */
      if (shiftdown) {
        return ACTION_MOVE
      }

      /*
      **	If the object can enter the cell specified, then allow
      **	movement to it.
      */
      if (this.Can_Enter_Cell(cell) <= MOVE_CLOAK) {
        return ACTION_MOVE
      }
      return ACTION_NOMOVE
    }
    return ACTION_NONE
  }

  /** How full of Tiberium this object is, in 256ths. */
  Tiberium_Load(): number {
    return 0x0000
  }

  /** Where an object that wants to load up has to go (`moveto`), and the direction that this one should face for it. */
  // Never: every kind that carries somebody has its own
  Desired_Load_Dir(_object: ObjectClass | null, moveto: Ref<number>): number {
    moveto.Value = 0
    return DIR_N
  }

  /** How many pips to show when the object is selected. */
  Pip_Count(): number {
    return 0
  }

  /** The direction in which a projectile leaves. */
  Fire_Direction(): number {
    return this.PrimaryFacing.Current()
  }

  /** The object flashes `count` times, for the player to see what the order is aimed at. */
  override Clicked_As_Target(count: number = 7): void {
    this.Flasher.FlashCount = count & 0x7F
  }

  override Select(): boolean {
    if (!this.IsDiscoveredByPlayer && !this.IsOwnedByPlayer && !G.Debug_Unshroud) {
      return false
    }

    if (super.Select()) {
      /*
      **	Speak a confirmation of selection.
      */
      if (this.IsOwnedByPlayer && G.AllowVoice) {
        this.Response_Select()
      }
      return true
    }
    return false
  }

  Response_Select(): void {}

  // Never: every kind has its own
  Response_Move(): void {}

  Response_Attack(): void {}

  /** An order of the player. It goes into the queue of orders, and the voice answers at once. */
  Player_Assign_Mission(mission: number, target: number = TARGET_NONE, destination: number = TARGET_NONE): void {
    if (G.AllowVoice) {
      if (mission === MISSION_ATTACK) {
        this.Response_Attack()
      } else {
        this.Response_Move()
      }
    }
    Queue_Mission(this.As_Target(), mission, target, destination)
  }

  /** Calls units and infantry of the computer back to defend a building. */
  Base_Is_Attacked(enemy: TechnoClass | null): void {
    const defender: FootClass[] = []
    const value: number[] = []
    let count = 0
    let weakest = 0
    let desired = enemy!.Risk() * 2
    let risktotal = 0

    /*
    ** Humans have to deal with their own base is attacked problems.
    */
    if (!enemy || this.House.Is_Ally_Object(enemy) || this.House.IsHuman) {
      return
    }

    /*
    **	Don't overreact if this building can defend itself.
    */
    if (this.Techno_Type_Class().Primary !== WEAPON_NONE) return

    /*
    ** If the enemy is not an infantry or a unit there is not much we can
    ** do about it.
    */
    if (enemy.What_Am_I() !== RTTI_INFANTRY && enemy.What_Am_I() !== RTTI_UNIT) {
      return
    }

    /*
    **	If the enemy is a gunboat, then don't do anything.
    */
    // This should allow helicopters to retaliate however. Hmmm.
    if (enemy.What_Am_I() === RTTI_UNIT && ((enemy as UnitClass).Class.Type === UNIT_GUNBOAT || (enemy as UnitClass).Class.Type === UNIT_HOVER)) {
      return
    }

    /*
    ** If the threat has already been dealt with then we don't need to do
    ** any work.  Check for that here.
    */
    if (!(enemy as FootClass).BaseAttackTimer.Expired()) {
      return
    }

    /*
    ** We will need units to defend our base.  We need to suspend teams until
    ** the situation has been dealt with.
    */
    TeamClass.Suspend_Teams(20)

    /*
    ** Loop through the infantry looking for those who are capable of going
    ** on a rescue mission.
    */
    for (let index = 0; index < Infantry.Count() && desired > 0; index++) {
      const infantry = Infantry.Ptr(index)
      if (infantry && infantry.Owner() === this.Owner()) {
        /*
        **	Never recruite sticky guard units to defend a base.
        */
        if (infantry.Mission === MISSION_STICKY || infantry.Mission === MISSION_SLEEP) continue

        /*
        ** Find the amount of threat that this unit can apply to the
        ** enemy.
        */
        const threat = infantry.Rescue_Mission(enemy.As_Target())

        /*
        ** If it can't apply any threat then do just skip it and do not
        ** add it to the list.
        */
        if (!threat) {
          continue
        }

        /*
        ** If the value returned is negative then this unit is already
        ** assigned to fighting the enemy, so subtract its value from
        ** the enemys desired value.
        */
        if (threat < 0) {
          desired += threat
          continue
        }

        if (count < 6) {
          defender[count] = infantry
          value[count] = threat
          count++
          continue
        }

        if (threat > weakest) {
          for (let lp = 0; lp < count; lp++) {
            if (value[lp] === weakest) {
              value[lp] = threat
              defender[lp] = infantry
            }
          }
          // The C++ looks for the new weakest with value[count], behind the end of the array. In the original's program that is the index of the loop
          // below, and here still what an earlier call left there: mostly an address, larger than any threat. So nothing is found.
          weakest = threat
        }
      }
    }

    /*
    ** Loop through the units looking for those who are capable of going
    ** on a rescue mission.
    */
    for (let index = 0; index < Units.Count() && desired > 0; index++) {
      const unit = Units.Ptr(index)
      if (unit && unit.Owner() === this.Owner()) {
        /*
        **	Never recruite sticky guard units to defend a base.
        */
        if (unit.Mission === MISSION_STICKY || unit.Mission === MISSION_SLEEP) continue

        /*
        ** Find the amount of threat that this unit can apply to the
        ** enemy.
        */
        const threat = unit.Rescue_Mission(enemy.As_Target())

        /*
        ** If it can't apply any threat then do just skip it and do not
        ** add it to the list.
        */
        if (!threat) {
          continue
        }

        /*
        ** If the value returned is negative then this unit is already
        ** assigned to fighting the enemy, so subtract its value from
        ** the enemys desired value.
        */
        if (threat < 0) {
          desired += threat
          continue
        }

        if (count < 6) {
          defender[count] = unit
          value[count] = threat
          count++
          continue
        }
        if (threat > weakest) {
          let newweakest = threat

          for (let lp = 0; lp < count; lp++) {
            if (value[lp] === weakest) {
              value[lp] = threat
              defender[lp] = unit
              continue
            }
            // An error of the C++: it compares value[count], behind the end of the array, where the original's program keeps `index`.
            if (index < newweakest) {
              newweakest = value[lp]!
            }
          }
          weakest = newweakest
        }
      }
    }

    if (desired > 0) {
      /*
      ** Sort the defenders by value, this doesn't take very long and will
      ** help the closest defenders to respond.
      */
      for (let lp = 0; lp < count - 1; lp++) {
        for (let lp2 = lp + 1; lp2 < count; lp2++) {
          if (value[lp]! < value[lp2]!) {
            ;[value[lp], value[lp2]] = [value[lp2]!, value[lp]!]
            ;[defender[lp], defender[lp2]] = [defender[lp2]!, defender[lp]!]
          }
        }
      }

      for (let lp = 0; lp < count; lp++) {
        defender[lp]!.Assign_Mission(MISSION_RESCUE)
        defender[lp]!.Assign_Target(enemy.As_Target())
        risktotal += defender[lp]!.Risk()
        if (risktotal > desired) {
          break
        }
      }
    }

    if (risktotal > desired) {
      ;(enemy as FootClass).BaseAttackTimer.Set(15 * 15)
    }
  }

  /** All passengers die with their transport. */
  Kill_Cargo(source: TechnoClass | null): void {
    while (this.Cargo.Is_Something_Attached()) {
      const foot = this.Cargo.Detach_Object()
      if (foot) {
        foot.Record_The_Kill(source)
        foot.Delete()
      }
    }
  }

  /** Springs the triggers of this object's death, and counts it for both houses. */
  override Record_The_Kill(source: TechnoClass | null): void {
    /*
    **	Handle any trigger event associated with this object.
    */
    if (this.Trigger && source) this.Trigger.Spring_Eventtype_Object(EVENT_ATTACKED, this)

    if (this.Trigger && source) this.Trigger.Spring_Eventtype_Object(EVENT_DISCOVERED, this)

    if (this.Trigger) this.Trigger.Spring_Eventtype_Object(EVENT_DESTROYED, this)

    if (source) {
      // Infantry has a function of its own for this, which draws a random number.
      if (source.What_Am_I() === RTTI_INFANTRY) {
        ;(source as unknown as InfantryClass).Made_A_Kill()
      } else {
        source.Crew.Made_A_Kill()
      }

      this.House.WhoLastHurtMe = source.Owner()
    }

    switch (this.What_Am_I()) {
      case RTTI_BUILDING:
        if ((this as unknown as BuildingClass).WhoLastHurtMe !== HOUSE_NONE) {
          this.House.BuildingsLost = (this.House.BuildingsLost + 1) >>> 0
        }
        if (source) {
          source.House.BuildingsKilled[this.Owner()]!++
        }

        /*
        ** If the map is displaying the multiplayer player names & their
        ** # of kills, tell it to redraw.
        */
        if (Map.Is_Player_Names()) {
          Map.Player_Names(true)
        }
        break

      case RTTI_AIRCRAFT:
      case RTTI_INFANTRY:
      case RTTI_UNIT:
        this.House.UnitsLost = (this.House.UnitsLost + 1) >>> 0
        if (source) {
          source.House.UnitsKilled[this.Owner()]!++
        }

        /*
        ** If the map is displaying the multiplayer player names & their
        ** # of kills, tell it to redraw.
        */
        if (Map.Is_Player_Names()) {
          Map.Player_Names(true)
        }
        break

      default:
        break
    }
  }

  /** Looks for a target. Of `threat` only THREAT_RANGE and THREAT_AREA count. Returns whether the object has one now. */
  Target_Something_Nearby(threat: number = THREAT_NORMAL): boolean {
    threat = threat & (THREAT_RANGE | THREAT_AREA)

    /*
    **	Determine that if there is an existing target it is still legal
    **	and within range.
    */
    if (Target_Legal(this.TarCom)) {
      if ((threat & THREAT_RANGE) && !this.In_Range_Target_Int(this.TarCom)) {
        this.Assign_Target(TARGET_NONE)
      }
    }

    /*
    **	If there is no target, then try to find one and assign it as
    **	the target for this unit.
    */
    if (!Target_Legal(this.TarCom)) {
      this.Assign_Target(this.Greatest_Threat(threat))
    }

    /*
    **	Return with answer to question: Does this unit have a target?
    */
    return Target_Legal(this.TarCom)
  }

  /** Ties up the loose ends before the object is removed from the game. */
  Stun(): void {
    this.Assign_Target(TARGET_NONE)
    this.Assign_Destination(TARGET_NONE)
    this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_OVER_OUT)
    this.Detach_All()
    this.Unselect()
  }

  /** Whether the weapon reaches the coordinate. 0 is the primary weapon and 1 the secondary, here and below. */
  override In_Range_Coordinate_Int(coord: number, which: number = 0): boolean {
    return this.IsLocked && Distance(this.Fire_Coord(which), coord) <= this.Weapon_Range(which)
  }

  In_Range_Target_Int(target: number, which: number = 0): boolean {
    if (this.IsLocked && Target_Legal(target)) {
      let range = this.Weapon_Range(which)
      const building = As_Building(target)
      if (building) {
        range += (building.Class.Width() + building.Class.Height()) * (ICON_LEPTON_W / 4)
      }
      if (Distance(this.Fire_Coord(which), As_Coord(target)) <= range) {
        return true
      }
    }
    return false
  }

  In_Range_Object_Int(target: ObjectClass | null, which: number = 0): boolean {
    if (this.IsLocked && target) {
      let range = this.Weapon_Range(which)
      if (target.What_Am_I() === RTTI_BUILDING) {
        const building = target as BuildingClass
        range += (building.Class.Width() + building.Class.Height()) * (ICON_LEPTON_W / 4)
      }

      if (Distance(this.Fire_Coord(which), target.Center_Coord()) <= range) {
        return true
      }
    }
    return false
  }

  Death_Announcement(_source: TechnoClass | null = null): void {
    throw new Error('TechnoClass::Death_Announcement is pure virtual')
  }

  /** Whether the weapon can fire at the target now, and if not, why. */
  Can_Fire(target: number, which: number = 0): number {
    /*
    **	Don't allow firing if the target is illegal.
    */
    if (!Target_Legal(target)) {
      return FIRE_ILLEGAL
    }

    const object = As_Object(target)

    /*
    **	If the object is completely cloaked, then you can't fire on it.
    */
    if (object && object.Is_Techno() && (object as TechnoClass).Cloak === CLOAKED) {
      return FIRE_CANT
    }

    /*
    **	If there is no weapon, then firing is not allowed.
    */
    const weap = which === 0 ? this.Techno_Type_Class().Primary : this.Techno_Type_Class().Secondary
    if (weap === WEAPON_NONE) {
      return FIRE_CANT
    }

    /*
    **	Can only fire anti-aircraft weapons against aircraft unless the aircraft is
    **	sitting on the ground.
    */
    if (
      object && object.What_Am_I() === RTTI_AIRCRAFT &&
      !BulletTypeClass.As_Reference(Weapons[weap]!.Fires).IsAntiAircraft &&
      (object as AircraftClass).Altitude > 0
    ) {
      return FIRE_CANT
    }

    /*
    **	Don't allow firing if still rearming.
    */
    if (this.Arm) return FIRE_REARM

    /*
    **	The target must be within range in order to allow firing.
    */
    if (!this.In_Range_Target_Int(target, which)) {
      return FIRE_RANGE
    }

    /*
    **	If there is no ammo left, then it can't fire.
    */
    if (!this.Ammo) {
      return FIRE_AMMO
    }

    /*
    **	If cloaked, then firing is disabled.
    */
    if (this.Cloak !== UNCLOAKED) {
      return FIRE_CLOAKED
    }

    return FIRE_OK
  }

  /** The best target by a combination of THREAT_ flags, or TARGET_NONE. */
  Greatest_Threat(method: number): number {
    let bestobject = null as ObjectClass | null
    let bestval = -1

    /*
    **	Build a quick elimination mask. If the RTTI of the object doesn't
    **	qualify with this mask, then we KNOW that it shouldn't be considered.
    */
    let mask = 0
    if (method & THREAT_CIVILIANS) mask |= (1 << RTTI_BUILDING) | (1 << RTTI_INFANTRY) | (1 << RTTI_UNIT)
    if (method & THREAT_AIR) mask |= 1 << RTTI_AIRCRAFT
    if (method & THREAT_CAPTURE) mask |= 1 << RTTI_BUILDING
    if (method & THREAT_BUILDINGS) mask |= 1 << RTTI_BUILDING
    if (method & THREAT_INFANTRY) mask |= 1 << RTTI_INFANTRY
    if (method & THREAT_VEHICLES) mask |= 1 << RTTI_UNIT

    /*
    **	Limit area target scans use a method where the actual map cells are
    **	examined for occupants. The occupant is then examined in turn. The
    **	best target within the area is returned as a target.
    */
    if (method & (THREAT_AREA | THREAT_RANGE)) {
      const range = this.Threat_Range(method & THREAT_RANGE ? 0 : 1)

      let crange = (range / ICON_LEPTON_W) | 0
      if (range === 0) {
        crange = (Math.max(this.Weapon_Range(0), this.Weapon_Range(1)) / ICON_LEPTON_W) | 0
        crange++
      }
      const cell = Coord_Cell(this.Fire_Coord(0))

      /*
      **	If aircraft are a legal target, then scan through all of them at this time.
      **	Scanning by cell is not possible for aircraft since they are not recorded
      **	at the cell level.
      */
      if (method & THREAT_AIR) {
        for (let index = 0; index < Aircraft.Count(); index++) {
          const object = Aircraft.Ptr(index)

          const value = { Value: 0 }
          if (this.Evaluate_Object(method, mask, range, object, value)) {
            if (value.Value > bestval) {
              bestobject = object
              bestval = value.Value
            }
          }
        }
      }

      /*
      **	When scanning the ground, always consider landed aircraft as a valid
      **	potential target. This is only true if vehicles are considered a
      **	valid target. A landed aircraft is considered a vehicle.
      */
      if (method & THREAT_VEHICLES) {
        mask |= 1 << RTTI_AIRCRAFT
      }

      /*
      **	An error of the C++: bestval stays as it is in this scan. So the last object found counts,
      **	if it is worth more than the best aircraft, and not the best one.
      */
      const object: (TechnoClass | null)[] = [null]
      const value = { Value: 0 }
      const Scan_Cell = (newcell: number): void => {
        if (this.Evaluate_Cell(method, mask, newcell, range, object, value)) {
          if (bestval < value.Value) {
            bestobject = object[0]!
          }
        }
      }

      /*
      **	Radiate outward from the object's location, looking for the best
      **	target.
      */
      for (let radius = 1; radius < crange; radius++) {
        /*
        **	Scan the top and bottom rows of the "box".
        */
        for (let x = -radius; x <= radius; x++) {
          if (Cell_X(cell) + x < Map.MapCellX) continue
          if (Cell_X(cell) + x >= Map.MapCellX + Map.MapCellWidth) continue

          if (Cell_Y(cell) - radius >= Map.MapCellY) {
            Scan_Cell(XY_Cell(Cell_X(cell) + x, Cell_Y(cell) - radius))
          }

          if (Cell_Y(cell) + radius < Map.MapCellY + Map.MapCellHeight) {
            Scan_Cell(XY_Cell(Cell_X(cell) + x, Cell_Y(cell) + radius))
          }
        }

        /*
        **	Scan the left and right columns of the "box".
        */
        for (let y = -(radius - 1); y < radius; y++) {
          if (Cell_Y(cell) + y < Map.MapCellY) continue
          if (Cell_Y(cell) + y >= Map.MapCellY + Map.MapCellHeight) continue

          if (Cell_X(cell) - radius >= Map.MapCellX) {
            Scan_Cell(XY_Cell(Cell_X(cell) - radius, Cell_Y(cell) + y))
          }

          if (Cell_X(cell) + radius < Map.MapCellX + Map.MapCellWidth) {
            Scan_Cell(XY_Cell(Cell_X(cell) + radius, Cell_Y(cell) + y))
          }
        }

        /*
        **	Bail early if a target has already been found and the range is at
        **	one of the breaking points (i.e., normal range or range * 2).
        */
        if (bestobject) {
          if (radius === ((crange / 4) | 0)) {
            return bestobject.As_Target()
          }
          if (radius === ((crange / 2) | 0)) {
            return bestobject.As_Target()
          }
        }
      }
    } else {
      /*
      **	A full map scan was requested. First scan through aircraft. The top map layer
      **	is NOT scanned since that layer will probably contain more bullets and animations
      **	than aircraft.
      */
      for (let index = 0; index < Aircraft.Count(); index++) {
        const object = Aircraft.Ptr(index)

        const value = { Value: 0 }
        if (this.Evaluate_Object(method, mask, -1, object, value)) {
          if (value.Value > bestval) {
            bestobject = object
            bestval = value.Value
          }
        }
      }

      /*
      **	Now scan through the entire ground layer. This is painful, but what other
      **	choice is there?
      */
      const ground = DisplayClass.Layer[LAYER_GROUND]!
      for (let index = 0; index < ground.Count(); index++) {
        const object = ground.Objects[index]!

        const value = { Value: 0 }
        if (object.Is_Techno() && this.Evaluate_Object(method, mask, -1, object as TechnoClass, value)) {
          if (value.Value > bestval) {
            bestobject = object
            bestval = value.Value
          }
        }
      }
    }

    /*
    **	If a good target object was found, then return with the target value
    **	of it.
    */
    if (bestobject) {
      return bestobject.As_Target()
    }
    return TARGET_NONE
  }

  Assign_Target(target: number): void {
    if (target === this.TarCom) return

    if (!Target_Legal(target)) {
      target = TARGET_NONE
    } else {
      /*
      **	Prevent targeting of self.
      */
      if (target === this.As_Target()) {
        target = As_Target_Cell(Coord_Cell(this.Coord))
      } else {
        /*
        **	Make sure that the target is not already dead.
        */
        const object = As_Object(target)
        if (object && (object.IsActive === false || object.Strength === 0)) {
          target = TARGET_NONE
        }
      }
    }

    /*
    **	Set the unit's targeting computer.
    */
    this.TarCom = target
  }

  /** Another mission for a while. Restore_Mission goes back to the present one and its target. */
  override Override_Mission(mission: number, tarcom: number, navcom: number): void {
    this.SuspendedTarCom = this.TarCom
    super.Override_Mission(mission, tarcom, navcom)
    this.Assign_Target(tarcom)
  }

  override Restore_Mission(): boolean {
    if (super.Restore_Mission()) {
      this.Assign_Target(this.SuspendedTarCom)
      return true
    }
    return false
  }

  /** Fires at the target. Returns the projectile, also when it is already gone again, or null when there is none. */
  Fire_At(target: number, which: number = 0): BulletClass | null {
    const tclass = this.Techno_Type_Class()
    const weapon = which === 0 ? Weapons[tclass.Primary]! : Weapons[tclass.Secondary]!
    const btype = BulletTypeClass.As_Reference(weapon.Fires)

    /*
    **	Perform a quick legality check to see if firing can occur.
    */
    if (weapon.Fires === BULLET_NONE || !Target_Legal(target)) {
      return null
    }

    /*
    **	Fetch the target coordinate for the target specified.
    */
    const object = As_Object(target)
    let target_coord: number
    if (object) {
      target_coord = object.Target_Coord()
    } else {
      target_coord = As_Coord(target)
    }

    /*
    **	Get the location where the projectile should appear.
    */
    let fire_coord = this.Fire_Coord(which)

    /*
    **	If the projectile is a homing type (such as a missile), then it will
    **	launch in the direction the turret is facing, NOT necessarily the same
    **	direction as the target.
    */
    let dir: number
    if (btype.IsHoming || btype.IsDropping) {
      dir = this.Fire_Direction()
      if (btype.IsDropping) {
        fire_coord = this.Center_Coord()
      }
    } else {
      dir = Direction(fire_coord, target_coord)
    }

    /*
    **	Create the projectile. Then process any special operations that
    **	need to be performed according to the style of projectile
    **	created.
    */
    const bullet = BulletClass.New(weapon.Fires)
    if (bullet) {
      bullet.Assign_Target(target)
      bullet.Payback = this
      bullet.Strength = weapon.Attack

      /*
      **	If this is firing from a moving platform, then the projectile is inaccurate.
      */
      if (Special.IsDefenderAdvantage && this.What_Am_I() !== RTTI_BUILDING && (this as unknown as FootClass).IsDriving) {
        bullet.IsInaccurate = true
      }

      if (bullet.Unlimbo(fire_coord, dir)) {
        bullet.Payback = this
        bullet.Strength = weapon.Attack
      } else {
        bullet.Delete()
      }
      if (!bullet.Class.IsFueled) {
        this.IsInRecoilState = true
      }
      this.Arm = this.Rearm_Delay(this.IsSecondShot) & 0xFF
      if (tclass.IsTwoShooter) {
        this.IsSecondShot = this.IsSecondShot === false
      }

      /*
      **	Perform any animation effect for this weapon.
      */
      let a = weapon.Anim
      switch (a) {
        case ANIM_GUN_N:
        case ANIM_CHEM_N:
        case ANIM_FLAME_N:
          a = a + Dir_Facing(this.Fire_Direction())
          break
      }

      /*
      **	If there is a special firing animation, then create and attach it
      **	now.
      */
      if (a !== ANIM_NONE) {
        const anim = AnimClass.New(a, this.Fire_Coord(which))
        if (anim) {
          anim.Attach_To(this)
        }
      }

      /*
      **	Reduce ammunition for this object.
      */
      if (this.Ammo > 0) {
        this.Ammo--
      }

      /*
      **	Firing will in all likelihood, require the unit to be redraw. Flag it to be
      **	redrawn here.
      */
      this.Mark(MARK_CHANGE)

      /*
      **	If a projectile was fired from a unit that is hidden in the darkness,
      **	reveal that unit and a little area around it.
      ** For multiplayer games, only reveal the unit if the target is the
      ** local player.
      */
      if ((!this.IsOwnedByPlayer && !this.IsDiscoveredByPlayer) || !Map.Cell(Coord_Cell(this.Center_Coord())).IsMapped) {
        if (G.GameToPlay === GAME_NORMAL) {
          Map.Sight_From(Coord_Cell(this.Center_Coord()), 1, false)
        } else {
          const obj = As_Object(target)
          if (obj) {
            const tgt_owner = obj.Owner()

            if (G.PlayerPtr!.Class.House === tgt_owner) {
              Map.Sight_From(Coord_Cell(this.Center_Coord()), 1, false)
            }
          }
        }
      }
    }

    return bullet
  }

  /** In leptons. */
  override Weapon_Range(which: number = 0): number {
    let weapon = WEAPON_NONE
    const ttype = this.Techno_Type_Class()

    switch (which) {
      case 0:
        weapon = ttype.Primary
        break

      case 1:
        weapon = ttype.Secondary
        break
    }
    if (weapon !== WEAPON_NONE) {
      if (weapon === WEAPON_NIKE && G.GameToPlay === GAME_NORMAL) {
        return Weapons[weapon]!.Range * 2
      }
      return Weapons[weapon]!.Range
    }
    return 0
  }

  /** The object goes over to another house. Returns false if it is that house's already. */
  Captured(newowner: HouseClass | null): boolean {
    if (newowner !== this.House) {
      /*
      **	Capture attempt springs any "entered" trigger. The entered trigger
      **	occurs first since there may be a special trigger attached to this
      **	object that flags a capture as a win and a destroy as a loss. This
      **	order is necessary because the object is recorded as a kill as well.
      */
      if (this.Trigger) {
        this.Trigger.Spring_Eventtype_Object(EVENT_PLAYER_ENTERED, this)
      }

      /*
      **	Record this as a kill.
      */
      this.Record_The_Kill(null)

      /*
      **	Special kill record logic for capture process.
      */
      switch (this.What_Am_I()) {
        case RTTI_BUILDING:
          if (newowner) newowner.BuildingsKilled[this.Owner()]!++
          break

        case RTTI_AIRCRAFT:
        case RTTI_INFANTRY:
        case RTTI_UNIT:
          if (newowner) newowner.UnitsKilled[this.Owner()]!++
          break

        default:
          break
      }
      this.House.WhoLastHurtMe = newowner!.Class.House

      /*
      **	Remove from targeting computers.
      */
      this.Detach_All(false)

      /*
      **	Change ownership now.
      */
      this.House = newowner!
      this.IsOwnedByPlayer = this.House === G.PlayerPtr

      return true
    }
    return false
  }

  override Take_Damage(damage: Ref<number>, distance: number, warhead: number, source: TechnoClass | null = null): number {
    const result = super.Take_Damage(damage, distance, warhead, source)

    switch (result) {
      case RESULT_DESTROYED:
        this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_OVER_OUT)
        this.Stun()
        break

      /*
      **	If some damage was received and this object is cloaked, shimmer
      **	the cloak a bit.
      */
      default:
        if (source && !this.House.Is_Ally_Object(source)) {
          this.IsTickedOff = true
        }
        this.Do_Shimmer()
        break

      case RESULT_NONE:
        break
    }
    return result
  }

  /** The first enemy in a cell, in `object[0]`, and whether it is a target. `value` has its worth then. */
  Evaluate_Cell(method: number, mask: number, cell: number, range: number, object: (TechnoClass | null)[], value: Ref<number>): boolean {
    object[0] = null
    value.Value = 0

    /*
    **	If the cell is not on the legal map, then always ignore it.
    */
    if (cell & 0xF000) return false
    if (!Map.In_Radar(cell)) return false

    /*
    **	Fetch the techno object from the cell. If there is no
    **	techno object there, then bail.
    */
    const cellptr = Map.Cell(cell)
    let tentative = cellptr.Cell_Occupier()
    while (tentative) {
      if (tentative.Is_Techno() && !this.House.Is_Ally_Object(tentative)) break
      tentative = tentative.Next
    }

    if (!tentative) return false
    object[0] = tentative as TechnoClass

    return this.Evaluate_Object(method, mask, range, tentative as TechnoClass, value)
  }

  /**
   * Whether the object is a target for this one, and what it is worth, in `value`.
   *
   * `mask` has a bit for each RTTIType that counts. `range` is the greatest distance in leptons, 0 for the reach of the weapons, and below 0
   * for no limit.
   */
  Evaluate_Object(method: number, mask: number, range: number, object: TechnoClass, value: Ref<number>): boolean {
    /*
    **	An object in limbo can never be a valid target.
    */
    if (object.IsInLimbo) return false

    /*
    **	Friendly units are never considered a good target. Bail if this
    **	object is a friend.
    */
    if (this.House.Is_Ally_Object(object)) return false

    /*
    **	If the object is farther away than allowed, bail.
    */
    const dist = this.Distance_Abstract(object)
    if (range > 0 && dist > range) return false
    if (range === 0 && !this.In_Range_Object_Int(object, 0) && !this.In_Range_Object_Int(object, 1)) return false

    /*
    **	If the object is not visible, then bail. Human controled units
    **	are always considered to be visible.
    */
    if (!object.IsOwnedByPlayer && !object.IsDiscoveredByPlayer && G.GameToPlay === GAME_NORMAL && object.What_Am_I() !== RTTI_AIRCRAFT) {
      return false
    }

    /*
    **	Quickly eliminate all unit types that are not allowed according to the mask
    **	value.
    */
    const otype = object.What_Am_I()
    if (!((1 << otype) & mask)) return false // Mask failure.

    /*
    **	If the object is cloaked, then it isn't a legal target.
    */
    if (object.Cloak === CLOAKED) return false

    /*
    **	Determine if the target is theoretically allowed to be a target. If
    **	not, then bail.
    */
    const tclass = object.Techno_Type_Class()
    if (!tclass.IsLegalTarget) return false // Legality failure.

    /*
    **	Never consider agent Delphi a valid target.
    */
    if (otype === RTTI_INFANTRY && (tclass as InfantryTypeClass).Type === INFANTRY_DELPHI) {
      return false
    }

    /*
    **	Special case so that SAM site doesn't fire on aircraft that are landed.
    */
    if (otype === RTTI_AIRCRAFT && this.What_Am_I() === RTTI_BUILDING && (this as unknown as BuildingClass).Class.Type === STRUCT_SAM) {
      if ((object as AircraftClass).Altitude === 0) return false
    }

    /*
    **	If only allowed to attack civilians, then eliminate all other types.
    */
    if ((method & THREAT_CIVILIANS) && object.Owner() !== HOUSE_NEUTRAL) {
      return false
    }

    /*
    **	If the scan is limited to capturable buildings only, then bail if the examined
    **	object isn't a capturable building.
    */
    if ((method & THREAT_CAPTURE) && (otype !== RTTI_BUILDING || !(tclass as BuildingTypeClass).IsCaptureable)) {
      return false
    }

    /*
    **	If not allowed to attack boats, then eliminate them from consideration.
    */
    if (
      !(method & THREAT_BOATS) &&
      otype === RTTI_UNIT &&
      ((tclass as UnitTypeClass).Speed === SPEED_HOVER || (tclass as UnitTypeClass).Speed === SPEED_FLOAT)
    ) {
      return false
    }

    /*
    **	SPECIAL CASE: Friendly units won't automatically fire on buildings
    **	if the building is not aggressive.
    */
    if (this.House.IsHuman && otype === RTTI_BUILDING && tclass.Primary === WEAPON_NONE) return false

    /*
    **	If the search is restricted to Tiberium processing objects, then
    **	perform the special qualification check now.
    */
    if (method & THREAT_TIBERIUM) {
      // Never: nobody looks for Tiberium in this way
      switch (otype) {
        case RTTI_UNIT:
          if (!(tclass as UnitTypeClass).IsToHarvest) return false
          break

        case RTTI_BUILDING:
          if (!(tclass as BuildingTypeClass).Capacity) return false
          break

        default:
          return false
      }
    }

    /*
    **	If this target value is better than the previously recorded best
    **	target value then record this target for possible return as the
    **	best target available.
    */
    const rawval = object.Value()
    value.Value = rawval + object.Crew.Kills

    /*
    **	Lessen threat as a factor of distance.
    */
    let modifier = dist
    const crange = (range / ICON_LEPTON_W) | 0
    if (crange) modifier = (modifier / crange) | 0
    if (modifier) value.Value = (value.Value / modifier) | 0
    if (rawval) {
      value.Value = Math.max(value.Value, 2)
    }
    return true
  }

  override AI(): void {
    this.Cargo.AI()
    super.AI()
    this.Door.AI()

    // An object that its own mission removed from the game goes on here, as in the original.

    /*
    ** Handle decision to re-cloak here. Process the cloaking/decloaking operation.
    */
    if (this.IsCloakable) {
      /*
      **	If this object is uncloaked, but it can be cloaked and it thinks that it
      **	is a good time do so, then begin cloaking.
      */
      if (this.Cloak === UNCLOAKED) {
        if (this.IsOwnedByPlayer) this.Mark(MARK_CHANGE)
        this.CloakingDevice.Graphic_Logic()
        if (!this.Arm && this.CloakingDevice.Fetch_Stage()) {
          if (this.Health_Ratio() > 0x0040) {
            this.Do_Cloak()
          } else {
            if (Random_Pick(0, 25) === 1) {
              this.Do_Cloak()
            }
          }
        }
      } else {
        this.CloakingDevice.Graphic_Logic()
        switch (this.Cloak) {
          /*
          **	Handle the uncloaking process. Always mark to redraw
          **	the object and when cloaking is complete, stabilize into
          **	the normal uncloaked state.
          */
          case UNCLOAKING:
            this.Mark(MARK_CHANGE)
            if (this.Visual_Character(true) === VISUAL_NORMAL) {
              this.CloakingDevice.Set_Rate(UNCLOAK_VIS_TIME)
              this.CloakingDevice.Set_Stage(0) // re-start the stage counter
              this.Cloak = UNCLOAKED
            }
            break

          /*
          **	Handle the cloaking process. Always mark to redraw the object
          **	and when the cloaking process is complete, stabilize into the
          **	normal cloaked state.
          */
          case CLOAKING:
            this.Mark(MARK_CHANGE)
            switch (this.Visual_Character(true)) {
              /*
              **	If badly damaged, then it can never fully cloak.
              */
              case VISUAL_DARKEN:
                if (this.Health_Ratio() < 0x0040 && Random_Pick(1, 3) === 1) {
                  this.Cloak = UNCLOAKING
                }
                break

              case VISUAL_HIDDEN:
                this.Cloak = CLOAKED
                this.CloakingDevice.Set_Rate(0)

                /*
                **	Special check to ensure that if the unit is carring a captured
                **	flag, it will never fully cloak.
                */
                if (this.What_Am_I() === RTTI_UNIT && (this as unknown as UnitClass).Flagged !== HOUSE_NONE) {
                  this.Do_Shimmer()
                } else {
                  this.Detach_All(false)
                }

                /*
                **	A computer controlled unit will try to scatter if possible so
                **	that it will be much harder to locate.
                */
                if (this.What_Am_I() === RTTI_UNIT && !this.House.IsHuman) {
                  this.Scatter(0, true)
                }
                break
            }
            break

          /*
          **	A cloaked object will always be redrawn if it is owned by the
          **	player. This ensures that the shimmering effect will animate.
          */
          case CLOAKED:
            if (this.IsOwnedByPlayer) {
              this.Mark(MARK_CHANGE)
            }
            break
        }
      }
    }

    /*
    **	Arming delay always counts down to zero.
    */
    if (this.Arm) this.Arm--

    /*
    **	Update the animation timer system. If the animation stage
    **	changes, then flag the object to be redrawn as well as  determine
    **	if the current animation process needs to change.
    */
    if (this.What_Am_I() !== RTTI_BUILDING) {
      if (this.Stage.Graphic_Logic() || this.Door.Time_To_Redraw()) {
        this.Mark(MARK_CHANGE)
      }
    }

    /*
    **	If the object is flashing and a change of flash state has occured, then mark the
    **	object to be redrawn.
    */
    if (this.Flasher.Process()) {
      this.Mark(MARK_CHANGE)
    }
  }

  /** A house discovers this object. Returns whether it is new to that house. */
  override Revealed(house: HouseClass | null): boolean {
    if (house === G.PlayerPtr && this.IsDiscoveredByPlayer) return false
    if (house !== G.PlayerPtr && this.IsDiscoveredByComputer) return false

    if (super.Revealed(house)) {
      /*
      **	An enemy object that is discovered will go into hunt mode if
      **	its current mission is to ambush.
      */
      if (!house!.IsHuman && this.Mission === MISSION_AMBUSH) {
        this.Assign_Mission(MISSION_HUNT)
      }

      if (house === G.PlayerPtr) {
        if (!this.IsOwnedByPlayer) {
          /*
          **	If there is a trigger event associated with this object, then process
          **	it for discovery purposes.
          */
          if (this.Trigger) {
            this.Trigger.Spring_Eventtype_Object(EVENT_DISCOVERED, this)
          }

          /*
          **	Alert the enemy house to presence of the friendly side.
          */
          this.House.IsDiscovered = true
        } else {
          /*
          **	A newly revealed object will always perform a look operation.
          */
          this.IsDiscoveredByPlayer = true
          this.Look()
        }
      }

      if (house === G.PlayerPtr) this.IsDiscoveredByPlayer = true
      if (house !== G.PlayerPtr) this.IsDiscoveredByComputer = true

      return true
    }
    return false
  }

  override Receive_Message(from: RadioClass | null, message: number, param: Ref<number>): number {
    switch (message) {
      /*
      **	Just received instructions to attack the specified target.
      */
      // Never: nobody says this by radio
      case RADIO_ATTACK_THIS:
        if (this.Techno_Type_Class().Primary !== WEAPON_NONE) {
          this.Assign_Target(param.Value & 0xFFFF)
          this.Assign_Mission(MISSION_ATTACK)
          return RADIO_ROGER
        }
        break

      /*
      **	Establish a tethered connection to the object in radio contact.
      */
      case RADIO_TETHER:
        if (!this.IsTethered) {
          this.IsTethered = true
          this.Transmit_Message_Radiomessagetype_Radio(RADIO_TETHER, from)
          return RADIO_ROGER
        }
        break

      /*
      **	Break the tethered connection to the object in radio contact.
      */
      case RADIO_UNTETHER:
        if (this.IsTethered) {
          this.IsTethered = false
          this.Transmit_Message_Radiomessagetype_Radio(RADIO_UNTETHER, from)
          return RADIO_ROGER
        }
        break

      /*
      **	A teathered unit has reached it's destination. All is
      **	clear, so radio contact can be broken.
      */
      case RADIO_UNLOADED:
        this.Transmit_Message_Radiomessagetype_Radio(RADIO_UNTETHER, from)
        return this.Transmit_Message_Radiomessagetype_Radio(RADIO_OVER_OUT, from)

      /*
      **	When this message is received, it means that the other object
      **	has already turned its radio off. Turn this radio off as well.
      */
      case RADIO_OVER_OUT:
        this.Transmit_Message_Radiomessagetype_Radio(RADIO_UNTETHER, from)
        super.Receive_Message(from, message, param)
        return RADIO_ROGER

      /*
      **	Request to be informed when unloaded. This message is transmitted
      **	by the transport unit to the transported unit as it is about to be
      **	unloaded. It is saying, "All is clear. Drive off now."
      */
      case RADIO_UNLOAD:
      case RADIO_BACKUP_NOW:
      case RADIO_HOLD_STILL:
        this.Transmit_Message_Radiomessagetype_Radio(RADIO_TETHER, from)
        super.Receive_Message(from, message, param)
        return RADIO_ROGER

      /*
      **	Handle reloading one ammo point for this unit.
      */
      case RADIO_RELOAD:
        if (this.Ammo === this.Techno_Type_Class().MaxAmmo) return RADIO_NEGATIVE
        this.Ammo++
        return RADIO_ROGER

      /*
      **	Handle repair of this unit.
      */
      case RADIO_REPAIR:
        if (this.Health_Ratio() < 0x0100) {
          let cost = this.Techno_Type_Class().Repair_Cost()
          cost = Math.max(cost, 1)
          let step = this.Techno_Type_Class().Repair_Step()
          step = Math.max(step, 1)
          if (this.House.Available_Money() >= cost) {
            this.House.Spend_Money(cost)
            this.Strength = Short(this.Strength + step)
            return RADIO_ROGER
          }
        }
        break

      default:
        break
    }
    return super.Receive_Message(from, message, param)
  }

  Remap_Table(): Uint8Array | null {
    throw new Untranslated('TechnoClass::Remap_Table') // drawing
  }

  /** How the object is to be drawn. A `raw` one can be invisible also to its owner. */
  Visual_Character(raw: boolean = false): number {
    /*
    **	When uncloaked, always draw the object normally.
    */
    if (this.Cloak === UNCLOAKED) return VISUAL_NORMAL

    /*
    **	A cloaked unit will not be visible at all unless it is owned
    **	by the player.
    */
    if (this.Cloak === CLOAKED) {
      if (!raw && this.IsOwnedByPlayer) return VISUAL_SHADOWY
      return VISUAL_HIDDEN
    }

    let stage = this.CloakingDevice.Fetch_Stage()
    if (this.Cloak === UNCLOAKING) stage = MAX_UNCLOAK_STAGE - stage
    if (stage <= 0) {
      return VISUAL_NORMAL
    }

    stage = Cardinal_To_Fixed(MAX_UNCLOAK_STAGE, stage)

    if (stage < 0x0040) return VISUAL_INDISTINCT
    if (stage < 0x0080) return VISUAL_DARKEN
    if (stage < 0x00C0) return VISUAL_SHADOWY
    if (!raw && this.IsOwnedByPlayer) return VISUAL_SHADOWY
    if (stage < 0x00FF) return VISUAL_RIPPLE
    return VISUAL_HIDDEN
  }

  Techno_Draw_Object(shapefile: Uint8Array | null, shapenum: number, x: number, y: number, window: number): void {
    throw new Untranslated('TechnoClass::Techno_Draw_Object') // drawing
  }

  override Draw_It(x: number, y: number, window: number): void {
    throw new Untranslated('TechnoClass::Draw_It') // drawing
  }

  Draw_Pips(x: number, y: number, window: number): void {
    throw new Untranslated('TechnoClass::Draw_Pips') // drawing
  }

  /** The object goes back into the shroud, or into another object. */
  override Hidden(): void {
    if (!this.IsDiscoveredByPlayer) return
    if (!this.House.IsHuman) {
      this.IsDiscoveredByPlayer = false
    }
  }

  override Mark(mark: number): boolean {
    if (super.Mark(mark)) {
      /*
      **	When redrawing an object, if there is another object teathered to this one,
      **	redraw it as well.
      */
      if (this.IsTethered) {
        this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_REDRAW)
      }
      return true
    }
    return false
  }

  /** Lets an object leave this one. Returns whether there was room, 0 at this level. */
  // Never: every kind has its own
  override Exit_Object(_object: TechnoClass | null): number {
    return 0
  }

  Do_Uncloak(): void {
    if (this.IsCloakable && (this.Cloak === CLOAKED || this.Cloak === CLOAKING)) {
      Sound_Effect_Voctype_Coordinate_Int(VOC_CLOAK, this.Coord)
      this.Cloak = UNCLOAKING
      this.CloakingDevice.Set_Stage(0)
      this.CloakingDevice.Set_Rate(1)
    }
  }

  Do_Cloak(): void {
    if (this.IsCloakable && (this.Cloak === UNCLOAKED || this.Cloak === UNCLOAKING)) {
      Sound_Effect_Voctype_Coordinate_Int(VOC_CLOAK, this.Coord)
      this.Detach_All(false)
      this.Cloak = CLOAKING
      this.CloakingDevice.Set_Stage(0)
      this.CloakingDevice.Set_Rate(1)
    }
  }

  /** A cloaked object becomes half visible for a moment. */
  override Do_Shimmer(): void {
    if (this.IsCloakable && this.Cloak === CLOAKED) {
      this.Cloak = CLOAKING
      this.CloakingDevice.Set_Stage(MAX_UNCLOAK_STAGE / 2)
      this.CloakingDevice.Set_Rate(1)
    }
  }

  Random_Animate(): void {}

  Assign_Destination(_target: number): void {}

  override Scatter(_source: number = 0, _forced: boolean = false): void {}

  Per_Cell_Process(_center: boolean): void {
    const cell = Coord_Cell(this.Center_Coord())

    /*
    **	When enemy units enter the proper map area from off map, they are
    **	flagged so that they won't travel back off the map again.
    */
    if (Map.In_Radar(cell)) {
      if (this.What_Am_I() === RTTI_UNIT) {
        const type = (this as unknown as UnitClass).Class.Type

        if (type !== UNIT_HOVER && type !== UNIT_GUNBOAT) {
          this.IsLocked = true
        }
      } else {
        this.IsLocked = true
      }
    }

    /*
    **	If this object somehow moves into mapped terrain, but is not yet
    **	discovered, then flag it to be discovered.
    */
    if (!this.IsDiscoveredByPlayer && Map.Cell(cell).IsVisible) {
      this.Revealed(G.PlayerPtr)
    }
  }

  // Never: every kind has its own
  Enter_Idle_Mode(_initial: boolean = false): void {}

  override Unlimbo(coord: number, dir: number = DIR_N): boolean {
    if (super.Unlimbo(coord, dir)) {
      this.PrimaryFacing.Set(dir)
      this.Enter_Idle_Mode(true)
      this.Commence()

      this.IsLocked = Map.In_Radar(Coord_Cell(coord))
      return true
    }
    return false
  }

  /** Forgets an object that leaves the game, or with `all` false one that only cloaks: then the radio stays on. */
  override Detach(target: number, all: boolean): void {
    super.Detach(target, all)

    if (this.SuspendedMission !== MISSION_NONE && this.SuspendedTarCom === target) {
      this.SuspendedMission = MISSION_NONE
      this.SuspendedTarCom = TARGET_NONE
    }

    /*
    **	If the targeting computer is assigned to the target, then the targeting
    **	computer must be cleared.
    */
    if (this.TarCom === target) {
      this.Assign_Target(TARGET_NONE)
      this.Restore_Mission()
    }

    /*
    **	If it is in radio contact with another object, then that radio contact
    **	must be broken.
    */
    if (all && this.In_Radio_Contact() && this.Contact_With_Whom()!.As_Target() === target) {
      this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_OVER_OUT)
    }
  }
}

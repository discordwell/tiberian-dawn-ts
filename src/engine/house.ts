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

// Translated to TypeScript and changed: HOUSE.CPP and its header.

import {
  AIR_CANNON_GONE_TIME, Aircraft, AIRCRAFT_A10, AIRCRAFT_COUNT, AIRCRAFTF_A10, AIRCRAFTF_CARGO, AIRCRAFTF_TRANSPORT, AircraftTypeClass, ANIM_ION_CANNON, AnimClass, As_Cell, As_Target_Cell, As_Techno,
  As_Unit, Base, Bound, type BuildingClass, Buildings, BuildingTypeClass, BULLET_NUKE_DOWN, BulletClass, Cardinal_To_Fixed, Cell_Coord, Cell_X, Coord_Cell, Coord_Move, Create_Air_Reinforcement,
  Create_Special_Reinforcement, DIR_S, EACH_BUILDING_MAX, EACH_UNIT_MAX, EVENT_ALL_DESTROYED, EVENT_ATTACKED, EVENT_BUILD, EVENT_BUILDINGS_DESTROYED, EVENT_CREDITS, EVENT_EVAC_CIVILIAN,
  EVENT_HOUSE_DISCOVERED, EVENT_NBUILDINGS_DESTROYED, EVENT_NOFACTORIES, EVENT_NUNITS_DESTROYED, EVENT_TIME, EVENT_UNITS_DESTROYED, Explosion_Damage, Facing_Dir, FACING_N, FACING_NW, Factories,
  FactoryClass, Fetch_Techno_Type, type FootClass, Frame, G, GAME_INTERNET, GAME_IPX, GAME_NORMAL, HOUSE_BAD, HOUSE_COUNT, HOUSE_FIRST, HOUSE_GOOD, HOUSE_JP, HOUSE_MULTI1, HOUSE_NEUTRAL, HOUSE_NONE,
  HouseClass_DAMAGE_DELAY, HouseClass_SPEAK_DELAY, HouseClass_TEAM_DELAY, Houses, HouseTriggers, HouseTypeClass, Infantry, INFANTRY_COUNT, INFANTRY_E3, INFANTRY_FIRST, InfantryTypeClass,
  ION_CANNON_GONE_TIME, IRandom, Logic, Map, MAP_REGION_WIDTH, MARK_CHANGE, MAX_MULTI_GAMES, MAX_MULTI_NAMES, Messages, MISSION_GUARD_AREA, MISSION_HUNT, MISSION_MISSILE, MISSION_SLEEP,
  MISSION_STICKY, MPlayerHouses, MPlayerID, MPlayerNames, MPlayerScore, MPlayerTColors, NUKE_GONE_TIME, ObjectClass, Options, OVERLAY_BARBWIRE_WALL, OVERLAY_BRICK_WALL, OVERLAY_CYCLONE_WALL,
  OVERLAY_FLAG_SPOT, OVERLAY_NONE, OVERLAY_SANDBAG_WALL, OVERLAY_WOOD_WALL, OverlayTypeClass, PROD_CANT, PROD_ILLEGAL, PROD_OK, RADIO_HELLO, RADIO_OVER_OUT, Random_Pick, RegionClass, REMAP_AQUA,
  REMAP_BLUE, REMAP_GREEN, REMAP_ORANGE, REMAP_RED, REMAP_YELLOW, RemapBlue, RemapBlueGreen, RemapGreen, RemapOrange, RemapRed, RemapYellow, RTTI_AIRCRAFT, RTTI_AIRCRAFTTYPE, RTTI_BUILDING,
  RTTI_BUILDINGTYPE, RTTI_INFANTRY, RTTI_INFANTRYTYPE, RTTI_SPECIAL, RTTI_UNIT, RTTI_UNITTYPE, Scan_Place_Object, Sound_Effect_Voctype_Coordinate_Int, Source_From_Name, SOURCE_NONE, SOURCE_NORTH,
  SPC_AIR_STRIKE, SPC_ION_CANNON, SPC_NUCLEAR_BOMB, Speak, Special, STRUCT_ADVANCED_POWER, STRUCT_BARBWIRE_WALL, STRUCT_BRICK_WALL, STRUCT_COUNT, STRUCT_CYCLONE_WALL, STRUCT_EYE, STRUCT_HELIPAD,
  STRUCT_NONE, STRUCT_OBELISK, STRUCT_SANDBAG_WALL, STRUCT_STORAGE, STRUCT_TEMPLE, STRUCT_WOOD_WALL, STRUCTF_ADVANCED_POWER, STRUCTF_AIRSTRIP, STRUCTF_ATOWER, STRUCTF_BARRACKS, STRUCTF_CONST,
  STRUCTF_EYE, STRUCTF_HAND, STRUCTF_HELIPAD, STRUCTF_MISSION, STRUCTF_OBELISK, STRUCTF_POWER, STRUCTF_RADAR, STRUCTF_REFINERY, STRUCTF_SAM, STRUCTF_TEMPLE, STRUCTF_WEAP, SuperClass, Target_Legal,
  TARGET_NONE, TCountDownTimerClass, Teams, TeamTypeClass, TeamTypes, type TechnoClass, type TechnoTypeClass, Text_String, TICKS_PER_MINUTE, TICKS_PER_SECOND, TOTAL_CRATE_TYPES, TPF_6PT_GRAD,
  TPF_FULLSHADOW, TPF_USE_GRAD_PAL, Triggers, TXT_AT_WAR, TXT_HAS_ALLIED, TXT_PLAYER_DEFEATED, TXT_UNKNOWN, UNIT_APC, UNIT_COUNT, UNIT_FIRST, UNIT_HARVESTER, UNIT_MLRS, UNIT_STANK, UNIT_STEG,
  UNIT_TRIC, UNIT_VICE, UnitClass, UNITF_GUNBOAT, UNITF_HARVESTER, UNITF_VICE, Units, UnitTrackerClass, UnitTypeClass, Unselect_All, Untranslated, VOC_NUKE_FIRE, VOC_SLAM, VOX_AIRSTRIKE_READY,
  VOX_BASE_UNDER_ATTACK, VOX_DEPLOY, VOX_INCOMING_NUKE, VOX_ION_CHARGING, VOX_ION_READY, VOX_LOW_POWER, VOX_NEED_MO_CAPACITY, VOX_NO_POWER, VOX_NONE, VOX_NOT_READY, VOX_NUKE_AVAILABLE, WARHEAD_AP,
  WARHEAD_FIRE, WARHEAD_HE, WARHEAD_SA, WWGetPrivateProfileInt, WWGetPrivateProfileString, XY_Cell,
} from './all.ts'

const SPEAK_DELAY = HouseClass_SPEAK_DELAY
const TEAM_DELAY = HouseClass_TEAM_DELAY
const DAMAGE_DELAY = HouseClass_DAMAGE_DELAY

/** How the C++ prints each message about a house. */
const MESSAGE_STYLE = TPF_6PT_GRAD | TPF_USE_GRAD_PAL | TPF_FULLSHADOW

/** Adjust_Threat: the region and its eight neighbors, and by how much the threat is shifted down there. */
const ThreatRegion: readonly number[] = [
  -MAP_REGION_WIDTH - 1, -MAP_REGION_WIDTH, -MAP_REGION_WIDTH + 1,
  -1, 0, 1,
  MAP_REGION_WIDTH - 1, MAP_REGION_WIDTH, MAP_REGION_WIDTH + 1,
]
const ThreatShift: readonly number[] = [2, 1, 2, 1, 0, 1, 2, 1, 2]

/** The C++ asks these of sprintf and of the C library: only %s is used, and only A to Z have a small letter. */
const sprintf = (format: string, ...texts: string[]): string => format.replace(/%s/g, () => texts.shift() ?? '')
const Small_Letters = (text: string): string => text.replace(/[A-Z]/g, (letter) => letter.toLowerCase())
const stricmp = (a: string, b: string): number => (Small_Letters(a) === Small_Letters(b) ? 0 : 1)

const MPlayerID_To_ColorIndex = (id: number): number => id >> 4

function New_UnitTracker(count: number): UnitTrackerClass {
  const tracker = new UnitTrackerClass()
  tracker.Construct_UnitTracker(count)
  return tracker
}

/** Which field of a house holds the number of the factory for this RTTIType. The C++ has this `switch` in each function that needs it. */
function Factory_Field(type: number): 'AircraftFactory' | 'UnitFactory' | 'BuildingFactory' | 'InfantryFactory' | 'SpecialFactory' | null {
  switch (type) {
    case RTTI_AIRCRAFT:
    case RTTI_AIRCRAFTTYPE:
      return 'AircraftFactory'

    case RTTI_UNIT:
    case RTTI_UNITTYPE:
      return 'UnitFactory'

    case RTTI_BUILDING:
    case RTTI_BUILDINGTYPE:
      return 'BuildingFactory'

    case RTTI_INFANTRY:
    case RTTI_INFANTRYTYPE:
      return 'InfantryFactory'

    // Never: special weapons are not produced
    case RTTI_SPECIAL:
      return 'SpecialFactory'
  }
  return null
}

export class HouseClass {
  Class: HouseTypeClass = null!
  ActLike: number = 0 // HousesType, 1 byte
  IsActive: boolean = false
  IsHuman: boolean = false
  IsStarted: boolean = false
  IsAlerted: boolean = false
  IsDiscovered: boolean = false
  IsMaxedOut: boolean = false
  IsDefeated: boolean = false
  IsToDie: boolean = false
  IsToWin: boolean = false
  IsToLose: boolean = false
  IsCivEvacuated: boolean = false
  IsRecalcNeeded: boolean = false
  IsVisionary: boolean = false
  IsAirstrikePending: boolean = false
  NukePieces: number = 0 // 3 bits, no sign
  IsFreeHarvester: boolean = false
  FreeHarvester = new TCountDownTimerClass()
  IonCannon = new SuperClass()
  AirStrike = new SuperClass()
  NukeStrike = new SuperClass()
  JustBuilt: number = 0 // StructType, 1 byte
  Blockage: number = 0
  AlertTime = new TCountDownTimerClass()
  BorrowedTime = new TCountDownTimerClass()
  BScan: number = 0 // 32 bits, no sign
  ActiveBScan: number = 0 // 32 bits, no sign
  NewBScan: number = 0 // 32 bits, no sign
  NewActiveBScan: number = 0 // 32 bits, no sign
  UScan: number = 0 // 32 bits, no sign
  ActiveUScan: number = 0 // 32 bits, no sign
  NewUScan: number = 0 // 32 bits, no sign
  NewActiveUScan: number = 0 // 32 bits, no sign
  IScan: number = 0 // 32 bits, no sign
  ActiveIScan: number = 0 // 32 bits, no sign
  NewIScan: number = 0 // 32 bits, no sign
  NewActiveIScan: number = 0 // 32 bits, no sign
  AScan: number = 0 // 32 bits, no sign
  ActiveAScan: number = 0 // 32 bits, no sign
  NewAScan: number = 0 // 32 bits, no sign
  NewActiveAScan: number = 0 // 32 bits, no sign
  CreditsSpent: number = 0 // 32 bits, no sign
  HarvestedCredits: number = 0 // 32 bits, no sign
  CurUnits: number = 0 // 32 bits, no sign
  CurBuildings: number = 0 // 32 bits, no sign
  MaxUnit: number = 0 // 32 bits, no sign
  MaxBuilding: number = 0 // 32 bits, no sign
  Tiberium: number = 0
  Credits: number = 0
  InitialCredits: number = 0
  Capacity: number = 0
  Resigned: boolean = false
  IGaveUp: boolean = false
  AircraftTotals: UnitTrackerClass | null = null
  InfantryTotals: UnitTrackerClass | null = null
  UnitTotals: UnitTrackerClass | null = null
  BuildingTotals: UnitTrackerClass | null = null
  DestroyedAircraft: UnitTrackerClass | null = null
  DestroyedInfantry: UnitTrackerClass | null = null
  DestroyedUnits: UnitTrackerClass | null = null
  DestroyedBuildings: UnitTrackerClass | null = null
  CapturedBuildings: UnitTrackerClass | null = null
  TotalCrates: UnitTrackerClass | null = null
  AircraftFactories: number = 0
  InfantryFactories: number = 0
  UnitFactories: number = 0
  BuildingFactories: number = 0
  SpecialFactories: number = 0
  Power: number = 0
  Drain: number = 0
  Edge: number = 0 // SourceType, 1 byte
  AircraftFactory: number = 0
  InfantryFactory: number = 0
  UnitFactory: number = 0
  BuildingFactory: number = 0
  SpecialFactory: number = 0
  FlagLocation: number = 0 // TARGET
  FlagHome: number = 0 // CELL
  RemapTable: Uint8Array | null = null // 8 bits, no sign
  RemapColor: number = 0 // PlayerColorType, 1 byte
  Name: string = '' // char[12]
  UnitsKilled = new Uint32Array(10)
  UnitsLost: number = 0 // 32 bits, no sign
  BuildingsKilled = new Uint32Array(10)
  BuildingsLost: number = 0 // 32 bits, no sign
  WhoLastHurtMe: number = 0 // HousesType, 1 byte
  Regions: RegionClass[] = Array.from({ length: 324 }, () => new RegionClass())
  BlitzTime = new TCountDownTimerClass()
  NukeDest: number = 0 // CELL
  Allies: number = 0 // 32 bits, no sign
  DamageTime = new TCountDownTimerClass()
  TeamTime = new TCountDownTimerClass()
  TriggerTime = new TCountDownTimerClass()
  SpeakAttackDelay = new TCountDownTimerClass()
  SpeakPowerDelay = new TCountDownTimerClass()
  SpeakMoneyDelay = new TCountDownTimerClass()
  SpeakMaxedDelay = new TCountDownTimerClass()

  /** C++ new: null when the heap is full. The C++ then does not evaluate the arguments: where one draws a random number, the caller asks Houses.Avail() first. */
  static New(house: number): HouseClass | null {
    const object = Houses.Allocate()
    if (object === null) return null
    object.IsActive = true
    object.Construct_House(house)
    return object
  }

  Construct_House(house: number): void {
    this.Class = HouseTypeClass.As_Reference(house)
    this.IonCannon.Construct_Super(ION_CANNON_GONE_TIME, VOX_ION_READY, VOX_ION_CHARGING, VOX_ION_CHARGING, VOX_NO_POWER)
    this.AirStrike.Construct_Super(AIR_CANNON_GONE_TIME, VOX_AIRSTRIKE_READY, VOX_NONE, VOX_NOT_READY, VOX_NOT_READY)
    this.NukeStrike.Construct_Super(NUKE_GONE_TIME, VOX_NUKE_AVAILABLE, VOX_NONE, VOX_NOT_READY, VOX_NO_POWER)
    this.FreeHarvester.Set(0)
    this.BorrowedTime.Set(0)

    for (let i = HOUSE_FIRST; i < HOUSE_COUNT; i++) {
      this.UnitsKilled[i] = 0
      this.BuildingsKilled[i] = 0
    }
    this.WhoLastHurtMe = house // init this to myself

    this.IsVisionary = false
    this.IsFreeHarvester = false
    this.Blockage = 0
    this.UnitsLost = 0
    this.BuildingsLost = 0

    this.NewActiveBScan = 0
    this.ActiveBScan = 0
    this.NewActiveUScan = 0
    this.ActiveUScan = 0
    this.NewActiveIScan = 0
    this.ActiveIScan = 0
    this.NewActiveAScan = 0
    this.ActiveAScan = 0

    this.Name = 'Computer' // Default computer name.
    this.JustBuilt = STRUCT_NONE
    this.AlertTime.Set(0)
    this.IsAlerted = false
    this.IsAirstrikePending = false
    this.AircraftFactory = -1
    this.AircraftFactories = 0
    this.ActLike = this.Class.House
    this.Allies = 0
    this.AScan = 0
    this.NukeDest = 0
    this.BlitzTime.Clear()
    this.BScan = 0
    this.BuildingFactories = 0
    this.BuildingFactory = -1
    this.Capacity = 0
    this.Credits = 0
    this.CreditsSpent = 0
    this.CurBuildings = 0
    this.CurUnits = 0
    this.DamageTime.Set(DAMAGE_DELAY)
    this.Drain = 0
    this.Edge = SOURCE_NORTH
    this.FlagHome = 0
    this.FlagLocation = TARGET_NONE
    this.HarvestedCredits = 0
    HouseTriggers[house]!.length = 0
    this.IGaveUp = false
    this.InfantryFactories = 0
    this.InfantryFactory = -1
    this.InitialCredits = 0
    this.IScan = 0
    this.IsRecalcNeeded = true
    this.IsCivEvacuated = false
    this.IsDefeated = false
    this.IsDiscovered = false
    this.IsHuman = false
    this.IsMaxedOut = false
    this.IsStarted = false
    this.IsToDie = false
    this.IsToLose = false
    this.IsToWin = false
    this.Make_Ally_Housestype(house)
    this.MaxBuilding = 0
    this.MaxUnit = 0
    this.NewAScan = 0
    this.NewBScan = 0
    this.NewIScan = 0
    this.NewUScan = 0
    this.NukePieces = 0x07
    this.Power = 0
    this.RemapTable = this.Class.RemapTable
    this.RemapColor = this.Class.RemapColor
    this.Resigned = false
    this.SpeakAttackDelay.Set(1)
    this.SpeakMaxedDelay.Set(1)
    this.SpeakMoneyDelay.Set(1)
    this.SpeakPowerDelay.Set(1)
    this.SpecialFactories = 0
    this.SpecialFactory = -1
    this.TeamTime.Set(TEAM_DELAY)
    this.Tiberium = 0
    this.TriggerTime.Set(0)
    this.UnitFactories = 0
    this.UnitFactory = -1
    this.UScan = 0
    for (const region of this.Regions) region.Threat = 0

    this.AircraftTotals = New_UnitTracker(AIRCRAFT_COUNT)
    this.InfantryTotals = New_UnitTracker(INFANTRY_COUNT)
    this.UnitTotals = New_UnitTracker(UNIT_COUNT)
    this.BuildingTotals = New_UnitTracker(STRUCT_COUNT)

    this.DestroyedAircraft = New_UnitTracker(AIRCRAFT_COUNT)
    this.DestroyedInfantry = New_UnitTracker(INFANTRY_COUNT)
    this.DestroyedUnits = New_UnitTracker(UNIT_COUNT)
    this.DestroyedBuildings = New_UnitTracker(STRUCT_COUNT)

    this.CapturedBuildings = New_UnitTracker(STRUCT_COUNT)
    this.TotalCrates = New_UnitTracker(TOTAL_CRATE_TYPES) // 15 crate types
  }

  // Never: houses are never deleted
  Destruct_House(): void {
    // The C++ frees the memory of the ten counters here, and nothing else.
  }

  /** C++ delete. */
  // Never: houses are never deleted
  Delete(): void {
    this.Destruct_House()
    this.IsActive = false
    Houses.Free(this)
  }

  Begin_Production_Rttitype_Int(type: number, id: number): number {
    let result = true
    let fptr: FactoryClass | null
    const tech = Fetch_Techno_Type(type, id)
    const factory = Factory_Field(type)

    /*
    **	Check for legality of the production object type suggested.
    */
    if (factory === null) return PROD_ILLEGAL

    /*
    **	If the house is already busy producing the requested object, then
    **	return with this failure code, unless we are restarting production.
    */
    if (this[factory] !== -1) {
      fptr = Factories.Raw_Ptr(this[factory])
      if (fptr.Is_Building()) return PROD_CANT
    } else {
      fptr = FactoryClass.New()
      if (fptr === null) return PROD_CANT
      this[factory] = Factories.ID(fptr)
      result = tech !== null ? fptr.Set_Technotype_House(tech, this) : fptr.Set_Int_House(id, this)
    }

    if (result) {
      fptr.Start()

      /*
      **	Link this factory to the sidebar so that proper graphic feedback
      **	can take place.
      */
      if (G.PlayerPtr === this) {
        Map.Factory_Link(this[factory], type, id)
      }

      return PROD_OK
    }
    return PROD_CANT // An error of the original: the factory that got no object stays with the house.
  }

  Suspend_Production(type: number): number {
    const factory = Factory_Field(type)

    /*
    **	Check for legality of the production object type suggested.
    */
    if (factory === null) return PROD_ILLEGAL

    /*
    **	If there is no factory of this kind at work, then return with
    **	this failure code.
    */
    if (this[factory] === -1) return PROD_CANT

    /*
    **	Actually suspend the production.
    */
    Factories.Raw_Ptr(this[factory]).Suspend()

    /*
    **	Tell the sidebar that it needs to be redrawn because of this.
    */
    if (G.PlayerPtr === this) {
      Map.IsToRedraw_Sidebar = true
      Map.Column[0]!.IsToRedraw = true
      Map.Column[1]!.IsToRedraw = true
      Map.Flag_To_Redraw(false)
    }

    return PROD_OK
  }

  Abandon_Production(type: number): number {
    const factory = Factory_Field(type)

    /*
    **	Check for legality of the production object type suggested.
    */
    if (factory === null) return PROD_ILLEGAL

    /*
    **	If there is no factory to abandon, then return with a failure code.
    */
    if (this[factory] === -1) return PROD_CANT

    /*
    **	Fetch the factory pointer object.
    */
    const fptr = Factories.Raw_Ptr(this[factory])

    /*
    **	Tell the sidebar that it needs to be redrawn because of this.
    */
    if (G.PlayerPtr === this) {
      Map.Abandon_Production(type, this[factory])

      if (type === RTTI_BUILDINGTYPE || type === RTTI_BUILDING) {
        Map.PendingObjectPtr = null
        Map.PendingObject = null
        Map.PendingHouse = HOUSE_NONE
        Map.Set_Cursor_Shape(null)
      }
    }

    /*
    **	Abandon production of the object.
    */
    fptr.Abandon()
    fptr.Delete()
    this[factory] = -1

    return PROD_OK
  }

  Place_Object(type: number, cell: number): boolean {
    let factory: FactoryClass | null = null

    // The special weapons are no case of the C++ here.
    const field = type === RTTI_SPECIAL ? null : Factory_Field(type)
    if (field !== null && this[field] !== -1) {
      factory = Factories.Raw_Ptr(this[field])
    }

    /*
    **	Only if there is a factory active for this type, can it be "placed".
    **	In the case of a missing factory, then this request is completely bogus --
    **	ignore it. This might occur if, between two events to exit the same
    **	object, the mouse was clicked on the sidebar to start building again.
    **	The second placement event should NOT try to place the object that is
    **	just starting construction.
    */
    if (factory !== null && factory.Has_Completed()) {
      const tech = factory.Get_Object()

      if (cell === -1) {
        const pending = factory.Get_Object()
        if (pending !== null) {
          const builder = pending.Who_Can_Build_Me(false, false)

          if (builder !== null && builder.Exit_Object(pending)) {
            /*
            **	Since the object has left the factory under its own power, delete
            **	the production manager tied to this slot in the sidebar. Its job
            **	has been completed.
            */
            factory.Completed()
            this.Abandon_Production(type)
          } else {
            /*
            **	The object could not leave under it's own power. Just wait
            **	until the player tries to place the object again.
            */
            return false
          }
        }
      } else {
        if (tech !== null) {
          const builder = tech.Who_Can_Build_Me(false, false)
          if (builder !== null) {
            /*
            **	Ensures that the proximity check is performed even when the building is
            **	placed by way of a remote event.
            */
            if (tech.What_Am_I() !== RTTI_BUILDING || (tech as BuildingClass).Passes_Proximity_Check(cell)) {
              builder.Transmit_Message_Radiomessagetype_Radio(RADIO_HELLO, tech)
              if (tech.Unlimbo(Cell_Coord(cell))) {
                factory.Completed()
                this.Abandon_Production(type)

                if (G.PlayerPtr === this) {
                  Sound_Effect_Voctype_Coordinate_Int(VOC_SLAM)
                  Map.Set_Cursor_Shape(null)
                  Map.PendingObjectPtr = null
                  Map.PendingObject = null
                  Map.PendingHouse = HOUSE_NONE
                }
                return true
              } else {
                if (this === G.PlayerPtr) {
                  Speak(VOX_DEPLOY)
                }
              }
              builder.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_OVER_OUT)
            }
          }
          return false
        } else {
          // Play a bad sound here?
          return false
        }
      }
    }

    return true
  }

  Manual_Place(builder: BuildingClass | null, object: BuildingClass | null): boolean {
    if (this === G.PlayerPtr && Map.PendingObject === null && builder !== null && object !== null) {
      /*
      **	Ensures that object selection doesn't remain when
      **	building placement takes place.
      */
      Unselect_All()

      Map.Repair_Mode_Control(0)
      Map.Sell_Mode_Control(0)

      Map.PendingObject = object.Class
      Map.PendingObjectPtr = object
      Map.PendingHouse = this.Class.House

      Map.Set_Cursor_Shape(object.Occupy_List_Bool(true))
      Map.Set_Cursor_Pos(Coord_Cell(builder.Coord))
      builder.Mark(MARK_CHANGE)
      return true
    }
    return false
  }

  Special_Weapon_AI(id: number): void {
    /*
    **	Loop through all of the building objects on the map
    **	and see which ones are available.
    */
    let bestptr: BuildingClass | null = null
    let best = -1

    for (let index = 0; index < Buildings.Count(); index++) {
      const b = Buildings.Ptr(index)

      /*
      **	If the building is valid, not in limbo, not in the process of
      **	being destroyed and not our ally, then we can consider it.
      */
      if (!b.IsInLimbo && b.Strength && !this.Is_Ally_Object(b)) {
        if (b.Value() > best || best === -1) {
          best = b.Value()
          bestptr = b
        }
      }
    }

    if (bestptr !== null) {
      const cell = Coord_Cell(bestptr.Center_Coord())
      this.Place_Special_Blast(id, cell)
    }
  }

  Place_Special_Blast(id: number, cell: number): boolean {
    let launchsite: BuildingClass | null = null
    switch (id) {
      case SPC_ION_CANNON:
        if (this.IonCannon.Is_Ready()) {
          const anim = AnimClass.New(ANIM_ION_CANNON, Cell_Coord(cell))
          if (anim !== null) anim.OwnerHouse = this.Class.House
          if (this === G.PlayerPtr) {
            Map.IsTargettingMode = 0
          }
          this.IonCannon.Discharged(G.PlayerPtr === this)
          this.IsRecalcNeeded = true
        }
        break

      case SPC_NUCLEAR_BOMB:
        if (this.NukeStrike.Is_Ready()) {
          /*
          **	Search for a suitable launch site for this missile.
          */
          for (let index = 0; index < Buildings.Count(); index++) {
            const b = Buildings.Ptr(index)
            if (!b.IsInLimbo && b.House === this && b.Class.Type === STRUCT_TEMPLE) {
              launchsite = b
              break
            }
          }

          /*
          **	If a launch site was found, then proceed with the normal launch
          **	sequence.
          */
          if (launchsite !== null) {
            launchsite.Assign_Mission(MISSION_MISSILE)
            launchsite.Commence()
            this.NukeDest = cell
            this.NukePieces = 0
          } else {
            /*
            **	Only in the multiplayer version can the nuclear bomb be
            **	sent from some off screen source.
            */
            if (G.GameToPlay === GAME_NORMAL) return false

            /*
            **	Since no launch site was found, just bring the missile in
            **	directly from the North map edge.
            */
            const bullet = BulletClass.New(BULLET_NUKE_DOWN)
            if (bullet !== null) {
              const start = Cell_Coord(XY_Cell(Cell_X(cell), 0))
              bullet.Assign_Target(As_Target_Cell(cell))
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
          }
          if (this === G.PlayerPtr) {
            Map.IsTargettingMode = 0
          }
          this.NukeStrike.Discharged(this === G.PlayerPtr)
          this.IsRecalcNeeded = true
        }
        break

      case SPC_AIR_STRIKE:
        if (this.AirStrike.Is_Ready()) {
          let strike = 1
          if (G.GameToPlay === GAME_NORMAL) {
            strike = Bound(((G.BuildLevel >>> 0) / 3) | 0, 1, 3)
          } else {
            strike = Bound((G.MPlayerUnitCount / 5) | 0, 1, 3)
          }
          Create_Air_Reinforcement(this, AIRCRAFT_A10, strike, MISSION_HUNT, As_Target_Cell(cell), TARGET_NONE)
          if (this === G.PlayerPtr) {
            Map.IsTargettingMode = 0
          }
          this.AirStrike.Discharged(this === G.PlayerPtr)
          this.IsRecalcNeeded = true
        }
        break
    }
    return true
  }

  Flag_Attach_Cell_Bool(cell: number, set_home: boolean = false): boolean {
    /*
    **	Randomly decide if we're going to search cells clockwise or counter-
    **	clockwise
    */
    const clockwise = IRandom(0, 1) !== 0

    /*
    **	Only continue if this cell is a legal placement cell.
    */
    if (Map.In_Radar(cell)) {
      /*
      **	If the flag already exists, then it must be removed from the object
      **	it is attached to.
      */
      this.Flag_Remove(this.FlagLocation, set_home)

      /*
      **	Attach the flag to the cell specified. If it can't be placed, then pick
      **	a nearby cell where it can be placed.
      */
      let newcell = cell
      let rc = Map.Cell(newcell).Flag_Place(this.Class.House)
      if (!rc) {
        /*
        **	Loop for increasing distance from the desired cell.
        **	For each distance, randomly pick a starting direction.  Between
        **	this and the clockwise/counterclockwise random value, the flag
        **	should appear to be placed fairly randomly.
        */
        for (let dist = 1; dist < 32; dist++) {
          /*
          **	Clockwise search.
          */
          if (clockwise) {
            let rot = IRandom(FACING_N, FACING_NW)
            for (let fcounter = FACING_N; fcounter <= FACING_NW; fcounter++) {
              newcell = Coord_Cell(Coord_Move(Cell_Coord(cell), Facing_Dir(rot), dist * 256))
              if (Map.In_Radar(newcell) && Map.Cell(newcell).Flag_Place(this.Class.House)) {
                dist = 32
                rc = true
                break
              }
              rot++
              if (rot > FACING_NW) rot = FACING_N
            }
          } else {
            /*
            **	Counter-clockwise search
            */
            let rot = IRandom(FACING_N, FACING_NW)
            for (let fcounter = FACING_NW; fcounter >= FACING_N; fcounter--) {
              newcell = Coord_Cell(Coord_Move(Cell_Coord(cell), Facing_Dir(rot), dist * 256))
              if (Map.In_Radar(newcell) && Map.Cell(newcell).Flag_Place(this.Class.House)) {
                dist = 32
                rc = true
                break
              }
              rot--
              if (rot < FACING_N) rot = FACING_NW
            }
          }
        }
      }

      /*
      **	If we've found a spot for the flag, place the flag at the new cell.
      **	if 'set_home' is set, OR this house has no current flag home cell,
      **	mark that cell as this house's flag home cell.
      */
      if (rc) {
        this.FlagLocation = As_Target_Cell(newcell)

        if (set_home || this.FlagHome === 0) {
          Map.Cell(newcell).Overlay = OVERLAY_FLAG_SPOT
          this.FlagHome = newcell
        }
      }

      return rc
    }
    return false
  }

  Flag_Attach_Unit_Bool(object: UnitClass | null, set_home: boolean = false): boolean {
    if (object !== null && !object.IsInLimbo) {
      this.Flag_Remove(this.FlagLocation, set_home)

      /*
      **	Attach the flag to the object.
      */
      object.Flag_Attach(this.Class.House)
      this.FlagLocation = object.As_Target()
      return true
    }
    return false
  }

  Flag_Remove(target: number, set_home: boolean = false): boolean {
    let rc = false // The C++ leaves it open for a cell that is not on the map. No caller looks at it.

    if (Target_Legal(target)) {
      /*
      **	Remove the flag from a unit
      */
      const object = As_Unit(target)
      if (object !== null) {
        rc = object.Flag_Remove()
        if (rc && this.FlagLocation === target) {
          this.FlagLocation = TARGET_NONE
        }
      } else {
        /*
        **	Remove the flag from a cell
        */
        const cell = As_Cell(target)
        if (Map.In_Radar(cell)) {
          rc = Map.Cell(cell).Flag_Remove()
          if (rc && this.FlagLocation === target) {
            this.FlagLocation = TARGET_NONE
          }
        }
      }

      /*
      **	Handle the flag home cell:
      **	If 'set_home' is set, clear the home value & the cell's overlay
      */
      if (set_home) {
        if (this.FlagHome) {
          Map.Cell(this.FlagHome).Overlay = OVERLAY_NONE
          Map.Flag_Cell(this.FlagHome)
          this.FlagHome = 0
        }
      }

      return rc
    }
    return false
  }

  Init_Data(color: number, house: number, credits: number): void {
    this.Credits = this.InitialCredits = credits
    this.ActLike = house
    this.RemapColor = color
    switch (color) {
      case REMAP_YELLOW:
        this.RemapTable = RemapYellow
        this.Class.Color = 157
        this.Class.BrightColor = 5
        break

      case REMAP_RED:
        this.RemapTable = RemapRed
        this.Class.Color = 123
        this.Class.BrightColor = 127
        break

      case REMAP_AQUA:
        this.RemapTable = RemapBlueGreen
        this.Class.Color = 135
        this.Class.BrightColor = 2
        break

      case REMAP_ORANGE:
        this.RemapTable = RemapOrange
        this.Class.Color = 26
        this.Class.BrightColor = 24
        break

      case REMAP_GREEN:
        this.RemapTable = RemapGreen
        this.Class.Color = 167
        this.Class.BrightColor = 159
        break

      case REMAP_BLUE:
        this.RemapTable = RemapBlue
        this.Class.Color = 203
        this.Class.BrightColor = 201
        break
    }
  }

  Sell_Wall(cell: number): void {
    if (cell !== 0) {
      const overlay = Map.Cell(cell).Overlay

      if (overlay !== OVERLAY_NONE && Map.Cell(cell).Owner === this.Class.House) {
        const optr = OverlayTypeClass.As_Reference(overlay)

        if (optr.IsWall) {
          let cost = 0
          switch (overlay) {
            case OVERLAY_SANDBAG_WALL:
              cost = BuildingTypeClass.As_Reference(STRUCT_SANDBAG_WALL).Cost_Of()
              break

            case OVERLAY_CYCLONE_WALL:
              cost = BuildingTypeClass.As_Reference(STRUCT_CYCLONE_WALL).Cost_Of()
              break

            case OVERLAY_BRICK_WALL:
              cost = BuildingTypeClass.As_Reference(STRUCT_BRICK_WALL).Cost_Of()
              break

            case OVERLAY_BARBWIRE_WALL:
              cost = BuildingTypeClass.As_Reference(STRUCT_BARBWIRE_WALL).Cost_Of()
              break

            case OVERLAY_WOOD_WALL:
              cost = BuildingTypeClass.As_Reference(STRUCT_WOOD_WALL).Cost_Of()
              break

            default:
              cost = 0
              break
          }
          this.Refund_Money((cost / 2) | 0)
          Map.Cell(cell).Overlay = OVERLAY_NONE
          Map.Cell(cell).OverlayData = 0
          Map.Cell(cell).Owner = HOUSE_NONE
          Map.Cell(cell).Wall_Update()
          Map.Cell(cell).Recalc_Attributes()
          Map.Cell(cell).Redraw_Objects()
          ObjectClass.Detach_This_From_All(As_Target_Cell(cell), true)
        }
      }
    }
  }

  Flag_To_Die(): boolean {
    if (!this.IsToWin && !this.IsToDie && !this.IsToLose) {
      this.IsToDie = true
      this.BorrowedTime.Set(TICKS_PER_SECOND * (G.IsV107 ? 3 : 1))
    }
    return this.IsToDie
  }

  Flag_To_Win(): boolean {
    if (!this.IsToWin && !this.IsToDie && !this.IsToLose) {
      this.IsToWin = true
      this.BorrowedTime.Set(TICKS_PER_SECOND * (G.IsV107 ? 3 : 1))
    }
    return this.IsToWin
  }

  Flag_To_Lose(): boolean {
    this.IsToWin = false
    if (!this.IsToDie && !this.IsToLose) {
      this.IsToLose = true
      this.BorrowedTime.Set(TICKS_PER_SECOND * (G.IsV107 ? 3 : 1))
    }
    return this.IsToLose
  }

  Make_Ally_Housestype(house: number): void {
    if (house !== HOUSE_NONE && !this.Is_Ally_Housestype(house)) {
      /*
      **	If in normal game play but the house is defeated, then don't allow the ally
      **	key to work.
      */
      if (!G.ScenarioInit && (this.IsDefeated || house === HOUSE_JP)) return

      this.Allies = (this.Allies | (1 << house)) >>> 0

      if ((G.Debug_Flag || G.GameToPlay !== GAME_NORMAL) && !G.ScenarioInit) {
        /*
        **	Sweep through all techno objects and perform a cheeseball tarcom clear to ensure
        **	that fighting will most likely stop when the cease fire begins.
        */
        for (let index = 0; index < Logic.Count(); index++) {
          const object = Logic.Objects[index]!

          // Only a TechnoClass has an owner, so the cast is safe.
          if (!object.IsInLimbo && object.Owner() === this.Class.House) {
            const target = (object as TechnoClass).TarCom
            if (Target_Legal(target) && As_Techno(target) !== null) {
              if (this.Is_Ally_Object(As_Techno(target))) {
                ;(object as TechnoClass).TarCom = TARGET_NONE
              }
            }
          }
        }

        const buffer = sprintf(Text_String(TXT_HAS_ALLIED), this.Name, HouseClass.As_Pointer(house)!.Name)
        Messages.Add_Message(buffer, MPlayerTColors[this.RemapColor]!, MESSAGE_STYLE, 1200, 0, 0)
        Map.Flag_To_Redraw(false)
      }
    }
  }

  Make_Ally_Object(object: ObjectClass | null): void {
    if (object !== null) this.Make_Ally_Housestype(object.Owner())
  }

  Make_Enemy_Housestype(house: number): void {
    if (house !== HOUSE_NONE && this.Is_Ally_Housestype(house)) {
      const enemy = HouseClass.As_Pointer(house)
      this.Allies = (this.Allies & ~(1 << house)) >>> 0
      if (enemy !== null && enemy.Is_Ally_House(this)) {
        enemy.Allies = (enemy.Allies & ~(1 << this.Class.House)) >>> 0
      }

      if ((G.Debug_Flag || G.GameToPlay !== GAME_NORMAL) && !G.ScenarioInit) {
        const buffer = sprintf(Text_String(TXT_AT_WAR), this.Name, enemy!.Name)
        Messages.Add_Message(buffer, MPlayerTColors[this.RemapColor]!, MESSAGE_STYLE, 600, 0, 0)
        Map.Flag_To_Redraw(false)
      }
    }
  }

  Make_Enemy_Object(object: ObjectClass | null): void {
    if (object !== null) this.Make_Enemy_Housestype(object.Owner())
  }

  Is_Ally_Housestype(house: number): boolean {
    if (house !== HOUSE_NONE) {
      return ((1 << house) & this.Allies) !== 0
    }
    return false
  }

  Is_Ally_House(house: HouseClass | null): boolean {
    if (house !== null) {
      return this.Is_Ally_Housestype(house.Class.House)
    }
    return false
  }

  Is_Ally_Object(object: ObjectClass | null): boolean {
    if (object !== null) {
      return this.Is_Ally_Housestype(object.Owner())
    }
    return false
  }

  AI(): void {
    /*
    **	Reset the scan accumulation bits for the next logic pass.
    */
    this.IScan = this.NewIScan
    this.BScan = this.NewBScan
    this.UScan = this.NewUScan
    this.AScan = this.NewAScan
    this.ActiveIScan = this.NewActiveIScan
    this.ActiveBScan = this.NewActiveBScan
    this.ActiveUScan = this.NewActiveUScan
    this.ActiveAScan = this.NewActiveAScan
    this.NewIScan = 0
    this.NewBScan = 0
    this.NewUScan = 0
    this.NewAScan = 0
    this.NewActiveIScan = 0
    this.NewActiveBScan = 0
    this.NewActiveUScan = 0
    this.NewActiveAScan = 0

    /*
    **	Check to see if the house wins.
    */
    if (G.GameToPlay === GAME_NORMAL && this.IsToWin && this.BorrowedTime.Expired() && this.Blockage <= 0) {
      this.IsToWin = false
      if (this === G.PlayerPtr) {
        G.PlayerWins = true
      } else {
        // Never: only the player's house is told to win or to lose
        G.PlayerLoses = true
      }
    }

    /*
    **	Check to see if the house loses.
    */
    if (G.GameToPlay === GAME_NORMAL && this.IsToLose && this.BorrowedTime.Expired()) {
      this.IsToLose = false
      if (this === G.PlayerPtr) {
        G.PlayerLoses = true
      } else {
        // Never: only the player's house is told to win or to lose
        G.PlayerWins = true
      }
    }

    /*
    **	Check to see if all objects of this house should be blown up.
    */
    if (this.IsToDie && this.BorrowedTime.Expired()) {
      this.IsToDie = false
      this.Blowup_All()
    }

    /*
    **	Double check power values to correct illegal conditions. It is possible to
    **	get a power output of negative (one usually) as a result of damage sustained
    **	and the fixed point fractional math involved with power adjustements. If the
    **	power rating drops below zero, then make it zero.
    */
    if (G.GameToPlay === GAME_NORMAL) {
      this.Power = Math.max(this.Power, 0)
      this.Drain = Math.max(this.Drain, 0)
    }

    /*
    **	If the base has been alerted to the enemy and should be attacking, then
    **	see if the attack timer has expired. If it has, then create the attack
    **	teams.
    */
    if (this.IsAlerted && this.AlertTime.Expired()) {
      /*
      **	Adjusted to reduce maximum number of teams created.
      */
      const maxteams = Random_Pick(2, (((((G.BuildLevel - 1) >>> 0) / 3) | 0) + 1) | 0)
      for (let index = 0; index < maxteams; index++) {
        const ttype = this.Suggested_New_Team(true)
        if (ttype !== null) {
          G.ScenarioInit++
          ttype.Create_One_Of()
          G.ScenarioInit--
        }
      }
      if (Special.IsDifficult) {
        this.AlertTime.Set(TICKS_PER_MINUTE * Random_Pick(4, 10))
      } else {
        if (Special.IsEasy) {
          this.AlertTime.Set(TICKS_PER_MINUTE * Random_Pick(16, 40))
        } else {
          this.AlertTime.Set(TICKS_PER_MINUTE * Random_Pick(5, 20))
        }
      }
    }

    /*
    **	Create teams for this house if necessary.
    **	(Use the same timer for some extra capture-the-flag logic.)
    */
    if (this.TeamTime.Expired()) {
      const ttype = this.Suggested_New_Team(false)
      if (ttype !== null) {
        ttype.Create_One_Of()
      }

      /*
      **	Also use this timer to detect if someone is sitting on my flag cell.
      */
      if (Special.IsCaptureTheFlag && G.GameToPlay !== GAME_NORMAL) {
        /*
        **	If this house's flag waypoint is a valid cell, see if there's
        **	someone sitting on it.  If so, make the scatter.  If they refuse,
        **	blow them up.
        */
        if (this.FlagHome) {
          const techno = Map.Cell(this.FlagHome).Cell_Techno()
          if (techno !== null) {
            let moving = false
            techno.Scatter(0, true)

            /*
            **	If the techno doesn't have a valid NavCom, he's not moving,
            **	so blow him up.
            */
            if (techno.What_Am_I() === RTTI_INFANTRY || techno.What_Am_I() === RTTI_UNIT) {
              if (Target_Legal((techno as FootClass).NavCom)) {
                moving = true
              }
            }

            /*
            **	If the techno wasn't an infantry or unit (ie he's a building),
            **	or he refuses to move, blow him up
            */
            if (!moving) {
              let count = 0
              while (!techno.IsInLimbo && count++ < 5) {
                Explosion_Damage(techno.Center_Coord(), 0x7FFF, null, WARHEAD_HE)
              }
            }
          }
        }
      }

      /*
      **	Randomly create a Visceroid or other disastrous multiplayer object.
      **	Create the object, and use Scan_Place_Object to place the object near
      **	the center of the map.
      */
      if (G.GameToPlay !== GAME_NORMAL && this.Class.House === HOUSE_JP) {
        let rlimit: number

        // Never: there is no skirmish with dinosaurs
        if (Special.IsJurassic && G.AreThingiesEnabled) {
          rlimit = 450
        } else {
          rlimit = 1000
        }

        if (IRandom(0, rlimit) === 0) {
          let obj: UnitClass | null = null

          // Never: there is no skirmish with dinosaurs
          if (Special.IsJurassic && G.AreThingiesEnabled) {
            // The heap is asked first: when it is full, no number is drawn.
            if (Units.Avail()) obj = UnitClass.New(Random_Pick(UNIT_TRIC, UNIT_STEG), HOUSE_JP)
          } else {
            if (G.BuildLevel >>> 0 >= 7) {
              if (!(this.UScan & UNITF_VICE)) {
                obj = UnitClass.New(UNIT_VICE, HOUSE_JP)
              }
            }
          }

          if (obj !== null) {
            // The original's compiler drew for the second argument first.
            const y = Map.MapCellY + Random_Pick(0, Map.MapCellHeight - 1)
            const x = Map.MapCellX + Random_Pick(0, Map.MapCellWidth - 1)
            if (!Scan_Place_Object(obj, XY_Cell(x, y))) {
              obj.Delete()
            }
          }
        }
      }

      this.TeamTime.Set(TEAM_DELAY)
    }

    /*
    **	If there is insufficient power, then all buildings that are above
    **	half strength take a little bit of damage.
    */
    if (this.DamageTime.Expired()) {
      /*
      **	If a free harvester is to be created and the time is right, then create
      **	the harvester and clear the free harvester pending flag.
      */
      // Never: nobody gets a free harvester any more, in the original neither
      if (this.IsFreeHarvester && this.FreeHarvester.Expired()) {
        this.IsFreeHarvester = false
        Create_Special_Reinforcement(this, UnitTypeClass.As_Reference(UNIT_HARVESTER), null)
      }

      /*
      **	When the power is below required, then the buildings will take damage over
      **	time.
      */
      if (this.Power_Fraction() < 0x100) {
        for (let index = 0; index < Buildings.Count(); index++) {
          const b = Buildings.Ptr(index)

          if (b.House === this && b.Health_Ratio() > 0x080) {
            const damage = { Value: 1 }
            b.Take_Damage(damage, 0, WARHEAD_AP, null)
          }
        }
      }
      this.DamageTime.Set(DAMAGE_DELAY)
    }

    /*
    **	If there are no more buildings to sell, then automatically cancel the
    **	sell mode.
    */
    if (G.PlayerPtr === this && !this.BScan && Map.IsSellMode) {
      Map.Sell_Mode_Control(0)
    }

    /*
    **	Various base conditions may be announced to the player.
    */
    if (G.PlayerPtr === this) {
      if (this.SpeakMaxedDelay.Expired() && this.IsMaxedOut) {
        this.IsMaxedOut = false
        if (((this.Capacity - this.Tiberium) | 0) < 300 && this.Capacity > 500 && this.BScan & (STRUCTF_REFINERY | STRUCTF_CONST)) {
          Speak(VOX_NEED_MO_CAPACITY)
          this.SpeakMaxedDelay.Set(Options.Normalize_Delay(SPEAK_DELAY))
        }
      }
      if (this.SpeakPowerDelay.Expired() && this.Power_Fraction() < 0x0100) {
        if (this.BScan & STRUCTF_CONST) {
          Speak(VOX_LOW_POWER)
          this.SpeakPowerDelay.Set(Options.Normalize_Delay(SPEAK_DELAY))
        }
      }
    }

    /*
    **	If there is a flag associated with this house, then mark it to be
    **	redrawn.
    */
    if (Target_Legal(this.FlagLocation)) {
      const unit = As_Unit(this.FlagLocation)
      if (unit !== null) {
        unit.Mark(MARK_CHANGE)
      } else {
        const cell = As_Cell(this.FlagLocation)
        Map.Cell(cell).Redraw_Objects()
      }
    }

    let is_time = false

    /*
    **	Triggers are only checked every so often. If the trigger timer has expired,
    **	then set the trigger processing flag.
    */
    if (this.TriggerTime.Expired()) {
      is_time = true
      this.TriggerTime.Set(TICKS_PER_MINUTE / 10)
    }

    /*
    **	Check to see if the ion cannon should be removed from the sidebar
    **	because of outside circumstances. The advanced communications facility
    **	being destroyed is a good example of this.
    */
    if (this.IonCannon.Is_Present()) {
      if (!(this.ActiveBScan & STRUCTF_EYE) && !this.IonCannon.Is_One_Time()) {
        /*
        **	Remove the ion cannon when there is no advanced communication facility.
        **	Note that this will not remove the one time created ion cannon.
        */
        if (this.IonCannon.Remove()) {
          if (this === G.PlayerPtr) Map.Column[1]!.Flag_To_Redraw()
          this.IsRecalcNeeded = true
        }
      } else {
        /*
        **	Turn the ion cannon suspension on or off depending on the available
        **	power. Note that one time ion cannon will not be affected by this.
        */
        this.IonCannon.Suspend(this.Power_Fraction() < 0x0100)

        /*
        **	Process the ion cannon AI and if something changed that would affect
        **	the sidebar, then flag the sidebar to be redrawn.
        */
        if (this.IonCannon.AI(this === G.PlayerPtr)) {
          if (this === G.PlayerPtr) Map.Column[1]!.Flag_To_Redraw()
        }
      }

      /*
      **	The computer may decide to fire the ion cannon if it is ready.
      */
      if (this.IonCannon.Is_Ready() && !this.IsHuman) {
        this.Special_Weapon_AI(SPC_ION_CANNON)
      }
    } else {
      /*
      **	If there is no ion cannon present, but there is an advanced communcation
      **	center available, then make the ion cannon available as well.
      */
      if (
        this.ActiveBScan & STRUCTF_EYE &&
        (this.ActLike === HOUSE_GOOD || G.GameToPlay !== GAME_NORMAL) &&
        (this.IsHuman || G.GameToPlay !== GAME_NORMAL)
      ) {
        this.IonCannon.Enable(false, this === G.PlayerPtr, this.Power_Fraction() < 0x0100)

        /*
        **	Flag the sidebar to be redrawn if necessary.
        */
        if (this === G.PlayerPtr) {
          Map.Add(RTTI_SPECIAL, SPC_ION_CANNON)
          Map.Column[1]!.Flag_To_Redraw()
        }
      }
    }

    /*
    **	Check to see if the nuke strike should be removed from the sidebar
    **	because of outside circumstances. The Temple of Nod
    **	being destroyed is a good example of this.
    */
    if (this.NukeStrike.Is_Present()) {
      if (!(this.ActiveBScan & STRUCTF_TEMPLE) && (!this.NukeStrike.Is_One_Time() || G.GameToPlay === GAME_NORMAL)) {
        /*
        **	Remove the nuke strike when there is no Temple of Nod.
        **	Note that this will not remove the one time created nuke strike.
        */
        if (this.NukeStrike.Remove(true)) {
          this.IsRecalcNeeded = true
          if (this === G.PlayerPtr) Map.Column[1]!.Flag_To_Redraw()
        }
      } else {
        /*
        **	Turn the nuke strike suspension on or off depending on the available
        **	power. Note that one time nuke strike will not be affected by this.
        */
        this.NukeStrike.Suspend(this.Power_Fraction() < 0x0100)

        /*
        **	Process the nuke strike AI and if something changed that would affect
        **	the sidebar, then flag the sidebar to be redrawn.
        */
        if (this.NukeStrike.AI(this === G.PlayerPtr)) {
          if (this === G.PlayerPtr) Map.Column[1]!.Flag_To_Redraw()
        }
      }

      /*
      **	The computer may decide to fire the nuclear missile if it is ready.
      */
      if (this.NukeStrike.Is_Ready() && !this.IsHuman) {
        this.Special_Weapon_AI(SPC_NUCLEAR_BOMB)
      }
    } else {
      /*
      **	If there is no nuke strike present, but there is a Temple of Nod
      **	available, then make the nuke strike strike available.
      */
      if (this.ActiveBScan & STRUCTF_TEMPLE && this.Has_Nuke_Device() && this.IsHuman) {
        this.NukeStrike.Enable(G.GameToPlay === GAME_NORMAL, this === G.PlayerPtr)

        /*
        **	Flag the sidebar to be redrawn if necessary.
        */
        if (this === G.PlayerPtr) {
          Map.Add(RTTI_SPECIAL, SPC_NUCLEAR_BOMB)
          Map.Column[1]!.Flag_To_Redraw()
        }
      }
    }

    /*
    **	Process the airstrike AI and if something changed that would affect
    **	the sidebar, then flag the sidebar to be redrawn.
    */
    if (this.AirStrike.Is_Present()) {
      if (this.AirStrike.AI(this === G.PlayerPtr)) {
        if (this === G.PlayerPtr) Map.Column[1]!.Flag_To_Redraw()
      }

      /*
      **	The computer may decide to call in the airstrike if it is ready.
      */
      if (this.AirStrike.Is_Ready() && !this.IsHuman) {
        this.Special_Weapon_AI(SPC_AIR_STRIKE)
      }
    }

    /*
    **	Add the airstrike option if it is pending.
    */
    if (this.IsAirstrikePending) {
      this.IsAirstrikePending = false
      if (this.AirStrike.Enable(false, this === G.PlayerPtr)) {
        this.AirStrike.Forced_Charge(this === G.PlayerPtr)
        if (this === G.PlayerPtr) {
          Map.Add(RTTI_SPECIAL, SPC_AIR_STRIKE)
          Map.Column[1]!.Flag_To_Redraw()
        }
      }
    }

    /*
    **	Special win/lose check for multiplayer games; by-passes the
    **	trigger system.  We must wait for non-zero frame, because init
    **	may not properly set IScan etc for each house; you have to go
    **	through each object's AI before it will be properly set.
    */
    if (G.GameToPlay !== GAME_NORMAL && !this.IsDefeated && !this.ActiveBScan && !this.ActiveAScan && !this.UScan && !this.ActiveIScan && Frame > 0) {
      this.MPlayer_Defeated()
    }

    const triggers = HouseTriggers[this.Class.House]!
    for (let index = 0; index < triggers.length; index++) {
      const t = triggers[index]!

      /*
      **	Check for just built the building trigger event.
      */
      if (this.JustBuilt !== STRUCT_NONE) {
        if (t.Spring_Eventtype_Housestype_Long(EVENT_BUILD, this.Class.House, this.JustBuilt)) {
          this.JustBuilt = STRUCT_NONE
          continue
        }
      }

      /*
      **	Check for civilian evacuation trigger event.
      */
      if (this.IsCivEvacuated && t.Spring_Eventtype_Housestype_Long(EVENT_EVAC_CIVILIAN, this.Class.House)) {
        continue
      }

      /*
      **	Number of buildings destroyed checker.
      */
      if (t.Spring_Eventtype_Housestype_Long(EVENT_NBUILDINGS_DESTROYED, this.Class.House, this.BuildingsLost | 0)) {
        continue
      }

      /*
      **	Number of units destroyed checker.
      */
      if (t.Spring_Eventtype_Housestype_Long(EVENT_NUNITS_DESTROYED, this.Class.House, this.UnitsLost | 0)) {
        continue
      }

      /*
      **	House has been revealed trigger event.
      */
      if (this.IsDiscovered && t.Spring_Eventtype_Housestype_Long(EVENT_HOUSE_DISCOVERED, this.Class.House)) {
        this.IsDiscovered = false
        continue
      }

      /*
      **	The "all destroyed" triggers are only processed after a certain
      **	amount of safety time has expired.
      */
      if (!G.EndCountDown) {
        /*
        **	All buildings destroyed checker.
        */
        if (!this.ActiveBScan) {
          if (t.Spring_Eventtype_Housestype_Long(EVENT_BUILDINGS_DESTROYED, this.Class.House)) {
            continue
          }
        }

        /*
        **	All units destroyed checker.
        */
        if (!((this.ActiveUScan & ~UNITF_GUNBOAT) | this.IScan | (this.ActiveAScan & ~(AIRCRAFTF_TRANSPORT | AIRCRAFTF_CARGO | AIRCRAFTF_A10)))) {
          if (t.Spring_Eventtype_Housestype_Long(EVENT_UNITS_DESTROYED, this.Class.House)) {
            continue
          }
        }

        /*
        **	All buildings AND units destroyed checker.
        */
        if (
          !(
            this.ActiveBScan |
            (this.ActiveUScan & ~UNITF_GUNBOAT) |
            this.IScan |
            (this.ActiveAScan & ~(AIRCRAFTF_TRANSPORT | AIRCRAFTF_CARGO | AIRCRAFTF_A10))
          )
        ) {
          if (t.Spring_Eventtype_Housestype_Long(EVENT_ALL_DESTROYED, this.Class.House)) {
            continue
          }
        }
      }

      /*
      **	Credit check.
      */
      if (t.Spring_Eventtype_Housestype_Long(EVENT_CREDITS, this.Class.House, this.Credits)) {
        continue
      }

      /*
      **	Timeout check.
      */
      if (is_time && t.Spring_Eventtype_Housestype_Long(EVENT_TIME, this.Class.House)) {
        continue
      }

      /*
      **	All factories destroyed check.
      */
      if (
        !(this.BScan & (STRUCTF_AIRSTRIP | STRUCTF_HAND | STRUCTF_WEAP | STRUCTF_BARRACKS)) &&
        t.Spring_Eventtype_Housestype_Long(EVENT_NOFACTORIES, this.Class.House)
      ) {
        continue
      }
    }

    /*
    **	If a radar facility is not present, but the radar is active, then turn the radar off.
    **	The radar also is turned off when the power gets below 100% capacity.
    */
    if (G.PlayerPtr === this) {
      if (Map.Is_Radar_Active()) {
        if (this.BScan & (STRUCTF_RADAR | STRUCTF_EYE)) {
          if (this.Power_Fraction() < 0x0100) {
            Map.Radar_Activate(0)
          }
        } else {
          Map.Radar_Activate(0)
        }
      } else {
        if (this.BScan & (STRUCTF_RADAR | STRUCTF_EYE)) {
          if (this.Power_Fraction() >= 0x0100) {
            Map.Radar_Activate(1)
          }
        } else {
          if (Map.Is_Radar_Existing()) {
            Map.Radar_Activate(4)
          }
        }
      }
    }

    /*
    **	If the production possibilities need to be recalculated, then do so now. This must
    **	occur after the scan bits have been properly updated.
    */
    if (G.PlayerPtr === this && this.IsRecalcNeeded) {
      this.IsRecalcNeeded = false
      Map.Recalc()

      /*
      **	This placement might affect any prerequisite requirements for construction
      **	lists. Update the buildable options accordingly.
      */
      for (let index = 0; index < Buildings.Count(); index++) {
        const building = Buildings.Ptr(index)
        if (building.Owner() === this.Class.House) {
          building.Update_Specials()
          if (G.PlayerPtr === building.House) {
            building.Update_Buildables()
          }
        }
      }
    }
  }

  Can_Build_Structtype_Housestype(s: number, house: number): boolean {
    return this.Can_Build_Technotype_Housestype(BuildingTypeClass.As_Reference(s), house)
  }

  Can_Build_Infantrytype_Housestype(infantry: number, house: number): boolean {
    return this.Can_Build_Technotype_Housestype(InfantryTypeClass.As_Reference(infantry), house)
  }

  Can_Build_Unittype_Housestype(unit: number, house: number): boolean {
    return this.Can_Build_Technotype_Housestype(UnitTypeClass.As_Reference(unit), house)
  }

  Can_Build_Aircrafttype_Housestype(aircraft: number, house: number): boolean {
    return this.Can_Build_Technotype_Housestype(AircraftTypeClass.As_Reference(aircraft), house)
  }

  Can_Build_Technotype_Housestype(type: TechnoTypeClass | null, house: number): boolean {
    if (type === null || !type.IsBuildable || !((1 << house) & type.Ownable)) return false

    /*
    **	The computer can always build everthing.
    */
    if (!this.IsHuman) return true

    /*
    **	Perform some equivalency fixups for the building existance flags.
    */
    let flags = this.ActiveBScan | 0
    let pre = type.Pre | 0
    if (flags & STRUCTF_ADVANCED_POWER) flags |= STRUCTF_POWER
    if (flags & STRUCTF_HAND) flags |= STRUCTF_BARRACKS
    if (flags & STRUCTF_OBELISK) flags |= STRUCTF_ATOWER
    if (flags & STRUCTF_TEMPLE) flags |= STRUCTF_EYE
    if (flags & STRUCTF_AIRSTRIP) flags |= STRUCTF_WEAP
    if (flags & STRUCTF_SAM) flags |= STRUCTF_HELIPAD

    /*
    **	Multiplayer game uses a different legality check for building.
    */
    if (G.GameToPlay !== GAME_NORMAL || (Special.IsJurassic && G.AreThingiesEnabled)) {
      return (pre & flags) === pre && type.Level <= G.BuildLevel >>> 0
    }

    let level = G.BuildLevel | 0

    /*
    **	Special check to make the mission objective buildings the prerequisite
    **	for the stealth tank in mission #11 only.
    */
    if (house === HOUSE_BAD && type.What_Am_I() === RTTI_UNITTYPE && (type as UnitTypeClass).Type === UNIT_STANK && level === 11) {
      pre = STRUCTF_MISSION
      level = type.Scenario
    }

    /*
    **	Special case check to ensure that GDI doesn't get the bazooka guy
    **	until mission #8.
    */
    if (house === HOUSE_GOOD && type.What_Am_I() === RTTI_INFANTRYTYPE && (type as InfantryTypeClass).Type === INFANTRY_E3 && level < 7) {
      return false
    }

    /*
    **	Special check to allow GDI to build the MSAM by mission #9
    **	and no sooner.
    */
    if (house === HOUSE_GOOD && type.What_Am_I() === RTTI_UNITTYPE && (type as UnitTypeClass).Type === UNIT_MLRS && level < 9) {
      return false
    }

    /*
    **	Special case to disable the APC from the Nod player.
    */
    if (house === HOUSE_BAD && type.What_Am_I() === RTTI_UNITTYPE && (type as UnitTypeClass).Type === UNIT_APC) {
      return false
    }

    /*
    **	Ensure that the Temple of Nod cannot be built by GDI even
    **	if GDI has captured the Nod construction yard.
    */
    if (
      type.What_Am_I() === RTTI_BUILDINGTYPE &&
      ((type as BuildingTypeClass).Type === STRUCT_TEMPLE || (type as BuildingTypeClass).Type === STRUCT_OBELISK) &&
      this.Class.House === HOUSE_GOOD
    ) {
      return false
    }

    /*
    **	Ensure that the rocket launcher tank cannot be built by Nod.
    */
    if (type.What_Am_I() === RTTI_UNITTYPE && (type as UnitTypeClass).Type === UNIT_MLRS && this.Class.House === HOUSE_BAD) {
      return false
    }

    /*
    **	Ensure that the ion cannon cannot be built if
    **	Nod has captured the GDI construction yard.
    */
    if (type.What_Am_I() === RTTI_BUILDINGTYPE && (type as BuildingTypeClass).Type === STRUCT_EYE && this.Class.House === HOUSE_BAD) {
      return false
    }

    /*
    **	Nod can build the advanced power plant at scenario #12.
    */
    if (house === HOUSE_BAD && level >= 12 && type.What_Am_I() === RTTI_BUILDINGTYPE && (type as BuildingTypeClass).Type === STRUCT_ADVANCED_POWER) {
      level = type.Scenario
    }

    /*
    **	Nod cannot build a helipad in the normal game.
    */
    if (house === HOUSE_BAD && type.What_Am_I() === RTTI_BUILDINGTYPE && (type as BuildingTypeClass).Type === STRUCT_HELIPAD) {
      return false
    }

    /*
    **	GDI can build the sandbag wall only from scenario #9 onwards.
    */
    if (house === HOUSE_GOOD && level < 8 && type.What_Am_I() === RTTI_BUILDINGTYPE && (type as BuildingTypeClass).Type === STRUCT_SANDBAG_WALL) {
      return false
    }

    /*
    **	GDI has a special second training mission. Adjust the scenario level so that
    **	scenario two will still feel like scenario #1.
    */
    if (house === HOUSE_GOOD && level === 2) {
      level = 1
    }

    if (G.Debug_Cheat) level = 98 // Never: nobody can cheat
    return (pre & flags) === pre && type.Scenario <= level
  }

  Remap_Table(blushing: boolean = false, unit: boolean = false): Uint8Array | null {
    throw new Untranslated('HouseClass::Remap_Table') // drawing
  }

  Suggest_New_Object(objecttype: number): TechnoTypeClass | null {
    let techno: TechnoTypeClass | null = null

    switch (objecttype) {
      /*
      **	Unit construction is based on the rule that up to twice the number required
      **	to fill all teams will be created.
      */
      case RTTI_UNIT:
      case RTTI_UNITTYPE:
        if (this.CurUnits >>> 0 < this.MaxUnit >>> 0) {
          /*
          **	A computer controlled house will try to build a replacement
          **	harvester if possible. Never replace harvesters if the game
          **	is in easy mode.
          */
          if (!Special.IsEasy && !this.IsHuman && this.ActiveBScan & STRUCTF_REFINERY && !(this.UScan & UNITF_HARVESTER)) {
            techno = UnitTypeClass.As_Reference(UNIT_HARVESTER)
            if (techno.Scenario <= G.BuildLevel >>> 0) break
            techno = null
          }

          const counter = new Int32Array(UNIT_COUNT)
          // Never: in a skirmish the computer has no factories
          if (G.GameToPlay !== GAME_NORMAL) {
            for (let index = UNIT_FIRST; index < UNIT_COUNT; index++) {
              if (this.Can_Build_Unittype_Housestype(index, this.Class.House) && UnitTypeClass.As_Reference(index).Level <= G.BuildLevel >>> 0) {
                counter[index] = 16
              } else {
                counter[index] = 0
              }
            }
          }

          /*
          **	Build a list of the maximum of each type we wish to produce. This will be
          **	twice the number required to fill all teams.
          */
          for (let index = 0; index < Teams.Count(); index++) {
            const tptr = Teams.Ptr(index)
            const team = tptr.Class

            if (!tptr.IsFullStrength && team.House === this.Class.House) {
              for (let subindex = 0; subindex < team.ClassCount; subindex++) {
                if (team.Class[subindex]!.What_Am_I() === RTTI_UNITTYPE) {
                  counter[(team.Class[subindex] as UnitTypeClass).Type] = 1
                }
              }
            }
          }

          /*
          **	Team types that are flagged as prebuilt, will always try to produce enough
          **	to fill one team of this type regardless of whether there is a team active
          **	of that type.
          */
          for (let index = 0; index < TeamTypes.Count(); index++) {
            const team = TeamTypes.Ptr(index)
            if (team.House === this.Class.House && team.IsPrebuilt && (!team.IsAutocreate || this.IsAlerted)) {
              for (let subindex = 0; subindex < team.ClassCount; subindex++) {
                if (team.Class[subindex]!.What_Am_I() === RTTI_UNITTYPE) {
                  const subtype = (team.Class[subindex] as UnitTypeClass).Type
                  counter[subtype] = Math.max(counter[subtype]!, team.DesiredNum[subindex]!)
                }
              }
            }
          }

          /*
          **	Reduce the theoretical maximum by the actual number of objects currently
          **	in play.
          */
          for (let uindex = 0; uindex < Units.Count(); uindex++) {
            const unit = Units.Ptr(uindex)
            if (
              unit.Team === null &&
              unit.House === this &&
              unit.Mission !== MISSION_GUARD_AREA &&
              unit.Mission !== MISSION_HUNT &&
              unit.Mission !== MISSION_STICKY &&
              unit.Mission !== MISSION_SLEEP
            ) {
              counter[unit.Class.Type]!--
            }
          }

          /*
          **	Pick to build the most needed object but don't consider those object that
          **	can't be built because of scenario restrictions or insufficient cash.
          */
          let bestval = -1
          let bestcount = 0
          const bestlist = new Int8Array(UNIT_COUNT)
          for (let utype = UNIT_FIRST; utype < UNIT_COUNT; utype++) {
            if (
              counter[utype]! > 0 &&
              this.Can_Build_Unittype_Housestype(utype, this.Class.House) &&
              UnitTypeClass.As_Reference(utype).Cost_Of() <= this.Available_Money()
            ) {
              if (bestval === -1 || bestval < counter[utype]!) {
                bestval = counter[utype]!
                bestcount = 0
              }
              bestlist[bestcount++] = utype
            }
          }

          /*
          **	The unit type to build is now known. Fetch a pointer to the techno type class.
          */
          if (bestcount) {
            techno = UnitTypeClass.As_Reference(bestlist[Random_Pick(0, bestcount - 1)]!)
          }
        }
        break

      /*
      **	Infantry construction is based on the rule that up to twice the number required
      **	to fill all teams will be created.
      */
      case RTTI_INFANTRY:
      case RTTI_INFANTRYTYPE:
        if (this.CurUnits >>> 0 < this.MaxUnit >>> 0) {
          const counter = new Int32Array(INFANTRY_COUNT)
          // Never: in a skirmish the computer has no factories
          if (G.GameToPlay !== GAME_NORMAL) {
            for (let index = INFANTRY_FIRST; index < INFANTRY_COUNT; index++) {
              if (this.Can_Build_Infantrytype_Housestype(index, this.Class.House) && InfantryTypeClass.As_Reference(index).Level <= G.BuildLevel >>> 0) {
                counter[index] = 16
              } else {
                counter[index] = 0
              }
            }
          }

          /*
          **	Build a list of the maximum of each type we wish to produce. This will be
          **	twice the number required to fill all teams.
          */
          for (let index = 0; index < Teams.Count(); index++) {
            const tptr = Teams.Ptr(index)
            const team = tptr.Class

            if ((team.IsReinforcable || !tptr.IsFullStrength) && team.House === this.Class.House) {
              for (let subindex = 0; subindex < team.ClassCount; subindex++) {
                if (team.Class[subindex]!.What_Am_I() === RTTI_INFANTRYTYPE) {
                  counter[(team.Class[subindex] as InfantryTypeClass).Type]! += team.DesiredNum[subindex]! + 1
                }
              }
            }
          }

          /*
          **	Team types that are flagged as prebuilt, will always try to produce enough
          **	to fill one team of this type regardless of whether there is a team active
          **	of that type.
          */
          for (let index = 0; index < TeamTypes.Count(); index++) {
            const team = TeamTypes.Ptr(index)
            if (team.House === this.Class.House && team.IsPrebuilt && (!team.IsAutocreate || this.IsAlerted)) {
              for (let subindex = 0; subindex < team.ClassCount; subindex++) {
                if (team.Class[subindex]!.What_Am_I() === RTTI_INFANTRYTYPE) {
                  const subtype = (team.Class[subindex] as InfantryTypeClass).Type
                  counter[subtype] = Math.max(counter[subtype]!, team.DesiredNum[subindex]!)
                  counter[subtype] = Math.min(counter[subtype]!, 5)
                }
              }
            }
          }

          /*
          **	Reduce the theoretical maximum by the actual number of objects currently
          **	in play.
          */
          for (let uindex = 0; uindex < Infantry.Count(); uindex++) {
            const infantry = Infantry.Ptr(uindex)
            if (
              infantry.Team === null &&
              infantry.House === this &&
              infantry.Mission !== MISSION_GUARD_AREA &&
              infantry.Mission !== MISSION_HUNT &&
              infantry.Mission !== MISSION_STICKY &&
              infantry.Mission !== MISSION_SLEEP
            ) {
              counter[infantry.Class.Type]!--
            }
          }

          /*
          **	Pick to build the most needed object but don't consider those object that
          **	can't be built because of scenario restrictions or insufficient cash.
          */
          let bestval = -1
          let bestcount = 0
          const bestlist = new Int8Array(INFANTRY_COUNT)
          for (let utype = INFANTRY_FIRST; utype < INFANTRY_COUNT; utype++) {
            if (
              counter[utype]! > 0 &&
              this.Can_Build_Infantrytype_Housestype(utype, this.Class.House) &&
              InfantryTypeClass.As_Reference(utype).Cost_Of() <= this.Available_Money()
            ) {
              if (bestval === -1 || bestval < counter[utype]!) {
                bestval = counter[utype]!
                bestcount = 0
              }
              bestlist[bestcount++] = utype
            }
          }

          /*
          **	The infantry type to build is now known. Fetch a pointer to the techno type class.
          */
          if (bestcount) {
            techno = InfantryTypeClass.As_Reference(bestlist[Random_Pick(0, bestcount - 1)]!)
          }
        }
        break

      /*
      **	Building construction is based upon the preconstruction list.
      */
      case RTTI_BUILDING:
      case RTTI_BUILDINGTYPE:
        if (this.CurBuildings >>> 0 < this.MaxBuilding >>> 0) {
          const node = Base.Next_Buildable()
          if (node !== null) {
            techno = BuildingTypeClass.As_Reference(node.Type)
          }
        }
        break
    }
    return techno
  }

  Does_Enemy_Building_Exist(btype: number): boolean {
    const bflag = 1 << btype
    for (let index = HOUSE_FIRST; index < HOUSE_COUNT; index++) {
      const house = HouseClass.As_Pointer(index)

      if (house !== null && !this.Is_Ally_House(house) && (house.BScan & bflag) !== 0) {
        return true
      }
    }
    return false
  }

  Harvested(tiberium: number): void {
    const oldtib = this.Tiberium

    this.Tiberium = (this.Tiberium + tiberium) | 0
    if (this.Tiberium > this.Capacity) {
      this.Tiberium = this.Capacity
      this.IsMaxedOut = true
    }
    this.HarvestedCredits = (this.HarvestedCredits + tiberium) >>> 0
    this.Silo_Redraw_Check(oldtib, this.Capacity)
  }

  Available_Money(): number {
    return (this.Tiberium + this.Credits) | 0
  }

  Spend_Money(money: number): void {
    const oldtib = this.Tiberium
    if (money >>> 0 > this.Tiberium >>> 0) {
      money = (money - this.Tiberium) | 0
      this.Tiberium = 0
      this.Credits = (this.Credits - money) | 0
    } else {
      this.Tiberium = (this.Tiberium - money) | 0
    }
    this.Silo_Redraw_Check(oldtib, this.Capacity)
    this.CreditsSpent = (this.CreditsSpent + money) >>> 0 // An error of the original: without the part that was paid in Tiberium.
  }

  Refund_Money(money: number): void {
    this.Credits = (this.Credits + money) | 0
  }

  Attacked(): void {
    if (this.SpeakAttackDelay.Expired() && G.PlayerPtr!.Class.House === this.Class.House) {
      Speak(VOX_BASE_UNDER_ATTACK)
      this.SpeakAttackDelay.Set(Options.Normalize_Delay(SPEAK_DELAY))

      /*
      **	If there is a trigger event associated with being attacked, process it
      **	now.
      */
      const triggers = HouseTriggers[this.Class.House]!
      for (let index = 0; index < triggers.length; index++) {
        triggers[index]!.Spring_Eventtype_Housestype_Long(EVENT_ATTACKED, this.Class.House)
      }
    }
  }

  Adjust_Power(adjust: number): void {
    this.Power = (this.Power + adjust) | 0
  }

  Adjust_Drain(adjust: number): void {
    this.Drain = (this.Drain + adjust) | 0
  }

  Adjust_Capacity(adjust: number, inanger: boolean = false): number {
    const oldcap = this.Capacity
    let retval = 0

    this.Capacity = (this.Capacity + adjust) | 0
    this.Capacity = Math.max(this.Capacity, 0)
    if (this.Tiberium > this.Capacity) {
      retval = (this.Tiberium - this.Capacity) | 0
      this.Tiberium = this.Capacity
      if (!inanger) {
        // Never: everybody asks in anger
        this.Refund_Money(retval)
        retval = 0
      } else {
        this.IsMaxedOut = true
      }
    }
    this.Silo_Redraw_Check(this.Tiberium, oldcap)
    return retval
  }

  Power_Fraction(): number {
    if (this.Power) {
      if (this.Drain) {
        return Cardinal_To_Fixed(this.Drain, this.Power) | 0
      } else {
        return 0x0100
      }
    }
    return 0
  }

  Tiberium_Fraction(): number {
    return !this.Tiberium ? 0 : Cardinal_To_Fixed(this.Capacity, this.Tiberium) | 0
  }

  Begin_Production_Void(): void {
    this.IsStarted = true
  }

  Suggested_New_Team(alertcheck: boolean = false): TeamTypeClass | null {
    return TeamTypeClass.Suggested_New_Team(this, this.UScan | 0, this.IScan | 0, this.IsAlerted && alertcheck)
  }

  Adjust_Threat(region: number, threat: number): void {
    let neg: number

    if (threat < 0) {
      threat = -threat | 0
      neg = 1
    } else {
      neg = 0
    }

    for (let lp = 0; lp < 9; lp++) {
      this.Regions[region + ThreatRegion[lp]!]!.Adjust_Threat(threat >> ThreatShift[lp]!, neg)
    }
  }

  static Init(): void {
    Houses.Free_All()

    for (let index = HOUSE_FIRST; index < HOUSE_COUNT; index++) {
      HouseTriggers[index]!.length = 0
    }
  }

  static One_Time(): void {
    // Nothing: the C++ has its loop in a comment.
  }

  static As_Pointer(house: number): HouseClass | null {
    for (let index = 0; index < Houses.Count(); index++) {
      if (Houses.Ptr(index).Class.House === house) {
        return Houses.Ptr(index)
      }
    }
    return null
  }

  static Read_INI(buffer: string): void {
    for (let index = HOUSE_FIRST; index < HOUSE_COUNT; index++) {
      const hname = HouseTypeClass.As_Reference(index).IniName!
      let maxunit = WWGetPrivateProfileInt(hname, 'MaxUnit', EACH_UNIT_MAX, buffer)

      maxunit = Math.max(maxunit, 150)

      let maxbuilding = WWGetPrivateProfileInt(hname, 'MaxBuilding', EACH_BUILDING_MAX, buffer)

      maxbuilding = Math.max(maxbuilding, 150)

      const credits = WWGetPrivateProfileInt(hname, 'Credits', 0, buffer)

      const p = HouseClass.New(index)!

      p.MaxBuilding = maxbuilding
      p.MaxUnit = maxunit
      p.Credits = Math.imul(credits, 100)
      p.InitialCredits = p.Credits
      p.Edge = Source_From_Name(WWGetPrivateProfileString(hname, 'Edge', '', 127, buffer))
      if (p.Edge === SOURCE_NONE) {
        p.Edge = SOURCE_NORTH
      }

      if (G.GameToPlay === GAME_NORMAL) {
        const buf = WWGetPrivateProfileString(hname, 'Allies', '', 127, buffer)
        if (buf.length) {
          // As strtok does, this passes over empty parts.
          for (const tok of buf.split(/[, \t]/)) {
            if (tok !== '') p.Make_Ally_Housestype(HouseTypeClass.From_Name(tok))
          }
        } else {
          /*
          **	Special case for when no allies are specified in the INI file.
          **	The GDI side defaults to considering the neutral side to be
          **	friendly.
          */
          if (p.Class.House === HOUSE_GOOD) {
            p.Make_Ally_Housestype(HOUSE_NEUTRAL)
          }
        }
      }
    }
  }

  Detach(target: number, all: boolean): void {
    // Nothing: the C++ has its lines in comments.
  }

  Add_Nuke_Piece(piece: number = -1): void {
    if (piece === -1) {
      piece = 1
      if (!(this.NukePieces & 0x01)) {
        piece = 1
      }
      if (!(this.NukePieces & 0x02)) {
        piece = 2
      }
      if (!(this.NukePieces & 0x04)) {
        piece = 3
      }
    }
    this.NukePieces = (this.NukePieces | (1 << (piece - 1))) & 0x07
  }

  Has_Nuke_Device(): boolean {
    if (G.GameToPlay !== GAME_NORMAL || !this.IsHuman) return true
    return (this.NukePieces & 0x07) === 0x07
  }

  // Never: in a skirmish the computers play along
  Clobber_All(): void {
    for (let i = 0; i < Aircraft.Count(); i++) {
      if (Aircraft.Ptr(i).House === this) {
        Aircraft.Ptr(i).Delete()
        i--
      }
    }
    for (let i = 0; i < Units.Count(); i++) {
      if (Units.Ptr(i).House === this) {
        Units.Ptr(i).Delete()
        i--
      }
    }
    for (let i = 0; i < Infantry.Count(); i++) {
      if (Infantry.Ptr(i).House === this) {
        Infantry.Ptr(i).Delete()
        i--
      }
    }
    for (let i = 0; i < Buildings.Count(); i++) {
      if (Buildings.Ptr(i).House === this) {
        Buildings.Ptr(i).Delete()
        i--
      }
    }
    for (let i = 0; i < TeamTypes.Count(); i++) {
      if (TeamTypes.Ptr(i).House === this.Class.House) {
        TeamTypes.Ptr(i).Delete()
        i--
      }
    }
    for (let i = 0; i < Triggers.Count(); i++) {
      if (Triggers.Ptr(i).House === this.Class.House) {
        Triggers.Ptr(i).Delete()
        i--
      }
    }

    this.Delete()
  }

  Blowup_All(): void {
    /*
    **	Find everything owned by this house & blast it with a huge amount of damage
    **	at zero range.  Do units before infantry, so the units' drivers are killed
    **	too.  Using Explosion_Damage is like dropping a big bomb right on the
    **	object; it will also damage anything around it.
    */
    for (let i = 0; i < Units.Count(); i++) {
      if (Units.Ptr(i).House === this && !Units.Ptr(i).IsInLimbo) {
        const uptr = Units.Ptr(i)

        /*
        **	Some units can't be killed with one shot, so keep damaging them until
        **	they're gone.  The unit will destroy itself, and put an infantry in
        **	its place.  When the unit destroys itself, decrement 'i' since
        **	its pointer will be removed from the active pointer list.
        */
        let count = 0
        while (Units.Ptr(i) === uptr && uptr.Strength) {
          Explosion_Damage(uptr.Center_Coord(), 0x7FFF, null, WARHEAD_HE)
          count++
          if (count > 5) {
            uptr.Delete()
            break
          }
        }
        i--
      }
    }

    /*
    **	Destroy all aircraft owned by this house.
    */
    for (let i = 0; i < Aircraft.Count(); i++) {
      if (Aircraft.Ptr(i).House === this && !Aircraft.Ptr(i).IsInLimbo) {
        const aptr = Aircraft.Ptr(i)

        const damage = { Value: 0x7FFF }
        aptr.Take_Damage(damage, 0, WARHEAD_HE, null)
        if (!aptr.IsActive) {
          i--
        }
      }
    }

    /*
    **	Buildings don't delete themselves when they die; they shake the screen
    **	and begin a countdown, so don't decrement 'i' when it's destroyed.
    */
    for (let i = 0; i < Buildings.Count(); i++) {
      if (Buildings.Ptr(i).House === this && !Buildings.Ptr(i).IsInLimbo) {
        const bptr = Buildings.Ptr(i)

        let count = 0
        bptr.IsSurvivorless = true
        while (Buildings.Ptr(i) === bptr && bptr.Strength) {
          Explosion_Damage(bptr.Center_Coord(), 0x7FFF, null, WARHEAD_HE)
          count++
          if (count > 5) {
            bptr.Delete()
            break
          }
        }
      }
    }

    /*
    **	Infantry don't delete themselves when they die; they go into a death-
    **	animation sequence, so there's no need to decrement 'i' when they die.
    **	Infantry should die by different types of warheads, so their death
    **	anims aren't all synchronized.
    */
    for (let i = 0; i < Infantry.Count(); i++) {
      if (Infantry.Ptr(i).House === this && !Infantry.Ptr(i).IsInLimbo) {
        const iptr = Infantry.Ptr(i)

        let count = 0
        while (Infantry.Ptr(i) === iptr && iptr.Strength) {
          const warhead = IRandom(WARHEAD_SA, WARHEAD_FIRE)
          Explosion_Damage(iptr.Center_Coord(), 0x7FFF, null, warhead)
          if (iptr.IsActive) {
            const damage = { Value: 0x7FFF }
            iptr.Take_Damage(damage, 0, warhead)
          }

          count++
          if (count > 5) {
            iptr.Delete()
            break
          }
        }
      }
    }
  }

  MPlayer_Defeated(): void {
    /*
    **	Set the defeat flag for this house
    */
    this.IsDefeated = true

    /*
    **	Remove this house's flag & flag home cell
    */
    if (Special.IsCaptureTheFlag) {
      if (this.FlagLocation) {
        this.Flag_Remove(this.FlagLocation, true)
      } else {
        if (this.FlagHome) {
          this.Flag_Remove(this.FlagHome, true) // An error of the original: a cell in place of a target. The home is given up all the same.
        }
      }
    }

    /*
    **	If this is me:
    **	- Set MPlayerObiWan, so I can only send messages to all players, and
    **	  not just one (so I can't be obnoxiously omnipotent)
    **	- Reveal the map
    **	- Add my defeat message
    */
    if (G.PlayerPtr === this) {
      G.MPlayerObiWan = 1
      G.Debug_Unshroud = true
      Map.Flag_To_Redraw(true)

      /*
      **	Pop up a message showing that I was defeated
      */
      const txt = sprintf(Text_String(TXT_PLAYER_DEFEATED), G.MPlayerName)
      Messages.Add_Message(txt, MPlayerTColors[G.MPlayerColorIdx]!, MESSAGE_STYLE, 600, 0, 0)
      Map.Flag_To_Redraw(false)
    } else {
      /*
      **	If it wasn't me, find out who was defeated
      */
      // Never: a skirmish has one person
      if (this.IsHuman) {
        let txt = sprintf(Text_String(TXT_PLAYER_DEFEATED), Text_String(TXT_UNKNOWN))
        let id = 0
        for (let i = 0; i < G.MPlayerCount; i++) {
          const house = MPlayerHouses[i]!
          if (HouseClass.As_Pointer(house) === this) {
            txt = sprintf(Text_String(TXT_PLAYER_DEFEATED), MPlayerNames[i]!)
            id = MPlayerID[i]!
          }
        }

        Messages.Add_Message(txt, MPlayerTColors[MPlayerID_To_ColorIndex(id)]!, MESSAGE_STYLE, 600, 0, 0)
        Map.Flag_To_Redraw(false)
      }
    }

    /*
    **	Find out how many players are left alive.
    */
    let num_alive = 0
    let num_humans = 0
    for (let i = 0; i < G.MPlayerMax; i++) {
      const hptr = HouseClass.As_Pointer(HOUSE_MULTI1 + i)
      if (hptr !== null && !hptr.IsDefeated) {
        if (hptr.IsHuman) num_humans++
        num_alive++
      }
    }

    /*
    **	If all the houses left alive are allied with each other, then in reality
    **	there's only one player left:
    */
    let all_allies = true
    for (let i = 0; i < G.MPlayerMax; i++) {
      /*
      **	Get a pointer to this house
      */
      const hptr = HouseClass.As_Pointer(HOUSE_MULTI1 + i)
      if (hptr === null || hptr.IsDefeated) continue

      /*
      **	Loop through all houses; if there's one left alive that this house
      **	isn't allied with, then all_allies will be false
      */
      for (let j = 0; j < G.MPlayerMax; j++) {
        const hptr2 = HouseClass.As_Pointer(HOUSE_MULTI1 + j)
        if (hptr2 === null) continue
        if (!hptr2.IsDefeated && !hptr.Is_Ally_House(hptr2)) {
          all_allies = false
          break
        }
      }
      if (!all_allies) break
    }

    /*
    **	If all houses left are allies, set 'num_alive' to 1; game over.
    */
    if (all_allies) num_alive = 1

    /*
    **	If there's only one human player left or no humans left, the game is over:
    **	- Determine whether this player wins or loses, based on the state of the
    **	  MPlayerObiWan flag
    **	- Find all players' indices in the MPlayerScore array
    **	- Tally up scores for this game
    */
    if (num_alive === 1 || num_humans === 0) {
      if (G.PlayerPtr!.IsDefeated) {
        G.PlayerLoses = true
      } else {
        G.PlayerWins = true
      }

      /*
      **	Find each player's score index
      */
      const score_index: number[] = [] // each multi-player's index into the score array
      for (let i = 0; i < G.MPlayerCount; i++) {
        score_index[i] = -1

        /*
        **	Search for this player's name in the MPlayerScore array
        */
        // Page: test/browser/page.test.ts, several battles in a row
        for (let j = 0; j < G.MPlayerNumScores; j++) {
          if (stricmp(MPlayerNames[i]!, MPlayerScore[j]!.Name) === 0) {
            score_index[i] = j
            break
          }
        }

        /*
        **	If the index is still -1, the name wasn't found; add a new entry.
        */
        if (score_index[i] === -1) {
          if (G.MPlayerNumScores < MAX_MULTI_NAMES) {
            score_index[i] = G.MPlayerNumScores
            G.MPlayerNumScores++
          } else {
            /*
            **	For each player in the scores array, count the # of '-1' entries
            **	from this game backwards; the one with the most is the one that
            **	hasn't played the longest; replace him with this new guy.
            **
            **	An error of the original: it counts from the number of names and not of games, so it starts
            **	behind the four entries, finds something other than -1 there, and always replaces the first.
            */
            let max_index = 0
            let max_count = 0
            for (let j = 0; j < G.MPlayerNumScores; j++) {
              let count = 0
              for (let k = G.MPlayerNumScores - 1; k >= 0; k--) {
                if (MPlayerScore[j]!.Kills[k] === -1) {
                  count++
                } else {
                  break
                }
              }
              if (count > max_count) {
                max_count = count
                max_index = j
              }
            }
            score_index[i] = max_index
          }

          /*
          **	Initialize this score entry
          */
          const score = MPlayerScore[score_index[i]!]!
          score.Wins = 0
          score.Name = MPlayerNames[i]!
          for (let j = 0; j < MAX_MULTI_GAMES; j++) score.Kills[j] = -1
        }

        /*
        **	Init this player's Kills to 0 (-1 means he didn't play this round;
        **	0 means he played but got no kills).
        */
        MPlayerScore[score_index[i]!]!.Kills[G.MPlayerCurGame] = 0

        /*
        **	Init this player's color to his last-used color index
        */
        MPlayerScore[score_index[i]!]!.Color = MPlayerID_To_ColorIndex(MPlayerID[i]!)
      }

      /*
      **	Tally up the scores for this game:
      **	- For each player:
      **	  - If this player is undefeated this round, he's the winner
      **	  - Each player's Kills value is the sum of the unit's they killed
      */
      for (let i = 0; i < G.MPlayerCount; i++) {
        const hptr = HouseClass.As_Pointer(MPlayerHouses[i]!)!
        const score = MPlayerScore[score_index[i]!]!

        /*
        **	If this house was undefeated, it must have been the winner.  (If
        **	no human houses are undefeated, the computer won.)
        */
        if (!hptr.IsDefeated) {
          score.Wins++
          G.MPlayerWinner = score_index[i]!
        }

        /*
        **	Tally up all kills for this player
        */
        for (let house = HOUSE_FIRST; house < HOUSE_COUNT; house++) {
          score.Kills[G.MPlayerCurGame] = (score.Kills[G.MPlayerCurGame]! + hptr.UnitsKilled[house]!) | 0
          score.Kills[G.MPlayerCurGame] = (score.Kills[G.MPlayerCurGame]! + hptr.BuildingsKilled[house]!) | 0
        }
      }

      /*
      **	The C++ closes the connections of a game over the network here.
      */
      if (G.GameToPlay === GAME_IPX || G.GameToPlay === GAME_INTERNET) {
        G.MPlayerCount = 0
      }
    }

    /*
    **	Be sure our messages get displayed, even if we're about to exit.
    */
    Map.Render()
  }

  Silo_Redraw_Check(oldtib: number, oldcap: number): void {
    let oldratio = 0
    if (oldcap) oldratio = (Math.imul(oldtib, 5) / oldcap) | 0
    let newratio = 0
    if (this.Capacity) newratio = (Math.imul(this.Tiberium, 5) / this.Capacity) | 0

    if (oldratio !== newratio) {
      for (let index = 0; index < Buildings.Count(); index++) {
        const b = Buildings.Ptr(index)
        if (!b.IsInLimbo && b.House === this && b.Class.Type === STRUCT_STORAGE) {
          b.Mark(MARK_CHANGE)
        }
      }
    }
  }
}

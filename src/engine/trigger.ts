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

// Translated to TypeScript and changed: TRIGGER.CPP and its header.

import {
  ANIM_LZ_SMOKE, EVENT_ALL_DESTROYED, EVENT_ANY, EVENT_ATTACKED, EVENT_BUILD, EVENT_BUILDINGS_DESTROYED, EVENT_COUNT, EVENT_CREDITS, EVENT_DESTROYED, EVENT_DISCOVERED, EVENT_EVAC_CIVILIAN,
  EVENT_HOUSE_DISCOVERED, EVENT_NBUILDINGS_DESTROYED, EVENT_NOFACTORIES, EVENT_NONE, EVENT_NUNITS_DESTROYED, EVENT_PLAYER_ENTERED, EVENT_TIME, EVENT_UNITS_DESTROYED, HOUSE_BAD, HOUSE_COUNT,
  HOUSE_FIRST, HOUSE_GOOD, HOUSE_NONE, KIND_TRIGGER, MAP_CELL_TOTAL, MISSION_HUNT, RTTI_SPECIAL, SHAPE_BUFFER_SIZE, SPC_AIR_STRIKE, TARGET_MANTISSA, TICKS_PER_SECOND,
  TriggerClass_ACTION_AIRSTRIKE, TriggerClass_ACTION_ALLOWWIN, TriggerClass_ACTION_ALL_HUNT, TriggerClass_ACTION_AUTOCREATE, TriggerClass_ACTION_BEGIN_PRODUCTION, TriggerClass_ACTION_COUNT,
  TriggerClass_ACTION_CREATE_TEAM, TriggerClass_ACTION_DESTROY_TEAM, TriggerClass_ACTION_DESTROY_XXXX, TriggerClass_ACTION_DESTROY_YYYY, TriggerClass_ACTION_DESTROY_ZZZZ, TriggerClass_ACTION_DZ,
  TriggerClass_ACTION_ION, TriggerClass_ACTION_LOSE, TriggerClass_ACTION_NONE, TriggerClass_ACTION_NUKE, TriggerClass_ACTION_REINFORCEMENTS, TriggerClass_ACTION_WIN, TriggerClass_ACTION_WINLOSE,
  TriggerClass_SEMIPERSISTANT, TriggerClass_VOLATILE,
  AnimClass, Buildings, CellTriggers, Cell_Coord, Do_Reinforcements, G, HouseClass, HouseTriggers, HouseTypeClass, Houses, Infantry, Map, TeamTypeClass, Terrains, Triggers, Units, Waypoint,
  WWGetPrivateProfileEntries, WWGetPrivateProfileString, atoi, type ObjectClass, type TechnoClass,
} from './all.ts'

/** By EventType + 1. */
const EventText: readonly string[] = [
  'None',
  'Player Enters',
  'Discovered',
  'Attacked',
  'Destroyed',
  'Any',
  'House Discov.',
  'Units Destr.',
  'Bldgs Destr.',
  'All Destr.',
  'Credits',
  'Time',
  '# Bldgs Dstr.',
  '# Units Dstr.',
  'No Factories',
  'Civ. Evac.',
  'Built It',
]

/** By TriggerClass_ActionType + 1. */
const ActionText: readonly string[] = [
  'None',
  'Win',
  'Lose',
  'Production',
  'Create Team',
  'Dstry Teams',
  'All to Hunt',
  'Reinforce.',
  "DZ at 'Z'",
  'Airstrike',
  'Nuclear Missile',
  'Ion Cannon',
  "Dstry Trig 'XXXX'",
  "Dstry Trig 'YYYY'",
  "Dstry Trig 'ZZZZ'",
  'Autocreate',
  'Cap=Win/Des=Lose',
  'Allow Win',
]

/** The triggers that sprang, as `<ID> <Name>`. The judge reads and empties it; the game does not use it. */
export const Sprung: string[] = []

/** C++ `stricmp(a, b) == 0`: only the letters A to Z have two cases. */
const Same_Name = (a: string, b: string): boolean => Lower(a) === Lower(b)
const Lower = (text: string): string => text.replace(/[A-Z]/g, (letter) => letter.toLowerCase())

export class TriggerClass {
  /*
  **	This is the pointer to the team that gets created or destroyed when
  **	a team-related trigger goes off, or for reinforcements. The house
  **	for reinforcements is determined by the house for that team.
  */
  Team: TeamTypeClass | null = null

  /*
  **	If this trigger object is active, then this flag will be true. Trigger
  **	objects that are not active are either not yet created or have been
  **	deleted after fulfilling their action.
  */
  IsActive: boolean = false

  /*
  **	This flag controls whether the trigger destroys itself after it goes
  **	off.
  **	0 = trigger destroys itself immediately after going off, and removes
  **	    itself from all objects it's attached to
  **	1 = trigger is "Semi-Persistent"; it maintains a count of all objects
  **	    it's attached to, and only actually "springs" after its been
  **	    triggered from all the objects; then, it removes itself.
  **	2 = trigger is Fully Persistent; it just won't go away.
  */
  IsPersistant: number = 0 // PersistantType, 1 byte

  /*
  **	This value tells how many objects or cells this trigger is attached
  **	to.  The Read_INI routine for all classes that point to a trigger must
  **	increment this value!
  */
  AttachCount: number = 0

  Event: number = 0 // EventType, 1 byte
  Action: number = 0 // ActionType, 1 byte

  /*
  **	For house-specific events, this is the house for that event.
  */
  House: number = 0 // HousesType, 1 byte

  /*
  **	For credit-related triggers, this is the number of credits that
  **	generate the trigger. For time-based triggers, this is the number
  **	of minutes that must elapse.
  */
  Data: number = 0
  DataCopy: number = 0

  /** Up to 4 characters. */
  Name: string = '' // char[5]

  /** C++ new: null when the heap is full. */
  static New(): TriggerClass | null {
    const object = Triggers.Allocate()
    if (object === null) return null
    object.IsActive = true
    object.Construct_Trigger()
    return object
  }

  Construct_Trigger(): void {
    this.IsPersistant = TriggerClass_VOLATILE
    this.AttachCount = 0
    this.Event = EVENT_NONE
    this.Action = TriggerClass_ACTION_NONE
    this.House = HOUSE_NONE
    this.DataCopy = this.Data = 0
    this.Name = ''
    this.Team = null
  }

  /** Updates the house blockage value if necessary. */
  Destruct_Trigger(): void {
    if (G.GameActive && this.House !== HOUSE_NONE && this.Action === TriggerClass_ACTION_ALLOWWIN) {
      if (Houses.Ptr(this.House).Blockage) Houses.Ptr(this.House).Blockage--
      Houses.Ptr(this.House).BorrowedTime.Set(TICKS_PER_SECOND * 4)
    }
  }

  /** C++ delete. */
  Delete(): void {
    this.Destruct_Trigger()
    this.IsActive = false
    Triggers.Free(this)
  }

  static Init(): void {
    Triggers.Free_All()
  }

  /**
   * For events of an object: performs the action if the event is the one that the trigger waits for. True when it did, whether the trigger is gone afterwards
   * or not. The action can delete this trigger: its fields then keep their values until the place in the heap is given out again, as in the original.
   */
  Spring_Eventtype_Object(event: number, obj: ObjectClass | null): boolean {
    /*
    **	If this is not the event for this trigger, just return.
    */
    if (event !== this.Event && this.Event !== EVENT_ANY) {
      return false
    }

    /*
    **	If time-based, decrement the minute counter; return if it's not time yet
    */
    // Never: the time springs only triggers of a house
    if (this.Event === EVENT_TIME) {
      this.Data = (this.Data - 1) | 0
      if (this.Data > 0) {
        return false
      }
      this.Data = this.DataCopy
    }

    /*
    **	Semi-persistant trigger: first detach it from the calling object, then
    **	see if this is the last object we're attached to; if so, the trigger
    **	will spring.
    */
    if (this.IsPersistant === TriggerClass_SEMIPERSISTANT) {
      obj!.Trigger = null

      this.AttachCount--

      /*
      ** If we're attached to more objects, don't spring; otherwise, spring.
      ** And, mark ourselves as volatile so we'll completely remove ourselves
      ** from the game after we go off.
      */
      if (this.AttachCount > 0) {
        return false
      } else {
        this.IsPersistant = TriggerClass_VOLATILE
      }
    }

    /*
    **	Otherwise, take an appropriate action.
    */
    Sprung.push(`${Triggers.ID(this)} ${this.Name}`)
    let success = true
    switch (this.Action) {
      case TriggerClass_ACTION_NUKE:
        HouseClass.As_Pointer(HOUSE_BAD)!.NukeStrike.Enable(true, false)
        HouseClass.As_Pointer(HOUSE_BAD)!.NukeStrike.Forced_Charge(G.PlayerPtr!.Class.House === HOUSE_BAD)
        break

      case TriggerClass_ACTION_ION:
        HouseClass.As_Pointer(HOUSE_GOOD)!.IonCannon.Enable(true, false)
        HouseClass.As_Pointer(HOUSE_GOOD)!.IonCannon.Forced_Charge(G.PlayerPtr!.Class.House === HOUSE_GOOD)
        break

      case TriggerClass_ACTION_WINLOSE:
        switch (event) {
          case EVENT_DESTROYED:
            if (!G.PlayerPtr!.IsToWin || G.PlayerPtr!.Blockage > 0) G.PlayerPtr!.Flag_To_Lose()
            success = true
            break

          case EVENT_PLAYER_ENTERED:
            if (!G.PlayerPtr!.IsToLose) G.PlayerPtr!.Flag_To_Win()
            success = true
            break

          default:
            success = false
            break
        }
        break

      case TriggerClass_ACTION_DESTROY_XXXX:
        Destroy_Trigger('XXXX')
        break

      case TriggerClass_ACTION_DESTROY_YYYY:
        Destroy_Trigger('YYYY')
        break

      case TriggerClass_ACTION_DESTROY_ZZZZ:
        Destroy_Trigger('ZZZZ')
        break

      case TriggerClass_ACTION_AIRSTRIKE:
        G.PlayerPtr!.IsAirstrikePending = true
        break

      case TriggerClass_ACTION_DZ:
        AnimClass.New(ANIM_LZ_SMOKE, Cell_Coord(Waypoint[25]!))
        break

      case TriggerClass_ACTION_NONE:
        break

      case TriggerClass_ACTION_WIN:
        G.PlayerPtr!.Flag_To_Win()
        break

      case TriggerClass_ACTION_LOSE:
        G.PlayerPtr!.Flag_To_Lose()
        break

      case TriggerClass_ACTION_BEGIN_PRODUCTION:
        HouseClass.As_Pointer(this.House)!.Begin_Production_Void()
        break

      case TriggerClass_ACTION_AUTOCREATE:
        if (obj !== null && obj.Is_Techno()) {
          (obj as TechnoClass).House.IsAlerted = true
        }
        break

      case TriggerClass_ACTION_CREATE_TEAM:
        if (this.Team !== null) {
          G.ScenarioInit++
          this.Team.Create_One_Of()
          G.ScenarioInit--
        }
        break

      case TriggerClass_ACTION_DESTROY_TEAM:
        if (this.Team !== null) {
          this.Team.Destroy_All_Of()
        }
        break

      case TriggerClass_ACTION_REINFORCEMENTS:
        if (this.Team !== null) {
          success = Do_Reinforcements(this.Team)
        }
        break

      case TriggerClass_ACTION_ALL_HUNT:
        Do_All_To_Hunt()
        break

      default:
        break
    }

    // Never: the time springs only triggers of a house
    if (!success && this.Event === EVENT_TIME) this.Data = 1

    /*
    **	Remove trigger from the game.
    */
    if (success && this.IsPersistant === TriggerClass_VOLATILE) {
      this.Remove()
    }

    return true
  }

  /** The same for events of a cell. Several actions differ from those of the other two. */
  Spring_Eventtype_Cell(event: number, cell: number): boolean {
    /*
    **	If this is not the event for this trigger, just return.
    */
    if (event !== this.Event) {
      return false
    }

    /*
    **	If time-based, decrement the minute counter; return if it's not time yet
    */
    // Never: the time springs only triggers of a house
    if (this.Event === EVENT_TIME) {
      this.Data = (this.Data - 1) | 0
      if (this.Data > 0) {
        return false
      }
      this.Data = this.DataCopy
    }

    /*
    **	Semi-persistant trigger: first detach it from the calling cell, then
    **	see if this is the last cell we're attached to; if so, the trigger
    **	will spring.
    */
    if (this.IsPersistant === TriggerClass_SEMIPERSISTANT) {
      Map.Cell(cell).IsTrigger = false

      this.AttachCount--

      /*
      ** If we're attached to more cells, don't spring; otherwise, spring.
      ** And, mark ourselves as volatile so we'll completely remove ourselves
      ** from the game after we go off.
      */
      if (this.AttachCount > 0) {
        return false
      } else {
        this.IsPersistant = TriggerClass_VOLATILE
      }
    }

    /*
    **	Otherwise, take an appropriate action.
    */
    Sprung.push(`${Triggers.ID(this)} ${this.Name}`)
    let success = true
    switch (this.Action) {
      case TriggerClass_ACTION_NUKE:
        HouseClass.As_Pointer(HOUSE_BAD)!.NukeStrike.Enable(true, false)
        HouseClass.As_Pointer(HOUSE_BAD)!.NukeStrike.Forced_Charge(G.PlayerPtr!.Class.House === HOUSE_BAD)
        break

      case TriggerClass_ACTION_ION:
        HouseClass.As_Pointer(HOUSE_GOOD)!.IonCannon.Enable(true, false)
        HouseClass.As_Pointer(HOUSE_GOOD)!.IonCannon.Forced_Charge(G.PlayerPtr!.Class.House === HOUSE_GOOD)
        break

      case TriggerClass_ACTION_AUTOCREATE:
        for (let index = 0; index < Houses.Count(); index++) {
          Houses.Ptr(index).IsAlerted = true
        }
        break

      case TriggerClass_ACTION_DESTROY_XXXX:
        Destroy_Trigger('XXXX')
        break

      case TriggerClass_ACTION_DESTROY_YYYY:
        Destroy_Trigger('YYYY')
        break

      case TriggerClass_ACTION_DESTROY_ZZZZ:
        Destroy_Trigger('ZZZZ')
        break

      case TriggerClass_ACTION_AIRSTRIKE:
        HouseClass.As_Pointer(this.House)!.AirStrike.Enable(false, true)
        if (this.House === G.PlayerPtr!.Class.House) {
          G.PlayerPtr!.AirStrike.Forced_Charge(true)
          Map.Add(RTTI_SPECIAL, SPC_AIR_STRIKE)
          Map.Column[1]!.Flag_To_Redraw()
        }
        break

      case TriggerClass_ACTION_DZ:
        AnimClass.New(ANIM_LZ_SMOKE, Cell_Coord(Waypoint[25]!))
        break

      case TriggerClass_ACTION_NONE:
        break

      case TriggerClass_ACTION_WIN:
        G.PlayerPtr!.Flag_To_Win()
        break

      case TriggerClass_ACTION_LOSE:
        G.PlayerPtr!.Flag_To_Lose()
        break

      case TriggerClass_ACTION_BEGIN_PRODUCTION:
        if (G.PlayerPtr!.Class.House === HOUSE_GOOD) {
          HouseClass.As_Pointer(HOUSE_BAD)!.Begin_Production_Void()
        } else {
          HouseClass.As_Pointer(HOUSE_GOOD)!.Begin_Production_Void()
        }
        break

      case TriggerClass_ACTION_CREATE_TEAM:
        if (this.Team !== null) {
          G.ScenarioInit++
          this.Team.Create_One_Of()
          G.ScenarioInit--
        }
        break

      case TriggerClass_ACTION_DESTROY_TEAM:
        if (this.Team !== null) {
          this.Team.Destroy_All_Of()
        }
        break

      case TriggerClass_ACTION_REINFORCEMENTS:
        if (this.Team !== null) {
          success = Do_Reinforcements(this.Team)
        }
        break

      case TriggerClass_ACTION_ALL_HUNT:
        Do_All_To_Hunt()
        break

      default:
        break
    }

    // Never: the time springs only triggers of a house
    if (!success && this.Event === EVENT_TIME) this.Data = 1

    /*
    **	Remove trigger from the game.
    */
    if (success && this.IsPersistant === TriggerClass_VOLATILE) {
      this.Remove()
    }

    return true
  }

  /** The same for events of a house. `data` is the house's credits, the number of its losses or the building that it built, depending on the event. */
  Spring_Eventtype_Housestype_Long(event: number, house: number, data: number = 0): boolean {
    /*
    **	If this is not the event for this trigger, just return.
    */
    if (event !== this.Event || house !== this.House) {
      return false
    }

    /*
    **	If credits-based, check 'data'
    */
    if (this.Event === EVENT_CREDITS && data < this.Data) {
      return false
    }

    /*
    **	Building event check to ensure that the building number matches.
    */
    if (this.Event === EVENT_BUILD && data !== this.Data) {
      return false
    }

    /*
    **	Number of objects destroyed checker. If the data supplied indicates that
    **	the correct number of objects have been destroyed, then this trigger
    **	will succeed.
    */
    if (this.Event === EVENT_NBUILDINGS_DESTROYED || this.Event === EVENT_NUNITS_DESTROYED) {
      if (data < this.Data) {
        return false
      }
    }

    /*
    **	If time-based, decrement the minute counter; return if it's not time yet
    */
    if (this.Event === EVENT_TIME) {
      this.Data = (this.Data - 1) | 0
      if (this.Data > 0) {
        return false
      }
      this.Data = this.DataCopy
    }

    /*
    **	The trigger has gone off; take appropriate action
    */
    Sprung.push(`${Triggers.ID(this)} ${this.Name}`)
    let success = true
    switch (this.Action) {
      case TriggerClass_ACTION_NUKE:
        HouseClass.As_Pointer(HOUSE_BAD)!.NukeStrike.Enable(true, false)
        HouseClass.As_Pointer(HOUSE_BAD)!.NukeStrike.Forced_Charge(G.PlayerPtr!.Class.House === HOUSE_BAD)
        break

      case TriggerClass_ACTION_ION:
        HouseClass.As_Pointer(HOUSE_GOOD)!.IonCannon.Enable(true, false)
        HouseClass.As_Pointer(HOUSE_GOOD)!.IonCannon.Forced_Charge(G.PlayerPtr!.Class.House === HOUSE_GOOD)
        break

      /*
      **	This will remove a blockage to the win condition. No action need
      **	be performed here since the act of deleting the trigger will
      **	remove the blockage.
      */
      case TriggerClass_ACTION_ALLOWWIN:
        break

      case TriggerClass_ACTION_AUTOCREATE:
        HouseClass.As_Pointer(this.House)!.IsAlerted = true
        break

      case TriggerClass_ACTION_DESTROY_XXXX:
        Destroy_Trigger('XXXX')
        break

      case TriggerClass_ACTION_DESTROY_YYYY:
        Destroy_Trigger('YYYY')
        break

      case TriggerClass_ACTION_DESTROY_ZZZZ:
        Destroy_Trigger('ZZZZ')
        break

      case TriggerClass_ACTION_AIRSTRIKE:
        G.PlayerPtr!.AirStrike.Enable(false, true)
        if (this.House === G.PlayerPtr!.Class.House) {
          G.PlayerPtr!.AirStrike.Forced_Charge(true)
          Map.Add(RTTI_SPECIAL, SPC_AIR_STRIKE)
          Map.Column[1]!.Flag_To_Redraw()
        }
        break

      case TriggerClass_ACTION_NONE:
        break

      case TriggerClass_ACTION_DZ:
        AnimClass.New(ANIM_LZ_SMOKE, Cell_Coord(Waypoint[25]!))
        break

      case TriggerClass_ACTION_WIN:
        G.PlayerPtr!.Flag_To_Win()
        break

      case TriggerClass_ACTION_LOSE:
        G.PlayerPtr!.Flag_To_Lose()
        break

      case TriggerClass_ACTION_BEGIN_PRODUCTION:
        HouseClass.As_Pointer(this.House)!.Begin_Production_Void()
        break

      case TriggerClass_ACTION_CREATE_TEAM:
        if (this.Team !== null) {
          G.ScenarioInit++
          this.Team.Create_One_Of()
          G.ScenarioInit--
        }
        break

      case TriggerClass_ACTION_DESTROY_TEAM:
        if (this.Team !== null) {
          this.Team.Destroy_All_Of()
        }
        break

      case TriggerClass_ACTION_REINFORCEMENTS:
        if (this.Team !== null) {
          success = Do_Reinforcements(this.Team)
        }
        break

      case TriggerClass_ACTION_ALL_HUNT:
        Do_All_To_Hunt()
        break

      default:
        break
    }

    if (!success && this.Event === EVENT_TIME) this.Data = 1

    /*
    **	Remove trigger from the game.
    */
    if (success && this.IsPersistant === TriggerClass_VOLATILE) {
      this.Remove()
    }

    return true
  }

  /** Takes the trigger from everything it is attached to, and deletes it. */
  Remove(): boolean {
    /*
    **	Loop through all cells; remove any reference to this trigger
    */
    for (let cell = 0; cell < MAP_CELL_TOTAL; cell++) {
      if (Map.Cell(cell).IsTrigger) {
        if (CellTriggers[cell] === this) {
          Map.Cell(cell).IsTrigger = false
          CellTriggers[cell] = null
        }
      }
    }

    /*
    **	Loop through all objects, removing any reference to this trigger
    */
    for (let index = 0; index < Infantry.Count(); index++) {
      if (Infantry.Ptr(index).Trigger === this) {
        Infantry.Ptr(index).Trigger = null
      }
    }
    for (let index = 0; index < Buildings.Count(); index++) {
      if (Buildings.Ptr(index).Trigger === this) {
        Buildings.Ptr(index).Trigger = null
      }
    }
    for (let index = 0; index < Units.Count(); index++) {
      if (Units.Ptr(index).Trigger === this) {
        Units.Ptr(index).Trigger = null
      }
    }
    for (let index = 0; index < Terrains.Count(); index++) {
      if (Terrains.Ptr(index).Trigger === this) {
        Terrains.Ptr(index).Trigger = null
      }
    }

    /*
    **	Remove this trigger from any house list it's in.
    */
    for (let h: number = HOUSE_FIRST; h < HOUSE_COUNT; h++) {
      const index = HouseTriggers[h]!.indexOf(this)
      if (index !== -1) HouseTriggers[h]!.splice(index, 1)
    }

    this.Delete()

    return true
  }

  /**
   * `Triggername = Eventname, Actionname, Data, Housename, TeamName, IsPersistant`. The types of teams have to be there already.
   * The cells and objects that a trigger is attached to are read with the map and with these objects.
   */
  static Read_INI(buffer: string | null): void {
    const len = buffer!.length + 2

    for (const name of WWGetPrivateProfileEntries(TriggerClass.INI_Name(), SHAPE_BUFFER_SIZE - len, buffer!)) {
      /*
      **	Create a new trigger.
      */
      const trigger = TriggerClass.New()!

      trigger.Set_Name(name)

      /*
      **	Fill in the trigger. For an entry without a value the C++ takes what the one before left in its buffer, and crashes at the missing number.
      */
      trigger.Fill_In(name, WWGetPrivateProfileString(TriggerClass.INI_Name(), name, null, 127, buffer!))

      /*
      **	Add 'trigger' to the House's list.
      */
      if (trigger.House !== HOUSE_NONE) {
        if (trigger.Action === TriggerClass_ACTION_ALLOWWIN) HouseClass.As_Pointer(trigger.House)!.Blockage++
        HouseTriggers[trigger.House]!.push(trigger)
        trigger.AttachCount++
      }
    }
  }

  Fill_In(name: string | null, entry: string | null): void {
    /** strtok(NULL, ","), which passes over empty parts. */
    const tokens = entry!.split(',').filter((token) => token !== '')
    const strtok = (): string | null => tokens.shift() ?? null

    /*
    **	Set its name.
    */
    this.Set_Name(name)

    /*
    **	1st token: Event.
    */
    this.Event = TriggerClass.Event_From_Name(strtok())

    /*
    **	2nd token: Action.
    */
    this.Action = TriggerClass.Action_From_Name(strtok())

    /*
    **	3rd token: Data.
    */
    this.DataCopy = this.Data = atoi(strtok()!)

    /*
    **	4th token: House.
    */
    this.House = HouseTypeClass.From_Name(strtok())
    if (this.House === HOUSE_NONE && this.Event === EVENT_PLAYER_ENTERED) {
      this.House = G.PlayerPtr!.Class.House
    }

    /*
    **	5th token: Team.
    */
    this.Team = TeamTypeClass.As_Pointer(strtok())

    /*
    ** 6th token: IsPersistant.  This token was added later, so we must check
    ** for its existence.
    */
    const p = strtok()
    if (p !== null) {
      this.IsPersistant = atoi(p) & 0xFF
    } else {
      this.IsPersistant = TriggerClass_VOLATILE
    }
  }

  static INI_Name(): string {
    return 'Triggers'
  }

  static As_Pointer(name: string | null): TriggerClass | null {
    if (name === null) {
      return null
    }

    for (let i = 0; i < Triggers.Count(); i++) {
      const trigger = Triggers.Ptr(i)

      if (Same_Name(name, trigger.Name)) {
        return trigger
      }
    }

    return null
  }

  Get_Name(): string {
    return this.Name
  }

  Set_Name(buf: string | null): void {
    this.Name = buf!.slice(0, 4)
  }

  /** Build_Target() of TARGET.H, written out. */
  // Never: nobody aims at a trigger
  As_Target(): number {
    return ((KIND_TRIGGER << TARGET_MANTISSA) | Triggers.ID(this)) & 0xFFFF
  }

  /** Whether the event must be attached to an object. */
  static Event_Need_Object(event: number): boolean {
    switch (event) {
      case EVENT_PLAYER_ENTERED:
      case EVENT_DISCOVERED:
      case EVENT_ATTACKED:
      case EVENT_DESTROYED:
      case EVENT_ANY:
        return true
    }
    return false
  }

  static Event_Need_House(event: number): boolean {
    switch (event) {
      case EVENT_PLAYER_ENTERED:
      case EVENT_HOUSE_DISCOVERED:
      case EVENT_UNITS_DESTROYED:
      case EVENT_BUILDINGS_DESTROYED:
      case EVENT_ALL_DESTROYED:
      case EVENT_CREDITS:
      case EVENT_TIME:
      case EVENT_NBUILDINGS_DESTROYED:
      case EVENT_NUNITS_DESTROYED:
      case EVENT_NOFACTORIES:
      case EVENT_EVAC_CIVILIAN:
      case EVENT_BUILD:
        return true
    }
    return false
  }

  static Event_Need_Data(event: number): boolean {
    switch (event) {
      case EVENT_CREDITS:
      case EVENT_TIME:
      case EVENT_NBUILDINGS_DESTROYED:
      case EVENT_NUNITS_DESTROYED:
      case EVENT_BUILD:
        return true
    }
    return false
  }

  static Action_Need_Team(action: number): boolean {
    switch (action) {
      case TriggerClass_ACTION_CREATE_TEAM:
      case TriggerClass_ACTION_DESTROY_TEAM:
      case TriggerClass_ACTION_REINFORCEMENTS:
        return true
    }
    return false
  }

  static Event_From_Name(name: string | null): number {
    if (name === null) {
      return EVENT_NONE
    }

    for (let i: number = EVENT_NONE; i < EVENT_COUNT; i++) {
      if (Same_Name(name, EventText[i + 1]!)) {
        return i
      }
    }

    return EVENT_NONE // Never: no mission of the discs has an unknown name
  }

  static Name_From_Event(event: number): string {
    return EventText[event + 1]!
  }

  static Action_From_Name(name: string | null): number {
    if (name === null) {
      return TriggerClass_ACTION_NONE
    }

    for (let i: number = TriggerClass_ACTION_NONE; i < TriggerClass_ACTION_COUNT; i++) {
      if (Same_Name(name, ActionText[i + 1]!)) {
        return i
      }
    }

    return TriggerClass_ACTION_NONE // Never: no mission of the discs has an unknown name
  }

  static Name_From_Action(action: number): string {
    return ActionText[action + 1]!
  }
}

/** Removes the first trigger of this name. Remove() has deleted it already when the C++ deletes it: so its destructor runs twice, and a house can lose two blockages. */
function Destroy_Trigger(name: string): void {
  const trig = TriggerClass.As_Pointer(name)
  if (trig !== null) {
    trig.Remove()
    trig.Delete()
  }
}

/** This trigger action will cause the computer units and infantry to go into hunt mode. */
function Do_All_To_Hunt(): void {
  for (let index = 0; index < Units.Count(); index++) {
    const unit = Units.Ptr(index)

    if (!unit.House.IsHuman && unit.IsDown && !unit.IsInLimbo) {
      if (unit.Team !== null) unit.Team.Remove(unit)
      unit.Assign_Mission(MISSION_HUNT)
    }
  }

  for (let index = 0; index < Infantry.Count(); index++) {
    const infantry = Infantry.Ptr(index)

    if (!infantry.House.IsHuman && infantry.IsDown && !infantry.IsInLimbo) {
      if (infantry.Team !== null) infantry.Team.Remove(infantry)
      infantry.Assign_Mission(MISSION_HUNT)
    }
  }
}

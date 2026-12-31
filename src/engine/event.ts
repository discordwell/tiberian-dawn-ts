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

// Translated to TypeScript and changed: EVENT.CPP and its header.
//
// Orders that only a game of several machines gives have no code here: FRAMESYNC, MESSAGE, FRAMEINFO, TIMING and PROCESS_TIME.
// EventLength and EventNames serve the network and the debug output.

import {
  EventClass_ABANDON, EventClass_ALLY, EventClass_ANIMATION, EventClass_DESTRUCT, EventClass_EMPTY, EventClass_EXIT, EventClass_GAMESPEED, EventClass_IDLE, EventClass_MEGAMISSION, EventClass_OPTIONS,
  EventClass_PLACE, EventClass_PRIMARY, EventClass_PRODUCE, EventClass_REPAIR, EventClass_RESPONSE_TIME, EventClass_SCATTER, EventClass_SELL, EventClass_SPECIAL, EventClass_SPECIAL_PLACE,
  EventClass_SUSPEND, HOUSE_NONE, MISSION_GUARD_AREA, RADIO_OVER_OUT, RTTI_AIRCRAFT, RTTI_INFANTRY, RTTI_UNIT, SDLG_OPTIONS, TARGET_NONE, THEME_NONE, TPF_6PT_GRAD, TPF_FULLSHADOW, TPF_USE_GRAD_PAL,
  TXT_SPECIAL_WARNING, VOX_CONTROL_EXIT,
  AnimClass, As_Building, As_Cell, As_Object, As_Techno, Frame, G, Houses, Is_Target_Cell, Map, Messages, MPlayerTColors, Options, Speak, Special, SpecialClass, Stop_Speaking, Target_Legal, Text_String, Theme,
  type FootClass,
} from './all.ts'

/**
 * The union EventClass::Data as one set of fields. An order uses those of its kind, and all objects and targets are TARGET numbers.
 *
 * Specific.ID and Place.Cell share the field `ID`: the game makes the order to place a building with an int and reads the lower 16 bits
 * of it as the cell.
 */
export class EventDataClass {
  /** Target.Whom, NavCom.Whom, MegaMission.Whom */
  Whom = 0
  /** NavCom.Where */
  Where = 0
  /** MegaMission */
  Mission = 0
  Target = 0
  Destination = 0
  /** Specific.Type and Place.Type, an RTTIType */
  Type = 0
  /** Specific.ID, Place.Cell, Special.ID */
  ID = 0
  /** Special.Cell */
  Cell = 0
  /** General.Value */
  Value = 0
  /** FrameInfo.Delay */
  Delay = 0
  /** Anim.What, Anim.Owner, Anim.Where */
  AnimWhat = 0
  AnimOwner = 0
  AnimWhere = 0
  /** Options.Data */
  Special: SpecialClass | null = null
}

export class EventClass {
  /** EventClass_EventType */
  Type: number = EventClass_EMPTY
  /** The tick in which the order is carried out. 27 bits, no sign. */
  Frame: number = 0
  /** The place in Houses of the house that gives the order. 4 bits, no sign. */
  ID: number = 0
  IsExecuted: boolean = false
  /** The person who gives the order, in a game of several houses: the color in the upper 4 bits, the kind of house in the lower. */
  MPlayerID: number = 0
  Data = new EventDataClass()

  Execute(): void {
    const data = this.Data

    switch (this.Type) {
      /*
      **	Make or break alliance.
      */
      case EventClass_ALLY: {
        const house = Houses.Raw_Ptr(data.Value)
        if (Houses.Raw_Ptr(this.ID).Is_Ally_House(house)) {
          Houses.Raw_Ptr(this.ID).Make_Enemy_Housestype(data.Value)
        } else {
          Houses.Raw_Ptr(this.ID).Make_Ally_Housestype(data.Value)
        }
        break
      }

      /*
      **	Special self destruct action requested. This is active in the multiplayer mode.
      */
      case EventClass_DESTRUCT:
        Houses.Raw_Ptr(this.ID).Flag_To_Die()
        Houses.Raw_Ptr(this.ID).Resigned = true
        break

      /*
      **	Update the special control flags. This is necessary so that in a multiplay
      **	game, all machines will agree on the rules. If these options change during
      **	game play, then all players are informed that options have changed.
      */
      case EventClass_SPECIAL: {
        Object.assign(Special, data.Special)
        const house = Houses.Raw_Ptr(this.ID)

        const txt = Text_String(TXT_SPECIAL_WARNING).replace('%s', () => house.Name)
        Messages.Add_Message(txt, MPlayerTColors[house.RemapColor]!, TPF_6PT_GRAD | TPF_USE_GRAD_PAL | TPF_FULLSHADOW, 1200, 0, 0)
        Map.Flag_To_Redraw(false)
        break
      }

      /*
      **	Starts or stops repair on the specified object. This event is triggered by the
      **	player clicking the repair wrench on a building.
      */
      case EventClass_REPAIR: {
        const techno = As_Techno(data.Whom)
        if (techno && techno.IsActive) {
          techno.Repair(-1)
        }
        break
      }

      /*
      **	Tells a building/unit to sell. This event is triggered by the player clicking the
      **	sell animating cursor over the building or unit.
      */
      case EventClass_SELL: {
        const techno = As_Techno(data.Whom)
        if (techno && techno.IsActive && techno.House === Houses.Raw_Ptr(this.ID)) {
          techno.Sell_Back(-1)
        } else {
          if (Is_Target_Cell(data.Whom)) {
            Houses.Raw_Ptr(this.ID).Sell_Wall(As_Cell(data.Whom))
          }
        }
        break
      }

      /*
      **	This even is used to trigger an animation that is generated as a direct
      **	result of player intervention.
      */
      case EventClass_ANIMATION: {
        const anim = AnimClass.New(data.AnimWhat, data.AnimWhere)
        if (anim) {
          if (data.AnimOwner !== HOUSE_NONE && G.PlayerPtr!.Class.House !== data.AnimOwner && !Special.IsVisibleTarget) {
            // Never: only the marks of other people are hidden, and there is one
            anim.Make_Invisible()
          }
        }
        break
      }

      /*
      **	This event will place the specified object at the specified location.
      **	The event is used to place newly constructed buildings down on the map. The
      **	object type is specified. From this object type, the house can determine the
      **	exact factory and real object pointer to use.
      */
      case EventClass_PLACE:
        Houses.Raw_Ptr(this.ID).Place_Object(data.Type, (data.ID << 16) >> 16)
        break

      /*
      **	This event starts production of the speicified object type. The house can
      **	determine from the type and ID value, what object to begin production on and
      **	what factory to use.
      */
      case EventClass_PRODUCE:
        Houses.Raw_Ptr(this.ID).Begin_Production_Rttitype_Int(data.Type, data.ID)
        break

      /*
      **	This event is generated when the player puts production on hold. From the
      **	object type, the factory can be inferred.
      */
      case EventClass_SUSPEND:
        Houses.Raw_Ptr(this.ID).Suspend_Production(data.Type)
        break

      /*
      **	This event is generated when the player cancels production of the specified
      **	object type. From the object type, the exact factory can be inferred.
      */
      case EventClass_ABANDON:
        Houses.Raw_Ptr(this.ID).Abandon_Production(data.Type)
        break

      /*
      **	Toggles the primary factory state of the specified building.
      */
      case EventClass_PRIMARY: {
        const building = As_Building(data.Whom)
        if (building && building.IsActive) {
          building.Toggle_Primary()
        }
        break
      }

      /*
      **	This is the general purpose mission control event. Most player
      **	action routes through this event. It sets a unit's mission, TarCom,
      **	and NavCom to the values specified.
      */
      case EventClass_MEGAMISSION: {
        const techno = As_Techno(data.Whom)
        if (techno && techno.IsActive) {

          /*
          **	Fetch a pointer to the object of the mission.
          */
          const object = Target_Legal(data.Target) ? As_Object(data.Target) : As_Object(data.Destination)

          /*
          **	Break any existing team contact, since it is now invalid.
          */
          if (!techno.IsTethered) {
            techno.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_OVER_OUT)
          }
          switch (techno.What_Am_I()) {
            case RTTI_INFANTRY:
            case RTTI_UNIT: {
              const foot = techno as FootClass
              if (foot.Team) {
                foot.Team.Remove(foot)
              }
              break
            }
          }

          if (object) {
            if (G.PlayerPtr!.Is_Ally_Object(techno) || Special.IsVisibleTarget) {
              object.Clicked_As_Target()
            }
          }
          techno.Assign_Mission(data.Mission)

          /*
          **	Guard area mode is handled with care. The specified target is actually
          **	assigned as the location that should be guarded. In addition, the
          **	movement destination is immediately set to this new location.
          */
          if (data.Mission === MISSION_GUARD_AREA &&
            (techno.What_Am_I() === RTTI_INFANTRY || techno.What_Am_I() === RTTI_UNIT || techno.What_Am_I() === RTTI_AIRCRAFT)) {
            ;(techno as FootClass).ArchiveTarget = data.Target
            techno.Assign_Target(TARGET_NONE)
            techno.Assign_Destination(data.Target)
          } else {
            techno.Assign_Target(data.Target)
            techno.Assign_Destination(data.Destination)
          }
        }
        break
      }

      /*
      **	Request that the unit/infantry/aircraft go into idle mode.
      */
      case EventClass_IDLE: {
        const techno = As_Techno(data.Whom)
        if (techno && techno.IsActive && !techno.IsInLimbo && !techno.IsTethered) {
          techno.Assign_Destination(TARGET_NONE)
          techno.Assign_Target(TARGET_NONE)
          techno.Enter_Idle_Mode()
        }
        break
      }

      /*
      **	Request that the unit/infantry/aircraft scatter from its current location.
      */
      case EventClass_SCATTER: {
        const techno = As_Techno(data.Whom)
        if (techno && techno.IsActive && !techno.IsInLimbo && !techno.IsTethered) {
          techno.Scatter(0, true)
        }
        break
      }

      /*
      **	If we are placing down the ion cannon blast then lets take
      ** care of it.
      */
      case EventClass_SPECIAL_PLACE:
        Houses.Raw_Ptr(this.ID).Place_Special_Blast(data.ID, data.Cell)
        break

      /*
      **	Exit the game. The C++ waits here until the voice has spoken.
      */
      // Page: test/browser/page.test.ts
      case EventClass_EXIT:
        Theme.Queue_Song(THEME_NONE)
        Stop_Speaking()
        Speak(VOX_CONTROL_EXIT)
        G.GameActive = false
        break

      /*
      **	Process the options menu.
      */
      case EventClass_OPTIONS:
        G.SpecialDialog = SDLG_OPTIONS
        break

      /*
      **	Process the options Game Speed
      */
      case EventClass_GAMESPEED:
        Options.GameSpeed = data.Value
        break

      /*
      **	Adjust connection timing for multiplayer games
      */
      case EventClass_RESPONSE_TIME:
        G.MPlayerMaxAhead = data.Delay
        break

      /*
      **	Default: do nothing.
      */
      default:
        break
    }
  }
}

function New_Event(type: number): EventClass {
  const event = new EventClass()
  event.ID = Houses.ID(G.PlayerPtr) & 0x0F
  event.Type = type
  event.Frame = Frame
  return event
}

// The constructors of the C++, one for each set of parameters.

/** C++ `EventClass(data)`: the options of the game. */
export function EventClass_Special(data: SpecialClass): EventClass {
  const event = New_Event(EventClass_SPECIAL)
  event.Data.Special = Object.assign(new SpecialClass(), data)
  return event
}

/** C++ `EventClass(type, target)`. */
export function EventClass_Target(type: number, target: number): EventClass {
  const event = New_Event(type)
  event.Data.Whom = target
  return event
}

/** C++ `EventClass(type)`. */
export function EventClass_Type(type: number): EventClass {
  return New_Event(type)
}

/** C++ `EventClass(type, val)`. */
export function EventClass_Int(type: number, val: number): EventClass {
  const event = New_Event(type)
  event.Data.Value = val
  return event
}

/** C++ `EventClass(type, src, dest)`. */
export function EventClass_Target_Target(type: number, src: number, dest: number): EventClass {
  const event = New_Event(type)
  event.Data.Whom = src
  event.Data.Where = dest
  return event
}

/** C++ `EventClass(src, mission, target, destination)`. */
export function EventClass_Mission(src: number, mission: number, target: number = TARGET_NONE, destination: number = TARGET_NONE): EventClass {
  const event = New_Event(EventClass_MEGAMISSION)
  event.Data.Whom = src
  event.Data.Mission = mission
  event.Data.Target = target
  event.Data.Destination = destination
  return event
}

/** C++ `EventClass(type, object, id)`, where `object` is an RTTIType. */
export function EventClass_Rtti_Int(type: number, object: number, id: number): EventClass {
  const event = New_Event(type)
  event.Data.Type = object
  event.Data.ID = id
  return event
}

/** C++ `EventClass(type, object, cell)`, where `object` is an RTTIType. */
export function EventClass_Rtti_Cell(type: number, object: number, cell: number): EventClass {
  const event = New_Event(type)
  event.Data.Type = object
  event.Data.ID = cell
  return event
}

/** C++ `EventClass(type, id, cell)`. */
export function EventClass_Int_Cell(type: number, id: number, cell: number): EventClass {
  const event = New_Event(type)
  event.Data.ID = id
  event.Data.Cell = cell
  return event
}

/** C++ `EventClass(anim, owner, coord)`. */
export function EventClass_Anim(anim: number, owner: number, coord: number): EventClass {
  const event = New_Event(EventClass_ANIMATION)
  event.Data.AnimWhat = anim
  event.Data.AnimOwner = owner
  event.Data.AnimWhere = coord
  return event
}

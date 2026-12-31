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

// Translated to TypeScript and changed: REINF.CPP and its header.

import {
  Adjacent_Cell, AIRCRAFT_A10, AIRCRAFT_CARGO, AircraftTypeClass, As_Target_Cell, Cell_Coord, Cell_X, Cell_Y, Coord_Cell, Coord_YCell, DIR_MAX, DIR_N, DIR_W, FACING_COUNT, Facing_Dir, FACING_N,
  G, GAME_NORMAL, HouseClass, Map, MAP_CELL_W, MISSION_GUARD, MISSION_HUNT, MISSION_MOVE, MISSION_UNLOAD, MOVE_OK, Random_Pick, RTTI_AIRCRAFT, RTTI_AIRCRAFTTYPE, RTTI_INFANTRYTYPE, RTTI_UNIT,
  RTTI_UNITTYPE, SOURCE_AIR, SOURCE_BEACH, SOURCE_EAST, SOURCE_NONE, SOURCE_NORTH, SOURCE_OCEAN, SOURCE_SHIPPING, SOURCE_SOUTH, SOURCE_WEST, Speak, STRUCT_AIRSTRIP, TARGET_NONE, TeamClass,
  TeamTypeClass, TMISSION_MOVECELL, TMISSION_NONE, TMISSION_UNLOAD, UNIT_GUNBOAT, UNIT_HOVER, UnitTypeClass, VOX_REINFORCEMENTS, WAYPT_REINF, XY_Cell, type AircraftClass, type FootClass,
  type TechnoClass, type TechnoTypeClass, type UnitClass,
} from './all.ts'

/**
 * Create and place a reinforcement team.
 *
 * It creates all members of the team and places them at the location determined from the team composition. The reinforcement team follows its
 * team orders until overriden by AI or player intervention. Returns whether it was created and placed.
 */
export function Do_Reinforcements(teamtype: TeamTypeClass | null): boolean {
  /*
  **	preform some preliminary checks for validity.
  */
  if (teamtype === null || teamtype.ClassCount === 0) return false

  /*
  **	Create the controlling team. All the objects are grouped
  **	under this team control. If there are no missions for this team
  **	then don't actually create the team -- it won't serve a purpose.
  */
  let team: TeamClass | null = null
  if (teamtype.MissionCount !== 0) {
    team = TeamClass.New(teamtype, HouseClass.As_Pointer(teamtype.House))
    if (team === null) return false
    team.Force_Active()
  }

  /*
  **	Determine if this team contains its own transport. In such a case, the
  **	transport is used as a loaner. This is only true, if there is other
  **	objects to be transport. Without such cargo objects, then the transport
  **	is presumed to be the reinforcement itself and thus should not be a
  **	loaner.
  */
  let okvoice = true // Presume ok to announce reinforcement?
  let airtransport = false // Transport can fly in?
  let watertransport = false // Transport needs a beach to land at?
  let onlytransport = true // Just transport is in reinforcement?
  for (let index = 0; index < teamtype.ClassCount; index++) {
    const tclass = teamtype.Class[index]!
    if (tclass.IsTransporter || tclass.What_Am_I() === RTTI_AIRCRAFTTYPE) {
      if (tclass.What_Am_I() === RTTI_AIRCRAFTTYPE) {
        airtransport = true
      } else {
        watertransport = (tclass as UnitTypeClass).Type === UNIT_HOVER
      }
    } else {
      onlytransport = false
    }
  }

  /*
  **	Now determine how the reinforcement should be delivered. This is largely determined
  **	by whether there is a transport with the reinforcements.
  */
  let source = SOURCE_NONE as number
  if (airtransport) {
    source = SOURCE_AIR
  } else {
    if (watertransport) {
      source = SOURCE_BEACH
    } else {
      /*
      **	Special case for the gunboat. It always arrives according to the shipping source.
      */
      if (teamtype.Class[0]!.What_Am_I() === RTTI_UNITTYPE && (teamtype.Class[0] as UnitTypeClass).Type === UNIT_GUNBOAT) {
        source = SOURCE_SHIPPING
      } else {
        source = HouseClass.As_Pointer(teamtype.House)!.Edge
      }
    }
  }

  /*
  **	If we can't determine where the reinforcement should come from, then delete it
  **	and return a failure condition.
  */
  if (source === SOURCE_NONE) {
    if (team !== null) team.Delete()
    return false
  }

  /*
  **	Now that the official source for the reinforcement has been determined, the
  **	objects themselves must be created.
  */
  let transport: TechnoClass | null = null
  let object: TechnoClass | null = null
  for (let index = 0; index < teamtype.ClassCount; index++) {
    const tclass = teamtype.Class[index]!

    for (let sub = 0; sub < teamtype.DesiredNum[index]!; sub++) {
      G.ScenarioInit++
      const temp = tclass.Create_One_Of(HouseClass.As_Pointer(teamtype.House)) as FootClass | null
      G.ScenarioInit--

      if (temp !== null) {
        /*
        **	Add the object to the team. This is true even for the transports. The one
        **	exception is for the hover lander which never becomes part of the team.
        */
        if (team !== null && (temp.What_Am_I() !== RTTI_UNIT || (temp as UnitClass).Class.Type !== UNIT_HOVER)) {
          G.ScenarioInit++
          team.Add(temp)
          G.ScenarioInit--
        }

        /*
        **	Build the list of transporters and passengers.
        */
        if (tclass.IsTransporter && (!airtransport || tclass.What_Am_I() === RTTI_AIRCRAFTTYPE)) {
          /*
          **	Transports are considered loaners if they are transporting
          **	something. They are presumed to only serve as a delivery
          **	agent.
          */
          if (!onlytransport && temp.What_Am_I() !== RTTI_UNIT) {
            temp.IsALoaner = true
          }

          /*
          **	Link to the list of transports.
          */
          temp.Next = transport
          transport = temp
        } else {
          /*
          **	A-10s are always considered loaners since the player should
          **	never be allowed to control them.
          */
          if (temp.What_Am_I() === RTTI_AIRCRAFT && (temp as unknown as AircraftClass).Class.Type === AIRCRAFT_A10) {
            temp.IsALoaner = true
          }

          /*
          **	Link to the list of normal objects.
          */
          temp.Next = object
          object = temp
        }
      }
    }
  }

  /*
  **	Bail on this reinforcement if no reinforcements could be created.
  **	This is probably because the object maximum was reached.
  */
  if (object === null && transport === null) {
    if (team !== null) team.Delete()
    return false
  }

  /*
  **	Now it is time to place the objects on the map. If there is a transport, then the
  **	transported objects must be placed inside the transport at this time as well.
  */
  if (transport !== null) {
    if (object !== null) {
      /*
      **	For cargo planes that carry reinforcements, don't announce arrival
      **	when the transport is created. The announcement will occur when the
      **	transport unloads.
      */
      if (transport.What_Am_I() === RTTI_AIRCRAFT && (transport as AircraftClass).Class.Type === AIRCRAFT_CARGO) {
        okvoice = false
      }

      transport.Cargo.Attach(object as FootClass)
    }
    object = transport
  }

  /*
  **	Pick the location where the reinforcements appear and then place
  **	them there.
  */
  let placed = false
  switch (source) {
    case SOURCE_SHIPPING: {
      const cell = Map.Calculated_Cell(source, teamtype.House)
      object!.IsALoaner = true
      if (object!.Unlimbo(Cell_Coord(cell), DIR_W)) {
        object!.Assign_Mission(MISSION_GUARD)
        object!.Assign_Destination(As_Target_Cell(XY_Cell(Map.MapCellX - 1, Cell_Y(Coord_Cell(object!.Coord)))))
      } else {
        if (team !== null) team.Delete()
        object!.Delete()
        return false
      }
      break
    }

    case SOURCE_NORTH:
    case SOURCE_SOUTH:
    case SOURCE_EAST:
    case SOURCE_WEST: {
      const eface = source << 1 // Facing to enter map.

      let newcell = Map.Calculated_Cell(source, teamtype.House)

      let o = object!.Next as FootClass | null
      object!.Next = null
      let ok = true
      while (newcell > 0 && object !== null) {
        let desiredfacing = Facing_Dir(eface)
        if (object.What_Am_I() === RTTI_AIRCRAFT) {
          desiredfacing = Random_Pick(DIR_N, DIR_MAX)
        }

        if (ok && object.Unlimbo(Cell_Coord(newcell), desiredfacing)) {
          /*
          **	If this object is part of a team, then the mission for this
          **	object will be guard. The team handler will assign the proper
          **	mission that it should follow.
          */
          if (object.What_Am_I() === RTTI_AIRCRAFT) {
            ok = false
          } else {
            if (team !== null) {
              object.Assign_Mission(MISSION_GUARD)
            } else {
              object.Assign_Mission(MISSION_MOVE)
              object.Assign_Destination(Adjacent_Cell(newcell, eface) & 0xFFFF) // An error of the original: the bare number of a cell is no target.
            }
            object.Commence()
          }
        } else {
          ok = true

          /*
          **	Could not unlimbo at location specified so find an adjacent location that it can
          **	be unlimboed at. If this fails, then abort the whole placement process.
          */
          let adj: number
          for (adj = FACING_N; adj < FACING_COUNT; adj++) {
            const trycell = Adjacent_Cell(newcell, adj)
            if (!Map.In_Radar(trycell) && object.Can_Enter_Cell(trycell, adj) === MOVE_OK) {
              newcell = trycell
              break
            }
          }
          if (adj < FACING_COUNT) continue
          newcell = -1
        }

        object = o
        if (object !== null) {
          o = object.Next as FootClass | null
          object.Next = null
        }
      }

      /*
      **	If there are still objects that could not be placed, then delete them.
      **	(An error of the original: the one that found no place and the one after it are not deleted. They stay in limbo.)
      */
      while (o !== null) {
        const old: FootClass = o
        o = o.Next as FootClass | null
        old.Next = null

        old.Delete()
      }
      break
    }

    /*
    **	Bring out the aircraft as separate "groups" of one.
    */
    case SOURCE_AIR: {
      let thisone = object as AircraftClass | null
      while (thisone !== null) {
        const next = thisone.Next as AircraftClass | null

        /*
        **	With no room for the helicopter its passengers stand here. They do not come. (The original crashes.)
        */
        if (thisone.What_Am_I() !== RTTI_AIRCRAFT) {
          thisone.Delete()
          thisone = next
          continue
        }

        /*
        **	Find a suitable map entry location. Cargo planes will try to find a cell that
        **	exactly lines up with the airfield they will unload at.
        */
        G.ScenarioInit++
        let newcell = Map.Calculated_Cell(HouseClass.As_Pointer(teamtype.House)!.Edge, teamtype.House)
        G.ScenarioInit--
        if (thisone.Class.Type === AIRCRAFT_CARGO) {
          const building = thisone.Find_Docking_Bay(STRUCT_AIRSTRIP, false)
          if (building !== null) {
            newcell = XY_Cell(Map.MapCellX + Map.MapCellWidth, Coord_YCell(building.Docking_Coord() + 2))
          }
        }
        thisone.Next = null

        G.ScenarioInit++
        placed = thisone.Unlimbo(Cell_Coord(newcell), DIR_W)
        G.ScenarioInit--
        if (placed) {
          if (team === null) {
            if (thisone.Class.IsFixedWing) {
              thisone.Assign_Mission(MISSION_HUNT)
            } else {
              if (thisone.Class.IsTransporter && thisone.Cargo.Is_Something_Attached()) {
                thisone.Assign_Mission(MISSION_UNLOAD)
              } else {
                thisone.Assign_Mission(MISSION_MOVE)
              }
              thisone.Assign_Destination(As_Target_Cell(Map.Calculated_Cell(source, teamtype.House)))
            }
            thisone.Commence()
          }
        } else {
          thisone.Delete()
        }

        thisone = next
      }
      if (!placed && team !== null) team.Delete()

      /*
      **	Fixes bug that can happen if the reinforcement cannot be created.
      **	This prevent "phantom" teams and team types from being left around.
      */
      if (G.GameToPlay === GAME_NORMAL && !placed) return false
      break
    }

    // Never: no house on the discs comes from there. See plays/reach/view.ts of the judge
    case SOURCE_OCEAN:
    case SOURCE_BEACH: {
      const cell = Map.Calculated_Cell(SOURCE_BEACH, teamtype.House)
      if (cell !== 0) {
        const edge = XY_Cell(Cell_X(cell), Map.MapCellY + Map.MapCellHeight)

        placed = object!.Unlimbo(Cell_Coord(edge), DIR_N)
        if (placed) {
          if (team === null) {
            object!.IsLocked = false
            object!.Assign_Mission(MISSION_UNLOAD)
            object!.Commence()
            object!.Assign_Destination(As_Target_Cell(cell))
          }
        } else {
          if (team !== null) team.Delete()
          object!.Delete()
          return false
        }
      }
      break
    }

    default:
      break
  }

  /*
  **	Announce when the reinforcements have arrived.
  */
  if (okvoice && teamtype.House === G.PlayerPtr!.Class.House) {
    Speak(VOX_REINFORCEMENTS)
  }

  return true
}

/**
 * Ad hoc reinforcement handler.
 *
 * Use this routine to bring on a reinforcement that hasn't been anticipated by the trigger system. An example of this would be replacement
 * harvesters or airfield ordered units. The appropriate transport is created (if necessary) and a mission is assigned such that the object
 * will legally bring itself onto the playing field.
 *
 * `another` is the transport where it must be of a certain type, and `argument` belongs to `mission` (usually a waypoint).
 */
export function Create_Special_Reinforcement(house: HouseClass | null, type: TechnoTypeClass | null, another: TechnoTypeClass | null, mission: number = TMISSION_NONE, argument: number = 0): boolean {
  if (house !== null && type !== null) {
    const team = TeamTypeClass.New()

    if (team !== null) {
      /*
      **	If a ground based reinforcement is desired, but the edge of the map that the
      **	reinforcement will arrive at is completely covered with water, then add
      **	a hover lander for transport.
      */
      // Never: only a plane is asked for in this way
      if (another === null && (type.What_Am_I() === RTTI_UNITTYPE || type.What_Am_I() === RTTI_INFANTRYTYPE)) {
        /*
        **	Hover lander reinforcements can only arrive from the south. Yes, this is an
        **	arbitrary limitation, but that's the way it is (for now).
        */
        if (house.Edge === SOURCE_SOUTH) {
          let found = false
          for (let index = Map.MapCellX; index < Map.MapCellX + Map.MapCellWidth - 1; index++) {
            const cell = XY_Cell(index, Map.MapCellY + Map.MapCellHeight)
            if (Map.Cell(cell).Is_Generally_Clear() && Map.Cell(cell - MAP_CELL_W).Is_Generally_Clear()) {
              found = true
              break
            }
          }

          /*
          **	No land route was found for the reinforcement to drive itself onto the
          **	map. Assign it a hover lander. This presumes that if the south edge is
          **	non drivable, it will have water there instead. Risky, but is not a
          **	problem with the current C&C maps.
          */
          if (!found) {
            mission = TMISSION_NONE
            another = UnitTypeClass.As_Reference(UNIT_HOVER)
          }
        }

        if (another === null) {
          mission = TMISSION_MOVECELL
          argument = Map.Calculated_Cell(SOURCE_AIR, house.Class.House)
        }
      }

      /*
      **	If there is no overridden mission assign to this special reinforcement, then
      **	we must assign something. If not, the reinforcement will just sit at the edge
      **	of the map.
      */
      // Never: only a plane is asked for in this way
      if (another === null && mission === TMISSION_NONE) {
        mission = TMISSION_MOVECELL
        argument = Map.Calculated_Cell(SOURCE_AIR, house.Class.House)
      }

      /*
      **	Fill in the team characteristics.
      */
      team.IniName = 'TEMP'
      team.IsReinforcable = false
      team.IsTransient = true
      team.ClassCount = 1
      team.Class[0] = type
      team.DesiredNum[0] = 1
      team.MissionCount = 1
      if (mission === TMISSION_NONE) {
        // With a hover lander the first mission of the list stays as it is.
        // Never: only a plane is asked for in this way
        if (another !== null && (another.What_Am_I() !== RTTI_UNITTYPE || (another as UnitTypeClass).Type !== UNIT_HOVER)) {
          team.MissionList[0]!.Mission = TMISSION_UNLOAD
          team.MissionList[0]!.Argument = WAYPT_REINF
        }
      } else {
        team.MissionList[0]!.Mission = mission
        team.MissionList[0]!.Argument = argument
      }
      team.House = house.Class.House
      if (another !== null) {
        team.ClassCount++
        team.Class[1] = another
        team.DesiredNum[1] = 1
      }

      const ok = Do_Reinforcements(team)
      if (!ok && G.GameToPlay === GAME_NORMAL) {
        team.Delete()
      }
      return ok
    }
  }
  return false
}

/**
 * Creates air strike reinforcement: the necessary aircraft, with orders to attack the target specified. This routine bypasses the normal
 * reinforcement logic since it doesn't need the sophistication of unloading and following team mission lists.
 *
 * Returns the number of aircraft created for this airstrike.
 */
export function Create_Air_Reinforcement(house: HouseClass | null, air: number, number: number, mission: number, tarcom: number, navcom: number): number {
  /*
  ** Get a pointer to the class of the object that we are going to create.
  */
  const type: TechnoTypeClass = AircraftTypeClass.As_Reference(air)

  /*
  ** Loop through the number of objects we are supposed to create and
  ** 	create and place them on the map.
  */
  let sub: number
  for (sub = 0; sub < number; sub++) {
    /*
    ** Create one of the required objects.  If this fails we could have
    ** a real problem.
    */
    G.ScenarioInit++
    const obj = type.Create_One_Of(house) as TechnoClass | null
    G.ScenarioInit--
    if (obj === null) return sub

    /*
    ** Flying objects always have the IsALoaner bit set.
    */
    obj.IsALoaner = true

    /*
    ** Find a cell for the object to come in on.  This is stolen from the
    ** the code that handles a SOURCE_AIR in the normal logic.
    */
    let source = house!.Edge
    switch (source) {
      case SOURCE_NORTH:
      case SOURCE_EAST:
      case SOURCE_SOUTH:
      case SOURCE_WEST:
        break

      default:
        source = SOURCE_NORTH
        break
    }
    const newcell = Map.Calculated_Cell(source, house!.Class.House)

    /*
    ** Try and place the object onto the map.
    */
    G.ScenarioInit++
    const placed = obj.Unlimbo(Cell_Coord(newcell), DIR_N)
    G.ScenarioInit--
    if (placed) {
      /*
      ** If we suceeded in placing the obj onto the map then
      ** now we need to give it a mission and destination.
      */
      obj.Assign_Mission(mission)

      /*
      ** If a navcom was specified then set it.
      */
      if (navcom !== TARGET_NONE) {
        obj.Assign_Destination(navcom)
      }

      /*
      ** If a tarcom was specified then set it.
      */
      if (tarcom !== TARGET_NONE) {
        obj.Assign_Target(tarcom)
      }

      /*
      ** Start the object into action.
      */
      obj.Commence()
    } else {
      obj.Delete()
      sub-- // An error of the original: one too few, and -1 if the first one found no place.
      return sub
    }
  }
  return sub
}

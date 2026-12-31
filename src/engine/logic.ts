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

// Translated to TypeScript and changed: LOGIC.CPP and LOGIC.H.

import {
  Aircraft, Buildings, CrateTimer, Factories, G, GAME_NORMAL, HOUSE_COUNT, HOUSE_FIRST, HouseClass, Infantry, LayerClass, Map, Random_Pick, TICKS_PER_MINUTE,
  Teams, Units, type ObjectClass,
} from './all.ts'

/** All objects that think, in the order in which they were placed on the map. */
export class LogicClass extends LayerClass<ObjectClass> {
  /** What happens in a tick, in this order. */
  AI(): void {
    /*
    **	Crate regeneration is handled here.
    */
    if (G.GameToPlay !== GAME_NORMAL && G.CrateMaker && CrateTimer.Expired()) {
      Map.Place_Random_Crate()
      CrateTimer.Set(TICKS_PER_MINUTE * Random_Pick(7, 15))
    }

    /*
    **	Team AI is processed. When a team ends itself here, the one behind it misses this tick.
    */
    for (let index = 0; index < Teams.Count(); index++) {
      Teams.Ptr(index).AI()
    }

    /*
    **	AI for all sentient objects is processed.
    */
    for (let index = 0; index < this.Count(); index++) {
      const obj = this.Objects[index]

      obj.AI()

      /*
      **	If the object was destroyed in the process of performing its AI, then
      **	adjust the index so that no object gets skipped.
      */
      if (obj !== this.Objects[index]) {
        index--
      }
    }

    /*
    **	A second pass through the sentient objects is required so that the appropriate scan
    **	bits will be set for the owner house. There are more than 32 buildings, and those from 32 on share the bits of the first ones: a shift only looks at
    **	the lower 5 bits of its count, here as on the original's processor.
    */
    for (let index = 0; index < Units.Count(); index++) {
      const unit = Units.Ptr(index)
      if (unit.IsLocked && (G.GameToPlay !== GAME_NORMAL || !unit.House.IsHuman || unit.IsDiscoveredByPlayer)) {
        unit.House.NewUScan |= 1 << unit.Class.Type
        if (!unit.IsInLimbo) unit.House.NewActiveUScan |= 1 << unit.Class.Type
      }
    }
    for (let index = 0; index < Infantry.Count(); index++) {
      const infantry = Infantry.Ptr(index)
      if (infantry.IsLocked && (G.GameToPlay !== GAME_NORMAL || !infantry.House.IsHuman || infantry.IsDiscoveredByPlayer)) {
        infantry.House.NewIScan |= 1 << infantry.Class.Type
        if (!infantry.IsInLimbo) infantry.House.NewActiveIScan |= 1 << infantry.Class.Type
      }
    }
    for (let index = 0; index < Aircraft.Count(); index++) {
      const aircraft = Aircraft.Ptr(index)
      if (aircraft.IsLocked && (G.GameToPlay !== GAME_NORMAL || !aircraft.House.IsHuman || aircraft.IsDiscoveredByPlayer)) {
        aircraft.House.NewAScan |= 1 << aircraft.Class.Type
        if (!aircraft.IsInLimbo) aircraft.House.NewActiveAScan |= 1 << aircraft.Class.Type
      }
    }
    for (let index = 0; index < Buildings.Count(); index++) {
      const building = Buildings.Ptr(index)
      if (building.IsLocked && (G.GameToPlay !== GAME_NORMAL || !building.House.IsHuman || building.IsDiscoveredByPlayer)) {
        building.House.NewBScan |= 1 << building.Class.Type
        if (!building.IsInLimbo) building.House.NewActiveBScan |= 1 << building.Class.Type
      }
    }

    /*
    **	Map related logic is performed.
    */
    Map.Logic()

    /*
    **	Factory processing is performed.
    */
    for (let index = 0; index < Factories.Count(); index++) {
      Factories.Ptr(index).AI()
    }

    /*
    **	House processing is performed.
    */
    for (let house = HOUSE_FIRST; house < HOUSE_COUNT; house++) {
      const hptr = HouseClass.As_Pointer(house)
      if (hptr !== null && hptr.IsActive) {
        hptr.AI()
      }
    }
  }
}

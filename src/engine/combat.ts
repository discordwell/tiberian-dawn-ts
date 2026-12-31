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

// Translated to TypeScript and changed: COMBAT.CPP.

import {
  Bound, Coord_Cell, Distance, FACING_COUNT, FACING_NONE, Fixed_To_Cardinal, ICON_LEPTON_W, MAP_CELL_TOTAL, Map, OVERLAY_NONE, OverlayTypeClass, RTTI_AIRCRAFT, RTTI_BUILDING, Special, WARHEAD_HE,
  WARHEAD_NONE, Warheads, type ObjectClass, type TechnoClass,
} from './all.ts'

/** The damage points to inflict on a target, from its armor and its distance in leptons to the impact. They can be 0. */
export function Modify_Damage(damage: number, warhead: number, armor: number, distance: number): number {
  /*
  **	If there is no raw damage value to start with, then
  **	there can be no modified damage either.
  */
  if (Special.IsInert || !damage || warhead === WARHEAD_NONE) return 0 // Never: nobody can switch weapons off

  const whead = Warheads[warhead]!

  damage = Fixed_To_Cardinal(damage, whead.Modifier[armor]!)

  /*
  **	Reduce damage according to the distance from the impact point.
  */
  if (damage) {
    distance >>= whead.SpreadFactor // The shift counts modulo 32, as on the processor: the 255 of WARHEAD_SPORE is 31.
    distance = Bound(distance, 0, 16)
    damage >>= distance
  }

  return damage
}

/** The most objects that one explosion can damage. */
const MAX_OBJECTS = 32

/** Damages what is in the cell of an explosion and in the eight around it. The strength is 32 bits wide without a sign. */
export function Explosion_Damage(coord: number, strength: number, source: TechnoClass | null, warhead: number): void {
  if (!strength || Special.IsInert || warhead === WARHEAD_NONE) return // Never: nobody can switch weapons off

  const whead = Warheads[warhead]!
  const range = ICON_LEPTON_W + (ICON_LEPTON_W >> 1) // Damage effect radius.
  const cell = Coord_Cell(coord) // Cell number under explosion.
  if (cell >>> 0 >= MAP_CELL_TOTAL) return

  let cellptr = Map.Cell(cell)
  const impacto = cellptr.Cell_Occupier()

  /*
  **	Fill the list of unit IDs that will have damage
  **	assessed upon them. The units can be lifted from
  **	the cell data directly.
  */
  const objects: ObjectClass[] = []
  for (let i = FACING_NONE; i < FACING_COUNT; i++) {
    /*
    **	Fetch a pointer to the cell to examine. This is either
    **	an adjacent cell or the center cell. Damage never spills
    **	further than one cell away.
    */
    if (i !== FACING_NONE) {
      cellptr = Map.Cell(cell).Adjacent_Cell(i)
    }

    /*
    **	Add all objects in this cell to the list of objects to possibly apply
    ** damage to. The list stops building when the object pointer list becomes
    ** full.  Do not include overlapping objects; selection state can affect
    ** the overlappers, and this causes multiplayer games to go out of sync.
    */
    let object = cellptr.Cell_Occupier()
    while (object !== null) {
      if (!object.IsToDamage && object !== source) {
        object.IsToDamage = true
        objects.push(object)
        if (objects.length >= MAX_OBJECTS) break
      }
      object = object.Next
    }
    if (objects.length >= MAX_OBJECTS) break
  }

  /*
  **	Sweep through the units to be damaged and damage them. When damaging
  **	buildings, consider a hit on any cell the building occupies as if it
  **	were a direct hit on the building's center.
  */
  for (const object of objects) {
    object.IsToDamage = false
    let distance: number // Distance to unit.
    if (object.What_Am_I() === RTTI_BUILDING && impacto === object) {
      distance = 0
    } else {
      distance = Distance(coord, object.Center_Coord())
    }
    if (object.IsDown && !object.IsInLimbo && distance < range) {
      let damage = strength

      /*
      **	High explosive does double damage against aircraft.
      */
      if (warhead === WARHEAD_HE && object.What_Am_I() === RTTI_AIRCRAFT) {
        damage *= 2
      }

      /*
      **	Apply the damage to the object.
      */
      if (damage) {
        object.Take_Damage({ Value: damage }, distance, warhead, source)
      }
    }
  }

  /*
  **	If there is a wall present at this location, it may be destroyed. Check to
  **	make sure that the warhead is of the kind that can destroy walls.
  */
  cellptr = Map.Cell(cell)
  cellptr.Reduce_Tiberium(Math.trunc((strength >>> 0) / 10))
  if (cellptr.Overlay !== OVERLAY_NONE) {
    const optr = OverlayTypeClass.As_Reference(cellptr.Overlay)

    if (optr.IsWall) {
      if (whead.IsWallDestroyer || (whead.IsWoodDestroyer && optr.IsWooden)) {
        Map.Cell(cell).Reduce_Wall(strength)
      }
    }
  }
}

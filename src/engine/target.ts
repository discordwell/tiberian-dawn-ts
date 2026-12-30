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

// Translated to TypeScript and changed: TARGET.CPP and its header, with Target_Legal of FUNCTION.H.

import {
  Aircraft, Anims, Buildings, Bullets, Cell_Coord, Coord_Cell, Infantry, KIND_AIRCRAFT, KIND_ANIMATION, KIND_BUILDING, KIND_BULLET, KIND_CELL, KIND_INFANTRY, KIND_TEAM, KIND_TEAMTYPE, KIND_TEMPLATE,
  KIND_TERRAIN, KIND_TRIGGER, KIND_UNIT, TARGET_MANTISSA, TARGET_MANTISSA_MASK, TARGET_NONE, Teams, TeamTypes, Terrains, Triggers, Units,
  type AircraftClass, type AnimClass, type BuildingClass, type BulletClass, type CELL, type COORDINATE, type InfantryClass, type KindType, type ObjectClass, type TeamClass, type TeamTypeClass,
  type TechnoClass, type TriggerClass, type UnitClass,
} from './all.ts'

/**
 * What an object aims at or goes to, in 16 bits without a sign: a KindType in the upper 4, and in the lower 12 the number of the cell or the
 * place in the heap of that kind. TARGET_NONE is 0.
 */
export type TARGET = number

export const Target_Kind = (a: TARGET): KindType => a >>> TARGET_MANTISSA
export const Target_Value = (a: TARGET): number => a & TARGET_MANTISSA_MASK
export const Target_Legal = (target: TARGET): boolean => target !== TARGET_NONE

export const Is_Target_Team = (a: TARGET): boolean => Target_Kind(a) === KIND_TEAM
export const Is_Target_TeamType = (a: TARGET): boolean => Target_Kind(a) === KIND_TEAMTYPE
export const Is_Target_Trigger = (a: TARGET): boolean => Target_Kind(a) === KIND_TRIGGER
export const Is_Target_Infantry = (a: TARGET): boolean => Target_Kind(a) === KIND_INFANTRY
export const Is_Target_Bullet = (a: TARGET): boolean => Target_Kind(a) === KIND_BULLET
export const Is_Target_Terrain = (a: TARGET): boolean => Target_Kind(a) === KIND_TERRAIN
export const Is_Target_Cell = (a: TARGET): boolean => Target_Kind(a) === KIND_CELL
export const Is_Target_Unit = (a: TARGET): boolean => Target_Kind(a) === KIND_UNIT
export const Is_Target_Building = (a: TARGET): boolean => Target_Kind(a) === KIND_BUILDING
export const Is_Target_Template = (a: TARGET): boolean => Target_Kind(a) === KIND_TEMPLATE
export const Is_Target_Aircraft = (a: TARGET): boolean => Target_Kind(a) === KIND_AIRCRAFT
export const Is_Target_Animation = (a: TARGET): boolean => Target_Kind(a) === KIND_ANIMATION

/** A value of -1, for an object outside its heap, or of more than 12 bits runs into the kind. */
export const Build_Target = (kind: KindType, value: number): TARGET => ((kind << TARGET_MANTISSA) | value) & 0xFFFF
/** C++ `As_Target(CELL)`. A cell below 0 or above 4095 runs into the kind, so cell -1 is a target of no kind. */
export const As_Target_Cell = (cell: CELL): TARGET => ((KIND_CELL << TARGET_MANTISSA) | cell) & 0xFFFF

// These give the object also when it is no longer active. Only As_Object, and As_Techno through it, look at IsActive.
export const As_Trigger = (target: TARGET): TriggerClass | null => (Is_Target_Trigger(target) ? Triggers.Raw_Ptr(Target_Value(target)) : null)
export const As_Team = (target: TARGET): TeamClass | null => (Is_Target_Team(target) ? Teams.Raw_Ptr(Target_Value(target)) : null)
export const As_TeamType = (target: TARGET): TeamTypeClass | null => (Is_Target_TeamType(target) ? TeamTypes.Raw_Ptr(Target_Value(target)) : null)
export const As_Animation = (target: TARGET): AnimClass | null => (Is_Target_Animation(target) ? Anims.Raw_Ptr(Target_Value(target)) : null)
export const As_Bullet = (target: TARGET): BulletClass | null => (Is_Target_Bullet(target) ? Bullets.Raw_Ptr(Target_Value(target)) : null)
export const As_Aircraft = (target: TARGET): AircraftClass | null => (Is_Target_Aircraft(target) ? Aircraft.Raw_Ptr(Target_Value(target)) : null)

export function As_Techno(target: TARGET): TechnoClass | null {
  const obj = As_Object(target)

  if (obj && obj.Is_Techno()) {
    return obj as TechnoClass
  }
  return null
}

export function As_Object(target: TARGET): ObjectClass | null {
  const val = Target_Value(target)
  let object: ObjectClass | null = null

  switch (Target_Kind(target)) {
    case KIND_INFANTRY:
      object = Infantry.Raw_Ptr(val)
      break

    case KIND_UNIT:
      object = Units.Raw_Ptr(val)
      break

    case KIND_BUILDING:
      object = Buildings.Raw_Ptr(val)
      break

    case KIND_AIRCRAFT:
      object = Aircraft.Raw_Ptr(val)
      break

    case KIND_TERRAIN:
      object = Terrains.Raw_Ptr(val)
      break

    case KIND_BULLET:
      object = Bullets.Raw_Ptr(val)
      break

    case KIND_ANIMATION:
      object = Anims.Raw_Ptr(val)
      break

    default:
      break
  }

  /*
  **	Special check to ensure that a target value that references an
  **	invalid object will not be converted back into an object pointer.
  **	This condition is rare, but could occur in a network game if the
  **	object it refers to is destroyed between the time an event message
  **	is sent and when it is received.
  */
  if (object !== null && !object.IsActive) {
    object = null
  }

  return object
}

export const As_Unit = (target: TARGET): UnitClass | null => (Is_Target_Unit(target) ? Units.Raw_Ptr(Target_Value(target)) : null)
export const As_Infantry = (target: TARGET): InfantryClass | null => (Is_Target_Infantry(target) ? Infantry.Raw_Ptr(Target_Value(target)) : null)
export const As_Building = (target: TARGET): BuildingClass | null => (Is_Target_Building(target) ? Buildings.Raw_Ptr(Target_Value(target)) : null)

export const As_Cell = (target: TARGET): CELL => Coord_Cell(As_Coord(target))

/** The center of the target, or 0 for one that does not exist. */
export function As_Coord(target: TARGET): COORDINATE {
  if (Target_Legal(target)) {
    /*
    **	Cell target values are handled as a special case. The value of the target number is
    **	actually the cell index number.
    */
    if (Is_Target_Cell(target)) {
      return Cell_Coord(Target_Value(target))
    }

    /*
    **	Normal targets correspond to game objects. Fetch the object pointer and then ask it
    **	for the center coordinate. Return the center coordinate as the target's coordinate.
    */
    const obj = As_Object(target)
    if (obj) {
      return obj.Target_Coord()
    }
  }

  /*
  **	An unrecognized target value results in a null coordinate value.
  */
  return 0
}

/** Where to go for this target: the center of a cell, and the docking bay of a building that has one. */
export function As_Movement_Coord(target: TARGET): COORDINATE {
  if (Target_Legal(target)) {
    /*
    **	Cell target values are handled as a special case. The value of the target number is
    **	actually the cell index number.
    */
    if (Is_Target_Cell(target)) {
      return Cell_Coord(Target_Value(target))
    }

    /*
    **	Normal targets correspond to game objects. Fetch the object pointer and then ask it
    **	for the center coordinate. Return the center coordinate as the target's coordinate.
    */
    const obj = As_Object(target)
    if (obj) {
      return obj.Docking_Coord()
    }
  }

  /*
  **	An unrecognized target value results in a null coordinate value.
  */
  return 0
}

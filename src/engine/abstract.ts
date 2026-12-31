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

// Translated to TypeScript and changed: ABSTRACT.CPP and its header. AbstractTypeClass of ABSTRACT.CPP is in type.ts.

import {
  As_Building, As_Coord, Coord_Cell, Direction, Direction_Cell, Distance, Distance_Cell, FACING_NONE, HOUSE_NONE, MOVE_OK,
} from './all.ts'

/** The base class of all objects that can be on the map. */
export class AbstractClass {
  /** A COORDINATE. For vehicles this is the center point, for buildings the upper left corner. */
  Coord: number = 0
  /** Its place in the heap is in use. */
  IsActive: boolean = false

  Construct_Abstract(): void {
    this.Coord = 0
  }

  Destruct_Abstract(): void {}

  /** C++ delete, which is virtual. */
  Delete(): void {
    throw new Error('delete of an abstract object')
  }

  Owner(): number {
    return HOUSE_NONE
  }

  // Never: whoever has a place has a function of its own
  Center_Coord(): number {
    return this.Coord
  }

  // Never: whoever has a place has a function of its own
  Target_Coord(): number {
    return this.Coord
  }

  Direction_Abstract(object: AbstractClass | null): number {
    return Direction(this.Center_Coord(), object!.Target_Coord())
  }

  Direction_Coordinate(coord: number): number {
    return Direction(this.Center_Coord(), coord)
  }

  Direction_Target(target: number): number {
    return Direction(this.Center_Coord(), As_Coord(target))
  }

  Direction_Cell(cell: number): number {
    return Direction_Cell(Coord_Cell(this.Center_Coord()), cell)
  }

  /** In leptons. Typically used for the range of weapons. */
  Distance_Target(target: number): number {
    /*
    **	Should subtract a fudge-factor distance for building targets.
    */
    const obj = As_Building(target)
    let dist = this.Distance_Coordinate(As_Coord(target))

    /*
    ** If the object is a building the adjust it by the average radius
    ** of the object.
    */
    if (obj) {
      dist -= (obj.Class.Width() + obj.Class.Height()) * (0x100 / 4)
      if (dist < 0) dist = 0
    }

    /*
    ** Return the distance to the target
    */
    return dist
  }

  Distance_Coordinate(coord: number): number {
    return Distance(this.Center_Coord(), coord)
  }

  /** In cells, not in leptons. */
  Distance_Cell(cell: number): number {
    return Distance_Cell(Coord_Cell(this.Center_Coord()), cell)
  }

  Distance_Abstract(object: AbstractClass | null): number {
    return Distance(this.Center_Coord(), object!.Target_Coord())
  }

  Can_Enter_Cell(_cell: number, _facing: number = FACING_NONE): number {
    return MOVE_OK
  }

  AI(): void {}
}

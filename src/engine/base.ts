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

// Translated to TypeScript and changed: BASE.CPP and its header.

import {
  BuildingTypeClass, Coord_Cell, HOUSE_BAD, HOUSE_GOOD, HouseTypeClass, Map, RTTI_BUILDING, STRUCT_NONE, WWGetPrivateProfileInt, WWGetPrivateProfileString, atoi,
  type BuildingClass, type ObjectClass,
} from './all.ts'

/** One building of a pre-built base: what to build, and where. */
export class BaseNodeClass {
  Type: number = 0 // StructType, 1 byte
  Coord: number = 0 // COORDINATE

  Construct_BaseNode(): void {}
}

/** The pre-built base of the computer in a mission: what it builds, and builds again, in this order. */
export class BaseClass {
  /*
  ** This is the list of "nodes" that define the base.  Portions of this
  ** list can be pre-built by simply saving those buildings in the INI
  ** along with non-base buildings, so Is_Built will return true for them.
  */
  Nodes: BaseNodeClass[] = []

  /** The house this base belongs to. */
  House: number = 0 // HousesType, 1 byte

  Construct_Base(): void {}

  Init(): void {
    this.Nodes.length = 0
  }

  /** `BLDG=COORD`, with the numbers from 000 on as the names of the entries. */
  Read_INI(buffer: string | null): void {
    /*
    **	First, determine the house of the human player, and set the Base's house
    **	accordingly.
    */
    if (HouseTypeClass.From_Name(WWGetPrivateProfileString('BASIC', 'Player', 'GoodGuy', 20, buffer!)) === HOUSE_GOOD) {
      this.House = HOUSE_BAD
    } else {
      this.House = HOUSE_GOOD
    }

    /*
    **	Read the number of buildings that will go into the base node list
    */
    const count = WWGetPrivateProfileInt(BaseClass.INI_Name(), 'Count', 0, buffer!)

    /*
    **	Read each entry in turn, in the same order they were written out.
    */
    for (let i = 0; i < count; i++) {
      /*
      ** Get an INI entry. Without one, or without its second part, the C++ crashes.
      */
      const uname = `${i}`.padStart(3, '0')
      const buf = WWGetPrivateProfileString(BaseClass.INI_Name(), uname, null, 127, buffer!)!.split(',').filter((token) => token !== '') // strtok(buf, ",")

      /*
      ** Set the node's building type and coordinate, and add it to the Base's list
      */
      const node = new BaseNodeClass()
      node.Type = BuildingTypeClass.From_Name(buf[0] ?? null)
      node.Coord = atoi(buf[1]!)
      this.Nodes.push(node)
    }
  }

  static INI_Name(): string {
    return 'Base'
  }

  Is_Built(index: number): boolean {
    if (this.Get_Building(index) !== null) {
      return true
    } else {
      return false
    }
  }

  /** The building of this node, if it stands at its place. */
  Get_Building(index: number): BuildingClass | null {
    /*
    ** Check the location on the map where this building should be; if it's
    ** there, return a pointer to it.
    */
    const node = this.Nodes[index]!
    const cellptr = Map.Cell(Coord_Cell(node.Coord))
    const obj: (ObjectClass | null)[] = [cellptr.Cell_Building(), cellptr.Overlapper[0]!, cellptr.Overlapper[1]!, cellptr.Overlapper[2]!]

    for (let i = 0; i < 4; i++) {
      const it = obj[i]!
      if (it !== null &&
        it.Coord === node.Coord &&
        it.What_Am_I() === RTTI_BUILDING &&
        (it as BuildingClass).Class.Type === node.Type) {

        return it as BuildingClass
      }
    }

    return null
  }

  Is_Node(obj: BuildingClass | null): boolean {
    if (this.Get_Node_Building(obj) !== null) {
      return true
    } else {
      return false
    }
  }

  Get_Node_Building(obj: BuildingClass | null): BaseNodeClass | null {
    for (let i = 0; i < this.Nodes.length; i++) {
      if (obj!.Class.Type === this.Nodes[i]!.Type && obj!.Coord === this.Nodes[i]!.Coord) {
        return this.Nodes[i]!
      }
    }
    return null
  }

  Get_Node_Int(index: number): BaseNodeClass {
    return this.Nodes[index]!
  }

  /** The first node of the list whose building does not stand, of this type or of any. */
  Next_Buildable(type: number = STRUCT_NONE): BaseNodeClass | null {
    for (let i = 0; i < this.Nodes.length; i++) {
      /*
      ** For STRUCT_NONE, return the first hole found
      */
      if (type === STRUCT_NONE) {
        if (!this.Is_Built(i)) {
          return this.Nodes[i]!
        }
      } else {
        /*
        ** For a "real" building type, return the first hold for that type
        */
        if (this.Nodes[i]!.Type === type && !this.Is_Built(i)) {
          return this.Nodes[i]!
        }
      }
    }

    return null
  }
}

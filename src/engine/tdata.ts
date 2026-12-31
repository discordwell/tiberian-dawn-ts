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

// Translated to TypeScript and changed: TDATA.CPP and its header.

import {
  HOUSE_NONE, G, ObjectTypeClass, Theaters, XYP_COORD, Get_Radar_Icon, TerrainClass,
  ARMOR_STEEL, ARMOR_WOOD, MAP_CELL_W, REFRESH_EOL, RTTI_TERRAINTYPE, TERRAIN_BLOSSOMTREE1, TERRAIN_BLOSSOMTREE2, TERRAIN_CLUMP1, TERRAIN_CLUMP2,
  TERRAIN_CLUMP3, TERRAIN_CLUMP4, TERRAIN_CLUMP5, TERRAIN_COUNT, TERRAIN_FIRST, TERRAIN_NONE, TERRAIN_ROCK1, TERRAIN_ROCK2, TERRAIN_ROCK3,
  TERRAIN_ROCK4, TERRAIN_ROCK5, TERRAIN_ROCK6, TERRAIN_ROCK7, TERRAIN_TREE1, TERRAIN_TREE2, TERRAIN_TREE3, TERRAIN_TREE4, TERRAIN_TREE5,
  TERRAIN_TREE6, TERRAIN_TREE7, TERRAIN_TREE8, TERRAIN_TREE9, TERRAIN_TREE10, TERRAIN_TREE11, TERRAIN_TREE12, TERRAIN_TREE13, TERRAIN_TREE14,
  TERRAIN_TREE15, TERRAIN_TREE16, TERRAIN_TREE17, TERRAIN_TREE18, THEATER_TEMPERATE, THEATERF_DESERT, THEATERF_TEMPERATE, THEATERF_WINTER,
  TXT_BLOSSOM_TREE, TXT_ROCK, TXT_TREE,
  type HouseClass, type ObjectClass,
} from './all.ts'
import { MixFileClass } from '../formats/mixfile.ts'

const _simple = [REFRESH_EOL]

export class TerrainTypeClass extends ObjectTypeClass {
  Type: number = 0 // TerrainType, 1 byte
  /** Whether pictures of its crumbling follow the first one. */
  IsDestroyable: boolean = false
  /** Whether it changes after some time, as a blossom tree does. */
  IsTransformable: boolean = false
  IsTiberiumSpawn: boolean = false
  FullName: number = 0 // 16 bits, with a sign
  /** From the upper left corner to the foot of the trunk. Sorting goes by it. */
  CenterBase: number = 0 // COORDINATE
  /** Bit 1 << TheaterType is set for each theater that has this terrain. */
  Theater: number = 0 // 8 bits, no sign
  Occupy: readonly number[] | null = null // 16 bits, with a sign
  Overlap: readonly number[] | null = null // 16 bits, with a sign
  static Pointers: readonly TerrainTypeClass[] = []

  constructor(terrain: number, theater: number, centerbase: number, is_spawn: boolean, is_destroyable: boolean, is_transformable: boolean, is_flammable: boolean, is_crushable: boolean, is_selectable: boolean, is_legal_target: boolean, is_insignificant: boolean, is_immune: boolean, ininame: string, fullname: number, strength: number, armor: number, occupy: readonly number[] | null, overlap: readonly number[] | null) {
    super(true, is_flammable, is_crushable, true, is_selectable, is_legal_target, is_insignificant, is_immune, fullname, ininame, armor, strength)
    this.CenterBase = centerbase
    this.IsTiberiumSpawn = is_spawn
    this.IsDestroyable = is_destroyable
    this.IsTransformable = is_transformable
    this.Theater = theater
    this.Type = terrain
    this.Occupy = occupy
    this.Overlap = overlap
  }

  // Never: nobody asks the type of a tree
  override What_Am_I(): number {
    return RTTI_TERRAINTYPE
  }

  static From_Name(name: string | null): number {
    if (name !== null) {
      for (let index = TERRAIN_FIRST; index < TERRAIN_COUNT; index++) {
        if (name.toLowerCase() === TerrainTypeClass.Pointers[index]!.IniName.toLowerCase()) {
          return index
        }
      }
    }
    return TERRAIN_NONE // Never: no mission of the discs has an unknown name
  }

  static As_Reference(type: number): TerrainTypeClass {
    return TerrainTypeClass.Pointers[type]!
  }

  static Init(theater: number = THEATER_TEMPERATE): void {
    if (theater !== G.LastTheater) {
      for (let index = TERRAIN_FIRST; index < TERRAIN_COUNT; index++) {
        const terrain = TerrainTypeClass.As_Reference(index)

        /*
        **	Clear any existing shape pointer. All terrain is theater specific, thus if
        **	it isn't loaded in this routine, it shouldn't exist at all.
        */
        terrain.ImageData = null

        if (terrain.Theater & (1 << theater)) {
          terrain.ImageData = MixFileClass.Retrieve(`${terrain.IniName}.${Theaters[theater]!.Suffix}`)

          terrain.RadarIcon = Get_Radar_Icon(terrain.Get_Image_Data(), 0, 1, 3)
        }
      }
    }
  }

  static override One_Time(): void {}

  override Coord_Fixup(coord: number): number {
    return coord & 0xFF00FF00
  }

  // Never: only the editor asked for this
  override Create_And_Place(cell: number, house: number = HOUSE_NONE): boolean {
    if (TerrainClass.New(this.Type, cell) !== null) {
      return true
    }
    return false
  }

  // Never: only the editor asked for this
  override Create_One_Of(arg0: HouseClass | null): ObjectClass | null {
    return TerrainClass.New(this.Type, -1)
  }

  override Occupy_List(placement: boolean = false): readonly number[] | null {
    if (this.Occupy !== null) return this.Occupy

    return _simple
  }

  override Overlap_List(): readonly number[] | null {
    if (this.Overlap !== null) return this.Overlap

    return _simple
  }
}

const TREE_NORMAL = 600

const _List1 = [0, REFRESH_EOL]
const _List000010 = [MAP_CELL_W + 1, REFRESH_EOL]
const _List000011101000 = [MAP_CELL_W, MAP_CELL_W + 1, MAP_CELL_W + 2, MAP_CELL_W * 2, REFRESH_EOL]
const _List00001 = [4, REFRESH_EOL]
const _List000110 = [MAP_CELL_W, MAP_CELL_W + 1, REFRESH_EOL]
const _List000111 = [MAP_CELL_W, MAP_CELL_W + 1, MAP_CELL_W + 2, REFRESH_EOL]
const _List001011100110 = [2, MAP_CELL_W, MAP_CELL_W + 1, MAP_CELL_W + 2, MAP_CELL_W * 2 + 1, MAP_CELL_W * 2 + 2, REFRESH_EOL]
const _List0010 = [MAP_CELL_W, REFRESH_EOL]
const _List0011 = [MAP_CELL_W, MAP_CELL_W + 1, REFRESH_EOL]
const _List001 = [2, REFRESH_EOL]
const _List010110 = [1, MAP_CELL_W, MAP_CELL_W + 1, REFRESH_EOL]
const _List01 = [1, REFRESH_EOL]
const _List1001 = [0, MAP_CELL_W + 1, REFRESH_EOL]
const _List101001 = [0, 2, MAP_CELL_W + 2, REFRESH_EOL]
const _List10 = [0, REFRESH_EOL]
const _List110000011001 = [0, 1, MAP_CELL_W + 3, MAP_CELL_W * 2, MAP_CELL_W * 2 + 3, REFRESH_EOL]
const _List110000 = [0, 1, REFRESH_EOL]
const _List110001 = [0, 1, MAP_CELL_W + 2, REFRESH_EOL]
const _List1100 = [0, 1, REFRESH_EOL]
const _List110110 = [0, 1, MAP_CELL_W, MAP_CELL_W + 1, REFRESH_EOL]
const _List1101 = [0, 1, MAP_CELL_W + 1, REFRESH_EOL]
const _List111000010110 = [0, 1, 2, MAP_CELL_W + 3, MAP_CELL_W * 2 + 1, MAP_CELL_W * 2 + 2, REFRESH_EOL]
const _List111001 = [0, 1, 2, MAP_CELL_W + 2, REFRESH_EOL]
const _List111101 = [0, 1, 2, MAP_CELL_W, MAP_CELL_W + 2, REFRESH_EOL]
const _List11110 = [0, 1, 2, 3, REFRESH_EOL]

// terrain, theater, centerbase, is_spawn, is_destroyable, is_transformable, is_flammable, is_crushable, is_selectable, is_legal_target, is_insignificant, is_immune, ininame, fullname, strength, armor, occupy, overlap
const Tree1Class = new TerrainTypeClass(TERRAIN_TREE1, THEATERF_WINTER | THEATERF_TEMPERATE, XYP_COORD(11, 41), false, true, false, true, false, false, false, true, false, 'T01', TXT_TREE, TREE_NORMAL, ARMOR_WOOD, _List0010, _List1001)
const Tree2Class = new TerrainTypeClass(TERRAIN_TREE2, THEATERF_WINTER | THEATERF_TEMPERATE, XYP_COORD(11, 44), false, true, false, true, false, false, false, true, false, 'T02', TXT_TREE, TREE_NORMAL, ARMOR_WOOD, _List0010, _List1001)
const Tree3Class = new TerrainTypeClass(TERRAIN_TREE3, THEATERF_WINTER | THEATERF_TEMPERATE, XYP_COORD(12, 45), false, true, false, true, false, false, false, true, false, 'T03', TXT_TREE, TREE_NORMAL, ARMOR_WOOD, _List0010, _List1001)
const Tree4Class = new TerrainTypeClass(TERRAIN_TREE4, THEATERF_DESERT, XYP_COORD(8, 9), false, true, false, true, false, false, false, true, false, 'T04', TXT_TREE, TREE_NORMAL, ARMOR_WOOD, _List1, null)
const Tree5Class = new TerrainTypeClass(TERRAIN_TREE5, THEATERF_WINTER | THEATERF_TEMPERATE, XYP_COORD(15, 41), false, true, false, true, false, false, false, true, false, 'T05', TXT_TREE, TREE_NORMAL, ARMOR_WOOD, _List0010, _List1001)
const Tree6Class = new TerrainTypeClass(TERRAIN_TREE6, THEATERF_WINTER | THEATERF_TEMPERATE, XYP_COORD(16, 37), false, true, false, true, false, false, false, true, false, 'T06', TXT_TREE, TREE_NORMAL, ARMOR_WOOD, _List0010, _List1001)
const Tree7Class = new TerrainTypeClass(TERRAIN_TREE7, THEATERF_WINTER | THEATERF_TEMPERATE, XYP_COORD(15, 41), false, true, false, true, false, false, false, true, false, 'T07', TXT_TREE, TREE_NORMAL, ARMOR_WOOD, _List0010, _List1001)
const Tree8Class = new TerrainTypeClass(TERRAIN_TREE8, THEATERF_WINTER | THEATERF_TEMPERATE | THEATERF_DESERT, XYP_COORD(14, 22), false, true, false, true, false, false, false, true, false, 'T08', TXT_TREE, TREE_NORMAL, ARMOR_WOOD, _List10, _List01)
const Tree9Class = new TerrainTypeClass(TERRAIN_TREE9, THEATERF_DESERT, XYP_COORD(11, 22), false, true, false, true, false, false, false, true, false, 'T09', TXT_TREE, TREE_NORMAL, ARMOR_WOOD, _List10, _List01)
const Tree10Class = new TerrainTypeClass(TERRAIN_TREE10, THEATERF_WINTER | THEATERF_TEMPERATE, XYP_COORD(25, 43), false, true, false, true, false, false, false, true, false, 'T10', TXT_TREE, TREE_NORMAL, ARMOR_WOOD, _List0011, _List1100)
const Tree11Class = new TerrainTypeClass(TERRAIN_TREE11, THEATERF_WINTER | THEATERF_TEMPERATE, XYP_COORD(23, 44), false, true, false, true, false, false, false, true, false, 'T11', TXT_TREE, TREE_NORMAL, ARMOR_WOOD, _List0011, _List1100)
const Tree12Class = new TerrainTypeClass(TERRAIN_TREE12, THEATERF_WINTER | THEATERF_TEMPERATE, XYP_COORD(14, 36), false, true, false, true, false, false, false, true, false, 'T12', TXT_TREE, TREE_NORMAL, ARMOR_WOOD, _List0010, _List1001)
const Tree13Class = new TerrainTypeClass(TERRAIN_TREE13, THEATERF_WINTER | THEATERF_TEMPERATE, XYP_COORD(19, 40), false, true, false, true, false, false, false, true, false, 'T13', TXT_TREE, TREE_NORMAL, ARMOR_WOOD, _List0010, _List1101)
const Tree14Class = new TerrainTypeClass(TERRAIN_TREE14, THEATERF_WINTER | THEATERF_TEMPERATE, XYP_COORD(19, 40), false, true, false, true, false, false, false, true, false, 'T14', TXT_TREE, TREE_NORMAL, ARMOR_WOOD, _List0011, _List1100)
const Tree15Class = new TerrainTypeClass(TERRAIN_TREE15, THEATERF_WINTER | THEATERF_TEMPERATE, XYP_COORD(19, 40), false, true, false, true, false, false, false, true, false, 'T15', TXT_TREE, TREE_NORMAL, ARMOR_WOOD, _List0011, _List1100)
const Tree16Class = new TerrainTypeClass(TERRAIN_TREE16, THEATERF_WINTER | THEATERF_TEMPERATE, XYP_COORD(13, 36), false, true, false, true, false, false, false, true, false, 'T16', TXT_TREE, TREE_NORMAL, ARMOR_WOOD, _List0010, _List1001)
const Tree17Class = new TerrainTypeClass(TERRAIN_TREE17, THEATERF_WINTER | THEATERF_TEMPERATE, XYP_COORD(18, 44), false, true, false, true, false, false, false, true, false, 'T17', TXT_TREE, TREE_NORMAL, ARMOR_WOOD, _List0010, _List1001)
const Tree18Class = new TerrainTypeClass(TERRAIN_TREE18, THEATERF_DESERT, XYP_COORD(33, 40), false, true, false, true, false, false, false, true, false, 'T18', TXT_TREE, TREE_NORMAL, ARMOR_WOOD, _List000010, _List111101)
const Split1Class = new TerrainTypeClass(TERRAIN_BLOSSOMTREE1, THEATERF_TEMPERATE | THEATERF_WINTER, XYP_COORD(18, 44), true, false, true, false, false, false, false, true, true, 'SPLIT2', TXT_BLOSSOM_TREE, TREE_NORMAL, ARMOR_WOOD, _List0010, _List1101)
const Split2Class = new TerrainTypeClass(TERRAIN_BLOSSOMTREE2, THEATERF_TEMPERATE | THEATERF_WINTER | THEATERF_DESERT, XYP_COORD(18, 44), true, false, true, false, false, false, false, true, true, 'SPLIT3', TXT_BLOSSOM_TREE, TREE_NORMAL, ARMOR_WOOD, _List0010, _List1101)
const Clump1Class = new TerrainTypeClass(TERRAIN_CLUMP1, THEATERF_WINTER | THEATERF_TEMPERATE, XYP_COORD(28, 41), false, false, false, false, false, false, false, true, true, 'TC01', TXT_TREE, TREE_NORMAL, ARMOR_WOOD, _List000110, _List110001)
const Clump2Class = new TerrainTypeClass(TERRAIN_CLUMP2, THEATERF_WINTER | THEATERF_TEMPERATE, XYP_COORD(38, 41), false, false, false, false, false, false, false, true, true, 'TC02', TXT_TREE, TREE_NORMAL, ARMOR_WOOD, _List010110, _List101001)
const Clump3Class = new TerrainTypeClass(TERRAIN_CLUMP3, THEATERF_WINTER | THEATERF_TEMPERATE, XYP_COORD(33, 35), false, false, false, false, false, false, false, true, true, 'TC03', TXT_TREE, TREE_NORMAL, ARMOR_WOOD, _List110110, _List001)
const Clump4Class = new TerrainTypeClass(TERRAIN_CLUMP4, THEATERF_WINTER | THEATERF_TEMPERATE, XYP_COORD(44, 49), false, false, false, false, false, false, false, true, true, 'TC04', TXT_TREE, TREE_NORMAL, ARMOR_WOOD, _List000011101000, _List111000010110)
const Clump5Class = new TerrainTypeClass(TERRAIN_CLUMP5, THEATERF_WINTER | THEATERF_TEMPERATE, XYP_COORD(49, 58), false, false, false, false, false, false, false, true, true, 'TC05', TXT_TREE, TREE_NORMAL, ARMOR_WOOD, _List001011100110, _List110000011001)
const Rock1Class = new TerrainTypeClass(TERRAIN_ROCK1, THEATERF_DESERT, XYP_COORD(33, 41), false, false, false, false, false, false, false, true, true, 'ROCK1', TXT_ROCK, 1000, ARMOR_STEEL, _List0011, _List111001)
const Rock2Class = new TerrainTypeClass(TERRAIN_ROCK2, THEATERF_DESERT, XYP_COORD(24, 23), false, false, false, false, false, false, false, true, true, 'ROCK2', TXT_ROCK, 1000, ARMOR_STEEL, _List1100, _List001)
const Rock3Class = new TerrainTypeClass(TERRAIN_ROCK3, THEATERF_DESERT, XYP_COORD(20, 39), false, false, false, false, false, false, false, true, true, 'ROCK3', TXT_ROCK, 1000, ARMOR_STEEL, _List000110, _List110001)
const Rock4Class = new TerrainTypeClass(TERRAIN_ROCK4, THEATERF_DESERT, XYP_COORD(12, 20), false, false, false, false, false, false, false, true, true, 'ROCK4', TXT_ROCK, 1000, ARMOR_STEEL, _List10, _List01)
const Rock5Class = new TerrainTypeClass(TERRAIN_ROCK5, THEATERF_DESERT, XYP_COORD(17, 19), false, false, false, false, false, false, false, true, true, 'ROCK5', TXT_ROCK, 1000, ARMOR_STEEL, _List10, _List01)
const Rock6Class = new TerrainTypeClass(TERRAIN_ROCK6, THEATERF_DESERT, XYP_COORD(28, 40), false, false, false, false, false, false, false, true, true, 'ROCK6', TXT_ROCK, 1000, ARMOR_STEEL, _List000111, _List110000)
const Rock7Class = new TerrainTypeClass(TERRAIN_ROCK7, THEATERF_DESERT, XYP_COORD(57, 22), false, false, false, false, false, false, false, true, true, 'ROCK7', TXT_ROCK, 1000, ARMOR_STEEL, _List11110, _List00001)

/** By TerrainType. */
TerrainTypeClass.Pointers = [
  Tree1Class, Tree2Class, Tree3Class, Tree4Class, Tree5Class, Tree6Class, Tree7Class, Tree8Class, Tree9Class, Tree10Class, Tree11Class, Tree12Class,
  Tree13Class, Tree14Class, Tree15Class, Tree16Class, Tree17Class, Tree18Class, Split1Class, Split2Class, Clump1Class, Clump2Class, Clump3Class,
  Clump4Class, Clump5Class, Rock1Class, Rock2Class, Rock3Class, Rock4Class, Rock5Class, Rock6Class, Rock7Class,
]

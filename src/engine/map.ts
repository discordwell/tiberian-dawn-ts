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

// Translated to TypeScript and changed: MAP.CPP and its header.
// Left out: Write_Binary, which only the editor needs, and Validate, which looks for damaged memory.

import { Get_Icon_Set_Map } from '../formats/iconset.ts'
import { MixFileClass } from '../formats/mixfile.ts'
import {
  Cell_Coord, Cell_X, Cell_Y, CellClass, CellTriggers, CLOAKED, Coord_Cell, Distance, Distance_Cell, FACING_COUNT, FACING_N, FACING_NW, G, GAME_NORMAL, GScreenClass, HOUSE_NONE,
  HouseClass, LAND_CLEAR, LAND_TIBERIUM, Map, MAP_CELL_H, MAP_CELL_TOTAL, MAP_CELL_W, MAP_REGION_WIDTH, OVERLAY_NONE, OVERLAY_TIBERIUM1, OVERLAY_TIBERIUM12, OVERLAY_WOOD_CRATE,
  OverlayClass, Overlays, Random_Pick, REFRESH_EOL, REGION_HEIGHT, REGION_WIDTH, RTTI_BUILDING, SMUDGE_NONE, Special, TEMPLATE_BRIDGE1, TEMPLATE_BRIDGE2, TEMPLATE_BRIDGE3,
  TEMPLATE_BRIDGE4, TEMPLATE_CLEAR1, TEMPLATE_NONE, TemplateTypeClass, XY_Cell, type ObjectClass, type Ref, type TechnoClass,
} from './all.ts'

/** Close_Object looks at the cell itself and at the eight around it. */
const _offsets: readonly number[] = [
  0, -1, 1, -MAP_CELL_W, MAP_CELL_W, MAP_CELL_W - 1, MAP_CELL_W + 1, -(MAP_CELL_W - 1), -(MAP_CELL_W + 1),
]

/** Of QUEUE.CPP: adds a value to the sum by which two machines see whether they have the same scenario. */
export function Add_CRC(crc: Ref<number>, val: number): void {
  crc.Value = ((crc.Value << 1) + val + (crc.Value >>> 31)) | 0
}

export class MapClass extends GScreenClass {
  /*
  **	This is the dimensions and position of the sub section of the global map.
  **	It is this region that appears on the radar map and constrains normal
  **	movement.
  */
  MapCellX: number = 0
  MapCellY: number = 0
  MapCellWidth: number = 0
  MapCellHeight: number = 0

  /** This is the total value of all harvestable Tiberium on the map. */
  TotalValue: number = 0

  XSize: number = 0
  YSize: number = 0
  Size: number = 0

  /** By radius: how many entries of RadiusOffset lie within it. */
  static readonly RadiusCount: readonly number[] = [1, 9, 21, 37, 61, 89, 121, 161, 205, 253, 309]
  /** The cells around a cell, from the inside out: what to add to its number. */
  static readonly RadiusOffset: readonly number[] = [
    /* 0 */ 0,
    /* 1 */ -65, -64, -63, -1, 1, 63, 64, 65,
    /* 2 */ -129, -128, -127, -66, -62, -2, 2, 62, 66, 127, 128, 129,
    /* 3 */ -193, -192, -191, -130, -126, -67, -61, -3, 3, 61, 67, 126, 130, 191, 192, 193,
    /* 4 */ -257, -256, -255, -195, -194, -190, -189, -131, -125, -68, -60, -4, 4, 60, 68, 125, 131, 189, 190, 194, 195, 255, 256, 257,
    /* 5 */ -321, -320, -319, -259, -258, -254, -253, -196, -188, -132, -124, -69, -59, -5, 5, 59, 69, 124, 132, 188, 196, 253, 254, 258, 259, 319,
      320, 321,
    /* 6 */ -385, -384, -383, -323, -322, -318, -317, -260, -252, -197, -187, -133, -123, -70, -58, -6, 6, 58, 70, 123, 133, 187, 197, 252, 260, 317,
      318, 322, 323, 383, 384, 385,
    /* 7 */ -449, -448, -447, -387, -386, -382, -381, -325, -324, -316, -315, -261, -251, -198, -186, -134, -122, -71, -57, -7, 7, 57, 71, 122, 134,
      186, 198, 251, 261, 315, 316, 324, 325, 381, 382, 386, 387, 447, 448, 449,
    /* 8 */ -513, -512, -511, -451, -450, -446, -445, -389, -388, -380, -379, -326, -314, -262, -250, -199, -185, -135, -121, -72, -56, -8, 8, 56, 72,
      121, 135, 185, 199, 250, 262, 314, 326, 379, 380, 388, 389, 445, 446, 450, 451, 511, 512, 513,
    /* 9 */ -577, -576, -575, -515, -514, -510, -509, -453, -452, -444, -443, -390, -378, -327, -313, -263, -249, -200, -184, -136, -120, -73, -55,
      -9, 9, 55, 73, 120, 136, 184, 200, 249, 263, 313, 327, 378, 390, 443, 444, 452, 453, 509, 510, 514, 515, 575, 576, 577,
    /* 10 */ -641, -640, -639, -579, -578, -574, -573, -517, -516, -508, -507, -455, -454, -442, -441, -391, -377, -328, -312, -264, -248, -201, -183,
      -137, -119, -74, -54, -10, 10, 54, 74, 119, 137, 183, 201, 248, 264, 312, 328, 377, 391, 441, 442, 454, 455, 507, 508, 516, 517, 573, 574, 578,
      579, 639, 640, 641,
  ]

  /** Tiberium growth potential cells are recorded here. */
  TiberiumGrowth = new Int16Array(50)
  TiberiumGrowthCount: number = 0

  /** List of cells that are full enough strength that they could spread Tiberium to adjacent cells. */
  TiberiumSpread = new Int16Array(50)
  TiberiumSpreadCount: number = 0

  /** This is the current cell number in the incremental map scan process. */
  TiberiumScan: number = 0

  /** Whether that scan runs forward. It alternates between forward and backward scanning in order to avoid the "Tiberium Creep". */
  IsForwardScan: boolean = false

  /** The cells, in the order of their numbers. In the C++ the map is a vector of them. */
  Vector: CellClass[] = []
  /** The number of each cell. No field that others see: it follows from Vector, and a saved game does not hold it. */
  #Places = new globalThis.Map<CellClass, number>()

  /**
   * The C++ `Map[cell]`. The game now and then asks for a cell outside of the map, when a vehicle that comes in over the northern edge turns, for example. The
   * original then reads and writes what lies beside its cells. Here that is an empty cell, and what is written to it is lost.
   */
  Cell(cell: number): CellClass {
    const ptr = this.Vector[cell]
    if (ptr === undefined) {
      if (!Number.isInteger(cell)) throw new Error(`${cell} is no cell`)
      const nowhere = new CellClass()
      nowhere.Construct_Cell()
      return nowhere
    }
    return ptr
  }

  /** The number of a cell of this map, or -1 for one outside of it. */
  ID(ptr: CellClass): number {
    let index = this.#Places.get(ptr)
    if (index === undefined) {
      // The cells are new: they have just been allocated, or came out of a saved game.
      this.#Places = new globalThis.Map(this.Vector.map((cell, place) => [cell, place]))
      index = this.#Places.get(ptr)
      if (index === undefined) return -1
    }
    return index
  }

  Construct_Map(): void {
    this.Construct_GScreen()
  }

  override One_Time(): void {
    super.One_Time()

    this.XSize = MAP_CELL_W
    this.YSize = MAP_CELL_H
    this.Size = this.XSize * this.YSize

    /*
    **	Allocate the cell array.
    */
    this.Alloc_Cells()

    /*
    **	Init the CellTriggers array to the required size.
    */
    while (CellTriggers.length < MAP_CELL_TOTAL) CellTriggers.push(null)
  }

  override Init_Clear(): void {
    super.Init_Clear()
    this.Init_Cells()
    this.TiberiumScan = 0
    this.IsForwardScan = true
    this.TiberiumGrowthCount = 0
    this.TiberiumSpreadCount = 0
  }

  Alloc_Cells(): void {
    this.Vector = Array.from({ length: this.Size }, () => {
      const cell = new CellClass()
      cell.Construct_Cell()
      return cell
    })
  }

  Free_Cells(): void {
    this.Vector = []
  }

  Init_Cells(): void {
    this.TotalValue = 0
    for (let index = 0; index < MAP_CELL_TOTAL; index++) {
      const cell = Object.assign(Map.Cell(index), new CellClass())
      cell.Overlay = OVERLAY_NONE
      cell.Smudge = SMUDGE_NONE
      cell.TType = TEMPLATE_NONE
      cell.Owner = HOUSE_NONE
      cell.InfType = HOUSE_NONE
    }
  }

  Set_Map_Dimensions(x: number, y: number, w: number, h: number): void {
    this.MapCellX = x
    this.MapCellY = y
    this.MapCellWidth = w
    this.MapCellHeight = h
  }

  /** Reveals the cells around a cell. An incremental sighting is one that has been made before from here or from the cell beside. */
  Sight_From(cell: number, sightrange: number, incremental: boolean = false): void {
    /*
    **	Units that are off-map cannot sight.
    */
    if (!this.In_Radar(cell)) return
    if (sightrange === 0 || sightrange > 10) return

    /*
    **	Determine logical cell coordinate for center scan point.
    */
    const xx = Cell_X(cell)

    /*
    **	Incremental scans only scan the outer rings. Full scans
    **	scan all internal cells as well.
    */
    const count = MapClass.RadiusCount[sightrange]!
    let ptr = 0
    if (incremental) {
      if (sightrange > 1) {
        ptr = MapClass.RadiusCount[sightrange - 2]!
      }
    }

    /*
    **	Process all offsets required for the desired scan.
    */
    for (; ptr < count; ptr++) {
      const newcell = ((cell + MapClass.RadiusOffset[ptr]!) << 16) >> 16

      /*
      **	Determine if the map edge has been wrapped. If so,
      **	then don't process the cell.
      */
      if (newcell >>> 0 >= MAP_CELL_TOTAL) continue
      const xdiff = Math.abs(Cell_X(newcell) - xx)
      if (xdiff > sightrange) continue
      if (Distance_Cell(newcell, cell) > sightrange) continue

      /*
      **	Map the cell. For incremental scans, then update
      **	adjacent cells as well. For full scans, just update
      **	the cell itself.
      */
      if (!this.Cell(newcell).IsMapped) {
        Map.Map_Cell(newcell, G.PlayerPtr)
      }
    }
  }

  /** The longer side and half of the shorter, in cells. */
  Cell_Distance(cell1: number, cell2: number): number {
    const x = Math.abs(Cell_X(cell1) - Cell_X(cell2))
    const y = Math.abs(Cell_Y(cell1) - Cell_Y(cell2))

    if (x > y) {
      return x + (y >> 1)
    }
    return y + (x >> 1)
  }

  /** Whether a cell is in the part of the map that can be played on. */
  In_Radar(cell: number): boolean {
    if (cell & 0xF000) return false
    return (Cell_X(cell) - this.MapCellX) >>> 0 < this.MapCellWidth >>> 0 && (Cell_Y(cell) - this.MapCellY) >>> 0 < this.MapCellHeight >>> 0
  }

  /*
  **	The four functions below walk a list of cells that the object gives. That list may be the buffer of Coord_Spillage_List,
  **	and what they call may fill it anew. The C++ then goes on with the new content, so the list is read entry by entry.
  */

  Place_Down(cell: number, object: ObjectClass | null): void {
    if (object === null) return

    let list = object.Occupy_List_Bool()!
    for (let index = 0; list[index] !== REFRESH_EOL; index++) {
      const newcell = ((cell + list[index]!) << 16) >> 16
      if (newcell >>> 0 < MAP_CELL_TOTAL) {
        this.Cell(newcell).Occupy_Down(object)
        this.Cell(newcell).Recalc_Attributes()
        this.Cell(newcell).Redraw_Objects()
      }
    }

    list = object.Overlap_List()!
    for (let index = 0; list[index] !== REFRESH_EOL; index++) {
      const newcell = ((cell + list[index]!) << 16) >> 16
      if (newcell >>> 0 < MAP_CELL_TOTAL) {
        this.Cell(newcell).Overlap_Down(object)
        this.Cell(newcell).Redraw_Objects()
      }
    }
  }

  Pick_Up(cell: number, object: ObjectClass | null): void {
    if (object === null) return

    let list = object.Occupy_List_Bool()!
    for (let index = 0; list[index] !== REFRESH_EOL; index++) {
      const newcell = ((cell + list[index]!) << 16) >> 16
      if (newcell >>> 0 < MAP_CELL_TOTAL) {
        this.Cell(newcell).Occupy_Up(object)
        this.Cell(newcell).Recalc_Attributes()
        this.Cell(newcell).Redraw_Objects()
      }
    }

    list = object.Overlap_List()!
    for (let index = 0; list[index] !== REFRESH_EOL; index++) {
      const newcell = ((cell + list[index]!) << 16) >> 16
      if (newcell >>> 0 < MAP_CELL_TOTAL) {
        this.Cell(newcell).Overlap_Up(object)
        this.Cell(newcell).Redraw_Objects()
      }
    }
  }

  /** Place_Down for an object whose picture became larger, and that lies where it did: it does not occupy the cells anew. */
  Overlap_Down(cell: number, object: ObjectClass | null): void {
    if (object === null) return

    const list = object.Overlap_List()!
    for (let index = 0; list[index] !== REFRESH_EOL; index++) {
      const newcell = ((cell + list[index]!) << 16) >> 16
      if (newcell >>> 0 < MAP_CELL_TOTAL) {
        this.Cell(newcell).Overlap_Down(object)
        this.Cell(newcell).Redraw_Objects()
      }
    }
  }

  Overlap_Up(cell: number, object: ObjectClass | null): void {
    if (object === null) return

    const list = object.Overlap_List()!
    for (let index = 0; list[index] !== REFRESH_EOL; index++) {
      const newcell = ((cell + list[index]!) << 16) >> 16
      if (newcell >>> 0 < MAP_CELL_TOTAL) {
        this.Cell(newcell).Overlap_Up(object)
        this.Cell(newcell).Redraw_Objects()
      }
    }
  }

  /** Smooths the tiberium of a new map, and returns what all of it is worth. */
  Overpass(): number {
    let value = 0

    /*
    **	Smooth out Tiberium. Cells that are not surrounded by other tiberium
    **	will be reduced in density.
    */
    for (let y = 0; y < this.MapCellHeight - 1; y++) {
      for (let x = 0; x < this.MapCellWidth; x++) {
        value = (value + this.Cell((this.MapCellY + y) * MAP_CELL_W + (this.MapCellX + x)).Tiberium_Adjust(true)) | 0
      }
    }
    return value
  }

  /** Reads the terrain of a scenario: for each cell the number of its template and of the icon in it, a byte each. */
  Read_Binary(root: string, crc: Ref<number>): boolean {
    /*
    **	Filename = INI name with BIN extension.
    */
    const found = MixFileClass.Offset(`${root}.BIN`)
    if (found === null) return false
    const file = found.mixfile.Content(found.block)

    /*
    **	Loop through all cells.
    */
    let i: number
    for (i = 0; i < MAP_CELL_TOTAL; i++) {
      const cellptr = Map.Cell(i)

      if (file.length < (i + 1) * 2) break
      let TType = file[i * 2]! // 255 is TEMPLATE_NONE
      let TIcon = file[i * 2 + 1]!

      /*
      **	Verify that the template type actually contains the template number specified. If
      **	an illegal icon was specified, then replace it with clear terrain. For a number beyond the
      **	end of the template's file the original looks at what lies behind it. That makes no
      **	difference in the three cells of the released maps that have such a number.
      */
      if (TType !== TEMPLATE_CLEAR1 && TType !== TEMPLATE_NONE) {
        const shape = TemplateTypeClass.As_Reference(TType).Get_Image_Data()
        if (shape !== null) {
          const map = Get_Icon_Set_Map(shape)
          if (map[TIcon] === 0xFF) {
            TIcon = 0
            TType = TEMPLATE_NONE
          }
        }
      }

      cellptr.TType = TType
      cellptr.TIcon = TIcon
      cellptr.Recalc_Attributes()

      Add_CRC(crc, cellptr.TType)
      Add_CRC(crc, cellptr.TIcon)
    }

    return i === MAP_CELL_TOTAL
  }

  /** The growth and the spread of tiberium. */
  Logic(): void {
    /*
    **	Bail early if there is no allowed growth or spread of Tiberium.
    */
    if (!Special.IsTGrowth && !Special.IsTSpread) return

    /*
    **	Scan another block of the map in order to accumulate the potential
    **	Tiberium cells that can grow or spread.
    */
    let subcount = 30
    let index: number
    for (index = this.TiberiumScan; index < MAP_CELL_TOTAL; index++) {
      let cell = index
      if (!this.IsForwardScan) cell = MAP_CELL_TOTAL - 1 - index
      const ptr = this.Cell(cell)

      if (Special.IsTGrowth && ptr.Land_Type() === LAND_TIBERIUM && ptr.OverlayData < 11) {
        if (this.TiberiumGrowthCount < this.TiberiumGrowth.length) {
          this.TiberiumGrowth[this.TiberiumGrowthCount++] = cell
        } else {
          this.TiberiumGrowth[Random_Pick(0, this.TiberiumGrowthCount - 1)] = cell
        }
      }

      /*
      **	Heavy Tiberium growth can spread. The original asks for IsTSpread only here and not at the blossom trees.
      */
      const terrain = ptr.Cell_Terrain()
      if ((Special.IsTSpread && ptr.Land_Type() === LAND_TIBERIUM && ptr.OverlayData > 6) || (terrain !== null && terrain.Class.IsTiberiumSpawn)) {
        let tries = 1
        if (terrain !== null) tries = 3
        for (let i = 0; i < tries; i++) {
          if (this.TiberiumSpreadCount < this.TiberiumSpread.length) {
            this.TiberiumSpread[this.TiberiumSpreadCount++] = cell
          } else {
            this.TiberiumSpread[Random_Pick(0, this.TiberiumSpreadCount - 1)] = cell
          }
        }
      }
      subcount--
      if (subcount === 0) break
    }
    this.TiberiumScan = index

    if (this.TiberiumScan >= MAP_CELL_TOTAL) {
      let tries = 1
      if (Special.IsTFast || G.GameToPlay !== GAME_NORMAL) tries = 2
      this.TiberiumScan = 0
      this.IsForwardScan = !this.IsForwardScan

      /*
      **	Growth logic.
      */
      if (this.TiberiumGrowthCount !== 0) {
        for (let i = 0; i < tries; i++) {
          const cell = this.TiberiumGrowth[Random_Pick(0, this.TiberiumGrowthCount - 1)]!
          const newcell = this.Cell(cell)
          if (newcell.Land_Type() === LAND_TIBERIUM && newcell.OverlayData < 12 - 1) {
            newcell.OverlayData++
          }
        }
      }
      this.TiberiumGrowthCount = 0

      /*
      **	Spread logic.
      */
      if (this.TiberiumSpreadCount !== 0) {
        for (let i = 0; i < tries; i++) {
          const cell = this.TiberiumSpread[Random_Pick(0, this.TiberiumSpreadCount - 1)]!

          /*
          **	Find a pseudo-random adjacent cell that doesn't contain any tiberium.
          */
          if (Map.In_Radar(cell)) {
            const offset = Random_Pick(FACING_N, FACING_NW)
            for (let index = FACING_N as number; index < FACING_COUNT; index++) {
              const newcell = this.Cell(cell).Adjacent_Cell((index + offset) & 0x07)

              if (newcell.Cell_Object() === null && newcell.Land_Type() === LAND_CLEAR && newcell.Overlay === OVERLAY_NONE) {
                let found = false

                switch (newcell.TType) {
                  case TEMPLATE_BRIDGE1:
                  case TEMPLATE_BRIDGE2:
                  case TEMPLATE_BRIDGE3:
                  case TEMPLATE_BRIDGE4:
                    break

                  default:
                    found = true
                    if (Overlays.Avail() > 0) OverlayClass.New(Random_Pick(OVERLAY_TIBERIUM1, OVERLAY_TIBERIUM12), newcell.Cell_Number())
                    newcell.OverlayData = 1
                    break
                }
                if (found) break
              }
            }
          }
        }
      }
      this.TiberiumSpreadCount = 0
    }
  }

  /** The region a cell lies in. There is a border of regions around the map. */
  Cell_Region(cell: number): number {
    return ((Cell_X(cell) / REGION_WIDTH) | 0) + 1 + (((Cell_Y(cell) / REGION_HEIGHT) | 0) + 1) * MAP_REGION_WIDTH
  }

  /** How dangerous a cell is for a house. */
  Cell_Threat(cell: number, house: number): number {
    let threat = HouseClass.As_Pointer(house)!.Regions[Map.Cell_Region(Map.Cell(cell).Cell_Number())]!.Threat_Value()
    if (threat === 0 && Map.Cell(cell).IsVisible) {
      threat = 1
    }
    return threat
  }

  /** Lays a crate anywhere on the map. It tries a hundred times to find a free cell. */
  Place_Random_Crate(): boolean {
    const old = G.ScenarioInit
    G.ScenarioInit = 0
    for (let index = 0; index < 100; index++) {
      const x = Random_Pick(0, this.MapCellWidth - 1)
      const y = Random_Pick(0, this.MapCellHeight - 1)
      const cell = XY_Cell(this.MapCellX + x, this.MapCellY + y)

      const ptr = this.Cell(cell)
      if (ptr.Is_Generally_Clear() && ptr.Overlay === OVERLAY_NONE) {
        ptr.Overlay = OVERLAY_WOOD_CRATE
        ptr.OverlayData = 0
        ptr.Redraw_Objects()
        G.ScenarioInit = old
        return true
      }
    }
    G.ScenarioInit = old
    return false
  }

  Detach(_object: ObjectClass | null): void {}

  /** The object that a click at `coord` means, if one is near enough. */
  Close_Object(coord: number): ObjectClass | null {
    let object: ObjectClass | null = null
    let distance = 0
    const cell = Coord_Cell(coord)

    /*
    **	Scan through current and adjacent cells, looking for the
    **	closest object (within reason) to the specified coordinate.
    */
    for (const offset of _offsets) {
      /*
      **	Examine the cell for close object. Make sure that the cell actually is a
      **	legal one.
      */
      const newcell = ((cell + offset) << 16) >> 16
      if (this.In_Radar(newcell)) {
        /*
        **	Search through all objects that occupy this cell and then
        **	find the closest object. Check against any previously found object
        **	to ensure that it is actually closer.
        */
        let o = this.Cell(newcell).Cell_Occupier()
        while (o !== null) {
          /*
          **	Special case check to ignore cloaked object if not owned by the player.
          */
          if (!o.Is_Techno() || (o as TechnoClass).IsOwnedByPlayer || (o as TechnoClass).Cloak !== CLOAKED) {
            let d = -1
            if (o.What_Am_I() === RTTI_BUILDING) {
              d = Distance(coord, Cell_Coord(newcell))
              if (d > 0x00B5) d = -1
            } else {
              d = Distance(coord, o.Center_Coord())
            }
            if (d >= 0 && (object === null || d < distance)) {
              distance = d
              object = o
            }
          }
          o = o.Next
        }
      }
    }

    /*
    **	Only return the object if it is within 1/4 cell distance from the specified
    **	coordinate.
    */
    if (object !== null && distance > 0xB5) {
      object = null
    }
    return object
  }
}

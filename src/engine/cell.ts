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

// Translated to TypeScript and changed: CELL.CPP and its header, with CellClass::Should_Save of IOMAP.CPP.

import {
  ANIM_ATOM_BLAST, ANIM_CRATE_DEVIATOR, ANIM_CRATE_DOLLAR, ANIM_CRATE_EARTH, ANIM_CRATE_EMPULSE, ANIM_CRATE_INVUN, ANIM_CRATE_MISSILE, ANIM_CRATE_STEALTH, ANIM_FBALL1, ANIM_ION_CANNON,
  ANIM_NAPALM3, AdjacentCell, AnimClass, As_Target_Cell, BuildingTypeClass, C_DOWN_LEFT, C_DOWN_RIGHT, C_LEFT, C_LEFT_DOWN, C_LEFT_UP, C_LEFT_UPDOWN, C_NONE, C_RIGHT, C_RIGHT_DOWN,
  C_RIGHT_UP, C_RIGHT_UPDOWN, C_UPDOWN_LEFT, C_UPDOWN_RIGHT, C_UP_LEFT, C_UP_RIGHT, CellTriggers, Cell_Coord, Coord_Add, Coord_Mid, Coord_Scatter, Coord_X, Coord_Y, CrateTimer, DisplayClass,
  Distance, Explosion_Damage, FACING_COUNT, FACING_E, FACING_FIRST, FACING_N, FACING_NE, FACING_NONE, FACING_NW, FACING_S, FACING_SE, FACING_SW, FACING_W, G, GAME_INTERNET, GAME_NORMAL,
  Ground, HOUSE_BAD, HOUSE_COUNT, HOUSE_FIRST, HOUSE_JP, HOUSE_NEUTRAL, HOUSE_NONE, HouseClass, INFANTRY_E1, INFANTRY_E2, INFANTRY_E3, INFANTRY_E4, INFANTRY_E5, INFANTRY_E7, INFANTRY_RAMBO,
  InfantryTypeClass, LAND_CLEAR, LAND_TIBERIUM, LAYER_GROUND, Logic, MAP_CELL_TOTAL, MARK_CHANGE, Map, OVERLAY_BARBWIRE_WALL, OVERLAY_BRICK_WALL, OVERLAY_CONCRETE, OVERLAY_CYCLONE_WALL,
  OVERLAY_NONE, OVERLAY_SANDBAG_WALL, OVERLAY_STEEL_CRATE, OVERLAY_TIBERIUM1, OVERLAY_TIBERIUM12, ObjectClass, OverlayTypeClass, Pixel_To_Lepton, RTTI_AIRCRAFT, RTTI_BUILDING, RTTI_INFANTRY,
  RTTI_SPECIAL, RTTI_TERRAIN, RTTI_UNIT, Random_Pick, SMUDGE_NONE, SPC_AIR_STRIKE, SPC_ION_CANNON, SPC_NUCLEAR_BOMB, STRUCTF_CONST, STRUCTF_REFINERY, STRUCT_POWER, STRUCT_REFINERY,
  SmudgeTypeClass, Special, StoppingCoordAbs, TBLACK, TEMPLATE_CLEAR1, TEMPLATE_NONE, TemplateTypeClass, UNITF_HARVESTER, UNITF_MCV, UNIT_COUNT, UNIT_FIRST, UNIT_HARVESTER, UNIT_MCV,
  UNIT_VICE, UnitClass, UnitTypeClass, UnitTypeClass_TIBERIUM_STEP, Untranslated, WARHEAD_FIRE, WARHEAD_HE, XY_Coord, type BuildingClass, type FootClass, type InfantryClass,
  type TechnoClass, type TerrainClass, type TriggerClass,
} from './all.ts'

// The bits of Flag, the C++ union with `Occupy`. Bits 0 to 4 are the five places for infantry: center, NW, NE, SW, SE.
const OCCUPY_VEHICLE = 0x20 // Reserved for vehicle occupation.
const OCCUPY_MONOLITH = 0x40 // Some immovable blockage is in cell.
const OCCUPY_BUILDING = 0x80 // A building of some type (usually blocks movement).

/** Beside the cell in the four directions of a wall, and the cell itself last. */
const _offsets: readonly number[] = [FACING_N, FACING_E, FACING_S, FACING_W, FACING_NONE]

/** The neighbours that concrete looks at, in the order of the bits below: in an even column those to the west, in an odd one those to the east. */
const _even: readonly number[] = [FACING_N, FACING_S, FACING_SW, FACING_W, FACING_NW]
const _odd: readonly number[] = [FACING_N, FACING_NE, FACING_E, FACING_SE, FACING_S]
const OF_N = 0x01, OF_NE = 0x02, OF_E = 0x04, OF_SE = 0x08, OF_S = 0x10
const EF_N = 0x01, EF_NW = 0x10, EF_W = 0x08, EF_SW = 0x04, EF_S = 0x02

/** By the place asked for: the other places, the closest first. For the center all are equally far, and _alternate mixes them up. */
const _sequence: readonly (readonly number[])[] = [[1, 2, 3, 4], [0, 2, 3, 4], [0, 1, 4, 3], [0, 1, 4, 2], [0, 2, 3, 1]]
const _alternate: readonly (readonly number[])[] = [[1, 2, 3, 4], [2, 3, 4, 1], [3, 4, 1, 2], [4, 1, 2, 3]]

/** How thick Tiberium lies, by the number of cells around with Tiberium. */
const _adj: readonly number[] = [0, 1, 3, 4, 6, 7, 8, 10, 11]

// What can be in a crate.
const MONEY = 0 // Cash award.
const UNIT = 1 // A free unit.
const NUKE = 2 // A nuclear device that explodes.
const ION = 3 // Calls forth an ion blast on discoverer.
const NUKE_MISSILE = 4 // Gets a one time nuclear missile options.
const ION_BLAST = 5 // Gets a one time ion blast option.
const AIR_STRIKE = 6 // Gets a one time air strike option.
const HEAL_BASE = 7 // Heals the player's entire base.
const CLOAK = 8 // Units in region gain cloak ability.
const EXPLOSION = 9 // Conventional explosion.
const NAPALM = 10 // A napalm explosion.
const SQUAD = 11 // A mixed squad of friendly infantry appear.
const VISCEROID = 12 // A visceroid appears!
const DARKNESS = 13 // Shroud the entire map.
const REVEAL = 14 // Reveal the entire map.

/** How often each comes out of a crate. */
const _what: readonly number[] = [
  DARKNESS, DARKNESS,
  REVEAL, REVEAL,
  NUKE,
  NUKE_MISSILE,
  ION_BLAST, ION_BLAST,
  AIR_STRIKE, AIR_STRIKE, AIR_STRIKE, AIR_STRIKE,
  HEAL_BASE, HEAL_BASE,
  CLOAK, CLOAK,
  EXPLOSION, EXPLOSION, EXPLOSION, EXPLOSION,
  NAPALM, NAPALM, NAPALM,
  SQUAD, SQUAD, SQUAD, SQUAD, SQUAD,
  UNIT, UNIT, UNIT, UNIT, UNIT,
  VISCEROID,
]

/** Who is in a squad out of a crate. */
const _inf: readonly number[] = [
  INFANTRY_E1, INFANTRY_E1, INFANTRY_E1, INFANTRY_E1, INFANTRY_E1, INFANTRY_E1,
  INFANTRY_E2,
  INFANTRY_E3,
  INFANTRY_E4,
  INFANTRY_E5,
  INFANTRY_E7,
  INFANTRY_RAMBO,
]

/** One cell of the map. */
export class CellClass {
  IsPlot: boolean = false
  IsCursorHere: boolean = false
  IsMapped: boolean = false
  IsVisible: boolean = false
  IsTrigger: boolean = false
  IsWaypoint: boolean = false
  IsRadarCursor: boolean = false
  IsFlagged: boolean = false
  TType: number = 0 // TemplateType, 1 byte
  TIcon: number = 0 // 8 bits, no sign
  Overlay: number = 0 // OverlayType, 1 byte
  OverlayData: number = 0 // 8 bits, no sign
  Smudge: number = 0 // SmudgeType, 1 byte
  SmudgeData: number = 0 // 8 bits, no sign
  Owner: number = 0 // HousesType, 1 byte
  InfType: number = 0 // HousesType, 1 byte
  OccupierPtr: ObjectClass | null = null
  Overlapper: (ObjectClass | null)[] = Array.from({ length: 3 }, () => null)
  /** The C++ `Flag.Composite`, 8 bits, one for each part of the cell that is taken or soon will be: center 1, NW 2, NE 4, SW 8, SE 16, vehicle 32, monolith 64, building 128. */
  Flag: number = 0
  Land: number = 0 // LandType, 1 byte

  Construct_Cell(): void {
    Object.assign(this, new CellClass())
    this.Smudge = SMUDGE_NONE
    this.Overlay = OVERLAY_NONE
    this.TType = TEMPLATE_NONE
    this.Owner = HOUSE_NONE
    this.InfType = HOUSE_NONE
  }

  Is_Spot_Free(spot_index: number): boolean {
    return !(this.Flag & (1 << spot_index))
  }

  Free_Spot(): number {
    return this.Closest_Free_Spot(this.Cell_Coord())
  }

  As_Target(): number {
    return As_Target_Cell(this.Cell_Number())
  }

  Cell_Number(): number {
    return Map.ID(this)
  }

  Land_Type(): number {
    return this.Land
  }

  /** The color of this cell on the radar. */
  Cell_Color(override: boolean = false): number {
    const object = this.Cell_Building()
    if (object !== null) {
      return object.House.Class.Color
    }

    if (override) {
      return TBLACK
    }
    return Ground[this.Land_Type()]!.Color
  }

  /** The techno object in this cell that is closest to the pixel given, counted from the corner of the cell. */
  Cell_Techno(x: number = 0, y: number = 0): TechnoClass | null {
    let close: TechnoClass | null = null
    let distance = 0 // Recorded closest distance.

    /*
    **	Create a coordinate value that represent the pixel location within the cell. This is
    **	actually the lower significant bits (leptons) of a regular coordinate value.
    */
    const click = XY_Coord(Pixel_To_Lepton(x), Pixel_To_Lepton(y))

    if (this.Cell_Occupier() !== null) {
      let object = this.Cell_Occupier()
      while (object !== null) {
        if (object.Is_Techno()) {
          const coord = object.Center_Coord() & 0x00FF00FF // Coordinate relative to cell corner.
          const dist = Distance(coord, click)
          if (close === null || dist < distance) {
            close = object as TechnoClass
            distance = dist
          }
        }
        object = object.Next
      }
    }
    return close
  }

  Cell_Find_Object(rtti: number): ObjectClass | null {
    let object = this.Cell_Occupier()

    while (object !== null) {
      /*
      **	A deleted soldier, vehicle or aircraft has lost its kind in the original, and is not found.
      **	A deleted building or tree still has its own.
      */
      if (object.What_Am_I() === rtti) {
        return object
      }
      object = object.Next
    }
    return null
  }

  Cell_Building(): BuildingClass | null {
    return this.Cell_Find_Object(RTTI_BUILDING) as BuildingClass | null
  }

  Cell_Terrain(): TerrainClass | null {
    return this.Cell_Find_Object(RTTI_TERRAIN) as TerrainClass | null
  }

  /** The object that a click on this cell means. */
  Cell_Object(x: number = 0, y: number = 0): ObjectClass | null {
    /*
    **	Hack so that aircraft landed on helipads can still be selected if directly
    **	clicked on.
    */
    let ptr = this.Cell_Find_Object(RTTI_AIRCRAFT)
    if (ptr !== null) {
      return ptr
    }

    ptr = this.Cell_Techno(x, y)
    if (ptr !== null) {
      return ptr
    }
    return this.Cell_Terrain()
  }

  Redraw_Objects(forced: boolean = false): void {
    const cell = this.Cell_Number()

    if (Map.In_View(cell) && (forced || !Map.Is_Cell_Flagged(cell))) {
      /*
      **	Flag the icon to be redrawn.
      */
      Map.Flag_Cell(cell)

      /*
      **	Flag the main object in the cell to be redrawn. A dead one in the chain takes no notice.
      */
      if (this.Cell_Occupier() !== null) {
        let optr = this.Cell_Occupier()
        while (optr !== null) {
          optr.Mark(MARK_CHANGE)
          optr = optr.Next
        }
      }

      /*
      **	Flag any overlapping object in this cell to be redrawn.
      */
      for (let index = 0; index < this.Overlapper.length; index++) {
        this.Overlapper[index]?.Mark(MARK_CHANGE)
      }
    }
  }

  /** Can this cell become a part of the foundation of a building? */
  Is_Generally_Clear(): boolean {
    if (G.ScenarioInit) return true
    if (this.Flag || this.IsFlagged || this.Cell_Occupier() !== null) {
      return false
    }
    if (this.Smudge !== SMUDGE_NONE && SmudgeTypeClass.As_Reference(this.Smudge).IsBib && this.Owner !== HOUSE_NONE) {
      return false
    }
    if (this.Overlay !== OVERLAY_NONE && OverlayTypeClass.As_Reference(this.Overlay).IsWall) {
      return false
    }

    return Ground[this.Land_Type()]!.Build
  }

  /** Determines the land type anew from the overlay and the template. */
  Recalc_Attributes(): void {
    /*
    **	Check for wall effects.
    */
    if (this.Overlay !== OVERLAY_NONE) {
      this.Land = OverlayTypeClass.As_Reference(this.Overlay).Land
      if (this.Land !== LAND_CLEAR) return
    }

    /*
    **	If there is a template associated with this cell, then scan
    **	through the template exception list checking to see if this cell
    **	is one of the exception types. If it is, then return that ground type,
    **	otherwise return the template's default type.
    */
    if (this.TType !== TEMPLATE_NONE) {
      const ttype = TemplateTypeClass.As_Reference(this.TType)

      /*
      **	If there is an exception type list for the icons of this template, then
      **	find out if the current icon is one of them. If so, apply the exception
      **	ground type to the cell.
      */
      if (ttype.AltIcons !== null) {
        for (const alticon of ttype.AltIcons) {
          if (alticon === -1) break
          if (this.TIcon === alticon) {
            this.Land = ttype.AltLand
            return
          }
        }
      }

      /*
      **	No exception found, so just return the default ground type for this template.
      */
      this.Land = ttype.Land
      return
    }

    /*
    **	No template is the same as clear terrain.
    */
    this.Land = TemplateTypeClass.As_Reference(TEMPLATE_CLEAR1).Land
  }

  Occupy_Down(object: ObjectClass | null): void {
    let optr: ObjectClass | null

    /*
    **	If the specified object is already part of the occupation list, then don't add
    **	it again -- bail instead.
    */
    if (this.Cell_Occupier() !== null) {
      optr = this.Cell_Occupier()
      while (optr !== null) {
        if (optr === object) {
          return
        }
        optr = optr.Next
      }
    }
    optr = this.Cell_Occupier()
    object!.Next = optr

    this.OccupierPtr = object
    Map.Radar_Pixel(this.Cell_Number())

    /*
    **	If being placed down on a visible square, then flag this
    **	techno object as being revealed to the player.
    */
    if (this.IsVisible || G.GameToPlay !== GAME_NORMAL) {
      object!.Revealed(G.PlayerPtr)
    }

    /*
    **	Special occupy bit set.
    */
    switch (object!.What_Am_I()) {
      case RTTI_BUILDING:
        this.Flag |= OCCUPY_BUILDING
        break

      case RTTI_AIRCRAFT:
      case RTTI_UNIT:
        this.Flag |= OCCUPY_VEHICLE
        break

      case RTTI_TERRAIN:
        this.Flag |= OCCUPY_MONOLITH
        break

      default:
        break
    }
  }

  Occupy_Up(object: ObjectClass | null): void {
    let optr: ObjectClass | null = null // Working pointer to the objects in the chain.

    if (this.Cell_Occupier() !== null) {
      optr = this.Cell_Occupier()
    }
    if (optr === object) {
      this.OccupierPtr = object!.Next
      object!.Next = null
    } else {
      while (optr !== null) {
        if (optr.Next === object) {
          optr.Next = object!.Next
          object!.Next = null
          break
        }
        optr = optr.Next
      }
    }
    Map.Radar_Pixel(this.Cell_Number())

    /*
    **	Special occupy bit clear.
    */
    switch (object!.What_Am_I()) {
      case RTTI_BUILDING:
        this.Flag &= ~OCCUPY_BUILDING
        break

      case RTTI_AIRCRAFT:
      case RTTI_UNIT:
        this.Flag &= ~OCCUPY_VEHICLE
        break

      case RTTI_TERRAIN:
        this.Flag &= ~OCCUPY_MONOLITH
        break

      default:
        break
    }
  }

  Overlap_Down(object: ObjectClass | null): void {
    let ptr = -1

    if (object === null) return
    for (let index = 0; index < this.Overlapper.length; index++) {
      if (this.Overlapper[index] === object) return
      if (this.Overlapper[index] === null) ptr = index // The last free one is taken.
    }

    /*
    **	Buildings must ALWAYS succeed in marking the cell as overlapped. Bump somebody
    **	else out in this case.
    */
    if (ptr === -1 && object.What_Am_I() === RTTI_BUILDING) {
      for (let index = 0; index < this.Overlapper.length; index++) {
        const rtti = this.Overlapper[index]!.What_Am_I()
        if (rtti !== RTTI_BUILDING && rtti !== RTTI_TERRAIN) {
          this.Overlapper[index] = object
          break
        }
      }
    }
    if (ptr !== -1) this.Overlapper[ptr] = object

    /*
    **	If being placed down on a visible square, then flag this
    **	techno object as being revealed to the player.
    */
    if (this.IsVisible) {
      object.Revealed(G.PlayerPtr)
    }
  }

  Overlap_Up(object: ObjectClass | null): void {
    for (let index = 0; index < this.Overlapper.length; index++) {
      if (this.Overlapper[index] === object) {
        this.Overlapper[index] = null
        break
      }
    }
  }

  Cell_Unit(): UnitClass | null {
    return this.Cell_Find_Object(RTTI_UNIT) as UnitClass | null
  }

  Cell_Infantry(): InfantryClass | null {
    return this.Cell_Find_Object(RTTI_INFANTRY) as InfantryClass | null
  }

  Draw_It(x: number, y: number, draw_type: number = 0): void {
    throw new Untranslated('CellClass::Draw_It') // drawing
  }

  /** Gives concrete the picture that fits its neighbours, and fills a corner between two pieces with another piece. */
  // Never: nothing lays concrete
  Concrete_Calc(): void {
    let icon: number // Icon number.

    /*
    **	Determine if the even or odd row logic is necessary.
    */
    const isodd = (this.Cell_Number() & 0x01) !== 0

    /*
    **	Fetch correct pointer depending on whether this is for an
    **	odd or even row.
    */
    const ptr = isodd ? _odd : _even

    /*
    **	Build an index according to the presence of concrete in the special
    **	adjacent cells. This is a short list of adjacent cell flags since
    **	only 5 adjacent cells need to be examined. The choice of which 5
    **	depends on whether this is for an even or odd column.
    */
    let index = 0
    for (let i = 0; i < ptr.length; i++) {
      if (this.Adjacent_Cell(ptr[i]!).Overlay === OVERLAY_CONCRETE) {
        index |= 1 << i
      }
    }

    /*
    **	Special logic occurs for cells that are concrete filled.
    */
    if (this.Overlay === OVERLAY_CONCRETE) {
      /*
      **	Process the index value and place the appropriate concrete icon
      **	in the cell.
      */
      if (isodd) {
        switch (index) {
          case OF_NE:
          case OF_N | OF_NE:
          case OF_E | OF_N:
          case OF_E | OF_NE:
          case OF_N | OF_NE | OF_E:
          case OF_S | OF_N | OF_NE:
            icon = C_RIGHT_UP // right - up
            break

          case OF_SE:
          case OF_E | OF_SE:
          case OF_S | OF_SE:
          case OF_S | OF_E:
          case OF_S | OF_SE | OF_E:
          case OF_S | OF_SE | OF_N:
            icon = C_RIGHT_DOWN // right - down
            break

          case OF_SE | OF_NE:
          case OF_SE | OF_NE | OF_N:
          case OF_SE | OF_NE | OF_S:
          case OF_SE | OF_NE | OF_S | OF_N:
          case OF_SE | OF_E | OF_N:
          case OF_SE | OF_E | OF_NE | OF_N:
          case OF_S | OF_E | OF_N:
          case OF_S | OF_E | OF_NE:
          case OF_S | OF_E | OF_NE | OF_N:
          case OF_S | OF_SE | OF_E | OF_N:
          case OF_S | OF_SE | OF_E | OF_NE | OF_N:
          case OF_S | OF_SE | OF_E | OF_NE:
            icon = C_RIGHT_UPDOWN // right - up - down
            break

          default:
            icon = C_RIGHT // right
            break
        }
      } else {
        switch (index) {
          case EF_NW:
          case EF_NW | EF_N:
          case EF_W | EF_N:
          case EF_NW | EF_W | EF_N:
          case EF_NW | EF_W:
          case EF_NW | EF_S | EF_N:
            icon = C_LEFT_UP // left - up
            break

          case EF_SW:
          case EF_SW | EF_S:
          case EF_W | EF_S:
          case EF_W | EF_SW | EF_S:
          case EF_W | EF_SW:
          case EF_SW | EF_S | EF_N:
            icon = C_LEFT_DOWN // left - down
            break

          case EF_NW | EF_SW:
          case EF_NW | EF_SW | EF_N:
          case EF_NW | EF_SW | EF_S:
          case EF_NW | EF_SW | EF_S | EF_N:
          case EF_W | EF_S | EF_N:
          case EF_W | EF_SW | EF_N:
          case EF_W | EF_SW | EF_S | EF_N:
          case EF_NW | EF_W | EF_S:
          case EF_NW | EF_W | EF_S | EF_N:
          case EF_NW | EF_W | EF_SW | EF_S | EF_N:
          case EF_NW | EF_W | EF_SW | EF_N:
          case EF_NW | EF_W | EF_SW | EF_S:
            icon = C_LEFT_UPDOWN // left - up - down
            break

          default:
            icon = C_LEFT // left
            break
        }
      }
    } else {
      // Presume that no concrete piece is needed.
      icon = C_NONE
      if (isodd) {
        index &= ~(OF_NE | OF_SE) // Ignore diagonals.
        switch (index) {
          case OF_N | OF_E:
            icon = C_UP_RIGHT // up right
            break

          case OF_E | OF_S:
            icon = C_DOWN_RIGHT // down right
            break

          case OF_N | OF_E | OF_S:
            icon = C_UPDOWN_RIGHT // up/down right
            break

          default:
            break
        }
      } else {
        index &= ~(EF_NW | EF_SW) // Ignore diagonals.
        switch (index) {
          case EF_N | EF_W:
            icon = C_UP_LEFT // up left
            break

          case EF_W | EF_S:
            icon = C_DOWN_LEFT // down left
            break

          case EF_N | EF_W | EF_S:
            icon = C_UPDOWN_LEFT // up/down left
            break

          default:
            break
        }
      }

      /*
      **	If any kind of fixup piece is needed, then add concrete
      **	to this location RECURSIVELY!
      */
      if (icon !== C_NONE) {
        OverlayTypeClass.As_Reference(OVERLAY_CONCRETE).Create_And_Place(this.Cell_Number())
        icon = C_NONE
      }
    }

    /*
    **	Update the icon on the map.
    */
    if (icon !== C_NONE && this.OverlayData !== icon) {
      this.OverlayData = icon
      this.Redraw_Objects()
    }
  }

  /** Joins the walls in this cell and the four beside it to their neighbours, and removes a wall stage that has no picture. */
  Wall_Update(): void {
    for (const offset of _offsets) {
      const newcell = this.Adjacent_Cell(offset)

      if (newcell.Overlay !== OVERLAY_NONE && OverlayTypeClass.As_Reference(newcell.Overlay).IsWall) {
        let icon = 0

        /*
        **	Build the icon number according to walls located in the adjacent
        **	cells.
        */
        for (let i = 0; i < 4; i++) {
          if (newcell.Adjacent_Cell(_offsets[i]!).Overlay === newcell.Overlay) {
            icon |= 1 << i
          }
        }
        newcell.OverlayData = (newcell.OverlayData & 0xF0) | icon

        /*
        **	Handle special cases for the incomplete damaged wall sets. If a damage stage
        **	is calculated, but there is no artwork for it, then consider the wall to be
        **	completely destroyed.
        */
        if (newcell.Overlay === OVERLAY_BRICK_WALL && newcell.OverlayData === 48) {
          newcell.Overlay = OVERLAY_NONE
          newcell.OverlayData = 0
          ObjectClass.Detach_This_From_All(As_Target_Cell(newcell.Cell_Number()), true)
        }
        if (newcell.Overlay === OVERLAY_SANDBAG_WALL && newcell.OverlayData === 16) {
          newcell.Overlay = OVERLAY_NONE
          newcell.OverlayData = 0
          ObjectClass.Detach_This_From_All(As_Target_Cell(newcell.Cell_Number()), true)
        }
        if (newcell.Overlay === OVERLAY_CYCLONE_WALL && newcell.OverlayData === 32) {
          newcell.Overlay = OVERLAY_NONE
          newcell.OverlayData = 0
          ObjectClass.Detach_This_From_All(As_Target_Cell(newcell.Cell_Number()), true)
        }
        if (newcell.Overlay === OVERLAY_BARBWIRE_WALL && newcell.OverlayData === 16) {
          newcell.Overlay = OVERLAY_NONE
          newcell.OverlayData = 0
          ObjectClass.Detach_This_From_All(As_Target_Cell(newcell.Cell_Number()), true)
        }

        newcell.Recalc_Attributes()
        newcell.Redraw_Objects()
      }
    }
  }

  /** The center of this cell. */
  Cell_Coord(): number {
    return Cell_Coord(this.Cell_Number())
  }

  /** Takes steps of Tiberium away. Returns how many. */
  Reduce_Tiberium(levels: number): number {
    let reducer = 0

    if (levels !== 0 && this.Land === LAND_TIBERIUM) {
      if (this.OverlayData > levels) {
        this.OverlayData = (this.OverlayData - levels) & 0xFF
        reducer = levels
      } else {
        this.Overlay = OVERLAY_NONE
        reducer = this.OverlayData // One less than there was, as in the original.
        this.OverlayData = 0
        this.Recalc_Attributes()
      }
    }
    return reducer
  }

  /** Damages the wall. Returns 1 if it is gone. */
  Reduce_Wall(damage: number): number {
    if (this.Overlay !== OVERLAY_NONE) {
      let destroyed = false
      const wall = OverlayTypeClass.As_Reference(this.Overlay)

      if (wall.IsWall) {
        /*
        **	If the damage was great enough to ensure wall destruction, reduce the wall by one
        **	level (no more). Otherwise determine wall reduction based on a percentage chance
        **	proportional to the damage received and the wall's strength.
        */
        if (damage >= wall.DamagePoints) {
          destroyed = true
        } else {
          destroyed = Random_Pick(0, wall.DamagePoints) < damage
        }

        if (destroyed) {
          this.OverlayData = (this.OverlayData + 16) & 0xFF
          if (this.OverlayData >> 4 >= wall.DamageLevels) {
            ObjectClass.Detach_This_From_All(this.As_Target())
            this.Owner = HOUSE_NONE
            this.Overlay = OVERLAY_NONE
            this.OverlayData = 0
            this.Recalc_Attributes()
            this.Redraw_Objects()
            this.Adjacent_Cell(FACING_N).Wall_Update()
            this.Adjacent_Cell(FACING_W).Wall_Update()
            this.Adjacent_Cell(FACING_S).Wall_Update()
            this.Adjacent_Cell(FACING_E).Wall_Update()
            return 1
          }
        }
      }
    }
    return 0
  }

  Get_Trigger(): TriggerClass | null {
    if (this.IsTrigger) {
      return CellTriggers[this.Cell_Number()]!
    }
    return null
  }

  /** Which of the five places for infantry a coordinate is nearest to: 0 for the center, then NW, NE, SW, SE. */
  static Spot_Index(coord: number): number {
    const rel = coord & 0x00FF00FF // Sub coordinate value within cell.

    /*
    **	If the coordinate is close enough to the center of the cell, then return
    **	the center position index.
    */
    if (Distance(rel, 0x00800080) < 60) {
      return 0
    }

    /*
    **	Since the center cell position has been eliminated, a simple comparison
    **	as related to the center of the cell can be used to determine the sub
    **	position. Take advantage of the fact that the sub positions are organized
    **	from left to right, top to bottom.
    */
    let index = 0
    if (Coord_X(rel) > 0x80) index |= 0x01
    if (Coord_Y(rel) > 0x80) index |= 0x02
    return index + 1
  }

  /** The free place for infantry that is closest to the coordinate, or 0. With `any`, taken places count too. */
  Closest_Free_Spot(coord: number, any: boolean = false): number {
    const spot_index = CellClass.Spot_Index(coord)

    coord &= 0xFF00FF00

    /*
    **	Cells occupied by buildings or vehicles don't have any free spots.
    */
    if (!any && this.Flag & (OCCUPY_VEHICLE | OCCUPY_MONOLITH)) {
      return 0
    }

    /*
    **	If just the nearest position is desired regardless of whether occupied or not,
    **	then just return with the stopping coordinate value.
    */
    if (any || this.Is_Spot_Free(spot_index)) {
      return Coord_Add(coord, StoppingCoordAbs[spot_index]!)
    }

    /*
    **	Scan through all available sub-locations in the cell in order to determine
    **	the closest one to the coordinate requested. Use precalculated table so that
    **	when the first free position is found, bail.
    */
    const sequence = spot_index === 0 ? _alternate[Random_Pick(0, 3)]! : _sequence[spot_index]!
    for (const pos of sequence) {
      if (this.Is_Spot_Free(pos)) {
        return Coord_Add(coord, StoppingCoordAbs[pos]!)
      }
    }

    /*
    **	No free spot could be found so return a NULL coordinate.
    */
    return 0
  }

  /** Which of the 16 pictures of clear ground lies here. */
  Clear_Icon(): number {
    const cell = this.Cell_Number()
    return (cell & 0x03) | ((cell >> 4) & 0x0C)
  }

  /** A threat comes slowly: whoever is in this cell runs from it. */
  Incoming(threat: number = 0, forced: boolean = false): void {
    let object = this.Cell_Occupier()
    while (object !== null) {
      /*
      **	Special check to make sure that friendly units never scatter. A deleted object does nothing.
      */
      if (object.IsActive && (Special.IsScatter || (object.Is_Techno() && !(object as TechnoClass).House.IsHuman))) {
        object.Scatter(threat, forced)
      }
      object = object.Next
    }
  }

  /** The cell beside this one, or this one itself if that lies off the map or `face` is FACING_NONE. */
  Adjacent_Cell(face: number): CellClass {
    if (face >>> 0 >= FACING_COUNT) {
      return this
    }

    const number = this.Cell_Number()
    const cell = number + AdjacentCell[face]!
    if (number === -1 || cell & 0xF000) return this
    return Map.Cell(cell)
  }

  Adjust_Threat(house: number, threat_value: number): void {
    const region = Map.Cell_Region(this.Cell_Number())

    for (let lp: number = HOUSE_FIRST; lp < HOUSE_COUNT; lp++) {
      if (lp === house) continue

      const house_ptr = HouseClass.As_Pointer(lp)
      if (house_ptr !== null && (!house_ptr.IsHuman || !house_ptr.Is_Ally_Housestype(house))) {
        house_ptr.Adjust_Threat(region, threat_value)
      }
    }
  }

  /** Sets how thick the Tiberium lies by how much of it is around, and returns the value. Before the game starts it also mixes up the pictures. */
  Tiberium_Adjust(pregame: boolean = false): number {
    if (this.Overlay !== OVERLAY_NONE) {
      if (OverlayTypeClass.As_Reference(this.Overlay).Land === LAND_TIBERIUM) {
        let count = 0

        /*
        **	Mixup the Tiberium overlays so that they don't look the same.
        */
        if (pregame) {
          this.Overlay = Random_Pick(OVERLAY_TIBERIUM1, OVERLAY_TIBERIUM12)
        }

        /*
        **	Add up all adjacent cells that contain tiberium. At the edge of the
        **	map this cell stands for those that are missing, and counts.
        */
        for (let face: number = FACING_FIRST; face < FACING_COUNT; face++) {
          const adj = this.Adjacent_Cell(face)

          if (adj.Overlay !== OVERLAY_NONE && OverlayTypeClass.As_Reference(adj.Overlay).Land === LAND_TIBERIUM) {
            count++
          }
        }

        this.OverlayData = _adj[count]!
        return (this.OverlayData + 1) * UnitTypeClass_TIBERIUM_STEP
      }
    }
    return 0
  }

  /**
   * Gives the object what is in the crate of this cell, if there is one.
   *
   * Returns false if the object must not enter the cell, since what came out of the crate now stands there.
   */
  Goodie_Check(object: FootClass | null): boolean {
    if (object !== null && this.Overlay !== OVERLAY_NONE && OverlayTypeClass.As_Reference(this.Overlay).IsCrate) {
      const steel = this.Overlay === OVERLAY_STEEL_CRATE

      /*
      **	A triggered crate is automatically destroyed regardless of who or how
      **	it was triggered.
      */
      this.Redraw_Objects()
      this.Overlay = OVERLAY_NONE
      this.OverlayData = 0

      if (steel) {
        if (object.Owner() === HOUSE_BAD) {
          object.House.Add_Nuke_Piece()
          AnimClass.New(ANIM_CRATE_EMPULSE, this.Cell_Coord())
        }
      } else {
        let what = MONEY

        if (G.GameToPlay !== GAME_NORMAL && (Random_Pick(1, 2) === 1 || !object.House.BScan)) {
          what = -1

          /*
          **	If the player has a construction yeard and practically no money and no legitimate means
          **	to make any more money, then give money to build a refinery.
          */
          if (
            (object.House.BScan & (STRUCTF_CONST | STRUCTF_REFINERY)) === STRUCTF_CONST &&
            object.House.Available_Money() < BuildingTypeClass.As_Reference(STRUCT_REFINERY).Cost
          ) {
            what = MONEY
          }

          /*
          **	If the player should get an MCV replacement, then give it now (probably).
          */
          if (
            Random_Pick(0, 1) === 0 &&
            G.MPlayerBases &&
            !(object.House.UScan & UNITF_MCV) &&
            object.House.BScan === 0 &&
            object.House.Available_Money() > BuildingTypeClass.As_Reference(STRUCT_REFINERY).Cost + BuildingTypeClass.As_Reference(STRUCT_POWER).Cost
          ) {
            what = UNIT
          }

          while (what === -1) {
            what = _what[Random_Pick(0, _what.length - 1)]!

            if (what === REVEAL && object.House.IsVisionary) what = -1
            if (what === AIR_STRIKE && object.House.AirStrike.Is_Present()) what = -1
            if (what === NUKE_MISSILE && object.House.NukeStrike.Is_Present()) what = -1
            if (what === ION_BLAST && object.House.IonCannon.Is_Present()) what = -1
            if (what === CLOAK && object.IsCloakable) what = -1
          }
        }

        /*
        ** Keep track of the number of each type of crate found
        */
        if (G.GameToPlay === GAME_INTERNET) {
          // Never: only games over the internet count this
          object.House.TotalCrates!.Increment_Unit_Total(what)
        }

        /*
        **	Update the crate count and when all the crates have been discovered, flag
        **	to generate a new one.
        */
        G.CrateCount--
        if (!G.CrateMaker && G.CrateCount <= 0 && G.GameToPlay !== GAME_NORMAL) {
          G.CrateMaker = true
          CrateTimer.Set(1)
        }

        /*
        **	Create the effect requested.
        */
        const ground = DisplayClass.Layer[LAYER_GROUND]!
        switch (what) {
          /*
          **	Give the player money.
          */
          default:
          case MONEY:
            AnimClass.New(ANIM_CRATE_DOLLAR, this.Cell_Coord())
            if (G.GameToPlay === GAME_NORMAL) {
              HouseClass.As_Pointer(object.Owner())!.Refund_Money(2000)
            } else {
              HouseClass.As_Pointer(object.Owner())!.Refund_Money(100 + Random_Pick(0, 19) * 100)
            }
            break

          /*
          **	Shroud the world in blackness.
          */
          case DARKNESS:
            AnimClass.New(ANIM_CRATE_EMPULSE, this.Cell_Coord())
            if (object.House === G.PlayerPtr) {
              for (let cell = 0; cell < MAP_CELL_TOTAL; cell++) {
                const cellptr = Map.Cell(cell)
                if (cellptr.IsMapped || cellptr.IsVisible) {
                  cellptr.Redraw_Objects()
                  cellptr.IsMapped = false
                  cellptr.IsVisible = false
                }
              }
              for (let index = 0; index < ground.Count(); index++) {
                const obj = ground.Objects[index]!
                if (obj.Is_Techno() && (obj as TechnoClass).House === G.PlayerPtr) {
                  obj.Look()
                }
              }
              Map.Flag_To_Redraw(true)
            }
            break

          /*
          **	Reveal the entire map.
          */
          case REVEAL:
            AnimClass.New(ANIM_CRATE_EMPULSE, this.Cell_Coord())
            object.House.IsVisionary = true
            if (object.House === G.PlayerPtr) {
              for (let cell = 0; cell < MAP_CELL_TOTAL; cell++) {
                Map.Map_Cell(cell, G.PlayerPtr)
              }
            }
            break

          /*
          **	Try to create a unit where the crate was.
          */
          case UNIT: {
            let utp: UnitTypeClass | null = null

            /*
            **	Give the player an MCV if he has no base left but does have more than enough
            **	money to rebuild a new base. Of course, if he already has an MCV, then don't
            **	give him another one.
            */
            if (
              G.MPlayerBases &&
              !(object.House.UScan & UNITF_MCV) &&
              object.House.BScan === 0 &&
              object.House.Available_Money() > BuildingTypeClass.As_Reference(STRUCT_REFINERY).Cost + BuildingTypeClass.As_Reference(STRUCT_POWER).Cost
            ) {
              utp = UnitTypeClass.As_Reference(UNIT_MCV)
            }

            /*
            **	If the player has a base and a refinery, but no harvester, then give him
            **	a free one.
            */
            if (utp === null && object.House.BScan & STRUCTF_REFINERY && !(object.House.UScan & UNITF_HARVESTER)) {
              utp = UnitTypeClass.As_Reference(UNIT_HARVESTER)
            }

            /*
            **	Civilians may own no vehicle that lies in a crate, and the original looks for one for ever. They get money.
            */
            if (utp === null && object.Owner() === HOUSE_NEUTRAL) {
              AnimClass.New(ANIM_CRATE_DOLLAR, this.Cell_Coord())
              object.House.Refund_Money(100 + Random_Pick(0, 19) * 100)
              break
            }

            while (utp === null) {
              const utype = Random_Pick(UNIT_FIRST, UNIT_COUNT - 1)
              if (utype !== UNIT_MCV || G.MPlayerBases) {
                utp = UnitTypeClass.As_Reference(utype)
                if (utp.IsCrateGoodie && utp.Ownable & (1 << object.Owner()) && utp.Level <= (G.BuildLevel + 2) >>> 0) break
                utp = null
              }
            }

            const goodie_unit = utp.Create_One_Of(object.House) as UnitClass | null
            if (goodie_unit !== null) {
              if (goodie_unit.Unlimbo(this.Cell_Coord())) {
                return false
              }
              goodie_unit.Delete()
            }
            break
          }

          /*
          **	Create a squad of miscellanous composition.
          */
          case SQUAD:
            for (let index = 0; index < 5; index++) {
              InfantryTypeClass.As_Reference(_inf[Random_Pick(0, _inf.length - 1)]!).Create_And_Place(this.Cell_Number(), object.Owner())
            }
            return false

          /*
          **	Sometimes an explosion of great magnitude occurs.
          */
          case NUKE:
            AnimClass.New(ANIM_ATOM_BLAST, this.Cell_Coord())
            break

          /*
          **	Sometimes an explosion of great magnitude occurs.
          */
          case ION:
            AnimClass.New(ANIM_ION_CANNON, this.Cell_Coord())
            break

          /*
          **	A nuclear missile was discovered. Add it to the sidebar.
          */
          case NUKE_MISSILE:
            AnimClass.New(ANIM_CRATE_MISSILE, this.Cell_Coord())
            if (object.House.NukeStrike.Enable(true)) {
              if (object.IsOwnedByPlayer) {
                Map.Add(RTTI_SPECIAL, SPC_NUCLEAR_BOMB)
                Map.Column[1]!.Flag_To_Redraw()
              }
            }
            break

          /*
          **	A one time ion blast was discovered. Add it to the sidebar.
          */
          case ION_BLAST:
            AnimClass.New(ANIM_CRATE_EARTH, this.Cell_Coord())
            if (object.House.IonCannon.Enable(true)) {
              if (object.IsOwnedByPlayer) {
                Map.Add(RTTI_SPECIAL, SPC_ION_CANNON)
                Map.Column[1]!.Flag_To_Redraw()
              }
            }
            break

          /*
          **	A one time air strike can be called int. Add it to the sidebar.
          */
          case AIR_STRIKE:
            AnimClass.New(ANIM_CRATE_DEVIATOR, this.Cell_Coord())
            if (object.House.AirStrike.Enable(true)) {
              if (object.IsOwnedByPlayer) {
                Map.Add(RTTI_SPECIAL, SPC_AIR_STRIKE)
                Map.Column[1]!.Flag_To_Redraw()
              }
            }
            break

          /*
          **	A group of explosions are triggered around the crate.
          */
          case EXPLOSION:
            object.Take_Damage({ Value: 400 }, 0, WARHEAD_HE, null)
            for (let index = 0; index < 5; index++) {
              const coord = Coord_Scatter(this.Cell_Coord(), Random_Pick(0, 0x0200))
              AnimClass.New(ANIM_FBALL1, coord)
              Explosion_Damage(coord, 400, null, WARHEAD_HE)
            }
            break

          /*
          **	A napalm blast is triggered.
          */
          case NAPALM: {
            const coord = Coord_Mid(this.Cell_Coord(), object.Center_Coord())
            AnimClass.New(ANIM_NAPALM3, coord)
            Explosion_Damage(coord, 600, null, WARHEAD_FIRE)
            break
          }

          /*
          **	A visceroid appears and, boy, he's angry!
          */
          case VISCEROID: {
            const visceroid = UnitClass.New(UNIT_VICE, HOUSE_JP)
            if (visceroid !== null) {
              if (visceroid.Unlimbo(this.Cell_Coord())) {
                return false
              }
              visceroid.Delete()
            }
            break
          }

          /*
          **	All objects within a certain range will gain the ability to cloak.
          */
          case CLOAK:
            AnimClass.New(ANIM_CRATE_STEALTH, this.Cell_Coord())
            for (let index = 0; index < ground.Count(); index++) {
              const obj = ground.Objects[index]!

              if (obj.Is_Techno() && Distance(this.Cell_Coord(), obj.Center_Coord()) < 0x0300) {
                (obj as TechnoClass).IsCloakable = true
              }
            }
            break

          /*
          **	All of the player's objects heal up.
          */
          case HEAL_BASE:
            AnimClass.New(ANIM_CRATE_INVUN, this.Cell_Coord())
            for (let index = 0; index < Logic.Count(); index++) {
              const obj = Logic.Objects[index]!

              // The original asks here whether the finder of the crate is a techno object, and not obj.
              if (object.Is_Techno() && object.House.Class.House === obj.Owner()) {
                obj.Strength = (obj.Class_Of().MaxStrength << 16) >> 16
              }
            }
            break
        }
      }
    }
    return true
  }

  /** Puts the flag of a house down here, unless the cell is taken. */
  Flag_Place(house: number): boolean {
    if (!this.IsFlagged && this.Is_Generally_Clear()) {
      this.IsFlagged = true
      this.Owner = house
      this.Redraw_Objects()
      return true
    }
    return false
  }

  Flag_Remove(): boolean {
    if (this.IsFlagged) {
      this.IsFlagged = false
      this.Owner = HOUSE_NONE
      this.Redraw_Objects()
      return true
    }
    return false
  }

  /** Makes the cloaked objects in this cell show for a moment. */
  Shimmer(): void {
    let object = this.Cell_Occupier()

    while (object !== null) {
      object.Do_Shimmer()
      object = object.Next
    }
  }

  /**
   * The first object in this cell. Dead ones at the front are passed over.
   *
   * As in the original, the cell then forgets the living ones behind them too: only this call still returns the first of them.
   */
  Cell_Occupier(): ObjectClass | null {
    let ptr = this.OccupierPtr

    while (ptr !== null && !ptr.IsActive) {
      ptr = ptr.Next
      this.OccupierPtr = null
    }

    return ptr
  }

  /** Is there anything in this cell that a saved game has to hold? */
  Should_Save(): boolean {
    return (
      this.Smudge !== SMUDGE_NONE ||
      this.TType !== TEMPLATE_NONE ||
      this.Overlay !== OVERLAY_NONE ||
      this.IsMapped ||
      this.IsVisible ||
      this.IsTrigger ||
      this.Flag !== 0 ||
      this.OccupierPtr !== null ||
      this.Overlapper[0] !== null ||
      this.Overlapper[1] !== null ||
      this.Overlapper[2] !== null
    )
  }
}

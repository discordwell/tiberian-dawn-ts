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

// Translated to TypeScript and changed: TERRAIN.CPP and its header.

import {
  ANIM_BURN_BIG, ANIM_BURN_MED, ANIM_SMOKE_M, DIR_N, FACING_NONE, KIND_TERRAIN, MAP_CELL_TOTAL, MARK_CHANGE, MARK_DOWN, MARK_UP, MOVE_NO, MOVE_OK, REFRESH_EOL, RESULT_DESTROYED, RESULT_NONE, RTTI_TERRAIN,
  SHAPE_BUFFER_SIZE, TERRAIN_NONE, WARHEAD_FIRE, WARHEAD_SA, WARHEAD_SPORE,
  AnimClass, Build_Target, Cell_Coord, Cell_X, Cell_Y, Coord_Add, Coord_Cell, Explosion_Damage, G, Map, ObjectClass, Options, Random, Random_Pick, Shorten_Attached_Anims, StageClass, TerrainTypeClass,
  Terrains, TriggerClass, Untranslated, WWGetPrivateProfileEntries, WWGetPrivateProfileString, atoi,
  type ObjectTypeClass, type Ref, type TechnoClass,
} from './all.ts'
import { Get_Build_Frame_Count } from '../formats/keyframe.ts'

const BARNACLE_STAGE = 22
const FIRST_SPORE_STAGE = 30

/** Flag.Occupy.Monolith of a cell. */
const MONOLITH = 0x40

/** The C++ Get_Build_Frame_Count gives 0 when there is no picture. */
const Frame_Count = (shapefile: Uint8Array | null): number => (shapefile === null ? 0 : Get_Build_Frame_Count(shapefile))

export class TerrainClass extends ObjectClass {
  Stage = new StageClass()
  Class: TerrainTypeClass = null!
  /** If this terrain object is on fire, then this flag will be true. */
  IsOnFire: boolean = false
  /** Is this a terrain object that undergoes crumbling animation and it is in fact crumbling at this time? */
  IsCrumbling: boolean = false
  /** If this is a tree that becomes a blossom tree, is it currently doing so? */
  IsBlossoming: boolean = false
  /** If this is a blossom tree, is it barnacled? */
  IsBarnacled: boolean = false
  /** If this is a blossom tree that is barnacled, is it pulsing and spewing out spores? */
  IsSporing: boolean = false

  /**
   * C++ new: null when the heap is full. The C++ then does not evaluate the arguments: where one draws a random number, the caller asks Terrains.Avail() first.
   * An object that the constructor has deleted again is returned all the same.
   */
  static New(type: number, cell: number): TerrainClass | null {
    const object = Terrains.Allocate()
    if (object === null) return null
    object.IsActive = true
    object.Construct_Terrain(type, cell)
    return object
  }

  Construct_Terrain(type: number, cell: number): void {
    this.Construct_Object()
    this.Class = TerrainTypeClass.As_Reference(type)
    this.IsBlossoming = false
    this.IsBarnacled = false
    this.IsSporing = false
    this.IsCrumbling = false
    this.IsOnFire = false
    this.Strength = this.Class.MaxStrength
    if (cell !== -1) {
      if (!this.Unlimbo(Cell_Coord(cell))) {
        this.Delete()
      }
    }
    this.Stage.Set_Rate(0) // turn off animation
  }

  Destruct_Terrain(): void {
    if (G.GameActive && this.Class !== null) {
      this.Limbo()
    }
    this.Destruct_Object()
  }

  /** C++ delete. */
  override Delete(): void {
    this.Destruct_Terrain()
    this.IsActive = false
    Terrains.Free(this)
  }

  override What_Am_I(): number {
    return RTTI_TERRAIN
  }

  static override Init(): void {
    Terrains.Free_All()
  }

  /** Starts the crumbling process. This only applies to trees. */
  Start_To_Crumble(): void {
    if (!this.IsCrumbling) {
      this.IsCrumbling = true
      this.Stage.Set_Rate(2)
      this.Stage.Set_Stage(0)
    }
  }

  override Class_Of(): ObjectTypeClass {
    return this.Class
  }

  override Center_Coord(): number {
    return Coord_Add(this.Coord, this.Class.CenterBase)
  }

  override Render_Coord(): number {
    return this.Coord
  }

  override Sort_Y(): number {
    return Coord_Add(this.Coord, this.Class.CenterBase)
  }

  override Target_Coord(): number {
    return this.Sort_Y()
  }

  override Unlimbo(coord: number, dir: number = DIR_N): boolean {
    if (this.Class.Theater & (1 << Map.Theater)) {
      return super.Unlimbo(coord, dir)
    }
    return false
  }

  override Limbo(): boolean {
    if (!this.IsInLimbo) {
      const cell = Coord_Cell(this.Coord)
      Map.Cell(cell).Flag &= ~MONOLITH
    }
    return super.Limbo()
  }

  override Can_Enter_Cell(cell: number, _facing: number = FACING_NONE): number {
    if (cell >>> 0 >= MAP_CELL_TOTAL) return MOVE_NO

    const offset = this.Occupy_List_Bool()! // Cell offset list.
    for (let index = 0; offset[index] !== REFRESH_EOL; index++) {
      if (!Map.Cell(((cell + offset[index]!) << 16) >> 16).Is_Generally_Clear()) {
        return MOVE_NO
      }
    }
    return MOVE_OK
  }

  override Draw_It(x: number, y: number, window: number): void {
    throw new Untranslated('TerrainClass::Draw_It') // drawing
  }

  override Mark(mark: number = MARK_CHANGE): boolean {
    if (super.Mark(mark)) {
      const overlap = this.Class.Overlap_List()
      const occupy = this.Class.Occupy_List()
      const cell = Coord_Cell(this.Coord)

      switch (mark) {
        case MARK_UP:
          Map.Pick_Up(cell, this)
          break

        case MARK_DOWN:
          Map.Place_Down(cell, this)
          break

        default:
          Map.Refresh_Cells(cell, overlap)
          Map.Refresh_Cells(cell, occupy)
          break
      }
      return true
    }
    return false
  }

  /** The 9 pixels that make up the radar icon of this terrain object at the cell. */
  Radar_Icon(cell: number): Uint8Array | null {
    const icon = this.Class.Get_Radar_Data()! // get a pointer to radar icons
    const width = icon[0]! // extract the width from data
    const height = icon[1]! // extract the height from data

    /*
    ** Icon number that we need can be found by converting the cell and base
    ** cell to and x and y offset from the upper left of the cell, and then
    ** multiplying it by the width of the terrain in icons, which we
    ** conveniantly stored out as the first byte of every icon we made.
    */
    const basecell = Coord_Cell(this.Coord) // find the base cell of terrain
    const ydiff = Cell_Y(cell) - Cell_Y(basecell)
    const xdiff = Cell_X(cell) - Cell_X(basecell)
    if (xdiff < width && ydiff < height) {
      const iconnum = ydiff * width + xdiff
      return icon.subarray(2 + iconnum * 9)
    }
    return null
  }

  override Clicked_As_Target(_arg0: number = 7): void {}

  /** The fire has gone out, and its animation has already been terminated. */
  override Fire_Out(): void {
    if (this.IsOnFire) {
      this.IsOnFire = false
      if (!this.IsCrumbling && this.Strength === 0) {
        this.Detach_All()
        this.Mark()
        this.Start_To_Crumble()
        AnimClass.New(ANIM_SMOKE_M, Coord_Add(this.Coord, this.Class.CenterBase))
      }
    }
  }

  /** Returns whether the terrain object was caught on fire by this. */
  override Catch_Fire(): boolean {
    if (!this.IsCrumbling && !this.IsOnFire && this.Class.IsFlammable) {
      let anim = AnimClass.New(ANIM_BURN_BIG, Coord_Add(this.Sort_Y(), 0xFFB00000 | 0))
      if (anim !== null) {
        anim.Attach_To(this)
      }
      anim = AnimClass.New(ANIM_BURN_MED, Coord_Add(this.Sort_Y(), 0xFF200000 | 0), 15)
      if (anim !== null) {
        anim.Attach_To(this)
      }
      this.IsOnFire = true
      return true
    }
    return false
  }

  override Take_Damage(damage: Ref<number>, distance: number, warhead: number, source: TechnoClass | null = null): number {
    let res = RESULT_NONE

    /*
    **	Small arms can never destroy a terrain element.
    */
    if ((!this.IsOnFire || warhead === WARHEAD_FIRE) && warhead !== WARHEAD_SA && !this.Class.IsImmune) {
      res = super.Take_Damage(damage, distance, warhead, source)

      if (damage.Value !== 0 && warhead === WARHEAD_FIRE) {
        this.Catch_Fire()
      }

      /*
      **	If the terrain object is destroyed by this damage, then only remove it if it
      **	currently isn't on fire and isn't in the process of crumbling.
      */
      if (res === RESULT_DESTROYED) {
        /*
        **	Remove this terrain object from the targeting computers of all other
        **	game objects. No use beating a dead horse.
        */
        this.Detach_All()

        if (this.IsOnFire) {
          /*
          **	Attached flame animation should be shortened as much as possible so that
          **	crumbling can begin soon.
          */
          Shorten_Attached_Anims(this)
        } else {
          this.Start_To_Crumble()
        }
      }
    }
    return res
  }

  override As_Target(): number {
    return Build_Target(KIND_TERRAIN, Terrains.ID(this))
  }

  override AI(): void {
    super.AI()

    if (this.Stage.Graphic_Logic()) {
      this.Mark()

      /*
      **	If the terrain object is in the process of crumbling, then when at the
      **	last stage of the crumbling animation, delete the terrain object.
      */
      if (this.IsCrumbling && this.Stage.Fetch_Stage() === Frame_Count(this.Class.Get_Image_Data()) - 1) {
        this.Delete() // The C++ goes on with the deleted object, and so does this.
      }
    }

    /*
    ** if this is a blossom tree, let's update it at this time
    */
    if (this.Class.IsTransformable) {
      // If it's already blossomed, is it at barnacled stage?
      if (this.IsBlossoming) {
        // if it's not barnacled yet, check if we're at that stage
        if (!this.IsBarnacled) {
          if (this.Stage.Fetch_Stage() === BARNACLE_STAGE) {
            this.IsBarnacled = true
            this.Stage.Set_Rate(0) // turn off animation
          }
        } else {
          /*
          ** If it's barnacled, see if it's pulsing and spore-ing
          */
          if (this.IsSporing) {
            if (this.Stage.Fetch_Stage() >= Frame_Count(this.Class.Get_Image_Data()) - 1) {
              Explosion_Damage(this.Sort_Y(), 5, null, WARHEAD_SPORE)
              this.Stage.Set_Stage(FIRST_SPORE_STAGE)
              if (Random() & 1) {
                this.IsSporing = false
                this.Stage.Set_Rate(0)
              }
            }
          } else {
            if (Random() === 255) { // is it time to start sporing?
              this.IsSporing = true
              this.Stage.Set_Rate(Options.Normalize_Delay(1))
            }
          }
        }
      } else {
        // If it hasn't tried to blossom yet, can it do so now?
        if (Random_Pick(1, 5000) === 1) {
          this.IsBlossoming = true
          this.Stage.Set_Stage(1)
          this.Stage.Set_Rate(Options.Normalize_Delay(1))
        }
      }
    }
  }

  /** An entry is `cellnum = TypeName, Triggername`. */
  static Read_INI(buffer: string): void {
    const len = buffer.length + 2
    let buf = ''

    for (const entry of WWGetPrivateProfileEntries(TerrainClass.INI_Name(), SHAPE_BUFFER_SIZE - len, buffer)) {
      const cell = (atoi(entry) << 16) >> 16
      buf = WWGetPrivateProfileString(TerrainClass.INI_Name(), entry, null, 127, buffer) ?? buf
      const tokens = buf.split(',').filter((token) => token !== '') // strtok skips empty ones
      buf = tokens[0] ?? '' // and cuts the text off behind the first. An entry without a value then gets this once more.
      const terrain = TerrainTypeClass.From_Name(tokens[0] ?? null)
      if (terrain !== TERRAIN_NONE) {
        const tptr = TerrainClass.New(terrain, cell)!
        tptr.Trigger = TriggerClass.As_Pointer(tokens[1] ?? null)
        if (tptr.Trigger !== null) tptr.Trigger.AttachCount++
      }
    }
  }

  static INI_Name(): string {
    return 'TERRAIN'
  }
}

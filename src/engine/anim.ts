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

// Translated to TypeScript and changed: ANIM.CPP and its header.

import {
  ANIM_ATOM_BLAST, ANIM_ATOM_DOOR, ANIM_CHEM_E, ANIM_CHEM_N, ANIM_CHEM_NE, ANIM_CHEM_NW, ANIM_CHEM_S, ANIM_CHEM_SE, ANIM_CHEM_SW, ANIM_CHEM_W, ANIM_FIRE_MED, ANIM_FIRE_MED2, ANIM_FIRE_SMALL,
  ANIM_FLAME_E, ANIM_FLAME_N, ANIM_FLAME_NE, ANIM_FLAME_NW, ANIM_FLAME_S, ANIM_FLAME_SE, ANIM_FLAME_SW, ANIM_FLAME_W, ANIM_ION_CANNON, ANIM_LZ_SMOKE, ANIM_MOVE_FLASH, ANIM_NAPALM1, ANIM_NAPALM2,
  ANIM_NAPALM3, ANIM_NONE, ANIM_SMOKE_M, AnimTypeClass, Anims, Build_Target, Cell_Coord, Cell_X, Cell_Y, Coord_Add, Coord_Cell, Coord_Move, Coord_Scatter, Coord_Spillage_List, Coord_Sub,
  Explosion_Damage, G, GAME_NORMAL, HOUSE_NONE, KIND_ANIMATION, LAYER_AIR, LAYER_GROUND, Logic, MAP_CELL_H, MAP_CELL_W, MARK_CHANGE, MARK_OVERLAP_DOWN, MARK_OVERLAP_UP, Map, ObjectClass, Options,
  REFRESH_EOL, RESULT_DESTROYED, RTTI_ANIM, RTTI_BUILDING, Random_Pick, SMUDGE_CRATER1, SMUDGE_SCORCH1, SMUDGE_SCORCH6, STRUCT_EYE, STRUCT_TEMPLE, SmudgeClass, Smudges,
  Sound_Effect_Voctype_Coordinate_Int, StageClass, UNIT_GUNBOAT, Untranslated, WARHEAD_FIRE, WARHEAD_PB, XYP_COORD, XYPixel_Coord, XY_Cell, type BuildingClass, type ObjectTypeClass,
  type TechnoClass,
} from './all.ts'
import { Get_Build_Frame_Count } from '../formats/keyframe.ts'

const OverlapN: readonly number[] = [0, -MAP_CELL_W, -(MAP_CELL_W + 1), -(MAP_CELL_W - 1), -(2 * MAP_CELL_W), -(2 * MAP_CELL_W - 1), -(2 * MAP_CELL_W + 1), REFRESH_EOL]
const OverlapNW: readonly number[] = [0, -1, -MAP_CELL_W, -(MAP_CELL_W + 1), -(MAP_CELL_W + 2), -(MAP_CELL_W * 2 + 2), -(MAP_CELL_W * 2 + 1), REFRESH_EOL]
const OverlapW: readonly number[] = [0, -1, -2, -(MAP_CELL_W + 1), -(MAP_CELL_W + 2), REFRESH_EOL]
const OverlapSW: readonly number[] = [0, -1, MAP_CELL_W, MAP_CELL_W - 1, MAP_CELL_W - 2, MAP_CELL_W * 2 - 2, MAP_CELL_W * 2 - 1, REFRESH_EOL]
const OverlapS: readonly number[] = [0, MAP_CELL_W - 1, MAP_CELL_W, MAP_CELL_W + 1, 2 * MAP_CELL_W + 1, 2 * MAP_CELL_W, 2 * MAP_CELL_W - 1, REFRESH_EOL]
const OverlapSE: readonly number[] = [0, 1, MAP_CELL_W, MAP_CELL_W + 1, MAP_CELL_W + 2, MAP_CELL_W * 2 + 2, MAP_CELL_W * 2 + 1, REFRESH_EOL]
const OverlapE: readonly number[] = [0, 1, 2, -(MAP_CELL_W - 1), -(MAP_CELL_W - 2), REFRESH_EOL]
const OverlapNE: readonly number[] = [0, 1, -MAP_CELL_W, -(MAP_CELL_W - 1), -(MAP_CELL_W - 2), -(MAP_CELL_W * 2 - 2), -(MAP_CELL_W * 2 - 1), REFRESH_EOL]
const OverlapIon: readonly number[] = [
  -MAP_CELL_W * 7 - 1, -MAP_CELL_W * 7, -MAP_CELL_W * 7 + 1,
  -MAP_CELL_W * 6 - 1, -MAP_CELL_W * 6, -MAP_CELL_W * 6 + 1,
  -MAP_CELL_W * 5 - 1, -MAP_CELL_W * 5, -MAP_CELL_W * 5 + 1,
  -MAP_CELL_W * 4 - 1, -MAP_CELL_W * 4, -MAP_CELL_W * 4 + 1,
  -MAP_CELL_W * 3 - 1, -MAP_CELL_W * 3, -MAP_CELL_W * 3 + 1,
  -MAP_CELL_W * 2 - 1, -MAP_CELL_W * 2, -MAP_CELL_W * 2 + 1,
  -MAP_CELL_W * 1 - 1, -MAP_CELL_W * 1, -MAP_CELL_W * 1 + 1,
  -1, 0, 1,
  REFRESH_EOL,
]
const OverlapAtom: readonly number[] = [
  -MAP_CELL_W * 2 - 1, -MAP_CELL_W * 2, -MAP_CELL_W * 2 + 1,
  -MAP_CELL_W * 1 - 1, -MAP_CELL_W * 1, -MAP_CELL_W * 1 + 1,
  -1, 0, 1,
  MAP_CELL_W * 1 - 1, MAP_CELL_W * 1, MAP_CELL_W * 1 + 1,
  MAP_CELL_W * 2 - 1, MAP_CELL_W * 2, MAP_CELL_W * 2 + 1,
  REFRESH_EOL,
]
const _simple: readonly number[] = [REFRESH_EOL]

/** Lets the animations on an object run out without another loop, so that it can go sooner. */
export function Shorten_Attached_Anims(obj: ObjectClass | null): void {
  if (obj !== null) {
    for (let index = 0; index < Anims.Count(); index++) {
      const anim = Anims.Ptr(index)

      if (anim.Object === obj) {
        anim.Loops = 0
      }
    }
  }
}

/** Shows a shape over the map, such as an explosion or a fire. Some of them do damage and leave craters. */
export class AnimClass extends ObjectClass {
  Stage = new StageClass()
  /** The object that this animation follows as it moves. Coord is then the way from its center to the animation. */
  Object: ObjectClass | null = null
  /** C++ `Owner`, which hides the function of ObjectClass: who is to blame for the damage that the animation does in its middle. */
  OwnerHouse: number = 0 // HousesType, 1 byte
  /** How many more times it runs. */
  Loops: number = 0 // 8 bits, no sign
  /** Something outside ended it. It goes at its next turn. */
  IsToDelete: boolean = false
  /** It has not had a turn yet. */
  IsBrandNew: boolean = false
  /** Drawn in other colors. */
  IsAlternate: boolean = false
  /** Only there so that all machines of a game keep in step. */
  IsInvisible: boolean = false
  Class: AnimTypeClass = null!
  /** Ticks until it starts. It is not drawn before. */
  Delay: number = 0 // 8 bits, no sign
  /** 256ths of a damage point that wait to be done to the object. */
  Accum: number = 0 // 8 bits, no sign

  /** C++ new: null when the heap is full. The C++ then does not evaluate the arguments: where one draws a random number, the caller asks Anims.Avail() first. */
  static New(animnum: number, coord: number, timedelay: number = 0, loop: number = 1, alt: boolean = false): AnimClass | null {
    const object = Anims.Allocate()
    if (object === null) return null
    object.IsActive = true
    object.Construct_Anim(animnum, coord, timedelay, loop, alt)
    return object
  }

  Construct_Anim(animnum: number, coord: number, timedelay: number = 0, loop: number = 1, alt: boolean = false): void {
    this.Construct_Object()
    this.Class = AnimTypeClass.As_Reference(animnum)
    this.Object = null
    this.OwnerHouse = HOUSE_NONE

    // The number of frames in the picture decides how long an animation lasts. The first animation of a type fills it in.
    if (this.Class.Stages === -1) {
      const image = this.Class.Get_Image_Data()
      this.Class.Stages = image === null ? 0 : Get_Build_Frame_Count(image)
    }
    if (this.Class.LoopEnd === -1) {
      this.Class.LoopEnd = this.Class.Stages
    }
    if (this.Class.IsNormalized) {
      this.Stage.Set_Rate(Options.Normalize_Delay(this.Class.Delay))
    } else {
      this.Stage.Set_Rate(this.Class.Delay)
    }
    this.Stage.Set_Stage(0)

    this.Accum = 0
    coord = this.Adjust_Coord(coord)
    this.Unlimbo(coord)

    /*
    **	Drop zone smoke always reveals the map around itself.
    */
    if (this.Class.Type === ANIM_LZ_SMOKE) {
      Map.Sight_From(Coord_Cell(coord), 4, false)
    }

    /*
    **	Determine the time before the first animation process. For time delayed
    **	animations, this is the value passed as a parameter.
    */
    this.Delay = timedelay & 0xFF

    this.Loops = (Math.max(loop & 0xFF, 1) * this.Class.Loops) & 0xFF
    this.Loops = Math.max(this.Loops, 1)

    this.IsToDelete = false
    this.IsBrandNew = true
    this.IsAlternate = alt
    this.IsInvisible = false

    /*
    **	If the animation starts immediately, then play the associated sound effect now.
    */
    if (!this.Delay) {
      this.Start()
    }
  }

  Destruct_Anim(): void {
    if (G.GameActive) {
      /*
      **	If this anim is attached to another object
      **	then check to see if this is the last anim attached to it. If this
      **	is the case, then inform the object that it is no longer attached to
      **	an animation.
      */
      if (this.Object !== null) {
        const to = this.Object

        this.Object = null

        /*
        **	Scan for any other animations that are attached to the object that
        **	this animation is attached to.
        */
        let index = 0
        for (; index < Anims.Count(); index++) {
          if (Anims.Ptr(index).Object === to) break
        }

        /*
        **	Tell the object that it is no longer being damaged.
        **	The original does so when another animation is still attached, and not when this was the last. The object then
        **	counts as free of animations in both cases.
        */
        if (index !== Anims.Count()) {
          to.Fire_Out()
        }
        to.Mark(MARK_OVERLAP_UP)
        to.IsAnimAttached = false
        to.Mark(MARK_OVERLAP_DOWN)
        this.Object = to
      }

      this.Limbo()
      this.Object = null
    }
    this.Destruct_Object()
  }

  /** C++ delete. */
  override Delete(): void {
    this.Destruct_Anim()
    this.IsActive = false
    Anims.Free(this)
  }

  override What_Am_I(): number {
    return RTTI_ANIM
  }

  static override Init(): void {
    Anims.Free_All()
  }

  Attach_To(obj: ObjectClass | null): void {
    if (obj === null) return

    obj.Mark(MARK_OVERLAP_UP)
    obj.IsAnimAttached = true
    obj.Mark(MARK_OVERLAP_DOWN)
    Map.Remove(this, this.In_Which_Layer())
    this.Object = obj
    Map.Submit(this, this.In_Which_Layer())
    this.Coord = Coord_Sub(this.Coord, obj.Center_Coord())
  }

  // Never: only the marks of other people are hidden, and there is one
  Make_Invisible(): void {
    this.IsInvisible = true
  }

  Can_Place_Here(_coord: number): boolean {
    return true
  }

  override Mark(mark: number = MARK_CHANGE): boolean {
    if (super.Mark(mark)) {
      Map.Refresh_Cells(Coord_Cell(this.Center_Coord()), this.Overlap_List())
      super.Mark(mark)
      return true
    }
    return false
  }

  override Render(forced: boolean): boolean {
    if (this.Delay) return false
    this.IsToDisplay = true
    return super.Render(forced)
  }

  override Center_Coord(): number {
    if (this.Object !== null) {
      return Coord_Add(this.Coord, this.Object.Center_Coord())
    }
    return this.Coord
  }

  override Sort_Y(): number {
    if (this.Object !== null) {
      return Coord_Add(this.Object.Sort_Y(), 0x00010000)
    }
    if (this.Class.Type === ANIM_MOVE_FLASH) {
      return Coord_Add(this.Center_Coord(), XYP_COORD(0, -24))
    }
    if (this.Class.Type === ANIM_LZ_SMOKE) {
      return Coord_Add(this.Center_Coord(), XYP_COORD(0, 14))
    }
    return this.Coord
  }

  override In_Which_Layer(): number {
    if (this.Object !== null || this.Class.IsGroundLayer) {
      return LAYER_GROUND
    }
    return LAYER_AIR
  }

  override Class_Of(): ObjectTypeClass {
    return this.Class
  }

  /** An animation takes no cell. */
  // Never: it overrides nothing, so nobody calls it
  Occupy_List_Void(): readonly number[] | null {
    return _simple
  }

  /** The cells that the animation spills over. */
  override Overlap_List(): readonly number[] | null {
    switch (this.Class.Type) {
      case ANIM_CHEM_N:
      case ANIM_FLAME_N:
        return OverlapN

      case ANIM_CHEM_NW:
      case ANIM_FLAME_NW:
        return OverlapNW

      case ANIM_CHEM_W:
      case ANIM_FLAME_W:
        return OverlapW

      case ANIM_CHEM_SW:
      case ANIM_FLAME_SW:
        return OverlapSW

      case ANIM_CHEM_S:
      case ANIM_FLAME_S:
        return OverlapS

      case ANIM_CHEM_SE:
      case ANIM_FLAME_SE:
        return OverlapSE

      case ANIM_CHEM_E:
      case ANIM_FLAME_E:
        return OverlapE

      case ANIM_CHEM_NE:
      case ANIM_FLAME_NE:
        return OverlapNE

      case ANIM_ION_CANNON:
        return OverlapIon

      case ANIM_ATOM_BLAST:
        return OverlapAtom

      default:
        break
    }
    return Coord_Spillage_List(this.Center_Coord(), this.Class.Size)
  }

  override Draw_It(x: number, y: number, window: number): void {
    throw new Untranslated('AnimClass::Draw_It') // drawing
  }

  override AI(): void {
    /*
    **	For ground level based animations (ones that can run slowly as well as
    **	occur behind other ground objects) always cause the cell to be redrawn.
    */
    if (!this.Delay && this.Class.IsGroundLayer) {
      Map.Refresh_Cells(Coord_Cell(this.Center_Coord()), this.Overlap_List())
    }

    /*
    **	Special case check to make sure that building on top of a smoke marker
    **	causes the smoke marker to vanish.
    */
    if (this.Class.Type === ANIM_LZ_SMOKE && Map.Cell(Coord_Cell(this.Center_Coord())).Cell_Building() !== null) {
      this.IsToDelete = true
    }

    /*
    **	Delete this animation and bail early if the animation is flagged to be deleted
    **	immediately.
    */
    if (this.IsToDelete) {
      this.Delete()
      return
    }

    /*
    **	If this is a brand new animation, then don't process it the first logic pass
    **	since it might end up skipping the first animation frame before it has had a
    **	chance to draw it.
    */
    if (this.IsBrandNew) {
      this.IsBrandNew = false
      return
    }

    if (this.Delay) {
      this.Delay--
      if (!this.Delay) {
        this.Start()
      }
    } else {
      /*
      **	This is necessary because there is no recording of animations on the map
      **	and thus the animation cannot be intelligently flagged for redraw. Most
      **	animations move fast enough that they would need to be redrawn every
      **	game frame anyway so this isn't TOO bad.
      */
      this.Mark(MARK_CHANGE)

      if (this.Stage.Graphic_Logic()) {
        const stage = this.Stage.Fetch_Stage()

        /*
        **	If this animation is attached to another object and it is a
        **	damaging kind of animation, then do the damage to the other
        **	object.
        */
        if (this.Object !== null && this.Class.Damage) {
          const accum = this.Accum + this.Class.Damage

          if (accum > 255) {
            /*
            **	Administer the damage. If the object was destroyed by this anim,
            **	then the attached damaging anim is also destroyed.
            */
            const damage = accum >> 8
            if (this.Object.Take_Damage({ Value: damage }, 0, WARHEAD_FIRE, null) === RESULT_DESTROYED) {
              this.Delete()
              return
            }
          }
          this.Accum = accum & 0x00FF
        }

        /*
        **	During the biggest stage (covers the most ground), perform any ground altering
        **	action required. This masks craters and scorch marks, so that they appear
        **	naturally rather than "popping" into existence while in plain sight.
        */
        if (this.Class.Start + stage === this.Class.Biggest) {
          this.Middle()
        }

        /*
        **	Check to see if the last frame has been displayed. If so, then the
        **	animation either ends or loops.
        */
        if ((this.Loops <= 1 && stage >= this.Class.Stages) || (this.Loops > 1 && stage >= this.Class.LoopEnd - this.Class.Start)) {
          /*
          **	Determine if this animation should loop another time. If so, then start the loop
          **	but if not, then proceed into the animation termination handler.
          */
          if (this.Loops) this.Loops--
          if (this.Loops) {
            this.Stage.Set_Stage(this.Class.LoopStart)
          } else {
            /*
            **	The animation should end now, but first check to see if
            **	it needs to chain into another animation. If so, then the
            **	animation isn't technically over. It metamorphoses into the
            **	new form.
            */
            if (this.Class.ChainTo !== ANIM_NONE) {
              // Stages and LoopEnd stay at -1 when no animation of the new type was ever made: it then ends after one frame.
              this.Class = AnimTypeClass.As_Reference(this.Class.ChainTo)

              if (this.Class.IsNormalized) {
                this.Stage.Set_Rate(Options.Normalize_Delay(this.Class.Delay))
              } else {
                this.Stage.Set_Rate(this.Class.Delay)
              }
              this.Stage.Set_Stage(this.Class.Start)
            } else {
              this.Delete()
            }
          }
        }
      }
    }
  }

  override As_Target(): number {
    return Build_Target(KIND_ANIMATION, Anims.ID(this))
  }

  /**
   * The object that it is attached to goes away. If it does so right now, the animation goes at its next turn. If it will only do so
   * soon, the animation stays, for the looks of it.
   */
  override Detach(target: number, all: boolean): void {
    if (this.Object !== null && this.Object.As_Target() === target && all) {
      Map.Remove(this, this.In_Which_Layer())
      this.Object = null
      this.IsToDelete = true
    }
  }

  /** What an animation does to the ground when it is at its biggest, and the fires that it starts. */
  Middle(): void {
    const cell = Coord_Cell(this.Center_Coord())

    if (this.Class.Type === ANIM_ATOM_BLAST) {
      const building = this.Find_Culprit(STRUCT_TEMPLE, true)

      // In a mission the C++ also fades the palette to white and, after the explosion, back. That only shows.
      let radius = 3
      let rawdamage = 200
      if (G.GameToPlay === GAME_NORMAL) {
        radius = 4
        rawdamage = 1000
      }
      for (let x = -radius; x <= radius; x++) {
        for (let y = -radius; y <= radius; y++) {
          const xpos = Cell_X(cell) + x
          const ypos = Cell_Y(cell) + y

          /*
          **	If the potential damage cell is outside of the map bounds,
          **	then don't process it. This unusual check method ensures that
          **	damage won't wrap from one side of the map to the other.
          **	It lets 64 pass, one too many: column 64 is a cell of column 0.
          */
          if (xpos >>> 0 > MAP_CELL_W) {
            continue
          }
          if (ypos >>> 0 > MAP_CELL_H) {
            continue
          }
          const tcell = XY_Cell(xpos, ypos)
          if (!Map.In_Radar(tcell)) continue

          // The same in every cell, since the C++ divides by the radius and not by the distance.
          const damage = Math.trunc(rawdamage / (Math.trunc(Math.abs(radius) / 2) + 1))
          Explosion_Damage(Cell_Coord(tcell), damage, building, WARHEAD_FIRE)
          if (Smudges.Avail() > 0) {
            SmudgeClass.New(Random_Pick(SMUDGE_SCORCH1, SMUDGE_SCORCH6), Cell_Coord(tcell))
          }
        }
      }
      // Shake_Screen(3) stands here. It does nothing in the Windows version: its first instructions return.
    }

    /*
    **	If this animation leaves scorch marks (e.g., napalm), then do so at this time.
    */
    if (this.Class.IsScorcher) {
      if (Smudges.Avail() > 0) {
        SmudgeClass.New(Random_Pick(SMUDGE_SCORCH1, SMUDGE_SCORCH6), this.Center_Coord())
      }
    }

    /*
    **	Some animations leave a crater when they occur. Artillery is a good example.
    **	Craters always remove the Tiberium where they occur.
    */
    if (this.Class.IsCraterForming) {
      /*
      **	Craters reduce the level of Tiberium in the cell.
      */
      Map.Cell(cell).Reduce_Tiberium(6)

      /*
      **	If there already is a crater in the cell, then just expand the
      **	crater.
      */
      SmudgeClass.New(SMUDGE_CRATER1, this.Center_Coord())
    }

    /*
    **	Flame throwers leave scorch marks in unusual positions. In addition, they leave fire
    **	shards in unusual positions as well.
    */
    if (this.Class.IsFlameThrower) {
      const dir = ((this.Class.Type - ANIM_FLAME_N) << 5) & 0xFF
      let c2 = Coord_Move(this.Center_Coord(), dir, 0x00E0)
      const c3 = Map.Closest_Free_Spot(Coord_Move(this.Center_Coord(), dir, 0x0140), true)

      c2 = Map.Closest_Free_Spot(c2, true)
      if (c3 && Random_Pick(0, 1) === 1) {
        if (Map.Cell(Coord_Cell(c3)).Cell_Terrain() === null) {
          AnimClass.New(ANIM_FIRE_SMALL, c3, 0, 2)
        }
      }
      if (c2 && Random_Pick(0, 1) === 1) {
        if (Map.Cell(Coord_Cell(c2)).Cell_Terrain() === null) {
          AnimClass.New(ANIM_FIRE_SMALL, c2, 0, 2)
        }
      }
      SmudgeClass.New(SMUDGE_SCORCH1, c2)
      if (c3 && Random_Pick(0, 1) === 1) {
        if (Map.Cell(Coord_Cell(c3)).Cell_Terrain() === null) {
          AnimClass.New(ANIM_SMOKE_M, c3)
        }
      }
    }

    /*
    **	If this animation spawns side effects during its lifetime, then
    **	do so now.
    */
    switch (this.Class.Type) {
      case ANIM_ION_CANNON:
        Explosion_Damage(this.Center_Coord(), 600, this.Find_Culprit(STRUCT_EYE, false), WARHEAD_PB)
        break

      case ANIM_NAPALM1:
      case ANIM_NAPALM2:
      case ANIM_NAPALM3:
        this.Spawn_Fire(ANIM_FIRE_SMALL, 0x0040)
        if (Random_Pick(0, 1) === 1) {
          this.Spawn_Fire(ANIM_FIRE_SMALL, 0x00A0)
        }
        if (Random_Pick(0, 1) === 1) {
          this.Spawn_Fire(ANIM_FIRE_MED, 0x0070)
        }
        break

      case ANIM_FIRE_MED:
      case ANIM_FIRE_MED2:
        if (Anims.Avail() > 0) {
          const newanim = AnimClass.New(ANIM_FIRE_SMALL, this.Center_Coord(), 0, Random_Pick(0, 1) === 1 ? 1 : 2)
          if (newanim !== null && this.Object !== null) {
            newanim.Attach_To(this.Object)
          }
        }
        break

      default:
        break
    }
  }

  /**
   * Finds someone to blame an explosion on. This is necessary in order to properly enact retribution and record the kill for score
   * purposes. It is the building that launches the weapon, or without one the last object of the owner. The C++ has these lines twice.
   * Those for the atom bomb do not look whether an object is in limbo.
   */
  private Find_Culprit(type: number, limbo: boolean): TechnoClass | null {
    let backup: TechnoClass | null = null
    if (this.OwnerHouse !== HOUSE_NONE) {
      for (let index = 0; index < Logic.Count(); index++) {
        const obj = Logic.Objects[index]!

        if (obj.Is_Techno() && obj.Owner() === this.OwnerHouse && (limbo || !obj.IsInLimbo)) {
          backup = obj as TechnoClass
          if (obj.What_Am_I() === RTTI_BUILDING && (obj as BuildingClass).Class.Type === type) break
        }
      }
    }
    return backup
  }

  /** A fire of its own near the animation, for one or two loops. The loops are drawn before the place, since the original evaluates the last argument first. */
  private Spawn_Fire(anim: number, scatter: number): void {
    if (Anims.Avail() > 0) {
      const loop = Random_Pick(0, 1) === 1 ? 1 : 2
      const coord = Map.Closest_Free_Spot(Coord_Scatter(this.Center_Coord(), scatter), true)
      AnimClass.New(anim, coord, 0, loop)
    }
  }

  /** What an animation does when it starts: its sound, and its middle if that is the first frame. */
  Start(): void {
    const cell = Coord_Cell(this.Coord)

    this.Mark()

    /*
    **	Play the sound effect for this animation.
    */
    Sound_Effect_Voctype_Coordinate_Int(this.Class.Sound, this.Coord)

    /*
    **	If the stage where collateral effects occur is the first stage of the animation, then
    **	perform this action now. Subsequent checks against this stage value starts with the
    **	second frame of the animation.
    */
    if (!this.Class.Biggest) {
      this.Middle()
    }

    /*
    **	If this is the kind of animation that sticks to whatever object is in the same
    **	location, then attach the animation to the object. If the animation is already
    **	attached, then do nothing.
    */
    if (this.Object === null && this.Class.IsSticky && Map.In_Radar(cell)) {
      const unit = Map.Cell(cell).Cell_Unit()

      if (unit !== null && unit.Class.Type === UNIT_GUNBOAT) {
        this.Attach_To(unit)
      }
    }
  }

  /** Where special animations are going to be, if not at the given place. */
  Adjust_Coord(coord: number): number {
    let x: number
    let y: number

    switch (this.Class.Type) {
      case ANIM_ATOM_DOOR:
        x = -1
        y = -36
        break

      default:
        return coord
    }
    const addval = XYPixel_Coord(x, y)
    return Coord_Add(coord, addval)
  }
}

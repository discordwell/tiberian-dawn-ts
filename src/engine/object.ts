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

// Translated to TypeScript and changed: OBJECT.CPP and its header. ObjectTypeClass of OBJECT.CPP is in type.ts.

import {
  AbstractClass, Adjacent_Coord, Aircraft, Anims, Buildings, Bullets, Cardinal_To_Fixed, Coord_Cell, CurrentObject, G, Houses, Infantry, Logic, Map, Modify_Damage,
  Target_Legal, Teams, Units, Unselect_All,
  ACTION_NONE, DIR_N, EVENT_ATTACKED, FACING_NONE, GAME_NORMAL, HOUSE_NONE, LAYER_GROUND, LAYER_NONE, MARK_CHANGE, MARK_DOWN, MARK_OVERLAP_DOWN, MARK_OVERLAP_UP,
  MARK_UP, MISSION_NONE, MOVE_OK, RADIO_REDRAW, RADIO_ROGER, RADIO_STATIC, RESULT_DESTROYED, RESULT_HALF, RESULT_LIGHT, RESULT_MAJOR, RESULT_NONE, RTTI_OBJECT,
  TARGET_NONE, WINDOW_TACTICAL,
  type BuildingClass, type HouseClass, type ObjectTypeClass, type RadioClass, type Ref, type TechnoClass, type TechnoTypeClass, type TriggerClass,
} from './all.ts'

/** Every object that can be on the map. */
export class ObjectClass extends AbstractClass {
  /** Placed down on the map. */
  IsDown: boolean = false
  /** On the list of objects that an explosion is about to damage, so that it comes on it only once. */
  IsToDamage: boolean = false
  /** To be drawn. */
  IsToDisplay: boolean = false
  /** Not on the map at the moment, such as a passenger. */
  IsInLimbo: boolean = false
  IsSelected: boolean = false
  IsAnimAttached: boolean = false
  /** The next object in the same cell. */
  Next: ObjectClass | null = null
  Trigger: TriggerClass | null = null
  /** 16 bits, with a sign. */
  Strength: number = 0

  Construct_Object(): void {
    this.Construct_Abstract()
    this.Coord = 0xFFFFFFFF | 0 // Some bogus illegal value.
    this.Next = null
    this.Trigger = null
    this.IsToDamage = false
    this.IsToDisplay = false // Redraw is presumed unnecessary.
    this.IsInLimbo = true // Always presumed to start in limbo state.
    this.IsSelected = false
    this.IsDown = false
    this.IsAnimAttached = false
    this.Strength = 255 // nominal strength value
  }

  Destruct_Object(): void {
    this.Destruct_Abstract()
  }

  What_Am_I(): number {
    return RTTI_OBJECT
  }

  static Init(): void {
    CurrentObject.length = 0
  }

  // Never: each kind that can be asked has its own
  What_Action_Object(_object: ObjectClass | null): number {
    return ACTION_NONE
  }

  // Never: each kind that can be asked has its own
  What_Action_Cell(_cell: number): number {
    return ACTION_NONE
  }

  In_Which_Layer(): number {
    return LAYER_GROUND
  }

  Is_Infantry(): boolean {
    return false
  }

  Is_Techno(): boolean {
    return false
  }

  Get_Ownable(): number {
    return 0xFF
  }

  Class_Of(): ObjectTypeClass {
    throw new Error('ObjectClass::Class_Of is pure virtual')
  }

  Full_Name(): number {
    return this.Class_Of().Full_Name()
  }

  // Never: each kind that can be asked has its own
  Can_Repair(): boolean {
    return false
  }

  Can_Demolish(): boolean {
    return false
  }

  // Never: each kind that can be asked has its own
  Can_Player_Fire(): boolean {
    return false
  }

  // Never: each kind that can be asked has its own
  Can_Player_Move(): boolean {
    return false
  }

  Docking_Coord(): number {
    return this.Center_Coord()
  }

  override Target_Coord(): number {
    return this.Center_Coord()
  }

  override Center_Coord(): number {
    return this.Coord
  }

  Render_Coord(): number {
    return this.Center_Coord()
  }

  // Never: each kind that can be asked has its own
  Sort_Y(): number {
    return this.Coord
  }

  // Never: each kind that can be asked has its own
  Fire_Coord(_which: number): number {
    return this.Coord
  }

  /** Takes the object off the map and out of the game's lists, but keeps it. */
  Limbo(): boolean {
    if (G.GameActive && !this.IsInLimbo) {
      this.Unselect()
      this.Detach_All()
      this.Mark(MARK_UP)

      /*
      **	Remove the object from the appropriate display list.
      */
      Map.Remove(this, this.In_Which_Layer())

      /*
      **	Remove the object from the logic processing list.
      */
      if (this.Class_Of().IsSentient) {
        Logic.Delete(this)
      }

      this.Hidden()
      this.IsInLimbo = true
      this.IsToDisplay = false
      return true
    }
    return false
  }

  Unlimbo(coord: number, _facing: number = DIR_N): boolean {
    if (G.GameActive && this.IsInLimbo && !this.IsDown) {
      if (G.ScenarioInit || this.Can_Enter_Cell(Coord_Cell(coord), FACING_NONE) === MOVE_OK) {
        this.IsInLimbo = false
        this.IsToDisplay = false
        this.Coord = this.Class_Of().Coord_Fixup(coord)

        if (this.Mark(MARK_DOWN)) {
          if (this.IsActive) {
            /*
            **	Add the object to the appropriate map layer. This layer is used
            **	for rendering purposes.
            */
            if (this.In_Which_Layer() !== LAYER_NONE) {
              Map.Submit(this, this.In_Which_Layer())
            }

            if (this.Class_Of().IsSentient) {
              Logic.Submit(this)
            }
          }
          return true
        }
      }
    }
    return false
  }

  Detach(_target: number, _all: boolean): void {}

  /** Removes the object from the selection, the map and all that aim at it. With `all` false the player's own objects stay selected. */
  Detach_All(all: boolean = true): void {
    /*
    **	Unselect this object if it was selected.
    */
    if (all || this.Owner() !== G.PlayerPtr!.Class.House) {
      this.Unselect()
    }

    Map.Detach(this)

    /*
    **	Remove from targeting computers.
    */
    ObjectClass.Detach_This_From_All(this.As_Target(), all)
  }

  static Detach_This_From_All(target: number, all: boolean = true): void {
    if (Target_Legal(target)) {
      // A Detach can take objects off these lists, so the numbers are counted anew each time.
      for (let index = 0; index < Houses.Count(); index++) {
        Houses.Ptr(index).Detach(target, all)
      }
      for (let index = 0; index < Teams.Count(); index++) {
        Teams.Ptr(index).Detach(target, all)
      }
      for (let index = 0; index < Units.Count(); index++) {
        Units.Ptr(index).Detach(target, all)
      }
      for (let index = 0; index < Infantry.Count(); index++) {
        Infantry.Ptr(index).Detach(target, all)
      }
      for (let index = 0; index < Aircraft.Count(); index++) {
        Aircraft.Ptr(index).Detach(target, all)
      }
      for (let index = 0; index < Buildings.Count(); index++) {
        Buildings.Ptr(index).Detach(target, all)
      }
      for (let index = 0; index < Bullets.Count(); index++) {
        Bullets.Ptr(index).Detach(target, all)
      }
      for (let index = 0; index < Anims.Count(); index++) {
        Anims.Ptr(index).Detach(target, all)
      }
    }
  }

  Record_The_Kill(_source: TechnoClass | null): void {}

  // Never: each kind that can be asked has its own
  Do_Shimmer(): void {}

  // Never: each kind that can be asked has its own
  Exit_Object(_object: TechnoClass | null): number {
    return 0
  }

  /**
   * Draws the object if it has to be drawn and is in view. Debug_Unshroud is also set for a player who has lost against others. The path of a
   * selected object, which only a switch for debugging shows, is left out.
   */
  Render(forced: boolean): boolean {
    const x = { Value: 0 }
    const y = { Value: 0 }
    const coord = this.Render_Coord()

    if (G.Debug_Unshroud || ((forced || this.IsToDisplay) && this.IsDown && !this.IsInLimbo)) {
      this.IsToDisplay = false

      if (Map.Coord_To_Pixel(coord, x, y)) {
        /*
        **	Draw the object itself
        */
        this.Draw_It(x.Value, y.Value, WINDOW_TACTICAL)

        return true
      }
    }
    return false
  }

  Occupy_List_Bool(placement: boolean = false): readonly number[] | null {
    return this.Class_Of().Occupy_List(placement)
  }

  Overlap_List(): readonly number[] | null {
    return this.Class_Of().Overlap_List()
  }

  /** In 256ths of the full strength. */
  Health_Ratio(): number {
    return Cardinal_To_Fixed(this.Class_Of().MaxStrength, this.Strength)
  }

  Draw_It(_x: number, _y: number, _window: number): void {
    throw new Error('ObjectClass::Draw_It is pure virtual')
  }

  Hidden(): void {}

  Look(_incremental: boolean = false): void {}

  /** Puts the object down on the map, lifts it up, or has it drawn again. Returns whether that changed anything. */
  Mark(mark: number): boolean {
    if (!this.IsInLimbo && this.IsActive) {
      /*
      **	A mark for change is always successful UNLESS the object
      **	is not placed down or has already been flagged as changed
      **	this game frame.
      */
      if (mark === MARK_CHANGE) {
        if (this.IsToDisplay) return false
        if (this.IsDown) {
          this.Mark_For_Redraw()
          return true
        }
        return false
      }

      /*
      ** Handle adding or removing the object in the cells' overlap lists
      */
      if (mark === MARK_OVERLAP_UP) {
        if (this.IsDown) {
          Map.Overlap_Up(Coord_Cell(this.Coord), this)
          this.Mark_For_Redraw()
          return true
        }
      }
      if (mark === MARK_OVERLAP_DOWN) {
        if (this.IsDown) {
          Map.Overlap_Down(Coord_Cell(this.Coord), this)
          this.Mark_For_Redraw()
          return true
        }
      }

      /*
      ** It is important to know whether the object is a techno class
      ** or not to see if we have to adjust the regional threat ratings
      */
      let tech: TechnoClass | null
      let threat = 0
      let house: number = HOUSE_NONE
      let cell = 0
      if (this.Is_Techno()) {
        tech = this as unknown as TechnoClass
        threat = tech.Risk()
        house = tech.Owner()
        cell = Coord_Cell(this.Coord)
      } else {
        tech = null
      }

      /*
      **	Marking down is only successful if the object isn't already
      **	placed down.
      */
      if (mark === MARK_DOWN && !this.IsDown) {
        if (tech && G.GameToPlay === GAME_NORMAL) {
          Map.Cell(cell).Adjust_Threat(house, threat)
        }
        this.IsDown = true
        this.Mark_For_Redraw()
        return true
      }

      /*
      **	Lifting up is only successful if the object isn't already
      **	lifted up from the map.
      */
      if (mark === MARK_UP && this.IsDown) {
        if (tech && G.GameToPlay === GAME_NORMAL) {
          Map.Cell(cell).Adjust_Threat(house, -threat)
        }
        this.IsDown = false
        return true
      }
    }
    return false
  }

  Mark_For_Redraw(): void {
    if (!this.IsToDisplay) {
      this.IsToDisplay = true

      /*
      **	This tells the map rendering logic to "go through the motions" and call the
      **	rendering function. In the rendering function, it will sort out what gets
      **	rendered and what doesn't.
      */
      Map.Flag_To_Redraw(false)
    }
  }

  // Never: each kind that can be asked has its own
  Active_Click_With_Actiontype_Object(_action: number, _object: ObjectClass | null): void {}

  // Never: each kind that can be asked has its own
  Active_Click_With_Actiontype_Cell(_action: number, _cell: number): void {}

  // Never: each kind that can be asked has its own
  Clicked_As_Target(_count: number = 7): void {}

  Select(): boolean {
    if (this.IsSelected || !this.Class_Of().IsSelectable) return false

    if (this.Can_Player_Move() && this.Is_Techno() && (this as unknown as TechnoClass).IsALoaner) return false

    /*
    **	Don't allow selection of object when in building placement mode.
    */
    if (Map.PendingObject) return false

    /*
    **	If selecting an object of a different house than the player's, make sure that
    **	the entire selection list is cleared.
    */
    if (CurrentObject.length > 0) {
      if (this.Owner() !== CurrentObject[0]!.Owner() || CurrentObject[0]!.Owner() !== G.PlayerPtr!.Class.House) {
        Unselect_All()
      }
    }
    if ((this.Class_Of() as TechnoTypeClass).IsLeader) {
      CurrentObject.unshift(this)
    } else {
      CurrentObject.push(this)
    }

    if (this.In_Which_Layer() === LAYER_GROUND) {
      this.Mark(MARK_OVERLAP_UP)
    }

    this.IsSelected = true

    if (this.In_Which_Layer() === LAYER_GROUND) {
      this.Mark(MARK_OVERLAP_DOWN)
    }
    return true
  }

  Unselect(): void {
    if (this.IsSelected) {
      const index = CurrentObject.indexOf(this)
      if (index !== -1) CurrentObject.splice(index, 1)

      if (this.In_Which_Layer() === LAYER_GROUND) {
        this.Mark(MARK_OVERLAP_UP)
      }

      this.IsSelected = false

      if (this.In_Which_Layer() === LAYER_GROUND) {
        this.Mark(MARK_OVERLAP_DOWN)
      }
    }
  }

  // Never: each kind that can be asked has its own
  In_Range_Coordinate_Int(_coord: number, _which: number = 0): boolean {
    return false
  }

  // Never: each kind that can be asked has its own
  Weapon_Range(_which: number = 0): number {
    return 0
  }

  /** Takes damage off the strength. `damage` becomes what was really taken. Returns a ResultType. */
  Take_Damage(damage: Ref<number>, distance: number, warhead: number, source: TechnoClass | null = null): number {
    let result = RESULT_NONE
    const oldstrength = this.Strength

    if (oldstrength && damage.Value && !this.Class_Of().IsImmune) {
      const maxstrength = this.Class_Of().MaxStrength

      /*
      **	Modify damage based on the warhead type and the armor of the object. This results
      **	in a reduced damage value, but never below 1 damage point.
      */
      damage.Value = Modify_Damage(damage.Value, warhead, this.Class_Of().Armor, distance)
      if (!damage.Value) return RESULT_NONE

      /*
      **	At this point, we KNOW that at least light damage has occurred.
      */
      result = RESULT_LIGHT

      /*
      **	A non-fatal blow has occurred. Check to see if the object transitioned to below
      **	half strength or if it is now down to one hit point.
      */
      if (oldstrength > damage.Value) {
        if (oldstrength >= maxstrength >> 1 && oldstrength - damage.Value < maxstrength >> 1) {
          result = RESULT_HALF
        }
      } else {
        /*
        **	When an object is damaged to destruction, it will instead stop at one
        **	damage point. This will prolong the damage state as well as
        **	give greater satisfaction when it is finally destroyed.
        */
        damage.Value = oldstrength
      }

      /*
      **	Apply the damage to the object.
      */
      this.Strength = ((oldstrength - damage.Value) << 16) >> 16

      /*
      **	Check to see if the object is majorly damaged or destroyed.
      */
      switch (this.Strength) {
        case 0:
          this.Record_The_Kill(source)
          result = RESULT_DESTROYED
          this.Detach_All()
          break

        case 1:
          result = RESULT_MAJOR
          break

        default:
          break
      }

      /*
      **	Handle any trigger event associated with this object.
      */
      if (source && this.Trigger && result !== RESULT_DESTROYED) {
        this.Trigger.Spring_Eventtype_Object(EVENT_ATTACKED, this)
      }

      /*
      **	If any damage was assessed and this object is selected, then flag
      **	the object to be redrawn so that the health bar will be updated.
      */
      if (result !== RESULT_NONE && this.IsSelected) {
        this.Mark(MARK_CHANGE)
      }
    }

    /*
    **	Return with the result of the damage taken.
    */
    return result
  }

  As_Target(): number {
    return TARGET_NONE
  }

  // Never: each kind that can be asked has its own
  Scatter(_threat: number, _forced: boolean = false): void {}

  // Never: each kind that can be asked has its own
  Catch_Fire(): boolean {
    return false
  }

  Fire_Out(): void {}

  // Never: each kind that can be asked has its own
  Value(): number {
    return 0
  }

  Get_Mission(): number {
    return MISSION_NONE
  }

  Who_Can_Build_Me(intheory: boolean, legal: boolean): BuildingClass | null {
    return this.Class_Of().Who_Can_Build_Me(intheory, legal, this.Owner())
  }

  Receive_Message(_from: RadioClass | null, message: number, _param: Ref<number>): number {
    switch (message) {
      /*
      **	This message serves as a rendering convenience. It lets the system
      **	know that there might be a visual conflict and the unit in radio
      **	contact should be redrawn. This typically occurs when a vehicle
      **	is being unloaded from a hover lander.
      */
      case RADIO_REDRAW:
        this.Mark(MARK_CHANGE)
        return RADIO_ROGER

      default:
        break
    }
    return RADIO_STATIC
  }

  Revealed(house: HouseClass | null): boolean {
    return house !== null
  }

  // Never: each kind that can be asked has its own
  Repair(_control: number): void {}

  // Never: each kind that can be asked has its own
  Sell_Back(_control: number): void {}

  /** Moves the object by force into the cell beside it, if it can enter that. */
  Move(facing: number): void {
    this.Mark(MARK_UP)
    const coord = Adjacent_Coord(this.Coord, facing)
    if (this.Can_Enter_Cell(Coord_Cell(coord)) === MOVE_OK) {
      this.Coord = coord
    }
    this.Mark(MARK_DOWN)
  }
}

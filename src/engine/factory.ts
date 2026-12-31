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

// Translated to TypeScript and changed: FACTORY.CPP and its header.

import {
  Bound, Factories, FactoryClass_STEP_COUNT as STEP_COUNT, G, RTTI_AIRCRAFT, RTTI_BUILDING, RTTI_INFANTRY, RTTI_UNIT, SPC_NONE, StageClass, TICKS_PER_MINUTE,
  type HouseClass, type TechnoClass, type TechnoTypeClass,
} from './all.ts'

export class FactoryClass {
  Stage = new StageClass()
  IsActive: boolean = false

  /**
   * A factory is suspended when it is first given an object, when production has completed, and when explicitly instructed to Suspend()
   * production. Suspended production is not abandoned. It may be resumed with a call to Start().
   */
  IsSuspended: boolean = false

  /** Production has advanced far enough that the picture on the sidebar changes. Has_Changed asks for it and clears it. */
  IsDifferent: boolean = false

  /** What is still to be paid for the current item. It reaches zero the moment production has finished. */
  Balance: number = 0
  /** Nothing in the original sets or reads it. */
  OriginalBalance: number = 0

  /** The object that is being produced. It is held in a state of limbo while undergoing production. */
  Object: TechnoClass | null = null

  /** What is produced instead of an object, or SPC_NONE. */
  SpecialItem: number = 0

  /** Whom the factory produces for. Null until it has produced something. */
  House: HouseClass = null!

  /** C++ new: null when the heap is full. */
  static New(): FactoryClass | null {
    const object = Factories.Allocate()
    if (object === null) return null
    object.IsActive = true
    object.Construct_Factory()
    return object
  }

  Construct_Factory(): void {
    this.IsSuspended = false
    this.IsDifferent = false
    this.Balance = 0
    this.SpecialItem = SPC_NONE
    this.Object = null
    this.House = null!
    this.Stage.Set_Rate(0)
    this.Stage.Set_Stage(0)
  }

  Destruct_Factory(): void {
    if (G.GameActive) {
      this.Abandon()
    }
  }

  /** C++ delete. */
  Delete(): void {
    this.Destruct_Factory()
    this.IsActive = false
    Factories.Free(this)
  }

  static Init(): void {
    Factories.Free_All()
  }

  AI(): void {
    if (!this.IsSuspended && (this.Object !== null || this.SpecialItem)) { // Never: special weapons are not produced
      let stages = 1

      /*
      **	Determine the acceleration factor for factory production.
      **	This applies only to human players. The computer builds
      **	units on a building by building basis -- quantity of building
      **	factory types doesn't affect individual factories.
      */
      if (this.Object !== null && this.House.IsHuman) {
        switch (this.Object.What_Am_I()) {
          case RTTI_AIRCRAFT:
            stages = this.House.AircraftFactories
            break

          case RTTI_INFANTRY:
            stages = this.House.InfantryFactories
            break

          case RTTI_UNIT:
            stages = this.House.UnitFactories
            break

          case RTTI_BUILDING:
            stages = this.House.BuildingFactories
            break
        }
        stages = Math.max(stages, 1)
      }

      for (let index = 0; index < stages; index++) {
        if (!this.Has_Completed() && this.Stage.Graphic_Logic()) {
          this.IsDifferent = true

          let cost = this.Cost_Per_Tick()

          cost = Math.min(cost, this.Balance)

          /*
          **	Enough time has expired so that another production step can occur.
          **	If there is insufficient funds, then go back one production step and
          **	continue the countdown. The idea being that by the time the next
          **	production step occurs, there may be sufficient funds available.
          */
          if (cost > this.House.Available_Money()) {
            this.Stage.Set_Stage(this.Stage.Fetch_Stage() - 1)
          } else {
            this.House.Spend_Money(cost)
            this.Balance -= cost
          }

          /*
          **	If the production has completed, then suspend further production.
          */
          if (this.Stage.Fetch_Stage() === STEP_COUNT) {
            this.IsSuspended = true
            this.Stage.Set_Rate(0)
            this.House.Spend_Money(this.Balance)
            this.Balance = 0
          }
        }
      }
    }
  }

  Has_Changed(): boolean {
    const changed = this.IsDifferent
    this.IsDifferent = false
    return changed
  }

  Set_Technotype_House(object: TechnoTypeClass, house: HouseClass): boolean {
    /*
    **	If there is any production currently in progress, abandon it.
    */
    this.Abandon()

    /*
    **	Set up the factory for the new production process.
    */
    this.IsDifferent = true
    this.IsSuspended = true
    this.Stage.Set_Rate(0)
    this.Stage.Set_Stage(0)

    /*
    **	Create an object of the type requested.
    */
    this.Object = object.Create_One_Of(house) as TechnoClass | null

    if (this.Object !== null) {
      this.House = this.Object.House
      this.Balance = object.Cost_Of()
      this.Object.PurchasePrice = this.Balance
    }

    /*
    **	If all was set up successfully, then return true.
    */
    return this.Object !== null
  }

  /** Produces a special item, such as an ion cannon. */
  // Never: special weapons are not produced
  Set_Int_House(type: number, house: HouseClass): boolean {
    /*
    **	If there is any production currently in progress, abandon it.
    */
    this.Abandon()

    /*
    **	Set up the factory for the new production process.
    */
    this.IsDifferent = true
    this.IsSuspended = true
    this.Stage.Set_Rate(0)
    this.Stage.Set_Stage(0)

    /*
    **	Create an object of the type requested.
    */
    this.SpecialItem = type
    this.House = house
    this.Balance = 0

    /*
    **	If all was set up successfully, then return true.
    */
    return this.SpecialItem !== SPC_NONE
  }

  /** Fills the factory with an object that is already complete. */
  Set_Techno(object: TechnoClass): void {
    this.Abandon()
    this.Object = object
    this.House = this.Object.House
    this.Balance = 0
    this.Stage.Set_Rate(0)
    this.Stage.Set_Stage(STEP_COUNT)
    this.IsDifferent = true
    this.IsSuspended = true
  }

  Suspend(): boolean {
    if (!this.IsSuspended) {
      this.IsSuspended = true
      this.Stage.Set_Rate(0)
      return true
    }
    return false
  }

  Start(): boolean {
    if ((this.Object !== null || this.SpecialItem) && this.IsSuspended && !this.Has_Completed()) { // Never: special weapons are not produced
      if (this.House.Available_Money() >= this.Cost_Per_Tick()) {
        let time: number

        if (this.Object !== null) {
          time = this.Object.Class_Of().Time_To_Build(this.House.Class.House)
        } else {
          // Never: special weapons are not produced
          time = TICKS_PER_MINUTE * 5
        }

        let frac = this.House.Power_Fraction()
        frac = Bound(frac, 0x0010, 0x0100)
        let rate = (Math.imul(time, 256) / frac) | 0

        rate = (rate / STEP_COUNT) | 0
        rate = Bound(rate, 1, 255)

        this.Stage.Set_Rate(rate)
        this.IsSuspended = false
        return true
      }
    }
    return false
  }

  /** Gives back what was paid. As in the original it does nothing for a special item: only an object can be abandoned. */
  Abandon(): boolean {
    if (this.Object !== null) {
      /*
      **	Refund all money expended so far, back to the owner of the object under construction.
      */
      this.House.Refund_Money(this.Object.Class_Of().Cost_Of() - this.Balance)
      this.Balance = 0

      /*
      **	Delete the object under construction.
      */
      G.ScenarioInit++
      this.Object.Delete()
      this.Object = null
      G.ScenarioInit--

      if (this.SpecialItem) {
        // Never: special weapons are not produced
        this.SpecialItem = SPC_NONE
      }

      /*
      **	Set the factory back to the idle and empty state.
      */
      this.Stage.Set_Rate(0)
      this.Stage.Set_Stage(0)
      this.IsSuspended = true
      this.IsDifferent = true

      return true
    }
    return false
  }

  Completion(): number {
    return this.Stage.Fetch_Stage()
  }

  Has_Completed(): boolean {
    if (this.Object !== null && this.Stage.Fetch_Stage() === STEP_COUNT) {
      return true
    }
    // Never: special weapons are not produced
    if (this.SpecialItem && this.Stage.Fetch_Stage() === STEP_COUNT) {
      return true
    }
    return false
  }

  Is_Building(): boolean {
    return this.Stage.Fetch_Rate() !== 0
  }

  Get_Object(): TechnoClass | null {
    return this.Object
  }

  // Never: special weapons are not produced
  Get_Special_Item(): number {
    return this.SpecialItem
  }

  Get_House(): HouseClass | null {
    return this.House
  }

  /** What each step costs from here on. */
  Cost_Per_Tick(): number {
    if (this.Object !== null) {
      const steps = STEP_COUNT - this.Stage.Fetch_Stage()
      if (steps) {
        return (this.Balance / steps) | 0
      }
      return this.Balance
    }
    return 0
  }

  /** Lets go of what is finished. Whoever calls this has put the object on the map. */
  Completed(): boolean {
    if (this.Object !== null && this.Stage.Fetch_Stage() === STEP_COUNT) {
      this.Object = null
      this.IsSuspended = true
      this.IsDifferent = true
      this.Stage.Set_Stage(0)
      this.Stage.Set_Rate(0)
      return true
    }

    // Never: special weapons are not produced
    if (this.SpecialItem && this.Stage.Fetch_Stage() === STEP_COUNT) {
      this.SpecialItem = SPC_NONE
      this.IsSuspended = true
      this.IsDifferent = true
      this.Stage.Set_Stage(0)
      this.Stage.Set_Rate(0)
      return true
    }
    return false
  }
}

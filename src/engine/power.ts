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

// Translated to TypeScript and changed: POWER.CPP and its header.
// Draw_It only clears the flags that ask for drawing. src/browser/draw/power.ts draws the bar.

import {
  CC_GREEN, G, GadgetClass, GadgetClass_LEFTHELD, GadgetClass_LEFTPRESS, GadgetClass_LEFTRELEASE, GadgetClass_LEFTUP, GadgetClass_RIGHTPRESS, Bound, Get_Resolution_Factor, Hires_Retrieve,
  MOUSE_NORMAL, Map, PowerClass_POWER_STEP_FACTOR, PowerClass_POWER_STEP_LEVEL, REFRESH_SIDEBAR, RadarClass, Retrieve, TXT_POWER_OUTPUT, TXT_POWER_OUTPUT_LOW, type Ref,
} from './all.ts'

/** PowerClass::PowerButtonClass: shows a help text while the mouse is over the power bar. */
export class PowerButtonClass extends GadgetClass {
  constructor() {
    super(0, 0, 0, 0, GadgetClass_LEFTPRESS | GadgetClass_LEFTRELEASE | GadgetClass_LEFTHELD | GadgetClass_LEFTUP | GadgetClass_RIGHTPRESS, true)
  }

  override Action(flags: number, key: Ref<number>): number {
    if (!Map.IsSidebarActive) {
      return 0
    }

    /*
    **	Force any help label to disappear when the mouse is held over the
    **	radar map.
    */
    Map.Override_Mouse_Shape(MOUSE_NORMAL)
    if (G.PlayerPtr!.Power_Fraction() < 0x0100 && G.PlayerPtr!.Power > 0) {
      Map.Help_Text(TXT_POWER_OUTPUT_LOW, -1, -1, CC_GREEN)
    } else {
      Map.Help_Text(TXT_POWER_OUTPUT, -1, -1, CC_GREEN)
    }
    super.Action(flags, key)
    return 1
  }
}

export class PowerClass extends RadarClass {
  PowX: number = 0
  PowY: number = 0
  PowWidth: number = 0
  PowHeight: number = 0
  PowLineSpace: number = 0
  PowLineWidth: number = 0
  IsToRedraw_Power: boolean = false
  static PowerButton = new PowerButtonClass()
  /** Nothing uses this one. */
  IsActive: boolean = false
  RecordedDrain: number = 0
  RecordedPower: number = 0
  DesiredDrainHeight: number = 0
  DesiredPowerHeight: number = 0
  DrainHeight: number = 0
  PowerHeight: number = 0
  DrainBounce: number = 0
  PowerBounce: number = 0
  PowerDir: number = 0 // 16 bits, with a sign
  DrainDir: number = 0 // 16 bits, with a sign
  /** The shape of the mark for the power that is needed, and those of the bar. */
  static PowerShape: Uint8Array | null = null
  static PowerBarShape: Uint8Array | null = null

  Construct_Power(): void {
    this.Construct_Radar()
    this.IsToRedraw_Power = false
    this.RecordedDrain = -1
    this.RecordedPower = -1
    this.DesiredDrainHeight = 0
    this.DesiredPowerHeight = 0
    this.DrainHeight = 0
    this.PowerHeight = 0
    this.PowerBounce = 0
    this.DrainBounce = 0
    this.DrainDir = 0
    this.PowerDir = 0
  }

  /** Lets the bar start from nothing. It rises to the actual power and drain as soon as the scenario starts. */
  override Init_Clear(): void {
    super.Init_Clear()
    this.RecordedDrain = -1
    this.RecordedPower = -1
    this.DesiredDrainHeight = 0
    this.DesiredPowerHeight = 0
    this.DrainHeight = 0
    this.PowerHeight = 0
    this.PowerBounce = 0
    this.DrainBounce = 0
    this.DrainDir = 0
    this.PowerDir = 0
  }

  override One_Time(): void {
    super.One_Time()

    const factor = Get_Resolution_Factor()
    this.PowX = G.ScreenWidth - Map.RadWidth
    this.PowY = Map.RadY + Map.RadHeight + (13 << factor)
    this.PowWidth = 8 << factor
    this.PowHeight = G.ScreenHeight - this.PowY
    this.PowLineSpace = 5 << factor
    this.PowLineWidth = this.PowWidth - 4

    const { PowerButton } = PowerClass
    PowerButton.X = this.PowX
    PowerButton.Y = this.PowY
    PowerButton.Width = this.PowWidth - 1
    PowerButton.Height = this.PowHeight

    PowerClass.PowerShape = Retrieve(factor ? 'HPOWER.SHP' : 'POWER.SHP') // Never: the screen has 640 pixels
    PowerClass.PowerBarShape = Hires_Retrieve('PWRBAR.SHP')
  }

  override Draw_It(complete: boolean = false): void {
    if (complete || this.IsToRedraw_Power) {
      if (Map.IsSidebarActive) {
        this.IsToRedraw_Power = false
      }
    }
    super.Draw_It(complete)
  }

  /** Moves the bar and its mark one step towards where they belong, and lets them bounce when they are there. */
  override AI(input: Ref<number>, x: number, y: number): void {
    if (Map.IsSidebarActive) {
      const player = G.PlayerPtr!
      const olddrain = this.DrainHeight
      const oldpower = this.PowerHeight

      /*
      ** If the recorded power value has changed we need to adjust for
      ** it.
      */
      if (player.Power !== this.RecordedPower) {
        this.DesiredPowerHeight = this.Power_Height(player.Power)
        this.RecordedPower = player.Power
        this.PowerBounce = 12
        if (this.PowerHeight > this.DesiredPowerHeight) {
          this.PowerDir = -1
        } else if (this.PowerHeight < this.DesiredPowerHeight) {
          this.PowerDir = 1
        } else {
          this.PowerBounce = 0
        }
      }

      /*
      ** If the recorded drain value has changed we need to adjust for
      ** it.
      */
      if (player.Drain !== this.RecordedDrain) {
        this.DesiredDrainHeight = this.Power_Height(player.Drain)
        this.RecordedDrain = player.Drain
        this.DrainBounce = 12
        if (this.DrainHeight > this.DesiredDrainHeight) {
          this.DrainDir = -1
        } else if (this.DrainHeight < this.DesiredDrainHeight) {
          this.DrainDir = 1
        } else {
          this.DrainBounce = 0
        }
      }

      if (this.DrainBounce && this.DrainHeight === this.DesiredDrainHeight) {
        this.IsToRedraw_Power = true
        this.Flag_To_Redraw(false)
        this.DrainBounce--
      } else {
        /*
        ** If we need to move the drain height then do so.
        */
        if (this.DrainHeight !== this.DesiredDrainHeight) {
          this.DrainHeight += this.DrainDir
        }
      }

      if (this.PowerBounce && this.PowerHeight === this.DesiredPowerHeight) {
        this.IsToRedraw_Power = true
        this.Flag_To_Redraw(false)
        this.PowerBounce--
      } else {
        /*
        ** If we need to move the power height then do so.
        */
        if (this.PowerHeight !== this.DesiredPowerHeight) {
          this.PowerHeight += this.PowerDir
        }
      }

      if (olddrain !== this.DrainHeight || oldpower !== this.PowerHeight) {
        this.IsToRedraw_Power = true
        this.Flag_To_Redraw(false)
      }
    }
    super.AI(input, x, y)
  }

  override Refresh_Cells(cell: number, list: readonly number[] | null): void {
    if (list![0] === REFRESH_SIDEBAR) {
      this.IsToRedraw_Power = true
      this.Flag_To_Redraw(false)
    }
    super.Refresh_Cells(cell, list)
  }

  /** The height that stands for an amount of power. Each further hundred adds a sixth of what is left of the bar. */
  Power_Height(value: number): number {
    const num = (value / PowerClass_POWER_STEP_LEVEL) | 0 // figure out the initial num of DRAIN_VALUE's
    let retval = 0 // currently there is no power

    /*
    ** Loop through the different hundreds figuring out the fractional piece
    ** of each.
    */
    for (let lp = 0; lp < num; lp++) {
      retval = retval + (((this.PowHeight - 2 - retval) / PowerClass_POWER_STEP_FACTOR) | 0)
      value -= PowerClass_POWER_STEP_LEVEL
    }

    /*
    ** Adjust the retval to factor in the remainder
    */
    if (value) {
      retval = retval + ((Math.imul(((this.PowHeight - 2 - retval) / PowerClass_POWER_STEP_FACTOR) | 0, value) / PowerClass_POWER_STEP_LEVEL) | 0)
    }

    retval = Bound(retval, 0, this.PowHeight - 2)
    return retval
  }
}

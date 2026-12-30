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

// Translated to TypeScript and changed: HELP.CPP and its header. The browser side, which alone knows the fonts, measures and draws the text.

import {
  CountDownTimerClass, Coord_Cell, Get_Mouse_X, Get_Mouse_Y, LTGREY, REFRESH_EOL, TIMER_SECOND, TXT_NONE, TabClass, type Ref,
} from './all.ts'

/** The delay before the text pops up, in sixtieths of a second. */
const HELP_DELAY = TIMER_SECOND * 1

export class HelpClass extends TabClass {
  /** Nothing ever sets it. */
  static HelpText: string | null = null
  HelpX: number = 0
  HelpY: number = 0
  HelpWidth: number = 0

  /** The text ends at X, as beside the pictures of the sidebar. */
  IsRight: boolean = false

  /** Shown in a second line if it is not 0. */
  Cost: number = 0

  /** Where the mouse was when the text was asked for. */
  X: number = 0
  Y: number = 0

  /** Where the text is drawn, and how wide it is. */
  DrawX: number = 0
  DrawY: number = 0
  Width: number = 0

  Text: number = 0
  Color: number = 0

  /** The text appears when this has run out. */
  static CountDownTimer = new CountDownTimerClass()

  /** The cells under the text, counted from the upper left cell of the view. */
  static OverlapList: number[] = [REFRESH_EOL]

  Construct_Help(): void {
    this.Construct_Tab()
    this.X = 0
    this.Y = 0
    this.Width = 0
    this.Text = TXT_NONE
    this.Color = LTGREY
    HelpClass.CountDownTimer.Set(0)
    this.IsRight = false
    this.Cost = 0
  }

  override Init_Clear(): void {
    super.Init_Clear()

    this.Set_Text(TXT_NONE)
  }

  Overlap_List(): readonly number[] {
    if (this.Text === TXT_NONE || HelpClass.CountDownTimer.Time()) {
      HelpClass.OverlapList[0] = REFRESH_EOL
    }
    return HelpClass.OverlapList
  }

  override AI(key: Ref<number>, x: number, y: number): void {
    if (!HelpClass.CountDownTimer.Time() && !this.IsRight && (x !== this.X || y !== this.Y)) {
      this.Help_Text(TXT_NONE)
    }

    /*
    **	Process the countdown timer only if it hasn't already expired and there is
    **	a real help text message to display.
    */
    if (HelpClass.CountDownTimer.Time() && !HelpClass.HelpText && this.Text !== TXT_NONE) {
      /*
      **	If the mouse has moved, then reset the timer since a moving mouse is not
      **	supposed to bring up the help text.
      */
      if (!this.IsRight && (this.X !== x || this.Y !== y)) {
        this.X = x
        this.Y = y
        HelpClass.CountDownTimer.Set(HELP_DELAY)
        this.Set_Text(TXT_NONE) // This changes nothing: the text stays, and only its time begins again.
      } else {
        /*
        **	If the delay has expired, then the text must be drawn. Build the help text
        **	overlay list at this time. Better to do it now, when we KNOW it is needed, then
        **	to do it earlier when it might not be needed.
        */
        this.Set_Text(this.Text)
      }
    }

    super.AI(key, x, y)
  }

  /** Announces a text. It appears when the mouse has rested for a second, or at once with `quick`. */
  override Help_Text(text: number, x: number = -1, y: number = -1, color: number = LTGREY, quick: boolean = false, cost: number = 0): void {
    if (text !== this.Text) {
      /*
      **	If there is an existing text message, then flag the map to redraw the underlying
      **	icons so that the text message is erased.
      */
      if (this.Text !== TXT_NONE) {
        this.Refresh_Cells(Coord_Cell(this.TacticalCoord), HelpClass.OverlapList)
      }

      /*
      **	Record the position of the mouse. This recorded position will be used to determine
      **	if the mouse has moved. A moving mouse prevents the help text from popping up.
      */
      this.X = x
      if (x === -1) this.X = Get_Mouse_X()
      this.Y = y
      if (y === -1) this.Y = Get_Mouse_Y()
      this.IsRight = y !== -1 || x !== -1

      if (quick) {
        HelpClass.CountDownTimer.Set(1)
      } else {
        HelpClass.CountDownTimer.Set(HELP_DELAY)
      }

      this.Color = color
      this.Text = text
      this.Cost = cost
    }
  }

  /** The browser side draws the text here. */
  override Draw_It(forced: boolean = false): void {
    super.Draw_It(forced)
  }

  /** The browser side also measures the text here and finds its place on the screen: Width, DrawX, DrawY and OverlapList. */
  Set_Text(text: number): void {
    if (text !== TXT_NONE) {
      this.Text = text
    }
  }

  override Scroll_Map(facing: number, distance: Ref<number>, really: boolean): boolean {
    if (really) {
      this.Help_Text(TXT_NONE)
    }
    return super.Scroll_Map(facing, distance, really)
  }

  Set_Cost(cost: number): void {
    this.Cost = cost
  }

  override Set_Tactical_Position(coord: number): void {
    if (this.TacticalCoord !== coord) {
      this.Help_Text(TXT_NONE)
    }
    super.Set_Tactical_Position(coord)
  }
}

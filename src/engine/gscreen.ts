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

// Translated to TypeScript and changed: GSCREEN.CPP and its header.
// Left out: the pages in memory (HidPage, ShadowPage and which of them is the logic page). They belong to the drawing.

import {
  Keyboard, THEATER_NONE, Untranslated, type GadgetClass, type Ref,
} from './all.ts'

export class GScreenClass {
  /** The buttons that take part in the input. All of the derived classes attach theirs to this list. */
  static Buttons: GadgetClass | null = null

  /** The whole screen has been damaged, or was never drawn: all of it is drawn again. */
  IsToRedraw: boolean = false

  /** Only some part has to be drawn again. Draw_It is called for that too, and each class finds out what of its own has changed. */
  IsToUpdate: boolean = false

  Construct_GScreen(): void {
    this.IsToUpdate = true
    this.IsToRedraw = true
  }

  One_Time(): void {
    GScreenClass.Buttons = null
  }

  Init(theater: number = THEATER_NONE): void {
    this.Init_Clear()
    this.Init_IO()
    this.Init_Theater(theater)
  }

  Init_Clear(): void {
    this.IsToRedraw = true
  }

  Init_Theater(_theater: number): void {}

  Init_IO(): void {
    /*
    ** Reset the button list.  This means that any other elements of the map that need
    ** buttons must attach them after this routine is called!
    */
    GScreenClass.Buttons = null
  }

  /** Flags that something has changed, or with `complete` that the whole screen has to be drawn again. Render does it. */
  Flag_To_Redraw(complete: boolean = false): void {
    this.IsToUpdate = true
    if (complete) {
      this.IsToRedraw = true
    }
  }

  /** The player's keys and clicks go through here, once in every tick. */
  Input(key: Ref<number>, x: Ref<number>, y: Ref<number>): void {
    key.Value = Keyboard.Check()

    x.Value = Keyboard.Mouse_X()
    y.Value = Keyboard.Mouse_Y()

    if (GScreenClass.Buttons !== null) {
      /*
      ** If any buttons need redrawing, they will do so in the Input routine, and
      ** they should draw themselves to the HidPage.  So, flag ourselves for a Blit
      ** to show the newly drawn buttons.
      */
      if (GScreenClass.Buttons.Is_List_To_Redraw()) {
        this.Flag_To_Redraw(false)
      }

      key.Value = GScreenClass.Buttons.Input()
    } else {
      if (key.Value !== 0) {
        key.Value = Keyboard.Get()
      }
    }
    this.AI(key, x.Value, y.Value)
  }

  AI(_key: Ref<number>, _x: number, _y: number): void {}

  Add_A_Button(gadget: GadgetClass): void {
    /*
    **	If this gadget is already in the list, remove it before adding it in:
    **	- If 1st gadget in list, use Remove_A_Button to remove it, to reset the
    **	  value of 'Buttons' appropriately
    **	- Otherwise, just call the Remove function for that gadget to remove it
    **	  from any list it may be in
    */
    if (GScreenClass.Buttons === gadget) {
      this.Remove_A_Button(gadget)
    } else {
      gadget.Remove()
    }

    /*
    **	Now add the gadget to our list:
    **	- If there are not buttons, start the list with this one
    **	- Otherwise, add it to the tail of the existing list
    */
    if (GScreenClass.Buttons !== null) {
      gadget.Add_Tail(GScreenClass.Buttons)
    } else {
      GScreenClass.Buttons = gadget
    }
  }

  /** The gadget must be in the list, or the new list is wrong. */
  Remove_A_Button(gadget: GadgetClass): void {
    GScreenClass.Buttons = gadget.Remove()
  }

  /**
   * What drawing changes in the game, and no picture: Draw_It of the classes of the map clears what it has drawn, and the view moves to where it was sent.
   * src/browser/draw/gscreen.ts puts the whole function in its place, with the messages between Draw_All and Blit_Display.
   */
  Render(): void {
    if (this.IsToUpdate || this.IsToRedraw) {
      this.Draw_It(this.IsToRedraw)

      if (GScreenClass.Buttons !== null) GScreenClass.Buttons.Draw_All(false)

      this.IsToUpdate = false
      this.IsToRedraw = false
    }
  }

  Draw_It(_complete: boolean = false): void {}

  static Blit_Display(): void {
    throw new Untranslated('GScreenClass::Blit_Display') // drawing
  }

  // These four have no body in the C++ either. MouseClass has them.
  Set_Default_Mouse(_mouse: number, _wwsmall: boolean): void {
    throw new Error('GScreenClass::Set_Default_Mouse is pure virtual')
  }

  Override_Mouse_Shape(_mouse: number, _wwsmall: boolean): boolean {
    throw new Error('GScreenClass::Override_Mouse_Shape is pure virtual')
  }

  Revert_Mouse_Shape(): void {
    throw new Error('GScreenClass::Revert_Mouse_Shape is pure virtual')
  }

  Mouse_Small(_wwsmall: boolean): void {
    throw new Error('GScreenClass::Mouse_Small is pure virtual')
  }
}

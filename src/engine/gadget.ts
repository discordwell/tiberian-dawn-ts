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

// Translated to TypeScript and changed: LINK.CPP, GADGET.CPP, CONTROL.CPP, TOGGLE.CPP, SHAPEBTN.CPP and TEXTBTN.CPP with their headers.
// Draw_Me only clears the flag that asks for drawing. src/browser/draw/gadget.ts puts the picture of a button behind it.

import {
  GadgetClass_KEYBOARD, GadgetClass_LEFTHELD, GadgetClass_LEFTPRESS, GadgetClass_LEFTRELEASE, GadgetClass_LEFTUP, GadgetClass_RIGHTHELD, GadgetClass_RIGHTPRESS,
  GadgetClass_RIGHTRELEASE, GadgetClass_RIGHTUP, Get_Mouse_X, Get_Mouse_Y, KN_BUTTON, KN_LMOUSE, KN_NONE, KN_RLSE_BIT, KN_RMOUSE, Keyboard, TXT_NONE, Text_String, Untranslated,
  type Ref,
} from './all.ts'
import { Get_Build_Frame_Height, Get_Build_Frame_Width } from '../formats/keyframe.ts'

/** A list in which each entry knows its neighbours. */
export class LinkClass {
  Next: LinkClass | null = null
  Prev: LinkClass | null = null

  /** Forgets the neighbours without telling them. */
  Zap(): void {
    this.Next = null
    this.Prev = null
  }

  Get_Next(): LinkClass | null {
    return this.Next
  }

  Get_Prev(): LinkClass | null {
    return this.Prev
  }

  Head_Of_List(): LinkClass {
    let link: LinkClass = this
    while (link.Prev) {
      link = link.Prev
      if (link === this) break // Safety check
    }
    return link
  }

  Tail_Of_List(): LinkClass {
    let link: LinkClass = this
    while (link.Next) {
      link = link.Next
      if (link === this) break // Safety check
    }
    return link
  }

  /** Puts this one behind `list`, and returns the head. */
  // Page: test/browser/page.test.ts
  Add(list: LinkClass): LinkClass {
    /*
    **	Save ptr to next gadget.
    */
    const ptr = list.Next

    /*
    **	Link myself in after 'list'.
    */
    list.Next = this
    this.Prev = list

    /*
    **	Link myself to next gadget, if there is one.
    */
    this.Next = ptr
    if (ptr) {
      ptr.Prev = this
    }

    return this.Head_Of_List()
  }

  Add_Head(list: LinkClass): LinkClass {
    const ptr = list.Head_Of_List()

    ptr.Prev = this
    this.Next = ptr
    this.Prev = null

    return this
  }

  Add_Tail(list: LinkClass): LinkClass {
    const ptr = list.Tail_Of_List()

    ptr.Next = this
    this.Prev = ptr
    this.Next = null

    return this.Head_Of_List()
  }

  /** Returns the head of the list that is left, or null when this was the only entry. */
  Remove(): LinkClass | null {
    const head = this.Head_Of_List()
    const tail = this.Tail_Of_List()

    if (this.Prev) {
      this.Prev.Next = this.Next
    }
    if (this.Next) {
      this.Next.Prev = this.Prev
    }
    this.Prev = null
    this.Next = null

    if (head === this) {
      if (tail === this) {
        return null
      }
      return tail.Head_Of_List()
    }
    return head
  }

  /** The destructor. In a C++ destructor the functions of heirs are gone already. */
  // Never: nobody deletes a button
  Delete(): void {
    LinkClass.prototype.Remove.call(this)
  }
}

/** A region of the screen that the mouse can act on. */
export class GadgetClass extends LinkClass {
  /** The button that has the mouse to itself, from the press until the release. */
  static StuckOn: GadgetClass | null = null

  /** The list that Input went through last. */
  static LastList: GadgetClass | null = null

  /** The one that gets all keys. */
  static Focused: GadgetClass | null = null

  X: number
  Y: number
  Width: number
  Height: number
  IsToRepaint: boolean = false
  IsSticky: boolean
  IsDisabled: boolean = false

  /** The events that Action wants to hear of. */
  Flags: number

  constructor(x = 0, y = 0, w = 0, h = 0, flags = 0, sticky = false) {
    super()
    this.X = x
    this.Y = y
    this.Width = w
    this.Height = h
    this.IsSticky = sticky
    this.Flags = flags
    if (this.IsSticky) {
      this.Flags |= GadgetClass_LEFTPRESS | GadgetClass_LEFTRELEASE
    }
  }

  // Never: nobody deletes a button
  override Delete(): void {
    if (this.Has_Focus()) {
      this.Clear_Focus()
    }
    super.Delete()
  }

  /** Calls Action if the event is one of Flags and the mouse is over this region. Returns whether the others are to be left out. */
  Clicked_On(key: Ref<number>, flags: number, mousex: number, mousey: number): number {
    /*
    **	Set flags to match only those events that occur AND are being looked for. If
    **	the result is NULL, then we know that this button should be ignored.
    */
    flags &= this.Flags

    /*
    **	If keyboard input should be processed by this "gadget" and keyboard input is
    **	detected, then always call the action function. It is up to the action function
    **	in this case to either ignore the keyboard input or not.
    **
    **	For mouse actions, check to see if the mouse is in the region of the button
    **	before calling the associated action function. This is the typical action for
    **	buttons.
    */
    if (this === GadgetClass.StuckOn ||
      flags & GadgetClass_KEYBOARD ||
      (flags && (mousex - this.X) >>> 0 < this.Width >>> 0 && (mousey - this.Y) >>> 0 < this.Height >>> 0)) {
      return this.Action(flags, key)
    }
    return 0
  }

  Enable(): void {
    this.IsDisabled = false
    this.IsToRepaint = true
    this.Clear_Focus()
  }

  Disable(): void {
    this.IsDisabled = true
    this.IsToRepaint = true
    this.Clear_Focus()
  }

  Get_ID(): number {
    return 0
  }

  Flag_List_To_Redraw(): void {
    GadgetClass.LastList = null
  }

  // Page: test/browser/page.test.ts
  Peer_To_Peer(_flags: number, _key: Ref<number>, _whom: ControlClass): void {}

  override Remove(): GadgetClass | null {
    this.Clear_Focus()
    return super.Remove() as GadgetClass | null
  }

  override Get_Next(): GadgetClass | null {
    return super.Get_Next() as GadgetClass | null
  }

  override Get_Prev(): GadgetClass | null {
    return super.Get_Prev() as GadgetClass | null
  }

  Delete_List(): void {
    let g: GadgetClass | null = this

    /*
    **	Move to head of the list.
    */
    while (g.Get_Prev()) {
      g = g.Get_Prev()!
    }

    while (g) {
      g.Clear_Focus()

      const temp: GadgetClass = g
      g = g.Get_Next()
      temp.Delete()
    }
  }

  /** Returns whether the heir has to draw. */
  Draw_Me(forced = false): boolean {
    if (forced || this.IsToRepaint) {
      this.IsToRepaint = false
      return true
    }
    return false
  }

  Draw_All(forced = true): void {
    let gadget: GadgetClass | null = this

    while (gadget !== null) {
      gadget.Draw_Me(forced)
      gadget = gadget.Get_Next()
    }
  }

  Action(flags: number, _key: Ref<number>): number {
    /*
    **	If any of the event flags are active, then this indicates that something probably
    **	has changed the gadget. Flag the gadget to be redrawn. Also, make sure that
    **	any sticky flags are cleared up.
    */
    if (flags) {
      this.IsToRepaint = true
      this.Sticky_Process(flags)
      return 1
    }
    return 0
  }

  /**
   * Takes the next key or click, and calls the button that it is for. Returns the key, or the number of the button with KN_BUTTON.
   *
   * With no key there is still the mouse: the button under it learns that it is up or held.
   */
  Input(): number {
    /*
    **	Record this list so that a forced redraw only occurs the FIRST time the
    **	gadget list is passed to this routine.
    */
    let forced = false
    if (GadgetClass.LastList !== this) {
      GadgetClass.LastList = this
      forced = true
      GadgetClass.StuckOn = null
      GadgetClass.Focused = null
    }

    /*
    **	Fetch any pending keyboard input.
    */
    const key: Ref<number> = { Value: Keyboard.Check() }
    if (key.Value !== 0) {
      key.Value = Keyboard.Get()
    }

    /*
    **	For mouse button clicks, the mouse position is actually held in the MouseQ...
    **	globals rather than their normal Mouse... globals. This is because we need to
    **	know the position of the mouse at the exact instant when the click occurred
    **	rather the the mouse position at the time we get around to this function.
    */
    let mousex: number
    let mousey: number
    if ((key.Value & 0x10FF) === KN_LMOUSE || (key.Value & 0x10FF) === KN_RMOUSE) {
      mousex = Keyboard.MouseQX
      mousey = Keyboard.MouseQY
    } else {
      mousex = Get_Mouse_X()
      mousey = Get_Mouse_Y()
    }

    /*
    **	Set the mouse button state flags. These will be passed to the individual
    **	buttons so that they can determine what action to perform (if any).
    */
    let flags = 0
    if (key.Value) {
      if (key.Value === KN_LMOUSE) {
        flags |= GadgetClass_LEFTPRESS
      }
      if (key.Value === KN_RMOUSE) {
        flags |= GadgetClass_RIGHTPRESS
      }
      if (key.Value === (KN_LMOUSE | KN_RLSE_BIT)) {
        flags |= GadgetClass_LEFTRELEASE
      }
      if (key.Value === (KN_RMOUSE | KN_RLSE_BIT)) {
        flags |= GadgetClass_RIGHTRELEASE
      }
    }

    /*
    **	If the mouse wasn't responsible for this key code, then it must be from
    **	the keyboard. Flag this fact.
    */
    if (key.Value && !flags) {
      flags |= GadgetClass_KEYBOARD
    }

    /*
    **	Mouse button up or down action is ignored if there is a keyboard event. This
    **	allows keyboard events to fall through normally even if the mouse is over a
    **	gadget that is flagged for LEFTUP or RIGHTUP.
    */
    if (!key.Value) {
      /*
      **	Check for the mouse being held down. We can't use the normal input system
      **	for this, so we must examine the actual current state of the mouse
      **	buttons. As a side note, if we determine that the mouse button isn't being
      **	held down, then we automatically know that it must be up -- set the flag
      **	accordingly.
      */
      if (Keyboard.Down(KN_LMOUSE)) {
        flags |= GadgetClass_LEFTHELD
      } else {
        flags |= GadgetClass_LEFTUP
      }
      if (Keyboard.Down(KN_RMOUSE)) {
        flags |= GadgetClass_RIGHTHELD
      } else {
        flags |= GadgetClass_RIGHTUP
      }
    }

    /*
    **	If "sticky" processing is active, then only process the stuck gadget.
    */
    if (GadgetClass.StuckOn) {
      GadgetClass.StuckOn.Draw_Me(false)
      GadgetClass.StuckOn.Clicked_On(key, flags, mousex, mousey)
      GadgetClass.StuckOn?.Draw_Me(false)
    } else {
      /*
      **	If there is a gadget that has the keyboard focus, then route all keyboard
      **	events to it.
      */
      if (GadgetClass.Focused && flags & GadgetClass_KEYBOARD) {
        GadgetClass.Focused.Draw_Me(false)
        GadgetClass.Focused.Clicked_On(key, flags, mousex, mousey)
        GadgetClass.Focused?.Draw_Me(false)
      } else {
        /*
        **	Sweep through all the buttons in the chain and pass the current button state
        **	and keyboard input data to them. These routines will detect whether they should
        **	perform some action and return a flag to this effect. They also have the option
        **	of changing the key value so that an appropriate return value is use for this
        **	processing routine.
        */
        let next_button: GadgetClass | null = this
        while (next_button !== null) {
          /*
          **	Maybe redraw the button if it needs to or is being forced to redraw.
          */
          next_button.Draw_Me(forced)

          if (!next_button.IsDisabled) {
            /*
            **	Process this button. If the button was recognized and action was
            **	performed, then bail from further processing (speed reasons?).
            */
            if (next_button.Clicked_On(key, flags, mousex, mousey)) {
              /*
              **	Some buttons will require repainting when they perform some action.
              **	Do so at this time.
              */
              next_button.Draw_Me(false)
              break
            }
          }

          next_button = next_button.Get_Next()
        }
      }
    }
    return key.Value
  }

  Extract_Gadget(id: number): ControlClass | null {
    let g: GadgetClass | null = this

    if (id !== 0) {
      while (g !== null) {
        if (g.Get_ID() === id) {
          return g as ControlClass
        }
        g = g.Get_Next()
      }
    }
    return null
  }

  Flag_To_Redraw(): void {
    this.IsToRepaint = true
  }

  /** A sticky button keeps the mouse to itself from the press until the release. */
  Sticky_Process(flags: number): void {
    if (this.IsSticky && flags & GadgetClass_LEFTPRESS) {
      GadgetClass.StuckOn = this
    }
    if (GadgetClass.StuckOn === this && flags & GadgetClass_LEFTRELEASE) {
      GadgetClass.StuckOn = null
    }
  }

  Set_Focus(): void {
    if (GadgetClass.Focused) {
      GadgetClass.Focused.Flag_To_Redraw()
      GadgetClass.Focused.Clear_Focus()
    }
    this.Flags |= GadgetClass_KEYBOARD
    GadgetClass.Focused = this
  }

  Clear_Focus(): void {
    if (GadgetClass.Focused === this) {
      this.Flags &= ~GadgetClass_KEYBOARD
      GadgetClass.Focused = null
    }
  }

  // Page: test/browser/page.test.ts
  Has_Focus(): boolean {
    return this === GadgetClass.Focused
  }

  Is_List_To_Redraw(): boolean {
    let gadget: GadgetClass | null = this

    while (gadget !== null) {
      if (gadget.IsToRepaint) {
        return true
      }
      gadget = gadget.Get_Next()
    }
    return false
  }
}

/** A gadget with a number, which Input returns when something happens to it. */
export class ControlClass extends GadgetClass {
  ID: number

  /** Another gadget that hears of every Action of this one. */
  Peer: GadgetClass | null = null

  constructor(id: number, x: number, y: number, w: number, h: number, flags = GadgetClass_LEFTPRESS | GadgetClass_RIGHTPRESS, sticky = false) {
    super(x, y, w, h, flags, sticky)
    this.ID = id
  }

  override Action(flags: number, key: Ref<number>): number {
    /*
    **	If there is a peer link established, inform that gadget of this
    **	action call.
    */
    if (this.Peer) {
      this.Peer.Peer_To_Peer(flags, key, this)
    }

    /*
    **	Only if the flags indicate that a recognized action has occurred, do the
    **	normal processing of this gadget and set return value to the gadget ID.
    */
    if (flags) {
      if (this.ID) {
        key.Value = this.ID | KN_BUTTON
      } else {
        key.Value = KN_NONE
      }
    }

    return super.Action(flags, key)
  }

  override Draw_Me(forced = false): boolean {
    if (this.Peer) {
      this.Peer.Draw_Me()
    }
    return super.Draw_Me(forced)
  }

  Make_Peer(gadget: GadgetClass): void {
    this.Peer = gadget
  }

  override Get_ID(): number {
    return this.ID
  }
}

/** A button that counts when the mouse is let go over it. */
export class ToggleClass extends ControlClass {
  /** Whether the mouse holds it down. */
  IsPressed: boolean = false
  IsOn: boolean = false

  /** Whether a click changes IsOn. */
  IsToggleType: boolean = false

  constructor(id: number, x: number, y: number, w: number, h: number) {
    super(id, x, y, w, h, GadgetClass_LEFTPRESS | GadgetClass_LEFTRELEASE, true)
  }

  Turn_On(): void {
    this.IsOn = true
    this.Flag_To_Redraw()
  }

  Turn_Off(): void {
    this.IsOn = false
    this.Flag_To_Redraw()
  }

  override Action(flags: number, key: Ref<number>): number {
    /*
    **	If there are no action flag bits set, then this must be a forced call. A forced call
    **	must never actually function like a real call, but rather only performs any necessary
    **	graphic updating.
    */
    if (!flags) {
      if ((Get_Mouse_X() - this.X) >>> 0 < this.Width >>> 0 && (Get_Mouse_Y() - this.Y) >>> 0 < this.Height >>> 0) {
        if (!this.IsPressed) {
          this.IsPressed = true
          this.Flag_To_Redraw()
        }
      } else {
        if (this.IsPressed) {
          this.IsPressed = false
          this.Flag_To_Redraw()
        }
      }
    }

    /*
    **	Handle the sticky state for this gadget. It must be processed here
    **	because the event flags might be cleared before the action function
    **	is called.
    */
    this.Sticky_Process(flags)

    /*
    **	Flag the button to show the pressed down imagery if this mouse button
    **	was pressed over this gadget.
    */
    if (flags & GadgetClass_LEFTPRESS) {
      this.IsPressed = true
      this.Flag_To_Redraw()
      flags &= ~GadgetClass_LEFTPRESS
      super.Action(flags, key)
      key.Value = KN_NONE // erase the event
      return 1 // stop processing other buttons now
    }

    if (flags & GadgetClass_LEFTRELEASE) {
      if (this.IsPressed) {
        if (this.IsToggleType) {
          this.IsOn = !this.IsOn
        }
        this.IsPressed = false
      } else {
        flags &= ~GadgetClass_LEFTRELEASE
      }
    }

    /*
    **	Do normal button processing. This ends up causing the button's ID number to
    **	be returned from the controlling Input() function.
    */
    return super.Action(flags, key)
  }
}

/** A button with a picture. The picture gives it its size. */
export class ShapeButtonClass extends ToggleClass {
  /** Whether the picture shows IsOn and not IsPressed. */
  ReflectButtonState: boolean = false
  ShapeData: Uint8Array | null = null

  constructor(id = 0, shape: Uint8Array | null = null, x = 0, y = 0) {
    super(id, x, y, 0, 0)
    this.Set_Shape(shape)
  }

  Set_Shape(data: Uint8Array | null): void {
    this.ShapeData = data
    if (this.ShapeData) {
      this.Width = Get_Build_Frame_Width(this.ShapeData)
      this.Height = Get_Build_Frame_Height(this.ShapeData)
    }
  }
}

/**
 * A button with a text. The browser side knows the fonts: it measures the text and draws the button. Draw_Me of the original calls Draw_Background and then
 * Draw_Text with the text of the button.
 */
export class TextButtonClass extends ToggleClass {
  IsBlackBorder: boolean
  String: string | null = null

  /** How the text is printed: TextPrintType. */
  PrintFlags: number

  /** A number as the text is one of the game's texts. A width or height of -1 is taken from the text. */
  // Page: test/browser/page.test.ts
  constructor(id: number, text: string | number | null, style: number, x: number, y: number, w = -1, h = -1, blackborder = false) {
    super(id, x, y, w, h)
    this.PrintFlags = style
    this.IsBlackBorder = blackborder
    if (typeof text === 'number') {
      this.Set_Text_Int(text)
    } else {
      this.String = text
    }

    if (w === -1 || h === -1) {
      this.Fit_Text(w === -1, h === -1)
    }
  }

  // Page: test/browser/page.test.ts
  Set_Text_Char(text: string | null, resize = false): void {
    this.String = text
    this.Flag_To_Redraw()
    if (resize && this.String !== null) {
      this.Fit_Text(true, true)
    }
  }

  // Page: test/browser/page.test.ts
  Set_Text_Int(text: number, resize = false): void {
    if (text !== TXT_NONE) {
      this.Set_Text_Char(Text_String(text), resize)
    }
  }

  Set_Style(style: number): void {
    this.PrintFlags = style
  }

  /**
   * Sets the font of PrintFlags with an empty Fancy_Text_Print. Then Width is String_Pixel_Width(String) + 8, and Height is FontHeight + FontYSpacing + 2. The original
   * has these lines three times.
   */
  Fit_Text(_width: boolean, _height: boolean): void {
    throw new Untranslated('TextButtonClass::TextButtonClass') // drawing
  }

  Draw_Background(): void {
    throw new Untranslated('TextButtonClass::Draw_Background') // drawing
  }

  Draw_Text(_text: string | null): void {
    throw new Untranslated('TextButtonClass::Draw_Text') // drawing
  }
}

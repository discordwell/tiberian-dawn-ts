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

// Translated to TypeScript and changed: the controls that only the dialogs of the game have, from GAUGE.CPP, SLIDER.CPP, LIST.CPP, EDIT.CPP and CHECKBOX.CPP, and
// the heading of a dialog, from GOPTIONS.CPP. Nothing in the engine uses them, so they stand here whole: what they do and how they look. Boxes and texts, from
// DIALOG.CPP, are in shared.ts, and the buttons with a text in gadget.ts.
//
// The original waits inside of its dialogs. Here each dialog is a generator, as the screens in score.ts are: it yields where the original calls Call_Back, once in
// each sixtieth of a second, and is over when the dialog is closed.

import {
  BLACK, BLUE, BOXSTYLE_GREEN_BOX, BOXSTYLE_GREEN_DOWN, BOXSTYLE_GREEN_RAISED, Bound, CC_GREEN, CC_GREEN_SHADOW, Cardinal_To_Fixed, ControlClass, DKGREY, Fixed_To_Cardinal, GadgetClass,
  GadgetClass_KEYBOARD, GadgetClass_LEFTHELD, GadgetClass_LEFTPRESS, GadgetClass_LEFTRELEASE, Get_Mouse_X, Get_Mouse_Y, KA_BACKSPACE, KA_RETURN, KN_BACKSPACE, KN_DOWN, KN_ESC,
  KN_NONE, KN_RETURN, KN_UP, Keyboard, OPTION_CONTROLS, OPTION_DELETE, OPTION_DIALOG, OPTION_SOUND, OPTION_VISUAL, ShapeButtonClass, TBLACK, TPF_6PT_GRAD, TPF_BRIGHT_COLOR,
  TPF_CENTER, TPF_MEDIUM_COLOR, TPF_NOSHADOW, TPF_USE_GRAD_PAL, TXT_DELETE_MISSION, TXT_GAME_CONTROLS, TXT_LOAD_MISSION, TXT_NONE, TXT_OPTIONS, TXT_SAVE_MISSION,
  TXT_SOUND_CONTROLS, TXT_VISUAL_CONTROLS, Text_String, ToggleClass, WHITE, WINDOW_MAIN, type LinkClass, type Ref, type TextButtonClass,
} from '../../engine/all.ts'
import {
  CC_Draw_Shape, Char_Pixel_Width, Conquer_Clip_Text_Print, Draw, Draw_Box, Fancy_Text_Print, Font, GradFont6Ptr, Hires_Retrieve, LogicPage, Retrieve, SHAPE_CENTER, String_Pixel_Width,
} from './shared.ts'

/** How the dialogs print their texts. */
export const PLAIN = TPF_6PT_GRAD | TPF_NOSHADOW
export const GRAD = PLAIN | TPF_USE_GRAD_PAL

const texts = new WeakMap<GadgetClass, string>()
/** Gives a control that shows no text of its own a name, for whoever does not see what stands beside it. */
export function Named<T extends GadgetClass>(gadget: T, text: number | string): T {
  texts.set(gadget, typeof text === 'number' ? Text_String(text) : text)
  return gadget
}
export const Name_Of = (gadget: GadgetClass): string => texts.get(gadget) ?? ''

/** What the dialog that is open says: its heading, and the text in it. */
export const Said = { Caption: '', Text: '' }

/** No dialog is open any more. */
export function Forget_Dialog(): void {
  GadgetClass.LastList = null
  Said.Caption = Said.Text = ''
}

/**
 * The buttons of a dialog through which the arrow keys go. The one that they have reached is bright, and the return key presses it. A place without a button is that
 * of a slider.
 */
export class ButtonsClass {
  readonly List: readonly (TextButtonClass | null)[]
  Current: number

  constructor(list: readonly (TextButtonClass | null)[], current: number) {
    this.List = list
    this.Current = current
    list[current]?.Turn_On()
  }

  Go_To(index: number): void {
    this.List[this.Current]?.Turn_Off()
    this.Current = index
    this.List[index]?.Turn_On()
  }

  /** One further, or one back. Behind the last one comes the first. */
  Step(by: 1 | -1): void {
    const { length } = this.List
    this.Go_To((this.Current + by + length) % length)
  }
}

/** A value that the mouse sets by the thumb. The original also has gauges without a thumb and with colors, for its editor of maps. */
export abstract class GaugeClass extends ControlClass {
  readonly IsHorizontal: boolean
  MaxValue = 255
  CurValue = 0

  /** From the edge of the thumb to where the mouse took it. */
  ClickDiff = 0

  constructor(id: number, x: number, y: number, w: number, h: number) {
    super(id, x, y, w, h, GadgetClass_LEFTHELD | GadgetClass_LEFTPRESS | GadgetClass_LEFTRELEASE, true)
    this.IsHorizontal = w > h
    this.Flag_To_Redraw()
  }

  abstract Draw_Thumb(): void

  abstract Thumb_Pixels(): number

  Set_Maximum(value: number): boolean {
    if (value !== this.MaxValue) {
      this.MaxValue = value
      this.Flag_To_Redraw()
      return true
    }
    return false
  }

  Set_Value(value: number): boolean {
    value = Bound(value, 0, this.MaxValue)
    if (value !== this.CurValue) {
      this.CurValue = value
      this.Flag_To_Redraw()
      return true
    }
    return false
  }

  Get_Value(): number {
    return this.CurValue
  }

  Pixel_To_Value(pixel: number): number {
    const maximum = (this.IsHorizontal ? this.Width : this.Height) - 2
    pixel = Bound(pixel - ((this.IsHorizontal ? this.X : this.Y) + 1), 0, maximum)
    return Fixed_To_Cardinal(this.MaxValue, Cardinal_To_Fixed(maximum, pixel))
  }

  Value_To_Pixel(value: number): number {
    const maximum = (this.IsHorizontal ? this.Width : this.Height) - 2
    return (this.IsHorizontal ? this.X : this.Y) + Fixed_To_Cardinal(maximum, Cardinal_To_Fixed(this.MaxValue, value))
  }

  override Draw_Me(forced = false): boolean {
    if (!super.Draw_Me(forced)) return false
    Draw_Box(this.X, this.Y, this.Width, this.Height, BOXSTYLE_GREEN_DOWN, true)
    this.Draw_Thumb()
    return true
  }

  override Action(flags: number, key: Ref<number>): number {
    /*
    **	We might end up clearing the event bits. Make sure that the sticky
    **	process is properly updated anyway.
    */
    this.Sticky_Process(flags)

    /*
    **	If the thumb is currently being "dragged around", then update the slider
    **	position according to the mouse position. In all other cases, ignore the
    **	button being held down.
    */
    if (flags & GadgetClass_LEFTPRESS || (flags & GadgetClass_LEFTHELD && GadgetClass.StuckOn === this)) {
      const clickpix = this.IsHorizontal ? Get_Mouse_X() : Get_Mouse_Y()

      /*
      ** Compute the difference between where we clicked, and the edge of
      ** the thumb (only if we clicked on the thumb.)
      */
      if (flags & GadgetClass_LEFTPRESS) {
        const curpix = this.Value_To_Pixel(this.CurValue)
        this.ClickDiff = clickpix > curpix && clickpix - curpix < this.Thumb_Pixels() ? clickpix - curpix : 0

        /*
        ** Correct for round-down errors in Pixel_To_Value() and
        ** Value_To_Pixel(); make ClickDiff exactly right so that
        ** at this point, Get_Mouse_n() - ClickDiff converts to
        ** CurValue.
        */
        while (this.Pixel_To_Value(clickpix - this.ClickDiff) < this.CurValue && this.ClickDiff > 0) {
          this.ClickDiff--
        }
      }

      /*
      **	If no change occurred in the gauge, just call Control's Action routine,
      ** but turn off the flags so it won't fill in 'key' with the button ID.
      ** Thus, no button ID will be returned by Input.
      */
      if (!this.Set_Value(this.Pixel_To_Value(clickpix - this.ClickDiff))) {
        super.Action(0, key)
        key.Value = KN_NONE
        return 1
      }
    } else {
      /*
      **	Ignore the left mouse button being held down if this gauge is not
      **	currently in "sticky" mode. This allows processing of the LEFTPRESS
      **	by any derived classes such that this gauge can be more closely
      **	controlled.
      */
      flags &= ~GadgetClass_LEFTHELD
    }
    return super.Action(flags, key)
  }
}

/**
 * A bar with a thumb whose size says how much of the whole is seen. The original puts a button for plus and one for minus beside those that belong to no list. But
 * the game has no pictures for them, BTN-PLUS.SHP and BTN-MINS.SHP, and Add_Tail loses them at once.
 */
export class SliderClass extends GaugeClass {
  /** How much one Bump moves. */
  Thumb = 1

  /** Pixels, the start from the beginning of the bar. */
  ThumbSize = 0
  ThumbStart = 0

  constructor(id: number, x: number, y: number, w: number, h: number) {
    super(id, x, y, w, h)
    this.Recalc_Thumb()
  }

  override Set_Maximum(value: number): boolean {
    if (super.Set_Maximum(value)) {
      this.Recalc_Thumb()
      return true
    }
    return false
  }

  Set_Thumb_Size(value: number): void {
    this.Thumb = Math.max(Math.min(value, this.MaxValue), 1)
    this.Flag_To_Redraw()
    this.Recalc_Thumb()
  }

  override Set_Value(value: number): boolean {
    value = Math.min(value, this.MaxValue - this.Thumb)

    if (super.Set_Value(value)) {
      this.Recalc_Thumb()
      return true
    }
    return false
  }

  private Recalc_Thumb(): void {
    const length = this.IsHorizontal ? this.Width : this.Height
    const size = Fixed_To_Cardinal(length, Cardinal_To_Fixed(this.MaxValue, this.Thumb))
    this.ThumbSize = Math.max(size, 4)
    const start = Fixed_To_Cardinal(length, Cardinal_To_Fixed(this.MaxValue, this.CurValue))
    this.ThumbStart = Math.min(start, length - this.ThumbSize)
  }

  /**
   * A click beside the thumb moves it one step to that side. A click on it lets normal processing take place: the slider then "sticks" and the thumb moves
   * according to the mouse position.
   */
  override Action(flags: number, key: Ref<number>): number {
    if (flags & GadgetClass_LEFTPRESS) {
      const mouse = this.IsHorizontal ? Get_Mouse_X() : Get_Mouse_Y()
      const edge = (this.IsHorizontal ? this.X : this.Y) + 1

      /*
      ** Clicking outside the thumb: invoke parent's Action to process flags etc,
      ** but turn off the event & return true so processing stops at this button.
      */
      if (mouse < edge + this.ThumbStart) {
        this.Bump(true)
        flags = 0
      } else if (mouse > edge + this.ThumbStart + this.ThumbSize) {
        this.Bump(false)
        flags = 0
      }
      super.Action(flags, key)
      key.Value = KN_NONE
      return 1
    }
    return super.Action(flags, key)
  }

  Bump(up: boolean): boolean {
    return this.Set_Value(this.CurValue + (up ? -this.Thumb : this.Thumb))
  }

  Step(up: boolean): boolean {
    return this.Set_Value(this.CurValue + (up ? -1 : 1))
  }

  override Thumb_Pixels(): number {
    return this.ThumbSize
  }

  override Draw_Thumb(): void {
    if (this.IsHorizontal) {
      Draw_Box(this.X + this.ThumbStart, this.Y, this.ThumbSize, this.Height, BOXSTYLE_GREEN_RAISED, true)
    } else {
      Draw_Box(this.X, this.Y + this.ThumbStart, this.Width, this.ThumbSize, BOXSTYLE_GREEN_RAISED, true)
    }
  }
}

/** The arrows at the ends of the slider of a list. The menu has its own. */
export const List_Arrows = (): readonly [up: Uint8Array | null, down: Uint8Array | null] =>
  Draw.InMainLoop ? [Hires_Retrieve('BTN-UP.SHP'), Hires_Retrieve('BTN-DN.SHP')] : [Hires_Retrieve('BTN-UP2.SHP'), Hires_Retrieve('BTN-DN2.SHP')]

/** Lines of text, one of which is selected. If they are more than the box can show, it gets a slider with a button at each end. */
export class ListClass extends ControlClass {
  /** How the text is printed: TextPrintType. */
  TextFlags: number

  /** Where the text behind each tab begins, in pixels from the left edge. */
  Tabs: readonly number[] | null = null
  readonly List: string[] = []

  /** Pixels from one line to the next, and how many lines are shown. */
  readonly LineHeight: number
  readonly LineCount: number

  IsScrollActive = false
  readonly UpGadget: ShapeButtonClass
  readonly DownGadget: ShapeButtonClass
  readonly ScrollGadget: SliderClass

  SelectedIndex = 0

  /** The line at the top of the box. */
  CurrentTopIndex = 0

  constructor(id: number, x: number, y: number, w: number, h: number, flags: number, up: Uint8Array | null, down: Uint8Array | null) {
    super(id, x, y, w, h, GadgetClass_LEFTPRESS | GadgetClass_LEFTRELEASE | GadgetClass_KEYBOARD, false)

    /*
    **	Set preliminary values for the slider related gadgets. They don't automatically
    **	appear at this time, but there are some values that can be pre-filled in.
    */
    this.UpGadget = new ShapeButtonClass(0, up, x + w, y)
    this.DownGadget = new ShapeButtonClass(0, down, x + w, y + h)
    this.ScrollGadget = new SliderClass(0, x + w, y, 0, h)
    const { UpGadget, DownGadget, ScrollGadget } = this
    UpGadget.X -= UpGadget.Width
    DownGadget.X -= DownGadget.Width
    DownGadget.Y -= DownGadget.Height
    ScrollGadget.X -= Math.max(UpGadget.Width, DownGadget.Width)
    ScrollGadget.Y = y + UpGadget.Height
    ScrollGadget.Height -= UpGadget.Height + DownGadget.Height
    ScrollGadget.Width = Math.max(UpGadget.Width, DownGadget.Width)

    this.TextFlags = flags
    Fancy_Text_Print(TXT_NONE, 0, 0, TBLACK, TBLACK, flags)
    this.LineHeight = Font.FontHeight + Font.FontYSpacing - 1
    this.LineCount = Math.trunc((h - 1) / this.LineHeight)
  }

  /** A number is one of the game's texts. */
  Add_Item(text: string | number | null): number {
    if (typeof text === 'number') text = text === TXT_NONE ? null : Text_String(text)
    if (text !== null) {
      this.List.push(text)
      this.Flag_To_Redraw()

      /*
      **	Add scroll gadget if the list gets too large to display all of the items
      **	at the same time.
      */
      if (this.List.length > this.LineCount) {
        this.Add_Scroll_Bar()
      }

      /*
      **	Tell the slider that there is one more entry in the list.
      */
      if (this.IsScrollActive) {
        this.ScrollGadget.Set_Maximum(this.List.length)
      }
    }
    return this.List.length - 1
  }

  Remove_Item(text: string | null): void {
    if (text === null) return
    const index = this.List.indexOf(text)
    if (index !== -1) this.List.splice(index, 1)

    /*
    **	If the list is now small enough to display completely within the list box region,
    **	then delete the slider gadget (if they are present).
    */
    if (this.List.length <= this.LineCount) {
      this.Remove_Scroll_Bar()
    }

    /*
    **	Tell the slider that there is one less entry in the list.
    */
    if (this.IsScrollActive) {
      this.ScrollGadget.Set_Maximum(this.List.length)
    }

    /*
    ** If we just removed the selected entry, select the previous one
    */
    if (this.SelectedIndex >= this.List.length) {
      this.SelectedIndex = Math.max(this.SelectedIndex - 1, 0)
    }

    /*
    ** If we just removed the top-displayed entry, step up one item
    */
    if (this.CurrentTopIndex >= this.List.length) {
      this.CurrentTopIndex = Math.max(this.CurrentTopIndex - 1, 0)
      if (this.IsScrollActive) {
        this.ScrollGadget.Step(true)
      }
    }
  }

  override Action(flags: number, key: Ref<number>): number {
    if (flags & GadgetClass_LEFTRELEASE) {
      key.Value = KN_NONE
      super.Action(flags & ~GadgetClass_LEFTRELEASE, key)
      return 1
    }

    if (flags & GadgetClass_KEYBOARD) {
      /*
      **	Process the keyboard character. If indicated, consume this keyboard event
      **	so that the edit gadget ID number is not returned.
      */
      if (key.Value === KN_UP) {
        this.Step_Selected_Index(-1)
        key.Value = KN_NONE
      } else if (key.Value === KN_DOWN) {
        this.Step_Selected_Index(1)
        key.Value = KN_NONE
      } else {
        flags &= ~GadgetClass_KEYBOARD
      }
    } else {
      const index = Math.trunc((Get_Mouse_Y() - (this.Y + 1)) / this.LineHeight)
      this.SelectedIndex = Math.min(this.CurrentTopIndex + index, this.List.length - 1)
    }
    return super.Action(flags, key)
  }

  override Draw_Me(forced = false): boolean {
    // Not ControlClass, which would draw the peer too.
    if (!GadgetClass.prototype.Draw_Me.call(this, forced)) return false

    Draw_Box(this.X, this.Y, this.Width, this.Height, BOXSTYLE_GREEN_BOX, true)
    for (let index = 0; index < this.LineCount; index++) {
      const line = this.CurrentTopIndex + index

      if (this.List.length > line) {
        this.Draw_Entry(line, this.X + 1, this.Y + this.LineHeight * index + 1, this.Width - 2, line === this.SelectedIndex)
      }
    }
    return true
  }

  /** Prints the text and handles right edge clipping and tabs. */
  Draw_Entry(index: number, x: number, y: number, width: number, selected: boolean): void {
    const text = this.List[index]!
    if (this.TextFlags & TPF_6PT_GRAD) {
      let flags = this.TextFlags

      if (selected) {
        flags |= TPF_BRIGHT_COLOR
        LogicPage.Fill_Rect(x, y, x + width - 1, y + this.LineHeight - 1, CC_GREEN_SHADOW)
      } else if (!(flags & TPF_USE_GRAD_PAL)) {
        flags |= TPF_MEDIUM_COLOR
      }

      Conquer_Clip_Text_Print(text, x, y, CC_GREEN, TBLACK, flags, width, this.Tabs)
    } else {
      Conquer_Clip_Text_Print(text, x, y, selected ? BLUE : WHITE, TBLACK, this.TextFlags, width, this.Tabs)
    }
  }

  Step(up: boolean): void {
    if (this.IsScrollActive && this.ScrollGadget.Step(up)) {
      this.CurrentTopIndex = this.ScrollGadget.Get_Value()
      this.Flag_To_Redraw()
    }
  }

  Count(): number {
    return this.List.length
  }

  Get_Item(index: number): string | null {
    return this.List[Math.min(index, this.List.length - 1)] ?? null
  }

  Current_Item(): string | null {
    return this.List[this.SelectedIndex] ?? null
  }

  Current_Index(): number {
    return this.SelectedIndex
  }

  override Peer_To_Peer(flags: number, _key: Ref<number>, whom: ControlClass): void {
    if (flags & GadgetClass_LEFTRELEASE) {
      if (whom === this.UpGadget) {
        this.Step(true)
      }
      if (whom === this.DownGadget) {
        this.Step(false)
      }
    }

    /*
    **	The slider has changed, so reflect the current list position
    **	according to the slider setting.
    */
    if (whom === this.ScrollGadget) {
      this.Set_View_Index(this.ScrollGadget.Get_Value())
    }
  }

  Set_View_Index(index: number): boolean {
    index = Bound(index, 0, this.List.length - this.LineCount)
    if (index !== this.CurrentTopIndex) {
      this.CurrentTopIndex = index
      this.Flag_To_Redraw()
      if (this.IsScrollActive) {
        this.ScrollGadget.Set_Value(this.CurrentTopIndex)
      }
      return true
    }
    return false
  }

  Add_Scroll_Bar(): boolean {
    if (this.IsScrollActive) return false
    this.IsScrollActive = true
    const { UpGadget, DownGadget, ScrollGadget } = this

    /*
    **	The list box now must be made narrower to accommodate the new
    **	slider gadgets.
    */
    this.Flag_To_Redraw()
    this.Width -= ScrollGadget.Width

    /*
    **	Tell the newly created gadgets that they should inform this list box
    **	whenever they get touched. In this way, the list box will automatically
    **	be updated under control of the slider buttons.
    */
    UpGadget.Make_Peer(this)
    DownGadget.Make_Peer(this)
    ScrollGadget.Make_Peer(this)

    /*
    **	Add these newly created gadgets to the same gadget list that the
    **	list box is part of.
    */
    UpGadget.Add(this)
    DownGadget.Add(this)
    ScrollGadget.Add(this)

    UpGadget.Flag_To_Redraw()
    DownGadget.Flag_To_Redraw()
    ScrollGadget.Flag_To_Redraw()

    /*
    **	Inform the slider of the size of the window and the current view position.
    */
    ScrollGadget.Set_Maximum(this.List.length)
    ScrollGadget.Set_Thumb_Size(this.LineCount)
    ScrollGadget.Set_Value(this.CurrentTopIndex)
    return true
  }

  Remove_Scroll_Bar(): boolean {
    if (!this.IsScrollActive) return false
    this.IsScrollActive = false
    this.Width += this.ScrollGadget.Width
    this.ScrollGadget.Remove()
    this.UpGadget.Remove()
    this.DownGadget.Remove()
    this.Flag_To_Redraw()
    return true
  }

  Set_Tabs(tabs: readonly number[]): void {
    this.Tabs = tabs
  }

  override Add(list: LinkClass): LinkClass {
    /*
    **	Add the scroll bar gadgets if they're active.
    */
    if (this.IsScrollActive) {
      this.ScrollGadget.Add(list)
      this.DownGadget.Add(list)
      this.UpGadget.Add(list)
    }
    return super.Add(list)
  }

  override Add_Head(list: LinkClass): LinkClass {
    if (this.IsScrollActive) {
      this.ScrollGadget.Add_Head(list)
      this.DownGadget.Add_Head(list)
      this.UpGadget.Add_Head(list)
    }
    return super.Add_Head(list)
  }

  override Add_Tail(list: LinkClass): LinkClass {
    super.Add_Tail(list)

    if (this.IsScrollActive) {
      this.UpGadget.Add_Tail(list)
      this.DownGadget.Add_Tail(list)
      this.ScrollGadget.Add_Tail(list)
    }
    return this.Head_Of_List()
  }

  override Remove(): GadgetClass | null {
    if (this.IsScrollActive) {
      this.ScrollGadget.Remove()
      this.DownGadget.Remove()
      this.UpGadget.Remove()
    }
    return super.Remove()
  }

  Set_Selected_Index(index: number): void {
    if (index >= 0 && index < this.List.length) {
      this.SelectedIndex = index
      this.Flag_To_Redraw()
      if (this.SelectedIndex < this.CurrentTopIndex) {
        this.Set_View_Index(this.SelectedIndex)
      }
      if (this.SelectedIndex >= this.CurrentTopIndex + this.LineCount) {
        this.Set_View_Index(this.SelectedIndex - (this.LineCount - 1))
      }
    }
  }

  Step_Selected_Index(step: number): number {
    const old = this.SelectedIndex
    this.Set_Selected_Index(old + step)
    return old
  }
}

/** A line of text to type in: the name of a saved game. It takes all characters of the keyboard. The original can also refuse digits or letters, for its network games. */
export class EditClass extends ControlClass {
  /** What was typed. */
  String = ''
  MaxLength = 0

  /** How the text is printed: TextPrintType. */
  TextFlags: number
  Color = CC_GREEN

  /** max_len counts the 0 at the end of the original's text as well. */
  constructor(id: number, text: string, max_len: number, flags: number, x: number, y: number, w = -1, h = -1) {
    super(id, x, y, w, h, GadgetClass_LEFTPRESS)
    this.TextFlags = flags
    this.Set_Text(text, max_len)

    if (w === -1 || h === -1) {
      Fancy_Text_Print(TXT_NONE, 0, 0, TBLACK, TBLACK, flags)

      if (h === -1) {
        this.Height = Font.FontHeight + 2
      }
      if (w === -1) {
        this.Width = text ? String_Pixel_Width(text) + 6 : (Char_Pixel_Width(0x58) + Font.FontXSpacing) * (this.MaxLength + 1) + 2 // 'X'
      }
    }
  }

  Set_Text(text: string, max_len: number): void {
    this.String = text
    this.MaxLength = max_len - 1
    this.Flag_To_Redraw()
  }

  override Draw_Me(forced = false): boolean {
    if (!super.Draw_Me(forced)) return false
    Draw_Box(this.X, this.Y, this.Width, this.Height, BOXSTYLE_GREEN_BOX, true)
    this.Draw_Text(this.String)
    return true
  }

  Draw_Text(text: string): void {
    // The font that was set last, by whomever.
    const is_grad = Font.FontPtr === GradFont6Ptr
    const has_focus = this.Has_Focus()
    const flags = this.TextFlags | (is_grad && has_focus ? TPF_BRIGHT_COLOR : 0)
    const color = is_grad ? this.Color : has_focus ? BLUE : WHITE

    Conquer_Clip_Text_Print(text, this.X + 1, this.Y + 1, color, TBLACK, flags, this.Width - 2)

    if (has_focus && text.length < this.MaxLength && String_Pixel_Width(text) + String_Pixel_Width('_') < this.Width - 2) {
      Conquer_Clip_Text_Print('_', this.X + 1 + String_Pixel_Width(text), this.Y + 1, color, TBLACK, flags)
    }
  }

  override Action(flags: number, key: Ref<number>): number {
    /*
    **	If the left mouse button is pressed over this gadget, then set the focus to
    **	this gadget. The event flag is cleared so that no button ID number is returned.
    */
    if (flags & GadgetClass_LEFTPRESS) {
      flags &= ~GadgetClass_LEFTPRESS
      this.Set_Focus()
      this.Flag_To_Redraw() // force to draw cursor
    }

    /*
    **	Handle keyboard events here. Normally, the key is added to the string, but if the
    **	RETURN key is pressed, then the button ID number is returned from the Input()
    **	function.
    */
    if (flags & GadgetClass_KEYBOARD && this.Has_Focus()) {
      if (key.Value === KN_ESC) {
        this.Clear_Focus()
        flags = 0
      } else {
        /*
        ** Filter out all special keys except return and backspace
        */
        const ascii = Keyboard.To_ASCII(key.Value) & 0xFF
        const is_text = (ascii >= 0x20 && ascii <= 0x7F) || key.Value === KN_RETURN || key.Value === KN_BACKSPACE
        if (!is_text || this.Handle_Key(ascii)) {
          flags &= ~GadgetClass_KEYBOARD
          key.Value = KN_NONE
        }
      }
    }

    return super.Action(flags, key)
  }

  /** Returns whether the key is used up. */
  Handle_Key(ascii: number): boolean {
    switch (ascii) {
      case 0:
        break

      /*
      **	If the return key is pressed, then remove the focus from this edit
      **	gadget but otherwise let the normal gadget processing proceed. This
      **	causes the gadget ID number to be returned from the Input() function
      **	so that the controlling program will know that the text can be
      **	processed.
      */
      case KA_RETURN:
        this.Clear_Focus()
        return false

      case KA_BACKSPACE:
        if (this.String) {
          this.String = this.String.slice(0, -1)
          this.Flag_To_Redraw()
        }
        break

      default:
        if (String_Pixel_Width(this.String) + Char_Pixel_Width(ascii) >= this.Width - 2) break
        if (this.String.length >= this.MaxLength) break

        /*
        **	Invisible characters are never added to the string. This is
        **	especially true for spaces at the beginning of the string.
        */
        if (ascii < 0x20 || ascii > 0x7E) break
        if (ascii === 0x20 && !this.String) break

        this.String += String.fromCharCode(ascii)
        this.Flag_To_Redraw()
        break
    }
    return true
  }
}

/** A box to tick. The original makes it 7 pixels wide and prints the text for it beside it. */
export class CheckBoxClass extends ToggleClass {
  constructor(id: number, x: number, y: number, w = 7, h = 7) {
    super(id, x, y, w, h)
  }

  override Draw_Me(forced = false): boolean {
    if (!super.Draw_Me(forced)) return false
    const { X, Y, Width, Height } = this
    Draw_Box(X, Y, Width, Height, BOXSTYLE_GREEN_DOWN, false)
    LogicPage.Fill_Rect(X + 1, Y + 1, X + Width - 2, Y + Height - 2, DKGREY)
    if (this.IsOn) {
      LogicPage.Draw_Line(X + 1, Y + 1, X + Width - 2, Y + Height - 2, BLACK)
      LogicPage.Draw_Line(X + Width - 2, Y + 1, X + 1, Y + Height - 2, BLACK)
    }
    return true
  }
}

/** The ornaments in the upper corners of a dialog. Those of the network dialogs are left out. */
const Filigree: Readonly<Record<number, number>> = {
  [TXT_GAME_CONTROLS]: OPTION_CONTROLS,
  [TXT_OPTIONS]: OPTION_CONTROLS,
  [TXT_LOAD_MISSION]: OPTION_DELETE,
  [TXT_SAVE_MISSION]: OPTION_DELETE,
  [TXT_DELETE_MISSION]: OPTION_DELETE,
  [TXT_VISUAL_CONTROLS]: OPTION_VISUAL,
  [TXT_SOUND_CONTROLS]: OPTION_SOUND,
}

/** Draws the heading of a dialog with a line under it, and the ornaments beside it. The headings that the original has not are strings. */
export function Draw_Caption(text: number | string, x: number, y: number, w: number): void {
  const option = (typeof text === 'number' && Filigree[text]) || OPTION_DIALOG
  Said.Caption = text === TXT_NONE ? '' : typeof text === 'number' ? Text_String(text) : text
  Said.Text = ''
  const options = Retrieve('OPTIONS.SHP')
  CC_Draw_Shape(options, option, x + 12, y + 11, WINDOW_MAIN, SHAPE_CENTER)
  CC_Draw_Shape(options, option + 1, x + w - 14, y + 11, WINDOW_MAIN, SHAPE_CENTER)

  if (text !== TXT_NONE) {
    const middle = Math.trunc(w / 2) + x
    Fancy_Text_Print(text, middle, 10 + y, CC_GREEN, TBLACK, TPF_CENTER | TPF_6PT_GRAD | TPF_USE_GRAD_PAL | TPF_NOSHADOW)

    const half = Math.trunc(String_Pixel_Width(Said.Caption) / 2)
    const line = y + Font.FontHeight + Font.FontYSpacing + 10
    LogicPage.Draw_Line(middle - half, line, middle + half, line, CC_GREEN)
  }
}

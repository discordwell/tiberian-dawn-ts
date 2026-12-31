// The controls of the dialog on the canvas, once more as elements of the page that nobody sees. With them a screen reader has something to read, the Tab key goes
// from one to the next, a phone brings up its keyboard for a line of text, and the tests find a button by its text.

import { ControlClass, GScreenClass, GadgetClass, KN_BUTTON, Keyboard, TextButtonClass, ToggleClass } from '../../engine/all.ts'
import { CheckBoxClass, EditClass, ListClass, Name_Of, Said, SliderClass } from '../draw/dialog.ts'
import { Make } from './panel.ts'

interface ControlType {
  readonly Gadget: GadgetClass
  readonly Element: HTMLElement
  /** Brings the element up to date. */
  Update(): void
}

/** As if the player had used the control: its number comes out of the next Input. */
function Use(gadget: ControlClass): void {
  gadget.Flag_To_Redraw()
  // A line of text that has the focus would take it for a key.
  GadgetClass.Focused?.Flag_To_Redraw()
  GadgetClass.Focused?.Clear_Focus()
  const key = gadget.ID | KN_BUTTON
  Keyboard.Put(key)
  if (Keyboard.Is_Mouse_Key(key)) for (let i = 0; i < 2; i++) Keyboard.Put(0) // The number is that of a mouse button too, behind which a place is read.
}

function Button(gadget: ControlClass): ControlType {
  const toggle = gadget instanceof ToggleClass && gadget.IsToggleType ? gadget : null
  const element = Make('button', { type: 'button', onclick: () => {
    if (toggle !== null) toggle.IsOn = !toggle.IsOn
    Use(gadget)
  } })
  const lit = toggle ?? (gadget instanceof CheckBoxClass ? gadget : null)
  return { Gadget: gadget, Element: element, Update: () => {
    const name = Name_Of(gadget) || (gadget instanceof TextButtonClass ? gadget.String : '')
    if (element.textContent !== name) element.textContent = name
    if (lit !== null) element.ariaPressed = String(lit.IsOn)
  } }
}

function Slider(gadget: SliderClass): ControlType {
  const element = Make('input', { type: 'range', ariaLabel: Name_Of(gadget), oninput: () => {
    gadget.Set_Value(element.valueAsNumber)
    Use(gadget)
  } })
  return { Gadget: gadget, Element: element, Update: () => {
    element.max = String(gadget.MaxValue - gadget.Thumb)
    element.value = String(gadget.CurValue)
  } }
}

function List(gadget: ListClass): ControlType {
  const element = Make('select', { size: 2, ariaLabel: Name_Of(gadget), onchange: () => {
    gadget.Set_Selected_Index(element.selectedIndex)
    Use(gadget)
  } })
  return { Gadget: gadget, Element: element, Update: () => {
    if (element.length !== gadget.Count()) element.replaceChildren(...gadget.List.map((line) => Make('option', {}, line)))
    if (element.selectedIndex !== gadget.Current_Index()) element.selectedIndex = gadget.Current_Index()
  } }
}

function Line(gadget: EditClass): ControlType {
  const element = Make('input', { type: 'text', ariaLabel: Name_Of(gadget), autocomplete: 'off', spellcheck: false, oninput: () => {
    // The game takes only what its fonts have, and as much as there is room for.
    gadget.String = ''
    for (const letter of element.value.normalize('NFD')) gadget.Handle_Key(letter.length === 1 ? letter.charCodeAt(0) : 0)
    gadget.Flag_To_Redraw()
  }, onfocus: () => {
    gadget.Set_Focus()
    gadget.Flag_To_Redraw()
  } })
  return { Gadget: gadget, Element: element, Update: () => {
    if (element.value !== gadget.String) element.value = gadget.String
  } }
}

function Control(gadget: GadgetClass): ControlType | null {
  if (gadget instanceof ListClass) return List(gadget)
  if (gadget instanceof TextButtonClass) return Button(gadget)
  if (!(gadget instanceof ControlClass) || Name_Of(gadget) === '') return null // Such as the slider beside a list.
  return gadget instanceof SliderClass ? Slider(gadget) : gadget instanceof EditClass ? Line(gadget) : Button(gadget)
}

export class ControlsClass {
  readonly Element: HTMLElement
  private readonly Text = Make('p', { ariaLive: 'polite' })
  /** Each with the frame that shows where the keys go. */
  private Controls: (ControlType & { readonly Frame: HTMLElement })[] = []
  private First: GadgetClass | null = null
  private Last: GadgetClass | null = null

  constructor() {
    this.Element = Make('div', { id: 'controls' }, this.Text)
    this.Element.setAttribute('role', 'dialog')
  }

  /** Comes behind each sixtieth of a second. `is_open` says whether a dialog can be there. */
  Update(is_open: boolean): void {
    const { LastList } = GadgetClass
    const list = is_open && LastList !== GScreenClass.Buttons ? LastList : null
    const last = (list?.Tail_Of_List() as GadgetClass | undefined) ?? null
    if (list !== this.First || last !== this.Last) {
      this.First = list
      this.Last = last
      this.Controls = []
      for (let gadget = list; gadget !== null; gadget = gadget.Get_Next()) {
        const control = Control(gadget)
        if (control !== null) this.Controls.push({ ...control, Frame: Make('div', {}, control.Element) })
      }
      this.Element.replaceChildren(this.Text, ...this.Controls.map(({ Frame }) => Frame))
    }
    const text = is_open ? `${Said.Caption} ${Said.Text}`.trim() : ''
    if (this.Text.textContent !== text) this.Text.textContent = text
    for (const { Gadget, Frame, Update } of this.Controls) {
      Object.assign(Frame.style, { left: `${Gadget.X}px`, top: `${Gadget.Y}px`, width: `${Gadget.Width}px`, height: `${Gadget.Height}px` })
      Update()
    }
  }
}

/** Whether the browser has to act on this key itself: it goes to another control, or belongs to the one that has the focus. */
export function Is_Of_Controls({ key, target }: KeyboardEvent): boolean {
  const controls = document.querySelector('#controls')
  if (controls === null || controls.childElementCount < 2) return false
  if (key === 'Tab') return true
  if (!(target instanceof HTMLElement) || !controls.contains(target)) return false
  if (target instanceof HTMLButtonElement) return key === 'Enter' || key === ' '
  if (target instanceof HTMLInputElement && target.type === 'text') return key !== 'Enter' && key !== 'Escape'
  return key.startsWith('Arrow') || key.startsWith('Page') || key === 'Home' || key === 'End'
}

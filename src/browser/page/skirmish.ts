// The dialog before a skirmish: what Net_New_Dialog of NETDLG.CPP asks before a game on the network. That game has houses that the computer plays, and here one
// person plays it alone.

import {
  BOXSTYLE_GREEN_DOWN, BOXSTYLE_GREEN_RAISED, CC_GREEN, CREDITSBUF_MAX, Cardinal_To_Fixed, Choose_Skirmish, ControlClass, Fixed_To_Cardinal, GadgetClass, GadgetClass_LEFTPRESS, HOUSE_BAD, HOUSE_GOOD,
  KN_BUTTON, KN_ESC, KN_RETURN, MPLAYER_BUILD_LEVEL_MAX, MPLAYER_NAME_MAX, MPlayerCountMax, MPlayerCountMin, MPlayerGColors, MPlayerScenarios, MPlayerTColors, TBLACK, TPF_CENTER, TPF_RIGHT,
  TXT_AI_PLAYERS_COLON, TXT_BASES_OFF, TXT_BASES_ON, TXT_CANCEL, TXT_COLOR_COLON, TXT_COUNT, TXT_CRATES_OFF, TXT_CRATES_ON, TXT_G_D_I, TXT_LEVEL, TXT_NAME_ERROR, TXT_N_O_D, TXT_OK, TXT_SCENARIOS,
  TXT_SIDE_COLON, TXT_START_CREDITS_COLON, TXT_TIBERIUM_OFF, TXT_TIBERIUM_ON, TXT_YOUR_NAME, TextButtonClass, type SkirmishType,
} from '../../engine/all.ts'
import { Draw_Caption, EditClass, GRAD, List_Arrows, ListClass, Named, SliderClass } from '../draw/dialog.ts'
import { Load_Title_Screen } from '../draw/menus.ts'
import { Message_Box } from '../draw/msgbox.ts'
import type { Screen } from '../draw/score.ts'
import { Dialog_Box, Draw_Box, Fancy_Text_Print, LogicPage, SeenBuff, Set_Logic_Page } from '../draw/shared.ts'

/** What the colours are called, for whoever does not see them. */
const Colours = ['Yellow', 'Red', 'Blue-green', 'Orange', 'Green', 'Blue-grey']
const MOST_CREDITS = 9999
const MOST_COMPUTERS = 5

/** As the original's dialog opens for the first time, but with the most of the computer's houses that it has without a line in CONQUER.INI. */
const First: SkirmishType = {
  Map: 0, Name: 'Player', Side: HOUSE_GOOD, Color: 0, Credits: 3000, Bases: true, Tiberium: false, Crates: false, Units: (MPlayerCountMin[1]! + MPlayerCountMax[1]!) / 2,
  Level: MPLAYER_BUILD_LEVEL_MAX, Computers: 3,
}

/** Where the browser keeps the last choice, as the original keeps the player's name, side and colour in CONQUER.INI. */
const CHOICE = 'tiberian-dawn-ts skirmish'

function Read_Choice(): SkirmishType {
  try {
    return { ...First, ...(JSON.parse(localStorage.getItem(CHOICE) ?? '{}') as Partial<SkirmishType>) }
  } catch {
    return First // The player lets this page keep nothing.
  }
}

/** The computer builds nothing. So with a base and no units, which the original allows, it has nobody, and the battle is won at once. */
const Least_Units = (bases: boolean): number => Math.max(1, MPlayerCountMin[Number(bases)]!)

/** As many units stay as many when the bases come or go: 6 of 12 beside a base are 26 of 50 without one. */
export function Other_Units(units: number, bases: boolean): number {
  const [now, before] = [Number(bases), Number(!bases)]
  const Room = (bases: number): number => MPlayerCountMax[bases]! - MPlayerCountMin[bases]!
  return Fixed_To_Cardinal(Room(now), Cardinal_To_Fixed(Room(before), units - MPlayerCountMin[before]!)) + MPlayerCountMin[now]!
}

/** One of the colours to choose from. */
class ColorClass extends ControlClass {
  readonly Color: number
  IsOn = false

  constructor(id: number, x: number, y: number, color: number) {
    super(id, x, y, 20, 18, GadgetClass_LEFTPRESS)
    this.Color = color
  }

  override Draw_Me(forced = false): boolean {
    if (!super.Draw_Me(forced)) return false
    LogicPage.Fill_Rect(this.X + 1, this.Y + 1, this.X + this.Width - 1, this.Y + this.Height - 1, this.Color)
    Draw_Box(this.X, this.Y, this.Width, this.Height, this.IsOn ? BOXSTYLE_GREEN_DOWN : BOXSTYLE_GREEN_RAISED, false)
    return true
  }
}

/** A value with its name before and its number behind the slider. */
interface GaugeType {
  readonly Slider: SliderClass
  readonly Text: number
  /** What the slider stands for at its left end. */
  Least: number
}

/** Asks the player for the settings and leaves them in the engine. False when he goes back to the menu. */
export function* Skirmish_Dialog(): Screen<boolean> {
  const choice = Read_Choice()
  const [BUTTON_OK, BUTTON_CANCEL, BUTTON_NAME, BUTTON_CREDITS, BUTTON_MAPS, BUTTON_GDI, BUTTON_NOD, BUTTON_BASES, BUTTON_CRATES, BUTTON_TIBERIUM] = [100, 101, 102, 103, 104, 105, 106, 107, 108, 109]
  const [BUTTON_COLOR, BUTTON_GAUGE] = [110, 120]
  const [w, h] = [574, 292]
  const [x, y] = [(640 - w) / 2, (400 - h) / 2]
  /** Where the names on the left end, and what they name begins. */
  const left = x + 170
  const [name_y, side_y, color_y, gauge_y, credits_y] = [y + 44, y + 68, y + 92, y + 122, y + 184]

  const okbtn = new TextButtonClass(BUTTON_OK, TXT_OK, TPF_CENTER | GRAD, x + w / 2 - 130, y + h - 28, 90, 18)
  const cancelbtn = new TextButtonClass(BUTTON_CANCEL, TXT_CANCEL, TPF_CENTER | GRAD, x + w / 2 + 40, y + h - 28, 90, 18)
  const name_edt = Named(new EditClass(BUTTON_NAME, choice.Name, MPLAYER_NAME_MAX, GRAD, left, name_y, 130, 18), TXT_YOUR_NAME)
  const gdibtn = new TextButtonClass(BUTTON_GDI, TXT_G_D_I, TPF_CENTER | GRAD, left, side_y, 60, 18)
  const nodbtn = new TextButtonClass(BUTTON_NOD, TXT_N_O_D, TPF_CENTER | GRAD, left + 60, side_y, 60, 18)
  const colors = MPlayerGColors.map((color, index) => Named(new ColorClass(BUTTON_COLOR + index, left + 20 * index, color_y, color), Colours[index]!))
  const credit_edt = Named(new EditClass(BUTTON_CREDITS, String(choice.Credits), CREDITSBUF_MAX, GRAD, left, credits_y, 64, 18), TXT_START_CREDITS_COLON)
  const maps = Named(new ListClass(BUTTON_MAPS, x + 340, name_y + 14, w - 360, 146, GRAD, ...List_Arrows()), TXT_SCENARIOS)
  const Switch = (id: number, column: number): TextButtonClass => new TextButtonClass(id, '', TPF_CENTER | GRAD, x + 20 + column * 182, y + h - 68, 170, 18)
  const [basesbtn, cratesbtn, tiberiumbtn] = [Switch(BUTTON_BASES, 0), Switch(BUTTON_CRATES, 1), Switch(BUTTON_TIBERIUM, 2)]

  const Gauge = (line: number, Text: number, Least: number, most: number, value: number): GaugeType => {
    const Slider = Named(new SliderClass(BUTTON_GAUGE + line, left, gauge_y + 20 * line, 100, 12), Text)
    Slider.Set_Maximum(most - Least + 1)
    Slider.Set_Thumb_Size(1)
    Slider.Set_Value(value - Least)
    return { Slider, Text, Least }
  }
  const computers = Gauge(0, TXT_AI_PLAYERS_COLON, 1, MOST_COMPUTERS, choice.Computers)
  const units = Gauge(1, TXT_COUNT, Least_Units(choice.Bases), MPlayerCountMax[Number(choice.Bases)]!, choice.Units)
  const level = Gauge(2, TXT_LEVEL, 1, MPLAYER_BUILD_LEVEL_MAX, choice.Level)
  const gauges = [computers, units, level]
  const Value = ({ Slider, Least }: GaugeType): number => Slider.Get_Value() + Least

  Set_Logic_Page(SeenBuff)
  const list: GadgetClass[] = [name_edt, gdibtn, nodbtn, ...colors, ...gauges.map(({ Slider }) => Slider), credit_edt, maps, basesbtn, cratesbtn, tiberiumbtn, okbtn, cancelbtn]
  const commands = list[0]!
  for (const gadget of list.slice(1)) gadget.Add_Tail(commands)
  for (const map of MPlayerScenarios) maps.Add_Item(map.toUpperCase())
  maps.Set_Selected_Index(choice.Map)

  /** Every button shows what is chosen. */
  const Show_Choice = (): void => {
    const Set = (button: TextButtonClass, on: boolean, text?: readonly [on: number, off: number]): void => {
      if (on) button.Turn_On()
      else button.Turn_Off()
      if (text !== undefined) button.Set_Text_Int(on ? text[0] : text[1])
    }
    Set(gdibtn, choice.Side === HOUSE_GOOD)
    Set(nodbtn, choice.Side === HOUSE_BAD)
    Set(basesbtn, choice.Bases, [TXT_BASES_ON, TXT_BASES_OFF])
    Set(cratesbtn, choice.Crates, [TXT_CRATES_ON, TXT_CRATES_OFF])
    Set(tiberiumbtn, choice.Tiberium, [TXT_TIBERIUM_ON, TXT_TIBERIUM_OFF])
    for (const [index, color] of colors.entries()) {
      color.IsOn = index === choice.Color
      color.Flag_To_Redraw()
    }
    name_edt.Color = MPlayerTColors[choice.Color]!
    name_edt.Flag_To_Redraw()
  }
  Show_Choice()

  let display = true
  for (;;) {
    yield true
    if (display) {
      Load_Title_Screen()
      Dialog_Box(x, y, w, h)
      Draw_Caption('Skirmish', x, y, w)
      const names = [[TXT_YOUR_NAME, name_y], [TXT_SIDE_COLON, side_y], [TXT_COLOR_COLON, color_y], [TXT_START_CREDITS_COLON, credits_y]] as const
      for (const [text, top] of names) Fancy_Text_Print(text, left - 10, top + 2, CC_GREEN, TBLACK, GRAD | TPF_RIGHT)
      Fancy_Text_Print(TXT_SCENARIOS, maps.X + (w - 360) / 2, name_y - 1, CC_GREEN, TBLACK, GRAD | TPF_CENTER)
      for (const gauge of gauges) {
        Fancy_Text_Print(gauge.Text, left - 10, gauge.Slider.Y, CC_GREEN, TBLACK, GRAD | TPF_RIGHT)
        Fancy_Text_Print('%d', left + 108, gauge.Slider.Y, CC_GREEN, TBLACK, GRAD, Value(gauge))
      }
      commands.Draw_All()
      display = false
    }

    const input = commands.Input()
    const id = input & ~KN_BUTTON
    if (input === KN_ESC || input === (BUTTON_CANCEL | KN_BUTTON)) {
      Object.assign(choice, Read_Fields())
      Keep_Choice(choice)
      return false
    }
    if (input === KN_RETURN || input === (BUTTON_OK | KN_BUTTON)) {
      if (name_edt.String.trim() === '') {
        yield* Message_Box(TXT_NAME_ERROR)
        display = true
        continue
      }
      Object.assign(choice, Read_Fields())
      Keep_Choice(choice)
      Choose_Skirmish(choice)
      return true
    }
    if (!(input & KN_BUTTON)) continue

    if (id === BUTTON_GDI) choice.Side = HOUSE_GOOD
    else if (id === BUTTON_NOD) choice.Side = HOUSE_BAD
    else if (id === BUTTON_CRATES) choice.Crates = !choice.Crates
    else if (id === BUTTON_TIBERIUM) choice.Tiberium = !choice.Tiberium
    else if (id >= BUTTON_COLOR && id < BUTTON_COLOR + colors.length) choice.Color = id - BUTTON_COLOR
    else if (id === BUTTON_BASES) {
      choice.Bases = !choice.Bases
      const now = Other_Units(Value(units), choice.Bases)
      units.Least = Least_Units(choice.Bases)
      units.Slider.Set_Maximum(MPlayerCountMax[Number(choice.Bases)]! - units.Least + 1)
      units.Slider.Set_Value(now - units.Least)
      display = true
    } else {
      display = id >= BUTTON_GAUGE // Its number has changed.
      continue
    }
    Show_Choice()
  }

  function Read_Fields(): Partial<SkirmishType> {
    return {
      Map: maps.Current_Index(), Name: name_edt.String.trim() || First.Name, Credits: Math.min(Math.abs(parseInt(credit_edt.String) || 0), MOST_CREDITS), Units: Value(units), Level: Value(level),
      Computers: Value(computers),
    }
  }
}

function Keep_Choice(choice: SkirmishType): void {
  try {
    localStorage.setItem(CHOICE, JSON.stringify(choice))
  } catch {} // The player lets this page keep nothing.
}

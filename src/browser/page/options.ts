// What the page adds to the options of the game, in the look of the game, and its CONQUER.INI. The options of the original are in draw/goptions.ts.

import {
  CC_GREEN, ControlClass, EventClass_DESTRUCT, EventClass_Type, G, GadgetClass_LEFTPRESS, KN_BUTTON, KN_ESC, KN_RETURN, Load_Alloc_Data, MOUSE_NORMAL, Map, Options, OutList, SDLG_NONE, SDLG_SURRENDER,
  TBLACK, TPF_CENTER, TPF_MEDIUM_COLOR, TXT_NONE, TXT_OK, TextButtonClass, WWGetPrivateProfileString, WWWritePrivateProfileInt, WWWritePrivateProfileString,
} from '../../engine/all.ts'
import { Comfort, Set_Comfort } from '../comfort.ts'
import { CheckBoxClass, Draw_Caption, GRAD, Named, PLAIN } from '../draw/dialog.ts'
import { Options_Dialog } from '../draw/goptions.ts'
import { Load_Title_Screen } from '../draw/menus.ts'
import { Show_Map, Surrender_Dialog } from '../draw/msgbox.ts'
import type { Screen } from '../draw/score.ts'
import { Dialog_Box, Draw, Fancy_Text_Print, SeenBuff, Set_Logic_Page } from '../draw/shared.ts'
import type { PlayerFolder } from './files.ts'
import { Kept_Games } from './games.ts'
import type { MoviesClass } from './movie.ts'

/** Which state of this code it is. Set by tools/page.ts. */
declare const VERSION: string
export const Version = VERSION

const SETTINGS = 'CONQUER.INI'

function Read_Settings(): string {
  const file = Load_Alloc_Data(SETTINGS)
  return file === null ? '' : String.fromCharCode(...file)
}
const Write_Settings = (folder: PlayerFolder, ini: string): Promise<void> => folder.Write(SETTINGS, Uint8Array.from(ini, (letter) => letter.charCodeAt(0)))

/** Whether the player has not seen the introduction yet. From then on he has: STARTUP.CPP. */
export function Is_Introduction_Due(folder: PlayerFolder): boolean {
  const ini = Read_Settings()
  if (WWGetPrivateProfileString('Intro', 'PlayIntro', 'Yes', 4, ini).toUpperCase() === 'NO') return false
  void Write_Settings(folder, WWWritePrivateProfileString('Intro', 'PlayIntro', 'No', ini))
  return true
}

/** Writes the settings, with what the file held before. The game itself gets the new speed by an order, as in GAMEDLG.CPP. */
function Save_Settings(folder: PlayerFolder, speed: number): Promise<void> {
  const old = Options.GameSpeed
  Options.GameSpeed = speed
  let ini = Options.Save_Settings(Read_Settings())
  Options.GameSpeed = old
  // The original writes these two in another unit than it reads them, so that they would be nearer to the middle at each start.
  ini = WWWritePrivateProfileInt('Options', 'Brightness', Options.Get_Brightness(), ini)
  ini = WWWritePrivateProfileInt('Options', 'Contrast', Options.Get_Contrast(), ini)
  return Write_Settings(folder, ini)
}

/**
 * The Escape key would leave the full screen, but the game needs it for its options. Browsers that lend it to the page let go when it is held down. Firefox and
 * Safari do not lend it.
 */
const { keyboard } = navigator as { keyboard?: { lock(keys: string[]): Promise<void> } }
async function Set_Full_Screen(on: boolean): Promise<void> {
  if (!on) return document.exitFullscreen()
  await document.documentElement.requestFullscreen()
  await keyboard?.lock(['Escape'])
}

const Is_Full_Screen = (): boolean => document.fullscreenElement !== null

interface SwitchType {
  readonly Label: string
  readonly Note: string
  readonly IsOn: () => boolean
  readonly Set: (on: boolean) => void
}

const Of_Comfort = (name: keyof typeof Comfort, Label: string, Note: string): SwitchType => ({ Label, Note, IsOn: () => Comfort[name], Set: (on) => Set_Comfort(name, on) })

const Switches = (): readonly SwitchType[] => [
  // There is no full screen on an iPhone.
  ...(document.fullscreenEnabled ? [{
    Label: 'Full screen', Note: keyboard === undefined ? 'Escape ends it. For the options press the space bar.' : 'Hold Escape down to end it.', IsOn: Is_Full_Screen,
    Set: (on: boolean) => void Set_Full_Screen(on).catch(console.warn),
  }] : []),
  Of_Comfort('IsArrowScroll', 'Arrow keys scroll the map', 'Up and down no longer move the sidebar.'),
  Of_Comfort('IsWheelScroll', 'The wheel moves the sidebar', 'The column under the pointer.'),
  Of_Comfort('IsMouseHeld', 'The mouse stays in the window', 'For a second screen. Escape frees it, and opens the options.'),
  Of_Comfort('IsFilmFilled', 'Films without black lines', 'In 1995 every second line stayed black.'),
  Of_Comfort('IsPauseAway', 'Pause while another window is in use', 'The click that brings you back gives no order.'),
]

/** 0 easy, 1 normal, 2 hard: for the missions that begin from now on. In 1995 it was set on the command line. */
export const Difficulty = { Level: 1 }

/** Three buttons for the difficulty in a row, one of which is on. */
export class DifficultyButtons {
  private readonly List: readonly TextButtonClass[]
  private readonly First: number

  constructor(id: number, x: number, y: number, commands: TextButtonClass) {
    this.First = id
    this.List = ['Easy', 'Normal', 'Hard'].map((text, level) => new TextButtonClass(id + level, text, TPF_CENTER | GRAD, x + 62 * level, y, 60))
    for (const button of this.List) button.Add_Tail(commands)
    this.Light()
  }

  private Light(): void {
    for (const [level, button] of this.List.entries()) {
      if (level === Difficulty.Level) button.Turn_On()
      else button.Turn_Off()
    }
  }

  /** Hears of a button with this number. */
  Act(id: number): void {
    if (this.List[id - this.First] === undefined) return
    Difficulty.Level = id - this.First
    this.Light()
  }
}

/** What the game of 1995 had not. `is_menu`: the main menu opens it, and then it has the difficulty and the way to the files too. Returns whether the player wants to see the files. */
export function* More_Options(is_menu: boolean): Screen<boolean> {
  const [BUTTON_OK, BUTTON_FILES, BUTTON_LEVEL, BUTTON_SWITCH] = [200, 201, 210, 220]
  const [BOX, LINE] = [13, 32]
  const switches = Switches()
  const w = 500
  const h = 84 + LINE * (switches.length + Number(is_menu))
  const [x, y] = [(640 - w) / 2, (400 - h) >> 1]
  const [left, top] = [x + 40, y + 44 + LINE * Number(is_menu)]

  const ok = new TextButtonClass(BUTTON_OK, TXT_OK, TPF_CENTER | PLAIN, 0, y + h - 28, 90, 18)
  ok.X = is_menu ? x + w - 130 : x + (w - 90) / 2
  const level = is_menu ? new DifficultyButtons(BUTTON_LEVEL, x + w - 40 - 184, y + 44, ok) : null
  if (is_menu) new TextButtonClass(BUTTON_FILES, 'Game Files', TPF_CENTER | PLAIN, left, y + h - 28, 120, 18).Add_Tail(ok)
  const boxes = switches.map(({ Label }, index) => {
    const box = Named(new CheckBoxClass(BUTTON_SWITCH + index, left, top + LINE * index, BOX, BOX), Label)
    box.Add_Tail(ok)
    new ControlClass(BUTTON_SWITCH + index, left + BOX, top + LINE * index, w - 80 - BOX, LINE - 4, GadgetClass_LEFTPRESS).Add_Tail(ok)
    return box
  })
  Set_Logic_Page(SeenBuff)

  let display = true
  for (;;) {
    yield true
    if (display) {
      if (Draw.InMainLoop) Show_Map()
      else Load_Title_Screen()
      Dialog_Box(x, y, w, h)
      Draw_Caption(is_menu ? 'Options' : 'More Options', x, y, w)
      if (is_menu) Fancy_Text_Print('Difficulty of a new game', left, y + 45, CC_GREEN, TBLACK, PLAIN | TPF_MEDIUM_COLOR)
      for (const [index, { Label, Note }] of switches.entries()) {
        Fancy_Text_Print(Label, left + BOX + 10, top + LINE * index, CC_GREEN, TBLACK, PLAIN | TPF_MEDIUM_COLOR)
        Fancy_Text_Print(Note, left + BOX + 10, top + LINE * index + 13, CC_GREEN, TBLACK, GRAD)
      }
      ok.Draw_All()
      display = false
    }
    // The browser may take its time for the full screen, or end it.
    for (const [index, { IsOn }] of switches.entries()) {
      const box = boxes[index]!
      if (box.IsOn === IsOn()) continue
      box.IsOn = IsOn()
      box.Flag_To_Redraw()
    }

    const input = ok.Input()
    if (input === KN_ESC || input === KN_RETURN || input === (BUTTON_OK | KN_BUTTON)) return false
    if (input === (BUTTON_FILES | KN_BUTTON)) return true
    if (!(input & KN_BUTTON)) continue
    level?.Act(input & ~KN_BUTTON)
    const one = switches[(input & ~KN_BUTTON) - BUTTON_SWITCH]
    one?.Set(!one.IsOn())
  }
}

/** Shows the dialog that the game asked for, while it stands still. */
export function* Special_Dialog(folder: PlayerFolder, movies: MoviesClass): Screen {
  Map.Help_Text(TXT_NONE)
  Map.Override_Mouse_Shape(MOUSE_NORMAL, false)

  if (G.SpecialDialog === SDLG_SURRENDER) {
    if (yield* Surrender_Dialog()) OutList.Add(EventClass_Type(EventClass_DESTRUCT))
  } else {
    yield* Options_Dialog({
      Games: Kept_Games, Version,
      Has_Movie: (name) => movies.Has(name),
      Play_Movie: (name) => movies.Play_Movie(name),
      Save_Settings: (speed) => void Save_Settings(folder, speed),
      More: { Text: 'More Options', *Show() { yield* More_Options(false) } },
    })
  }

  Map.Revert_Mouse_Shape()
  G.SpecialDialog = SDLG_NONE
}

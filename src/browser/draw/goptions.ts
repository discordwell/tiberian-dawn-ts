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

// Translated to TypeScript and changed: the options in a mission. GOPTIONS.CPP, GAMEDLG.CPP, SOUNDDLG.CPP and VISUDLG.CPP.
//
// The original lets a game on the network go on behind these dialogs. Here everything stands still.

import {
  BOXSTYLE_GREEN_BORDER, CC_GREEN, DKGREY, EventClass_DESTRUCT, EventClass_GAMESPEED, EventClass_Int, EventClass_Type, G, GAME_NORMAL, KN_BUTTON, KN_DOWN, KN_ESC, KN_LEFT, KN_RETURN, KN_RIGHT, KN_SPACE, KN_UP,
  Keyboard, MOUSE_NORMAL, Map, Options, OptionsClass_MAX_SCROLL_SETTING, OptionsClass_MAX_SPEED_SETTING, OutList, Queue_Exit, SDLG_NONE, SDLG_SURRENDER, ShapeButtonClass, TBLACK, THEME_NONE, THEME_PICK_ANOTHER, TPF_6POINT, TPF_BRIGHT_COLOR,
  TPF_CENTER, TPF_NOSHADOW, TPF_RIGHT, TXT_ABORT, TXT_BRIGHTNESS, TXT_CANCEL, TXT_COLOR, TXT_CONFIRM_EXIT, TXT_CONTRAST, TXT_DELETE_MISSION, TXT_FASTER, TXT_GAME_CONTROLS, TXT_LOAD_MISSION,
  TXT_MUSIC_VOLUME, TXT_NONE, TXT_OBJECTIVE, TXT_OFF, TXT_OK, TXT_ON, TXT_OPTIONS, TXT_OPTIONS_MENU, TXT_PLAY, TXT_QUIT_MISSION, TXT_REPEAT, TXT_RESET_MENU, TXT_RESIGN, TXT_RESTART, TXT_RESTATE_MISSION,
  TXT_RESUME_MISSION, TXT_SAVE_MISSION, TXT_SCROLLRATE, TXT_SHUFFLE, TXT_SLOWER, TXT_SOUND_CONTROLS, TXT_SOUND_VOLUME, TXT_SPEED, TXT_STOP, TXT_TINT, TXT_VIDEO, TXT_VISUAL_CONTROLS, TabClass,
  TextButtonClass, Theme, WINDOW_EDITOR,
} from '../../engine/all.ts'
import { ButtonsClass, Draw_Caption, GRAD, List_Arrows, ListClass, Named, PLAIN, SliderClass } from './dialog.ts'
import type { ScreenStage } from './intro.ts'
import { Load_Dialog, type GameEntry, type GameStore } from './loaddlg.ts'
import { Add_Background, Confirmation, Message_Box, Show_Map, Surrender_Dialog } from './msgbox.ts'
import type { Screen } from './score.ts'
import { Dialog_Box, Fancy_Text_Print, HiddenPage, Retrieve, SeenBuff, Set_Logic_Page, Set_Window, WINDOWHEIGHT, WINDOWWIDTH, WINDOWX, WINDOWY, WindowList, Window_Box } from './shared.ts'

const WIDTH = 640
const HEIGHT = 400

/** What the options get from the page. */
export interface OptionsStage<T extends GameEntry = GameEntry> extends Pick<ScreenStage, 'Has_Movie' | 'Play_Movie'> {
  readonly Games: GameStore<T>
  /** What stands behind `V.` below the name of the mission. */
  readonly Version: string
  /** Writes CONQUER.INI. The speed of the game is this one, which it only gets by an order. */
  Save_Settings(speed: number): void
  /** One more button that the original has not, and the dialog behind it. */
  readonly More?: { readonly Text: string; Show(): Screen }
}

/** Shows the dialog that the player has asked for, while the game stands still: from Main_Game of CONQUER.CPP. */
export function* Special_Dialog<T extends GameEntry>(stage: OptionsStage<T>): Screen {
  Map.Help_Text(TXT_NONE)
  Map.Override_Mouse_Shape(MOUSE_NORMAL, false)
  if (G.SpecialDialog === SDLG_SURRENDER) {
    if (yield* Surrender_Dialog()) OutList.Add(EventClass_Type(EventClass_DESTRUCT))
  } else yield* Options_Dialog(stage)
  G.SpecialDialog = SDLG_NONE
  Map.Revert_Mouse_Shape()
}

/** The options in a mission. */
function* Options_Dialog<T extends GameEntry>(stage: OptionsStage<T>): Screen {
  const { More } = stage
  const [BUTTON_LOAD, BUTTON_SAVE, BUTTON_DELETE, BUTTON_GAME, BUTTON_QUIT, BUTTON_RESUME, BUTTON_RESTATE, BUTTON_MORE] = [1, 2, 3, 4, 5, 6, 7, 8]
  const [OptionWidth, OptionHeight, ButtonY, OButtonHeight, Margin] = [448, 200, 42, 18, 10]
  const [OptionX, OptionY] = [(WIDTH - OptionWidth) / 2, (HEIGHT - OptionHeight) / 2]
  const normal = G.GameToPlay === GAME_NORMAL

  Set_Logic_Page(SeenBuff)

  /*
  **	Build the buttons, one below the other. A game against others can neither be saved nor told anew.
  */
  const Button = (id: number, text: number | string, line: number): TextButtonClass => new TextButtonClass(id, text, PLAIN, 0, OptionY + ButtonY + (OButtonHeight + 2) * line)
  const column = [
    ...(normal ? [Button(BUTTON_LOAD, TXT_LOAD_MISSION, 0), Button(BUTTON_SAVE, TXT_SAVE_MISSION, 1)] : []),
    Button(BUTTON_DELETE, normal ? TXT_DELETE_MISSION : TXT_RESIGN, 2), Button(BUTTON_GAME, TXT_GAME_CONTROLS, 3), Button(BUTTON_QUIT, TXT_QUIT_MISSION, 4),
    ...(More === undefined ? [] : [Button(BUTTON_MORE, More.Text, 5)]),
  ]
  const resume = new TextButtonClass(BUTTON_RESUME, TXT_RESUME_MISSION, PLAIN, OptionX + Margin, OptionY + OptionHeight - 30)
  const restate = new TextButtonClass(BUTTON_RESTATE, TXT_RESTATE_MISSION, PLAIN, 0, OptionY + OptionHeight - 30)
  const list = [...column, resume, ...(normal ? [restate] : [])]

  /*
  **	The column is as wide as its longest text.
  */
  const width = Math.max(...list.map((button) => button.Width), 180)
  for (const button of column) {
    button.Width = width
    button.X = OptionX + Math.trunc((OptionWidth - width) / 2)
  }
  resume.Width = restate.Width = 180
  restate.X = OptionX + OptionWidth - (restate.Width + Margin)

  const buttons = list[0]!
  for (const button of list.slice(1)) button.Add_Tail(buttons)
  Add_Background(buttons, BUTTON_RESUME, OptionX, OptionY, OptionWidth, OptionHeight)
  const row = new ButtonsClass(list, list.indexOf(resume))
  Keyboard.Clear()

  let display = true
  let process = true
  while (process) {
    yield true

    /*
    **	Refresh display if needed.
    */
    if (display) {
      Show_Map()
      Set_Window(WINDOW_EDITOR, OptionX, OptionY, OptionWidth, OptionHeight)
      Window_Box(WINDOW_EDITOR, BOXSTYLE_GREEN_BORDER)
      Draw_Caption(TXT_OPTIONS, OptionX, OptionY, OptionWidth)

      /*
      **	Display the version number at the bottom of the screen
      */
      const window = WindowList[WINDOW_EDITOR]!
      Fancy_Text_Print(
        '%s\rV.%s', ((window[WINDOWX] + window[WINDOWWIDTH]) << 3) - 6, window[WINDOWY] + window[WINDOWHEIGHT] - (normal ? 64 : 48), DKGREY, TBLACK, TPF_6POINT | TPF_NOSHADOW | TPF_RIGHT,
        G.ScenarioName, stage.Version,
      )
      buttons.Draw_All()
      TabClass.Hilite_Tab(0)
      display = false
    }

    /*
    **	Get user input.
    */
    const input = buttons.Input()
    let selection: number
    switch (input) {
      case KN_ESC:
        selection = BUTTON_RESUME
        break

      case KN_UP:
        row.Step(-1)
        continue

      case KN_DOWN:
        row.Step(1)
        continue

      case KN_RETURN: {
        const button = list[row.Current]!
        button.IsPressed = true
        button.Draw_Me(true)
        selection = button.ID
        break
      }

      default:
        if (!(input & KN_BUTTON)) continue
        selection = input & ~KN_BUTTON
    }

    /*
    **	Perform some action. Either to exit the dialog or bring up another.
    */
    row.Go_To(list.findIndex((button) => button.ID === selection))
    display = true
    switch (selection) {
      case BUTTON_RESTATE: {
        const film = [G.BriefMovie, G.ActionMovie].find((name) => stage.Has_Movie(name))
        if (yield* Restate_Mission(film !== undefined)) {
          if (film !== undefined) yield* stage.Play_Movie(film)
          Theme.Queue_Song(THEME_PICK_ANOTHER)
          process = false
        }
        break
      }

      case BUTTON_LOAD:
        if (yield* Load_Dialog(stage.Games, 'load')) process = false
        break

      case BUTTON_SAVE:
        yield* Load_Dialog(stage.Games, 'save')
        break

      case BUTTON_DELETE:
        if (normal) {
          yield* Load_Dialog(stage.Games, 'delete')
        } else {
          if (yield* Surrender_Dialog()) OutList.Add(EventClass_Type(EventClass_DESTRUCT))
          process = false
        }
        break

      case BUTTON_QUIT:
        if (normal) {
          const answer = yield* Message_Box(TXT_CONFIRM_EXIT, [TXT_ABORT, TXT_RESTART, TXT_CANCEL])
          if (answer === 0) Queue_Exit()
          if (answer === 1) G.PlayerRestarts = true
          process = answer === 2
        } else if (yield* Confirmation(TXT_CONFIRM_EXIT)) {
          Queue_Exit()
          process = false
        }
        break

      case BUTTON_GAME:
        yield* Game_Controls(stage)
        break

      case BUTTON_MORE:
        yield* More!.Show()
        break

      case BUTTON_RESUME:
        process = false
        break
    }
    const button = list[row.Current]!
    button.IsPressed = false
    button.Turn_On()
  }

  /*
  **	Redraw the map.
  */
  Keyboard.Clear()
  yield true
  HiddenPage.Clear()
  yield true
  Show_Map()
}

/** The orders of the mission again. Returns whether the player wants to see the film of it, which he is only asked if there is one. */
export function* Restate_Mission(is_film: boolean): Screen<boolean> {
  if (!G.BriefingText) return true
  const answer = yield* Message_Box(G.BriefingText.slice(0, 511), is_film ? [TXT_VIDEO, TXT_OPTIONS] : [TXT_OK], TXT_OBJECTIVE)
  return is_film && answer === 0
}

/** The speed of the game and of scrolling, and the way to the colours and the sound. */
function* Game_Controls(stage: Pick<OptionsStage, 'Save_Settings'>): Screen {
  const [BUTTON_SPEED, BUTTON_SCROLLRATE, BUTTON_VISUAL, BUTTON_SOUND, BUTTON_OK] = [100, 101, 102, 103, 104]
  const [w, h, txt6_h, margin1] = [464, 282, 14, 10]
  const [x, y] = [(WIDTH - w) / 2, (HEIGHT - h) / 2]
  const [bar_x, bar_w, bar_h] = [x + 20, w - 40, 12]
  const speed_y = y + 60 + margin1 + txt6_h
  const scroll_y = speed_y + bar_h + txt6_h + margin1 * 2 + txt6_h
  const visual_y = scroll_y + bar_h + txt6_h + margin1 * 2
  const sound_y = visual_y + 18 + margin1

  let gamespeed = Options.GameSpeed
  const MAX_SPEED = OptionsClass_MAX_SPEED_SETTING - 1
  const MAX_SCROLL = OptionsClass_MAX_SCROLL_SETTING - 1

  const gspeed_btn = Named(new SliderClass(BUTTON_SPEED, bar_x, speed_y, bar_w, bar_h), TXT_SPEED)
  const scrate_btn = Named(new SliderClass(BUTTON_SCROLLRATE, bar_x, scroll_y, bar_w, bar_h), TXT_SCROLLRATE)
  const visual_btn = new TextButtonClass(BUTTON_VISUAL, TXT_VISUAL_CONTROLS, TPF_CENTER | GRAD, x + 40, visual_y, w - 80, 18)
  const sound_btn = new TextButtonClass(BUTTON_SOUND, TXT_SOUND_CONTROLS, TPF_CENTER | GRAD, x + 40, sound_y, w - 80, 18)
  const okbtn = new TextButtonClass(BUTTON_OK, TXT_OPTIONS_MENU, TPF_CENTER | GRAD, 0, y + h - 18 - margin1)
  okbtn.X = Math.trunc((WIDTH - okbtn.Width) / 2)

  Set_Logic_Page(SeenBuff)
  for (const gadget of [gspeed_btn, scrate_btn, visual_btn, sound_btn]) gadget.Add_Tail(okbtn)

  gspeed_btn.Set_Maximum(OptionsClass_MAX_SPEED_SETTING)
  gspeed_btn.Set_Thumb_Size(1)
  gspeed_btn.Set_Value(MAX_SPEED - gamespeed)
  scrate_btn.Set_Maximum(OptionsClass_MAX_SCROLL_SETTING)
  scrate_btn.Set_Thumb_Size(1)
  scrate_btn.Set_Value(MAX_SCROLL - Options.ScrollRate)

  const row = new ButtonsClass([null, null, visual_btn, sound_btn, okbtn], 0)
  const sliders = [gspeed_btn, scrate_btn]

  let process = true
  let display = true
  let refresh = true
  while (process) {
    yield true
    if (display) {
      Dialog_Box(x, y, w, h)
      Draw_Caption(TXT_GAME_CONTROLS, x, y, w)
      display = false
      refresh = true
    }

    if (refresh) {
      /*
      **	Label the sliders. The one that the arrow keys move is bright.
      */
      for (const [index, [text, top]] of ([[TXT_SPEED, speed_y], [TXT_SCROLLRATE, scroll_y]] as const).entries()) {
        Fancy_Text_Print(text, bar_x, top - txt6_h, CC_GREEN, TBLACK, row.Current === index ? GRAD | TPF_BRIGHT_COLOR : GRAD)
        Fancy_Text_Print(TXT_SLOWER, bar_x, top + bar_h + 1, CC_GREEN, TBLACK, GRAD)
        Fancy_Text_Print(TXT_FASTER, bar_x + bar_w, top + bar_h + 1, CC_GREEN, TBLACK, GRAD | TPF_RIGHT)
      }
      okbtn.Draw_All()
      refresh = false
    }

    const input = okbtn.Input()
    let selection: number
    switch (input) {
      case BUTTON_SPEED | KN_BUTTON:
      case BUTTON_SCROLLRATE | KN_BUTTON:
        row.Current = (input & ~KN_BUTTON) - BUTTON_SPEED
        refresh = true
        continue

      case KN_ESC:
        process = false
        continue

      case KN_LEFT:
        sliders[row.Current]?.Bump(true)
        continue

      case KN_RIGHT:
        sliders[row.Current]?.Bump(false)
        continue

      case KN_UP:
        row.Step(-1)
        refresh = true
        continue

      case KN_DOWN:
        row.Step(1)
        refresh = true
        continue

      case KN_RETURN:
        selection = row.Current + BUTTON_SPEED
        break

      default:
        if (!(input & KN_BUTTON)) continue
        selection = input & ~KN_BUTTON
    }

    /*
    **	Record the new options slider settings. The game speed is changed with an order, so that it changes for all players in the same tick.
    */
    if (gamespeed !== MAX_SPEED - gspeed_btn.Get_Value()) {
      gamespeed = MAX_SPEED - gspeed_btn.Get_Value()
      OutList.Add(EventClass_Int(EventClass_GAMESPEED, gamespeed))
    }
    Options.ScrollRate = MAX_SCROLL - scrate_btn.Get_Value()
    process = false

    /*
    **	Save the settings in such a way that the GameSpeed is only set during
    **	the save process; restore it when we're done, so multiplayer games don't
    **	go out of sync.
    */
    stage.Save_Settings(gamespeed)

    /*
    **	Possibly launch into another dialog if so directed.
    */
    if (selection === BUTTON_VISUAL) {
      yield* Visual_Controls()
      stage.Save_Settings(gamespeed)
      process = true
      display = true
    } else if (selection === BUTTON_SOUND) {
      yield* Sound_Controls()
      stage.Save_Settings(gamespeed)
    }
  }
}

/** The songs of the mission, one of which is played, and how loud everything is. */
export function* Sound_Controls(): Screen {
  const [BUTTON_STOP, BUTTON_PLAY, BUTTON_SHUFFLE, BUTTON_REPEAT, BUTTON_OPTIONS, SLIDER_MUSIC, SLIDER_SOUND] = [605, 606, 607, 608, 609, 610, 611]
  const [w, h] = [584, 292]
  const [x, y] = [(WIDTH - w) / 2, (HEIGHT - h) / 2]
  const [shuffle_x, repeat_x, switch_y] = [x + 182, x + 332, y + 260]
  const [slider_x, music_y, sound_y] = [x + 294, y + 56, y + 80]

  /*
  **	Create the list box, with each song that may be played in this mission.
  */
  const listbox = Named(new ListClass(0, x + 2, y + 108, 580, 146, PLAIN, ...List_Arrows()), TXT_PLAY)
  const returnto = new TextButtonClass(BUTTON_OPTIONS, TXT_OPTIONS_MENU, PLAIN, x + w - 184, y + 260, 170)
  const stopbtn = Named(new ShapeButtonClass(BUTTON_STOP, Retrieve('BTN-STH.SHP'), x + 10, y + 258), TXT_STOP)
  const playbtn = Named(new ShapeButtonClass(BUTTON_PLAY, Retrieve('BTN-PLH.SHP'), x + 46, y + 258), TXT_PLAY)

  const Switch = (id: number, bx: number, on: boolean): TextButtonClass => {
    const button = new TextButtonClass(id, on ? TXT_ON : TXT_OFF, PLAIN, bx, switch_y, 50)
    button.IsToggleType = true
    if (on) button.Turn_On()
    return button
  }
  const shufflebtn = Named(Switch(BUTTON_SHUFFLE, shuffle_x, Options.IsScoreShuffle), TXT_SHUFFLE)
  const repeatbtn = Named(Switch(BUTTON_REPEAT, repeat_x, Options.IsScoreRepeat), TXT_REPEAT)

  const Volume = (id: number, sy: number, volume: number): SliderClass => {
    const slider = new SliderClass(id, slider_x, sy, 216, 10)
    slider.Set_Maximum(255)
    slider.Set_Thumb_Size(16)
    slider.Set_Value(volume)
    return slider
  }
  const music = Named(Volume(SLIDER_MUSIC, music_y, Options.ScoreVolume), TXT_MUSIC_VOLUME)
  const sound = Named(Volume(SLIDER_SOUND, sound_y, Options.Volume), TXT_SOUND_VOLUME)

  Set_Logic_Page(SeenBuff)
  for (const gadget of [listbox, stopbtn, playbtn, shufflebtn, repeatbtn, music, sound]) gadget.Add_Tail(returnto)
  Add_Background(returnto, BUTTON_OPTIONS, x, y, w, h)

  const themes: number[] = []
  for (let index = 0; index < Theme.Max_Themes(); index++) {
    if (Theme.Is_Allowed(index)) {
      const length = Theme.Track_Length(index)
      listbox.Add_Item(`Track ${listbox.Count() + 1}\t${Math.trunc(length / 60)}:${String(length % 60).padStart(2, '0')}\t${Theme.Full_Name(index)}`)
      themes.push(index)
      if (Theme.What_Is_Playing() === index) {
        listbox.Set_Selected_Index(listbox.Count() - 1)
      }
    }
  }
  listbox.Set_Tabs([110, 144, 180])

  let display = true
  let process = true
  while (process) {
    yield true
    if (display) {
      Dialog_Box(x, y, w, h)
      Draw_Caption(TXT_SOUND_CONTROLS, x, y, w)

      /*
      **	Place text to the left of the sliders and buttons
      */
      const texts = [[TXT_MUSIC_VOLUME, slider_x, music_y - 2], [TXT_SOUND_VOLUME, slider_x, sound_y - 2], [TXT_SHUFFLE, shuffle_x, switch_y + 1], [TXT_REPEAT, repeat_x, switch_y + 1]] as const
      for (const [text, right, top] of texts) Fancy_Text_Print(text, right - 5, top, CC_GREEN, TBLACK, GRAD | TPF_RIGHT)
      returnto.Draw_All()
      display = false
    }

    switch (returnto.Input()) {
      case KN_ESC:
      case BUTTON_OPTIONS | KN_BUTTON:
        process = false
        break

      /*
      **	Control music volume. In the original no song begins by itself when the volume was at 0.
      */
      case SLIDER_MUSIC | KN_BUTTON: {
        const was_silent = Options.ScoreVolume === 0
        Options.Set_Score_Volume(music.Get_Value())
        if (was_silent && Options.ScoreVolume > 0 && !Theme.Still_Playing()) Theme.Queue_Song(THEME_PICK_ANOTHER)
        break
      }

      case SLIDER_SOUND | KN_BUTTON:
        Options.Set_Sound_Volume(sound.Get_Value(), true)
        break

      case BUTTON_STOP | KN_BUTTON:
        Theme.Queue_Song(THEME_NONE)
        break

      case KN_SPACE:
      case BUTTON_PLAY | KN_BUTTON:
        if (listbox.Count()) Theme.Queue_Song(themes[listbox.Current_Index()]!)
        break

      case BUTTON_SHUFFLE | KN_BUTTON:
        shufflebtn.Set_Text_Int(shufflebtn.IsOn ? TXT_ON : TXT_OFF)
        Options.Set_Shuffle(shufflebtn.IsOn)
        break

      case BUTTON_REPEAT | KN_BUTTON:
        repeatbtn.Set_Text_Int(repeatbtn.IsOn ? TXT_ON : TXT_OFF)
        Options.Set_Repeat(repeatbtn.IsOn)
        break
    }
  }

  /*
  **	If the score volume was turned all the way down, then actually
  **	stop the scores from being played.
  */
  if (!Options.ScoreVolume) Theme.Stop()
}

/** The colours. What the player sees changes at once. */
function* Visual_Controls(): Screen {
  const [BUTTON_BRIGHTNESS, BUTTON_RESET, BUTTON_OPTIONS] = [1, 5, 6]
  const [w, h] = [432, 244]
  const [x, y] = [(WIDTH - w) / 2, (HEIGHT - h) / 2]
  const [slider_x, slider_y, spacing] = [x + 210, y + 60, 22]
  const button_y = y + 204

  Set_Logic_Page(SeenBuff)
  const optionsbtn = new TextButtonClass(BUTTON_OPTIONS, TXT_GAME_CONTROLS, PLAIN, 0, button_y)
  const resetbtn = new TextButtonClass(BUTTON_RESET, TXT_RESET_MENU, PLAIN, x + 30, button_y)
  optionsbtn.X = x + (w - optionsbtn.Width - 30)
  resetbtn.Add_Tail(optionsbtn)

  const gauges = ([
    [TXT_BRIGHTNESS, Options.Get_Brightness(), (value) => Options.Set_Brightness(value)],
    [TXT_COLOR, Options.Get_Color(), (value) => Options.Set_Color(value)],
    [TXT_CONTRAST, Options.Get_Contrast(), (value) => Options.Set_Contrast(value)],
    [TXT_TINT, Options.Get_Tint(), (value) => Options.Set_Tint(value)],
  ] satisfies [text: number, value: number, Set: (value: number) => void][]).map(([text, value, Set], index) => {
    const slider = Named(new SliderClass(BUTTON_BRIGHTNESS + index, slider_x, slider_y + spacing * index, 140, 10), text)
    slider.Set_Thumb_Size(20)
    slider.Set_Value(value)
    slider.Add_Tail(optionsbtn)
    return { Text: text, Slider: slider, Set }
  })
  Add_Background(optionsbtn, BUTTON_OPTIONS, x, y, w, h)

  const RESET = gauges.length
  const OPTIONS = RESET + 1
  const row = new ButtonsClass([null, null, null, null, resetbtn, optionsbtn], 0)

  let display = true
  let partial = true
  for (;;) {
    yield true
    if (display) {
      Dialog_Box(x, y, w, h)
      Draw_Caption(TXT_VISUAL_CONTROLS, x, y, w)
      display = false
    }
    if (partial) {
      for (const [index, { Text }] of gauges.entries()) {
        Fancy_Text_Print(Text, slider_x - 8, slider_y + index * spacing, CC_GREEN, TBLACK, row.Current === index ? PLAIN | TPF_RIGHT | TPF_BRIGHT_COLOR : GRAD | TPF_RIGHT)
      }
      optionsbtn.Draw_All()
      partial = false
    }

    const input = optionsbtn.Input()
    const gauge = gauges[row.Current]
    let selection: number
    switch (input) {
      case KN_ESC:
        return

      /*
      **	Handle slider and button gadgets
      */
      case KN_LEFT:
      case KN_RIGHT:
        if (gauge !== undefined) {
          gauge.Slider.Bump(input === KN_LEFT)
          gauge.Set(gauge.Slider.Get_Value())
        } else row.Go_To(row.Current === RESET ? OPTIONS : RESET)
        continue

      /*
      **	The two buttons stand side by side, so they are one line.
      */
      case KN_UP:
        row.Go_To(row.Current === 0 ? RESET : Math.min(row.Current - 1, RESET - 1))
        partial = true
        continue

      case KN_DOWN:
        row.Go_To(row.Current >= RESET ? 0 : row.Current + 1)
        partial = true
        continue

      case KN_RETURN:
        selection = row.Current + BUTTON_BRIGHTNESS
        break

      default:
        if (!(input & KN_BUTTON)) continue
        selection = input & ~KN_BUTTON
    }

    if (selection === BUTTON_OPTIONS) return
    if (selection === BUTTON_RESET) {
      for (const { Slider, Set } of gauges) {
        Slider.Set_Value(128)
        Set(128)
      }
    } else if (input !== KN_RETURN) {
      const { Slider, Set } = gauges[selection - BUTTON_BRIGHTNESS]!
      Set(Slider.Get_Value())
    }
  }
}

// The dialog behind the button at the top left and the Escape key: what GOPTIONS.CPP, GAMEDLG.CPP, SOUNDDLG.CPP and VISUDLG.CPP of the
// original offer.

import {
  EventClass_DESTRUCT, EventClass_GAMESPEED, EventClass_Int, EventClass_Type, G, GAME_NORMAL, Load_Alloc_Data, MOUSE_NORMAL, Map, Options, OptionsClass_MAX_SCROLL_SETTING, OptionsClass_MAX_SPEED_SETTING, OutList, Queue_Exit, SDLG_NONE,
  SDLG_SURRENDER, THEME_NONE, THEME_PICK_ANOTHER, TXT_NONE, Theme, WWGetPrivateProfileString, WWWritePrivateProfileInt, WWWritePrivateProfileString,
} from '../../engine/all.ts'
import { Comfort, Set_Comfort } from '../comfort.ts'
import type { PlayerFolder } from './files.ts'
import type { MoviesClass } from './movie.ts'
import { Load_Dialog, Save_Dialog } from './games.ts'
import { Ask, Choice, Labelled, Make, Slider, Tell, type AnswerType } from './panel.ts'

const SPEEDS = OptionsClass_MAX_SPEED_SETTING - 1
const SCROLLS = OptionsClass_MAX_SCROLL_SETTING - 1

/** The written briefing. If there is a film of it, the player is asked for that too. Returns whether he wants it. */
export async function Restate_Mission(is_film: boolean): Promise<boolean> {
  const text = G.BriefingText
  if (is_film) return text === '' || (await Ask('Briefing', [text], [{ Value: 'back', Label: 'Options', IsEscape: true }, { Value: 'film', Label: 'Film' }])) === 'film'
  if (text !== '') await Tell('Briefing', [text])
  return false
}

const MOST = 255

/** What the player sees changes at once: VISUDLG.CPP. */
function Visual_Controls(): HTMLElement[] {
  const Gauges = [
    ['Brightness', Options.Get_Brightness(), (value: number) => Options.Set_Brightness(value)],
    ['Colour', Options.Get_Color(), (value: number) => Options.Set_Color(value)],
    ['Contrast', Options.Get_Contrast(), (value: number) => Options.Set_Contrast(value)],
    ['Tint', Options.Get_Tint(), (value: number) => Options.Set_Tint(value)],
  ] as const
  const sliders = Gauges.map(([, value, changed]) => Slider(value, MOST, changed))
  const reset = Make('button', { type: 'button', onclick: () => sliders.forEach((slider) => {
    slider.value = '128'
    slider.dispatchEvent(new Event('input'))
  }) }, 'Reset the colours')
  return [...Gauges.map(([name], index) => Labelled(name, sliders[index]!)), Labelled('', reset)]
}

/** What the player hears changes at once: SOUNDDLG.CPP. */
function Sound_Controls(): HTMLElement[] {
  const controls = [Labelled('Sound', Slider(Options.Volume, MOST, (value) => Options.Set_Sound_Volume(value, true)))]
  if (Theme.Player === null) return controls

  const names = Array.from({ length: Theme.Max_Themes() }, (_, theme) => theme).filter((theme) => Theme.Is_Allowed(theme))
  const songs = Choice([['', 'None'], ...names.map((theme) => {
    const length = Theme.Track_Length(theme)
    return [String(theme), `${Theme.Full_Name(theme)} (${Math.trunc(length / 60)}:${String(length % 60).padStart(2, '0')})`] as const
  })], String(Theme.What_Is_Playing()))
  songs.addEventListener('change', () => Theme.Queue_Song(songs.value === '' ? THEME_NONE : Number(songs.value)))
  const shuffle = Make('input', { type: 'checkbox', checked: Options.IsScoreShuffle, onchange: () => Options.Set_Shuffle(shuffle.checked) })
  const repeat = Make('input', { type: 'checkbox', checked: Options.IsScoreRepeat, onchange: () => Options.Set_Repeat(repeat.checked) })
  return [
    ...controls,
    Labelled('Music', Slider(Options.ScoreVolume, MOST, (value) => {
      Options.Set_Score_Volume(value)
      // Without music no song begins, also none that is chosen. The original has a button for that.
      if (value === 0) Theme.Stop()
      else if (!Theme.Still_Playing()) Theme.Queue_Song(songs.value === '' ? THEME_PICK_ANOTHER : Number(songs.value))
    })),
    Labelled('Play a song', songs), Labelled('In any order', shuffle), Labelled('Repeat the song', repeat),
  ]
}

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
let full_screen: HTMLInputElement | null = null
document.addEventListener('fullscreenchange', () => {
  if (full_screen !== null) full_screen.checked = Is_Full_Screen()
})

/** Nothing where there is no full screen, as on an iPhone. */
export function Full_Screen_Control(): HTMLElement | '' {
  if (!document.fullscreenEnabled) return ''
  const control = (full_screen = Make('input', { type: 'checkbox', checked: Is_Full_Screen(), onchange: () => void Set_Full_Screen(control.checked) }))
  return Labelled('Full screen', control, keyboard === undefined ? 'Escape ends it, so use space for the options' : '')
}

function Comfort_Controls(): HTMLElement {
  const Switch = (name: keyof typeof Comfort, label: string, note: string): HTMLElement => {
    const box = Make('input', { type: 'checkbox', checked: Comfort[name], onchange: () => Set_Comfort(name, box.checked) })
    return Make('label', { className: 'switch' }, box, Make('span', {}, label, Make('small', {}, note)))
  }
  return Make('fieldset', {}, Make('legend', {}, 'Not in the game of 1995'),
    Switch('IsArrowScroll', 'Arrow keys scroll the map', 'Up and down no longer move the sidebar.'),
    Switch('IsWheelScroll', 'The wheel moves the sidebar', 'The column under the pointer.'),
    Switch('IsMouseHeld', 'The mouse stays in the window', 'For playing beside a second screen. The browser says for a moment that Escape frees the mouse. It also opens these options.'),
    Switch('IsFilmFilled', 'Films without black lines', 'In 1995 every second line stayed black.'),
    Switch('IsPauseAway', 'Pause while another window is in use', 'It is silent then. The click that brings you back gives no order.'))
}

const Sure = async (question: string, yes: string): Promise<boolean> =>
  (await Ask(question, [], [{ Value: 'yes', Label: yes }, { Value: 'no', Label: 'Cancel', IsEscape: true }])) === 'yes'

/** Shows the dialog that the game asked for, while it stands still. */
export async function Special_Dialog(folder: PlayerFolder, movies: MoviesClass): Promise<void> {
  Map.Help_Text(TXT_NONE)
  Map.Override_Mouse_Shape(MOUSE_NORMAL, false)

  if (G.SpecialDialog === SDLG_SURRENDER) {
    if (await Sure('Give up?', 'Give up')) OutList.Add(EventClass_Type(EventClass_DESTRUCT))
  } else await Options_Dialog(folder, movies)

  Map.Revert_Mouse_Shape()
  G.SpecialDialog = SDLG_NONE
}

async function Options_Dialog(folder: PlayerFolder, movies: MoviesClass): Promise<void> {
  const mission = G.GameToPlay === GAME_NORMAL
  const answers: AnswerType<'resume' | 'save' | 'load' | 'briefing' | 'restart' | 'resign' | 'quit'>[] = [
    { Value: 'resume', Label: 'Resume', IsEscape: true }, { Value: 'save', Label: 'Save' }, { Value: 'load', Label: 'Load' },
    ...(mission ? [{ Value: 'briefing', Label: 'Briefing' }, { Value: 'restart', Label: 'Restart' }] as const : [{ Value: 'resign', Label: 'Give up' }] as const),
    { Value: 'quit', Label: 'Leave' },
  ]
  // The speed is a rule of the game, so it changes by an order, and that is carried out when the game goes on.
  let speed = Options.GameSpeed
  for (;;) {
    const speeds = Slider(SPEEDS - speed, SPEEDS)
    const scrolling = Slider(SCROLLS - Options.ScrollRate, SCROLLS)
    const answer = await Ask('Options', [
      Labelled('Speed', speeds), Labelled('Scrolling', scrolling), Full_Screen_Control(), ...Sound_Controls(), ...Visual_Controls(), Comfort_Controls(),
    ], answers)
    Options.ScrollRate = SCROLLS - scrolling.valueAsNumber
    if (SPEEDS - speeds.valueAsNumber !== speed) {
      speed = SPEEDS - speeds.valueAsNumber
      OutList.Add(EventClass_Int(EventClass_GAMESPEED, speed))
    }
    await Save_Settings(folder, speed)
    if (answer === 'resume') return
    if (answer === 'briefing') {
      const film = [G.BriefMovie, G.ActionMovie].find((name) => movies.Has(name))
      if (!(await Restate_Mission(film !== undefined))) continue
      await movies.Play(film!)
      Map.Flag_To_Redraw(true)
      Theme.Queue_Song(THEME_PICK_ANOTHER)
      return
    }
    if (answer === 'save') await Save_Dialog()
    if (answer === 'load' && (await Load_Dialog())) return
    if (answer === 'restart' && (await Sure('Start this mission again?', 'Restart'))) {
      G.PlayerRestarts = true
      return
    }
    if (answer === 'resign' && (await Sure('Give up?', 'Give up'))) {
      OutList.Add(EventClass_Type(EventClass_DESTRUCT))
      return
    }
    if (answer === 'quit' && (await Sure('Leave the game?', 'Leave'))) {
      Queue_Exit()
      return
    }
  }
}

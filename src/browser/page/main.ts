// The page on which a person plays: files, menu, game and what comes between two missions.

import {
  FADE_PALETTE_FAST, FADE_PALETTE_MEDIUM, FADE_PALETTE_SLOW, Frame, G, GAME_NORMAL, HOUSE_BAD, HOUSE_GOOD, Init_Game, Is_Available, KN_ESC, Keyboard, Load_Alloc_Data, Load_Game, Main_Game, Map,
  NUMFAMENAMES, Next_Mission, Next_Scenario_Name, Play_Again, Queue_First_Song, Save_Game, Set_Jurassic, ScenarioStatics, SoundQueue, THEME_AOI, THEME_MAP1, THEME_NONE, TIMER_MINUTE, TXT_CANCEL,
  TXT_CD_DIALOG_2, TXT_NO, TXT_OK, TXT_RESTARTING, TXT_SCENARIO_LOST, TXT_SCENARIO_WON, TXT_TO_REPLAY, TXT_UNABLE_READ_SCENARIO, TXT_YES, Text_String, Theme, sprintf, type Fame,
} from '../../engine/all.ts'
import { Is_Paused } from '../comfort.ts'
import { Forget_Dialog } from '../draw/dialog.ts'
import { Victory } from '../draw/ending.ts'
import { Restate_Mission, Special_Dialog } from '../draw/goptions.ts'
import { Choose_Side, type ScreenStage } from '../draw/intro.ts'
import { Map_Selection } from '../draw/mapsel.ts'
import { Message_Box } from '../draw/msgbox.ts'
import { Announce, Fade_To, Multi_Score_Screen, Score_Screen, type Screen } from '../draw/score.ts'
import { BlackPalette, Draw, GamePalette, HiddenPage, Set_Palette, VisiblePage } from '../draw/shared.ts'
import { Attach_Input } from '../input.ts'
import { ColorCycle } from '../remap-palette.ts'
import { Change_Files, Choose_Files } from './choose.ts'
import { ControlsClass, Is_Of_Controls } from './controls.ts'
import { PlayerFolder } from './files.ts'
import { MoviesClass } from './movie.ts'
import { Go_Back, Keep_By_Itself, Keep_From_Now_On, Keep_In_Play, Kept_Times, Remember_Unplayed, Take_In_Left } from './games.ts'
import { LoopClass } from './loop.ts'
import { Introduction, Is_Jurassic, List_Missions, Select_Game, Show_Title, type GameChoice } from './menu.ts'
import { Is_Introduction_Due, Options_Stage } from './options.ts'
import { Ask, Make, Tell } from './panel.ts'
import { Skirmish_Dialog } from './skirmish.ts'
import { PageSound } from './sound.ts'
import { Keep_For_Good } from './storage.ts'
import { ViewClass } from './view.ts'

/** Set by tools/page.ts --files: an address with the game's files, or nothing. */
declare const FILES_ADDRESS: string
/** Whether tools/page.ts --serve made this page, for whoever works on it. */
declare const DEVELOPMENT: boolean

const canvas = document.querySelector('canvas')!
const folder = new PlayerFolder()
const cycle = new ColorCycle()
const controls = new ControlsClass()
const loop = new LoopClass(() => {
  sound.Call_Back()
  controls.Update(loop.IsPointing && !loop.IsRunning)
  if (!loop.IsRunning) return
  if (!loop.IsFlashing) cycle.Cycle(GamePalette, loop.TickCount)
  if (loop.TickCount % (2 * TIMER_MINUTE) === 0) Keep_In_Play()
})
const sound = new PageSound(() => loop.TickCount)
const Play_Sample = (name: string, volume: number): void => sound.Play(name, volume)
/** Shows a screen or a dialog to its end. The player has the keys and the mouse. */
const Show = <T>(screen: Screen<T>): Promise<T> => With_Input(() => loop.Show(screen)).finally(() => {
  Forget_Dialog()
  controls.Update(false)
})
const movies = new MoviesClass(folder, sound, Show)

/** What the screens between two missions get from the page. */
const stage: ScreenStage = {
  Play_Sample,
  Is_Sample_Playing: (name) => sound.Is_Playing(name),
  Stop_Sample: (name) => sound.Stop(name),
  Has_Movie: (name) => movies.Has(name),
  Play_Movie: (name, options) => movies.Play_Movie(name, options),
  *Score_Screen() {
    const fame = Read_Fame()
    yield* Score_Screen(fame, Play_Sample)
    try {
      localStorage.setItem(FAME, JSON.stringify(fame))
    } catch {} // The player lets this page keep nothing.
  },
}

/** Where the browser keeps the best scores. */
const FAME = 'tiberian-dawn-ts fame'

async function Main(): Promise<void> {
  Draw.InMainLoop = false
  await folder.Load().catch(() => {}) // A browser that keeps nothing asks for the files each time.
  if (FILES_ADDRESS !== '') await folder.Fetch(FILES_ADDRESS).catch(console.error)
  await Choose_Files(folder)
  Read_Files()
  void Take_In_Left()
  void Keep_For_Good()
  document.querySelector('#loading')!.remove()

  const view = new ViewClass(canvas, controls.Element)
  const Picture = (now: number): void => {
    if (loop.IsPaused !== Is_Paused()) {
      loop.IsPaused = !loop.IsPaused
      document.body.classList.toggle('paused', loop.IsPaused)
      sound.Hold(loop.IsPaused)
    }
    // Many screens show more than 60 pictures a second, and the pointer follows the hand in each.
    try {
      if (loop.Advance(now) || (loop.IsPointing && view.HasMoved)) view.Show(loop.IsPointing)
    } catch (error) {
      if (!loop.Fail(error)) throw error
    }
    requestAnimationFrame(Picture) // Last, so that an error of which nobody hears ends it.
  }
  requestAnimationFrame(Picture)
  document.addEventListener('visibilitychange', () => {
    sound.Hold(document.hidden || Is_Paused())
    if (document.hidden && !failed) void Keep_By_Itself(true)
  })
  addEventListener('pagehide', () => void (failed || Keep_By_Itself(true))) // One that was hidden closes. Others may have thrown away what it saved then.
  // Held down, as browsers ask for to leave the full screen, Escape would open and close the options all the time.
  addEventListener('keydown', (event) => {
    if (!event.repeat || event.key !== 'Escape') return
    event.preventDefault()
    event.stopImmediatePropagation()
  }, { capture: true })
  // Where the browser does not lend it to the page, the Escape key ends the full screen and does nothing else. The player asked for the options with it, or for the end of a film.
  document.addEventListener('fullscreenchange', () => void (document.fullscreenElement === null && (loop.IsRunning || sound.InMovie) && Keyboard.Put_Key_Message(KN_ESC)))
  addEventListener('beforeunload', (event) => {
    if (!G.GameActive || failed) return
    void Keep_By_Itself(true) // For what comes later Chrome gives half a second, and in that a slow machine has saved nothing.
    event.preventDefault() // The browser asks whether the player means it.
  })

  if (DEVELOPMENT) Object.assign(window, { Engine: await import('../../engine/all.ts'), loop, folder })

  document.body.classList.add('in-game')
  if (await Title()) await Campaign({ Name: null, Difficulty: 1 })
  for (;;) {
    document.body.classList.remove('in-game')
    await loop.Show(Show_Title())
    const choice = await Show(Select_Game(movies))
    if (choice === 'files') {
      const change = await Change_Files(folder)
      if (change === 'none') return location.reload()
      if (change === 'new') Read_Files()
      continue
    }
    if (choice === 'skirmish') {
      await Skirmishes()
      continue
    }
    document.body.classList.add('in-game')
    if (choice === 'intro') await Show(Introduction(movies))
    else if (choice === 'loaded') {
      Theme.Pending = THEME_NONE // In a mission another song begins here.
      Theme.Queue_Song(THEME_AOI)
      if (G.Waits !== 'scored') await Appear(FADE_PALETTE_MEDIUM)
      await Play()
    } else await Campaign(choice)
  }
}

async function Campaign(choice: GameChoice): Promise<void> {
  document.body.classList.add('in-game')
  if (await Start(choice)) await Play()
}

/** At the start, and again when the player adds files. The page does not start again for that, or it would lose the films that no browser keeps. */
function Read_Files(): void {
  if (!Init_Game(folder)) throw new Error('A MIX file is damaged.')
  Remember_Unplayed()
  sound.Start_Music()
  List_Missions()
}

/**
 * The film at the start, each time the page is opened. The first time it is the introduction, behind which the player chooses his side at once: then this returns
 * true. In the original nothing ends that one. Here Escape does, and leads to the menu.
 */
async function Title(): Promise<boolean> {
  const { Films } = folder
  if (Films.IsWaiting || !(await sound.Is_Allowed())) {
    const text = Films.IsWaiting
      ? 'The films are on your disk, and your browser asks you whether this page may read them again.'
      : 'The game begins with a film and music, and browsers let no page make a sound before the first click.'
    GamePalette.set(Load_Alloc_Data('TEMPERAT.PAL')!)
    await Show(In_The_Dark(Message_Box(text, ['Start'], 'Command & Conquer')))
    // Whoever closes the box with the Escape key has not clicked, and goes on to the menu.
    if (Films.IsWaiting) await Films.Ask_Browser().catch(console.warn)
  }
  if (!(await sound.Is_Allowed())) return false
  if (!movies.Has('INTRO2') || !Is_Introduction_Due(folder)) {
    await movies.Play('LOGO')
    return false
  }
  await movies.Play('INTRO2', { preserve: true, clrscrn: false })
  return !movies.IsBrokenOut
}

/** A box where nothing else is to be seen, in the colours of a mission. */
function* In_The_Dark<T>(box: Screen<T>): Screen<T> {
  const { InMainLoop } = Draw
  Draw.InMainLoop = true
  VisiblePage.Clear()
  Set_Palette(GamePalette)
  const answer = yield* box
  VisiblePage.Clear()
  Draw.InMainLoop = InMainLoop
  return answer
}

/** Loads a mission. The engine draws its map and starts its song at once, but its films come first, and until then nothing changes for the player. */
function Load<T>(mission: () => T): T {
  const seen = VisiblePage.Buffer.slice()
  const player = Theme.Player
  Draw.InMainLoop = false
  Theme.Player = null
  const result = mission()
  Theme.Player = player
  VisiblePage.Buffer.set(seen)
  return result
}

/** One after the other, until the player goes back to the menu. Behind a game on the network the original goes to the dialog of the next one too. */
async function Skirmishes(): Promise<void> {
  while (await Show(Skirmish_Dialog())) {
    document.body.classList.add('in-game')
    G.CustomSeed = New_Seed()
    Theme.Fade_Out()
    if (Load(() => Main_Game(null, 1))) {
      await Begin(FADE_PALETTE_MEDIUM, false)
      await Play()
    } else await Show(In_The_Dark(Message_Box(TXT_UNABLE_READ_SCENARIO)))
    document.body.classList.remove('in-game')
    Theme.Queue_Song(THEME_MAP1)
    await loop.Show(Show_Title())
  }
}

/** The original takes it from the clock. */
const New_Seed = (): number => 1 + Math.floor(Math.random() * 0x7ffe)

/** Returns whether the game is there. */
async function Start({ Name, Difficulty }: GameChoice): Promise<boolean> {
  G.CustomSeed = New_Seed()
  Theme.Fade_Out()
  const is_jurassic = Name !== null && Is_Jurassic(Name)
  if (Name === null || is_jurassic) {
    Set_Jurassic(is_jurassic) // Before the dinosaurs no film follows the choice.
    await Show(Choose_Side(stage))
  }
  const name = Name ?? (G.Whom === HOUSE_BAD ? 'SCB01EA' : 'SCG01EA')
  if (Load(() => Main_Game(name, Difficulty))) {
    // Whoever chooses the side sees this film there.
    await Begin(FADE_PALETTE_MEDIUM, false, Name === 'SCG01EA' ? [G.BriefMovie] : [])
    return true
  }
  await Show(In_The_Dark(Message_Box(TXT_UNABLE_READ_SCENARIO)))
  return false
}

/** The loop of Main_Game, from one dialog to the next until the player leaves. */
async function Play(): Promise<void> {
  // From one dialog to the next the player keeps the mouse.
  await With_Input(async () => {
    while (G.GameActive) {
      Draw.InMainLoop = true
      Set_Palette(GamePalette) // A game that was loaded may have others.
      await Play_On().catch(Stopped_By)
    }
  })
  Draw.InMainLoop = false
  Theme.Fade_Out()
  await loop.Show(Silence()) // "Battle control terminated."
  await loop.Show(Fade_To(BlackPalette, FADE_PALETTE_SLOW))
  VisiblePage.Clear()
}

/** To the next dialog. */
async function Play_On(): Promise<void> {
  // A game may have been saved by itself behind its end.
  switch (G.Waits || (await With_Input(() => loop.Run()))) {
    case 'dialog':
      setTimeout(() => void Keep_By_Itself(), 50) // The dialog is there by then, and the game stands still.
      return Show(Special_Dialog(Options_Stage(folder, movies)))
    case 'restarted':
      await Show(Message_Box(TXT_RESTARTING, []))
      return Begin(FADE_PALETTE_MEDIUM, true)
    case 'won':
      return Won()
    case 'scored':
      return Scored()
    case 'lost':
      return Lost()
    case 'over':
      if (G.GameToPlay !== GAME_NORMAL) await Skirmish_Over()
  }
}

/** An error in the game. It goes on from where it was saved, or ends. */
async function Stopped_By(error: unknown): Promise<void> {
  failed = true // What is left of the game is not saved over the last good state.
  console.error(error)
  const Ago = (time: number): string => {
    const seconds = Math.max(1, Math.round((Date.now() - time) / 1000))
    const [count, unit] = seconds < 100 ? [seconds, 'second'] : [Math.round(seconds / 60), 'minute']
    return `${count} ${unit}${count === 1 ? '' : 's'}`
  }
  const times = Kept_Times()
  const answer = await Ask('The game stopped', [
    'There is a fault in this page, and the game cannot go on from here.', ...(times.length > 0 ? [' It was saved by itself, and can go on from there.'] : []), Report(error),
  ], [...times.map((time) => ({ Value: String(time), Label: `Go on from ${Ago(time)} ago` })), { Value: 'leave', Label: 'Leave the game' }])
  Go_Back(answer === 'leave' ? null : Number(answer))
  failed = false
}

/** With these numbers and the player's clicks the error comes again. */
function Report(error: unknown): HTMLElement {
  const where = G.CustomSeed === 0 ? '' : `${G.ScenarioName}, seed ${G.CustomSeed}, tick ${Frame}\n\n`
  // Chromium has the message in the stack too, the others do not.
  const lines = error instanceof Error ? (error.stack ?? '').replace(String(error), '').trim().split('\n').slice(0, 20) : []
  return Make('details', {}, Make('summary', {}, 'For whoever mends it'), [`${where}${error}`, ...lines].join('\n'))
}

/**
 * A mission is loaded, and has asked for its films. They come after those in `before`. Behind them stands the briefing as text for whoever has no film of it, unless
 * a mission of the campaign is played `again`, and then the map appears.
 */
async function Begin(time: number, again: boolean, before: readonly string[] = []): Promise<void> {
  Keep_From_Now_On()
  const films = [...before, ...SoundQueue.flatMap((request) => (request.What === 'Play_Movie' ? [request.name] : []))]
  SoundQueue.length = 0
  Theme.Pending = THEME_NONE // The song of the mission comes behind them.
  // The song of a mission begins with this one, and in the others behind the films.
  const is_song = G.TransitTheme !== THEME_NONE && films.at(-1) === G.ActionMovie
  for (const name of films) {
    const preserve = G.PreserveVQAScreen !== 0
    G.PreserveVQAScreen = 0
    await movies.Play(name, { preserve, theme: is_song && name === G.ActionMovie ? G.TransitTheme : THEME_NONE })
  }
  const is_asked = ScenarioStatics.Message !== null // An additional mission shows its briefing each time.
  ScenarioStatics.Message = null
  if ((is_asked || !again) && G.GameToPlay === GAME_NORMAL && !movies.Has(G.BriefMovie)) await Show(In_The_Dark(Restate_Mission(false)))
  if (!is_song) Queue_First_Song()

  await Appear(time)
}

/** The map comes out of the dark. */
async function Appear(time: number): Promise<void> {
  await loop.Show(Fade_To(BlackPalette, FADE_PALETTE_MEDIUM))
  HiddenPage.Clear()
  VisiblePage.Clear()
  Map.Flag_To_Redraw(true)
  Map.Render()
  await loop.Show(Fade_To(GamePalette, time))
}

/** The keys and the mouse belong to the game while it runs, and not to the page. */
async function With_Input<T>(what: () => Promise<T>): Promise<T> {
  Keyboard.Clear()
  if (document.body.classList.contains('playing')) return what()
  const Detach = Attach_Input(canvas, Keyboard, Is_Of_Controls)
  document.body.classList.add('playing')
  try {
    return await what()
  } finally {
    document.body.classList.remove('playing')
    Detach()
    Keyboard.Held.clear()
    Keyboard.Clear()
  }
}

/** The game stands still until nobody speaks any more. */
function* Silence(): Screen {
  while (sound.Is_Speaking()) yield
}

const Say_The_End = (text: number): Promise<void> => loop.Show(Announce(text, () => sound.Is_Speaking()))

/** What Do_Win shows, up to the map. */
async function Won(): Promise<void> {
  await Show(Victory(stage, () => sound.Is_Speaking()))
  if (G.Waits === 'won') await Go_On()
}

/** The map, and the mission behind it. Whoever closes the page on the map comes back to it, and not to the score, or that would stand twice among the best. */
async function Scored(): Promise<void> {
  await Show(Map_Selection(Play_Sample))
  await Go_On()
}

async function Go_On(): Promise<void> {
  const name = Next_Scenario_Name()
  if (name !== null && !(await Is_Disc_There(name))) {
    G.GameActive = false
    return
  }
  Load(Next_Mission)
  if (G.GameActive) await Begin(FADE_PALETTE_FAST, false)
}

/** The first mission of each side is on both discs, and the others are not. For those the original asks for the disc: Force_CD_Available. False when the player leaves instead. */
async function Is_Disc_There(mission: string): Promise<boolean> {
  while (!Is_Available(`${mission}.INI`)) {
    void Keep_By_Itself()
    const disc = mission.startsWith('SCG') ? 0 : 1
    if ((await Show(In_The_Dark(Message_Box(sprintf(Text_String(TXT_CD_DIALOG_2), disc + 1, ['GDI', 'NOD'][disc]!), [TXT_OK, TXT_CANCEL])))) === 1) return false
    const change = await Change_Files(folder)
    if (change === 'none') location.reload()
    if (change !== 'new') continue
    // The engine begins anew with the new files, and the game goes on in it.
    const game = Save_Game()
    Read_Files()
    Load_Game(game)
  }
  return true
}

/** The best scores, which the original keeps in HALLFAME.DAT. */
function Read_Fame(): Fame[] {
  try {
    const kept = localStorage.getItem(FAME)
    if (kept !== null) return JSON.parse(kept) as Fame[]
  } catch {}
  return Array.from({ length: NUMFAMENAMES }, () => ({ name: '', score: 0, level: 0 }))
}

async function Lost(): Promise<void> {
  await Say_The_End(TXT_SCENARIO_LOST)
  await movies.Play(G.LoseMovie)
  const answer = await Show(In_The_Dark(Message_Box(TXT_TO_REPLAY, [TXT_YES, TXT_NO])))
  Load(() => Play_Again(answer === 0))
  if (G.GameActive) await Begin(FADE_PALETTE_FAST, true)
}

async function Skirmish_Over(): Promise<void> {
  if (loop.IsLeft) return
  await Say_The_End(loop.IsWon ? TXT_SCENARIO_WON : TXT_SCENARIO_LOST)
  await Show(Multi_Score_Screen(Play_Sample))
}

/** An error outside of a game. */
async function Failed(error: unknown): Promise<void> {
  console.error(error)
  failed = true
  await Tell('Something went wrong', ['There is a fault in this page.', Report(error)], 'Start again')
  location.reload()
}

let failed = false
addEventListener('error', ({ error }) => void (loop.Fail(error) || Failed(error)))
Main().catch(Failed)

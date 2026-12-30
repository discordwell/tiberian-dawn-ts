// The page on which a person plays: files, menu, game and what comes between two missions.

import {
  FADE_PALETTE_FAST, FADE_PALETTE_MEDIUM, FADE_PALETTE_SLOW, Frame, G, GAME_NORMAL, HOUSE_BAD, HOUSE_GOOD, Init_Game, KN_ESC, Keyboard, Main_Game, Map, NUMFAMENAMES, Next_Mission,
  Options, Play_Again, Queue_First_Song, STRUCT_AIRSTRIP, SoundQueue, Special, THEME_NONE, TIMER_MINUTE, TXT_SCENARIO_LOST, TXT_SCENARIO_WON, Theme, type Fame,
} from '../../engine/all.ts'
import { Is_Paused } from '../comfort.ts'
import { GDI_Ending, Nod_Ending } from '../draw/ending.ts'
import { Choose_Side, type ScreenStage } from '../draw/intro.ts'
import { Map_Selection } from '../draw/mapsel.ts'
import { Manage_Messages } from '../draw/msglist.ts'
import { Announce, Fade_To, Multi_Score_Screen, Score_Screen, type Screen } from '../draw/score.ts'
import { BlackPalette, Draw, GamePalette, HiddenPage, Set_Palette, VisiblePage } from '../draw/shared.ts'
import { Attach_Input } from '../input.ts'
import { ColorCycle } from '../remap-palette.ts'
import { Change_Files, Choose_Files } from './choose.ts'
import { PlayerFolder } from './files.ts'
import { MoviesClass } from './movie.ts'
import { Go_Back, Keep_By_Itself, Keep_From_Now_On, Keep_In_Play, Kept_Times, Load_Dialog, Remember_Unplayed, Take_In_Left } from './games.ts'
import { LoopClass } from './loop.ts'
import { Introduction, List_Missions, Main_Menu, Show_Title, type GameChoice } from './menu.ts'
import { Restate_Mission, Special_Dialog } from './options.ts'
import { Ask, Make, Tell } from './panel.ts'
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
const loop = new LoopClass(() => {
  sound.Call_Back()
  if (loop.IsRunning) Manage_Messages(loop.TickCount)
  if (loop.IsRunning && Options.IsPaletteScroll) cycle.Cycle(GamePalette, loop.TickCount)
  if (loop.IsRunning && loop.TickCount % (2 * TIMER_MINUTE) === 0) Keep_In_Play()
})
const sound = new PageSound(() => loop.TickCount)
const Play_Sample = (name: string, volume: number): void => sound.Play(name, volume)
const movies = new MoviesClass(folder, sound, (screen) => With_Input(() => loop.Show(screen)))

/** Where the browser keeps the best scores. */
const FAME = 'red-alert-ts fame'

async function Main(): Promise<void> {
  await folder.Load().catch(() => {}) // A browser that keeps nothing asks for the files each time.
  if (FILES_ADDRESS !== '') await folder.Fetch(FILES_ADDRESS).catch(console.error)
  await Choose_Files(folder)
  Read_Files()
  void Take_In_Left()
  void Keep_For_Good()
  document.querySelector('#loading')!.remove()

  const view = new ViewClass(canvas)
  const Picture = (now: number): void => {
    if (loop.IsPaused !== Is_Paused()) {
      loop.IsPaused = !loop.IsPaused
      document.body.classList.toggle('paused', loop.IsPaused)
      sound.Hold(loop.IsPaused)
    }
    // Many screens show more than 60 pictures a second, and the pointer follows the hand in each.
    try {
      if (loop.Advance(now) || (loop.IsPointing && view.Pointer.HasMoved)) view.Show(loop.TickCount, loop.IsPointing)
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
  // Held down, as browsers ask for to leave the full screen, Escape would open and close the options all the time. So would the space key.
  addEventListener('keydown', (event) => {
    if (!event.repeat || (event.key !== 'Escape' && !(event.key === ' ' && event.target instanceof HTMLButtonElement))) return
    event.preventDefault()
    event.stopImmediatePropagation()
  }, { capture: true })
  // Where the browser does not lend it to the page, the Escape key ends the full screen and does nothing else. The player asked for the options with it, or for the end of a film.
  document.addEventListener('fullscreenchange', () => void (document.fullscreenElement === null && (loop.IsRunning || sound.InMovie) && Keyboard.Put_Key_Message(KN_ESC)))
  addEventListener('beforeunload', (event) => void (G.GameActive && !failed && event.preventDefault())) // Or the game would be lost.

  if (DEVELOPMENT) Object.assign(window, { Engine: await import('../../engine/all.ts'), loop, folder })

  await Title()
  for (;;) {
    document.body.classList.remove('in-game')
    const choice = await Main_Menu(folder, movies)
    if (choice === 'files') {
      const change = await Change_Files(folder)
      if (change === 'none') return location.reload()
      if (change === 'new') Read_Files()
      continue
    }
    document.body.classList.add('in-game')
    if (choice === 'credits') {
      await Credits()
      Theme.Queue_Song(THEME_NONE)
    } else if (choice === 'intro') {
      for (const name of Intro) await movies.Play(name)
    } else if (choice === 'load') {
      if (await Load_Dialog()) await Play()
    } else if (await Start(choice)) await Play()
  }
}

/** At the start, and again when the player adds files. The page does not start again for that, or it would lose the films that no browser keeps. */
function Read_Files(): void {
  if (!Init_Game(folder)) throw new Error('A MIX file is damaged.')
  Remember_Unplayed()
  sound.Start_Music()
  List_Missions()
}

/** The film at the start, each time the page is opened. The Windows version has it in 640 by 400, the DOS version in 320 by 200. */
async function Title(): Promise<void> {
  const { Films } = folder
  const names = [VQ_REDINTRO, VQ_TITLE] as const
  const Is_There = (): boolean => names.some((name) => movies.Has(name))
  if (Films.IsWaiting || (Is_There() && !(await sound.Is_Allowed()))) {
    await Tell('The game is ready', [
      Films.IsWaiting ? 'The films are on your disk, and your browser asks you whether this page may read them again.' : 'It begins with a film, and browsers let no page make a sound before the first click.',
    ], 'Start')
    // Whoever closes the box with the Escape key has not clicked, and goes on to the menu.
    if (Films.IsWaiting) await Films.Ask_Browser().catch(console.warn)
  }
  if (!Is_There() || !(await sound.Is_Allowed())) return
  for (const name of names) if (await movies.Play(name)) return
}

/** Returns whether the game is there. */
async function Start(choice: GameChoice): Promise<boolean> {
  // The original takes the seed from the clock.
  G.CustomSeed = 1 + Math.floor(Math.random() * 0x7ffffffe)
  if (Main_Game(choice.Name, choice.Difficulty)) {
    await Begin(false, FADE_PALETTE_MEDIUM)
    return true
  }
  await Tell('This mission does not load', [])
  return false
}

/** The loop of Main_Game, from one dialog to the next until the player leaves. */
async function Play(): Promise<void> {
  while (G.GameActive) {
    GamePalette.Set() // A game that was loaded may have others.
    await Play_On().catch(Stopped_By)
  }
  Theme.Queue_Song(THEME_NONE)
}

/** To the next dialog. */
async function Play_On(): Promise<void> {
  // A game may have been saved by itself behind its end.
  const why = Scen.Waits || (await With_Input(() => loop.Run()))
  await Play_Films()
  switch (why) {
    case 'dialog':
      setTimeout(() => void Keep_By_Itself(), 50) // The dialog is there by then, and the game stands still.
      return Special_Dialog(folder, movies)
    case 'restarted':
      return Begin(true, FADE_PALETTE_MEDIUM)
    case 'won':
      return Won()
    case 'lost':
      return Lost()
    case 'over':
      if (Session.Type !== GAME_NORMAL) await Skirmish_Over()
  }
}

/** The films for which triggers asked in the last tick. What it let be heard behind a film comes after it. */
async function Play_Films(): Promise<void> {
  for (let request = SoundQueue[0]; request?.What === 'Play_Movie'; request = SoundQueue[0]) {
    SoundQueue.shift()
    await movies.Play(request.name)
    sound.Call_Back()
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
  const where = G.CustomSeed === 0 ? '' : `${Scen.ScenarioName}, seed ${G.CustomSeed}, tick ${Frame}\n\n`
  // Chromium has the message in the stack too, the others do not.
  const lines = error instanceof Error ? (error.stack ?? '').replace(String(error), '').trim().split('\n').slice(0, 20) : []
  return Make('details', {}, Make('summary', {}, 'For whoever mends it'), [`${where}${error}`, ...lines].join('\n'))
}

/**
 * A mission is loaded. Its films come, but not when it is played `again`, and the briefing as text where no film of it plays. Then its map appears. For
 * a player without these films the map comes first, and the briefing on top of it. The maps of skirmishes hold films and briefings of other missions, which
 * nobody is to see.
 */
async function Begin(again: boolean, time: number): Promise<void> {
  Keep_From_Now_On()
  const mission = Session.Type === GAME_NORMAL
  const films = mission && !again && [Scen.IntroMovie, Scen.BriefMovie, Scen.ActionMovie].some((name) => movies.Has(name))
  if (films) {
    Theme.Queue_Song(THEME_NONE)
    SeenBuff.Clear()
    await movies.Play(Scen.IntroMovie)
    if (!(await movies.Play(Scen.BriefMovie))) await Restate_Mission(false)
    await movies.Play(Scen.ActionMovie)
    Queue_First_Song(true)
    Map.Flag_To_Redraw(true)
    Map.Render()
  }
  await loop.Show(Fade_To(GamePalette, time))
  if (!films && mission && !movies.Has(Scen.BriefMovie)) await Restate_Mission(false)
}

/** The keys and the mouse belong to the game while it runs, and not to the page. */
async function With_Input<T>(what: () => Promise<T>): Promise<T> {
  Keyboard.Clear()
  const Detach = Attach_Input(canvas, Keyboard)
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

const Credits = (): Promise<void> => With_Input(() => loop.Show(Show_Who_Was_Responsible()))

const Say_The_End = (text: number): Promise<void> => loop.Show(Announce(text, () => sound.Is_Speaking()))

async function Won(): Promise<void> {
  if (!Scen.IsSkipScore || G.AntsEnabled) await Say_The_End(TXT_SCENARIO_WON)
  await movies.Play(Scen.WinMovie)
  Scen.WinMovie = VQ_NONE // As with the score below.
  if (!Scen.IsSkipScore) {
    const fame = Read_Fame()
    await With_Input(() => loop.Show(Score_Screen(fame, Play_Sample)))
    try {
      localStorage.setItem(FAME, JSON.stringify(fame))
    } catch {} // The player lets this page keep nothing.
    Scen.IsSkipScore = true // Whoever closes the page now and comes back has the map before him, and not the same score a second time.
  }
  if (Scen.IsEndOfGame && !Scen.IsOneTimeOnly) {
    await movies.Play(G.PlayerPtr!.ActLike === HOUSE_USSR ? VQ_SOVFINAL : VQ_ALLYEND)
    await Credits()
  }
  const chosen = Scen.IsOneTimeOnly || Scen.IsEndOfGame || Scen.IsNoMapSel || G.AntsEnabled
  Next_Mission(chosen ? 0 : await With_Input(() => loop.Show(Map_Selection(Play_Sample))))
  if (G.GameActive) await Begin(false, FADE_PALETTE_FAST)
}

/** The best scores, which the original keeps in HALLFAME.DAT. */
function Read_Fame(): Fame[] {
  try {
    const kept = localStorage.getItem(FAME)
    if (kept !== null) return JSON.parse(kept) as Fame[]
  } catch {}
  return Array.from({ length: NUMFAMENAMES }, () => ({ name: '', score: 0, level: 0, side: 0 }))
}

async function Lost(): Promise<void> {
  await Say_The_End(TXT_SCENARIO_LOST)
  await movies.Play(Scen.LoseMovie)
  const again = await Ask('Play this mission again?', [], [{ Value: 'yes', Label: 'Yes' }, { Value: 'no', Label: 'No' }])
  Play_Again(again === 'yes')
  if (G.GameActive) await Begin(true, FADE_PALETTE_FAST)
}

async function Skirmish_Over(): Promise<void> {
  if (loop.IsLeft) return
  await Say_The_End(loop.IsWon ? TXT_SCENARIO_WON : TXT_SCENARIO_LOST)
  await With_Input(() => loop.Show(Multi_Score_Screen(Play_Sample)))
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

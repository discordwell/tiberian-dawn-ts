// The way through the main menu, with what the page adds to it, and the introduction behind one of its entries: Select_Game of INIT.CPP.

import {
  FADE_PALETTE_MEDIUM, Is_Available, Keyboard, Load_Alloc_Data, MPlayerScenarios, THEME_MAP1, THEME_NONE, TIMER_SECOND, TXT_BONUS_MISSIONS, TXT_INTRO, TXT_LOAD_MISSION, TXT_MISSION_DESCRIPTION,
  TXT_NEW_MISSIONS, TXT_START_NEW_GAME, Theme,
} from '../../engine/all.ts'
import { Load_Uncompress } from '../../formats/cps.ts'
import { Load_Dialog } from '../draw/loaddlg.ts'
import { Load_Title_Screen, Main_Menu, Mission_Dialog, type MenuEntry } from '../draw/menus.ts'
import { Fade_To, type Screen } from '../draw/score.ts'
import { BlackPalette, Palette, SeenBuff, SysMemPage, VisiblePage } from '../draw/shared.ts'
import { Kept_Games, Mission_Name } from './games.ts'
import type { MoviesClass } from './movie.ts'
import { Difficulty, DifficultyButtons, More_Options, Version } from './options.ts'

export interface GameChoice {
  /** Such as SCG01EA, or null for a new campaign: then the player chooses the side. */
  readonly Name: string | null
  /** 0 easy, 1 normal, 2 hard. */
  readonly Difficulty: number
}

export const Is_Jurassic = (mission: string): boolean => mission.startsWith('SCJ')

/** The letter in the names of the missions: GDI, Nod and the dinosaurs. Those were hidden: the program of 1995 wanted a secret word when it was started. */
const SIDES = 'GBJ'
/** The missions of the additional discs begin with this number, and those of the bonus with that one. */
const EXPANSION = 20
const BONUS = 60

interface MissionType {
  /** Such as SCG01EA. */
  readonly Name: string
  readonly Number: number
}

let missions: readonly MissionType[] = []
/** Looks for the missions in the player's files, once the engine has read them. */
export function List_Missions(): void {
  const found: MissionType[] = []
  for (const side of SIDES) {
    for (let number = 1; number < 100; number++) {
      for (const direction of 'EW') {
        for (const variation of 'ABCD') {
          const name = `SC${side}${String(number).padStart(2, '0')}${direction}${variation}`
          if (Is_Available(`${name}.INI`)) found.push({ Name: name, Number: number })
        }
      }
    }
  }
  missions = found
}

/** The picture behind the menu, out of the dark. */
export function* Show_Title(): Screen {
  Load_Title_Screen()
  yield* Fade_To(Palette, FADE_PALETTE_MEDIUM)
}

/** The original gives the additional missions a list, and here all of them have one. */
function* Choose_Mission(list: readonly MissionType[], caption: number | string): Screen<GameChoice | null> {
  let level: DifficultyButtons | null = null
  const choice = yield* Mission_Dialog(list.map(({ Name }) => Mission_Name(Name)), caption, {
    Add: (commands, x, y, w) => void (level = new DifficultyButtons(210, x + ((w - 184) >> 1), y, commands)),
    Act: (id) => level?.Act(id),
  })
  return choice === null ? null : { Name: list[choice]!.Name, Difficulty: Difficulty.Level }
}

type Choice = GameChoice | 'loaded' | 'skirmish' | 'files' | 'intro'

/** The main menu and the dialogs behind its entries, until the player has chosen what the page has to do. */
export function* Select_Game(movies: MoviesClass): Screen<Choice> {
  Theme.Pending = THEME_NONE // What was to come next is of the game that is over.
  Theme.Queue_Song(THEME_MAP1)

  type Entry = MenuEntry & { Choose(): Screen<Choice | null> }
  const Now = (choice: Choice): (() => Screen<Choice>) => function* () { return choice }
  const expansion = missions.filter(({ Number }) => Number >= EXPANSION && Number < BONUS)
  const bonus = missions.filter(({ Number }) => Number >= BONUS)
  // The original has the games on the network and over the Internet too, and an entry that ends it.
  const entries: Entry[] = [
    ...(expansion.length > 0 ? [{ Text: TXT_NEW_MISSIONS, Choose: () => Choose_Mission(expansion, TXT_MISSION_DESCRIPTION) }] : []),
    { Text: TXT_START_NEW_GAME, *Choose() { return { Name: null, Difficulty: Difficulty.Level } } },
    ...(bonus.length > 0 ? [{ Text: TXT_BONUS_MISSIONS, Choose: () => Choose_Mission(bonus, TXT_BONUS_MISSIONS) }] : []),
    { Text: 'Choose a Mission', Choose: () => Choose_Mission(missions, 'Choose a Mission') },
    { Text: TXT_LOAD_MISSION, *Choose() { return (yield* Load_Dialog(Kept_Games, 'load')) ? 'loaded' : null } },
    ...(MPlayerScenarios.length > 0 ? [{ Text: 'Skirmish', Choose: Now('skirmish') }] : []),
    ...(movies.Has('INTRO2') ? [{ Text: TXT_INTRO, Choose: Now('intro') }] : []),
    { Text: 'Options', IsShort: true, *Choose() { return (yield* More_Options(true)) ? 'files' : null } },
  ]
  for (let current = 0; ; ) {
    current = yield* Main_Menu(entries, current, Version)
    const choice = yield* entries[current]!.Choose()
    if (choice !== null) return choice
  }
}

/** The film of the introduction and, each behind a picture that stays for three seconds, those for other games. */
export function* Introduction(movies: MoviesClass): Screen {
  yield* movies.Play_Movie('INTRO2')
  for (const name of ['TRAILER', 'SIZZLE', 'SIZZLE2', 'CC2TEASE']) {
    if (!movies.Has(name)) continue
    yield* Fade_To(BlackPalette, FADE_PALETTE_MEDIUM)
    VisiblePage.Clear()
    const file = Load_Alloc_Data('ATTRACT2.CPS')
    if (file !== null) {
      SysMemPage.Buffer.set(Load_Uncompress(file, Palette))
      SysMemPage.Scale(SeenBuff, 0, 0, 0, 0, 320, 199, 640, 398)
      yield* Fade_To(Palette, FADE_PALETTE_MEDIUM)
    }
    Keyboard.Clear()
    for (let left = TIMER_SECOND * 3; left > 0; left--) yield
    yield* movies.Play_Movie(name)
  }
}

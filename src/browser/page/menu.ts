// The main menu, and the introduction behind one of its buttons: Main_Menu of MENUS.CPP, the dialogs of EXPAND.CPP and SEL_INTRO of INIT.CPP.

import { FADE_PALETTE_MEDIUM, Is_Available, Keyboard, Load_Alloc_Data, MPlayerScenarios, THEME_MAP1, THEME_NONE, TIMER_SECOND, Theme } from '../../engine/all.ts'
import { Load_Uncompress, Read_PCX_File } from '../../formats/cps.ts'
import { Fade_To, type Screen } from '../draw/score.ts'
import { BlackPalette, Palette, SeenBuff, SysMemPage, VisiblePage } from '../draw/shared.ts'
import { Mission_Name } from './games.ts'
import type { MoviesClass } from './movie.ts'
import { Full_Screen_Control } from './options.ts'
import { Ask, Choice, Labelled, Make } from './panel.ts'

export interface GameChoice {
  /** Such as SCG01EA, or null for a new campaign: then the player chooses the side. */
  readonly Name: string | null
  /** 0 easy, 1 normal, 2 hard. */
  readonly Difficulty: number
}

/** The letter in the names of the missions. The dinosaurs were hidden: the program of 1995 wanted a secret word when it was started. */
const Sides = [['G', 'GDI'], ['B', 'Nod'], ['J', 'Dinosaurs']] as const

export const Is_Jurassic = (mission: string): boolean => mission.startsWith('SCJ')

/** The missions in the player's files, by side. */
function Mission_Choice(): HTMLSelectElement {
  const groups = Sides.map(([letter, label]) => {
    const group = Make('optgroup', { label })
    for (let number = 1; number < 100; number++) {
      for (const direction of 'EW') {
        for (const variation of 'ABCD') {
          const name = `SC${letter}${String(number).padStart(2, '0')}${direction}${variation}`
          if (Is_Available(`${name}.INI`)) group.append(Make('option', { value: name }, Mission_Name(name)))
        }
      }
    }
    return group
  })
  return Make('select', { id: 'mission' }, ...groups.filter((group) => group.childElementCount > 0))
}

let missions: HTMLSelectElement
let difficulty: HTMLSelectElement
/** Once the engine has read the files. */
export function List_Missions(): void {
  missions = Mission_Choice()
  difficulty = Choice([['0', 'Easy'], ['1', 'Normal'], ['2', 'Hard']], '1')
  difficulty.id = 'difficulty'
}

/** Load_Title_Page: the picture behind the menu, with its colours. */
export function* Show_Title(): Screen {
  const title = Load_Alloc_Data('HTITLE.PCX')
  const picture = title && Read_PCX_File(title, Palette)
  if (picture) VisiblePage.Buffer.set(picture.Pixels)
  for (let gun = 0; gun < Palette.length; gun++) Palette[gun]! &= 63 // Its reader leaves the sign of a byte in there, and the colours would flicker while they come.
  yield* Fade_To(Palette, FADE_PALETTE_MEDIUM)
}

export async function Main_Menu(movies: MoviesClass): Promise<GameChoice | 'skirmish' | 'files' | 'load' | 'intro'> {
  Theme.Pending = THEME_NONE // What was to come next is of the game that is over.
  Theme.Queue_Song(THEME_MAP1)
  const answer = await Ask('Command & Conquer', [Labelled('Difficulty', difficulty), Labelled('Mission', missions), Full_Screen_Control()], [
    { Value: 'campaign', Label: 'New campaign' },
    { Value: 'mission', Label: 'Play the mission' },
    ...(MPlayerScenarios.length > 0 ? [{ Value: 'skirmish', Label: 'Skirmish' } as const] : []),
    { Value: 'load', Label: 'Load' },
    ...(movies.Has('INTRO2') ? [{ Value: 'intro', Label: 'Introduction' } as const] : []),
    { Value: 'files', Label: 'Files' },
  ])
  if (answer === 'skirmish' || answer === 'files' || answer === 'load' || answer === 'intro') return answer
  return { Name: answer === 'campaign' ? null : missions.value, Difficulty: Number(difficulty.value) }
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

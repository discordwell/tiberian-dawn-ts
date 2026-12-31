// Saved games. The engine makes a text of the game, and the browser keeps it. The dialogs for them are in draw/loaddlg.ts.

import {
  G, GAME_NORMAL, Load_Alloc_Data, Load_Game, Player_Saves, Read_Profile, SHAPE_BUFFER_SIZE, Save_Game, THEME_MAP1, TXT_ERROR_LOADING_GAME, Theme, WWGetPrivateProfileString,
} from '../../engine/all.ts'
import type { GameEntry, GameStore } from '../draw/loaddlg.ts'
import { Message_Box } from '../draw/msgbox.ts'
import type { Screen } from '../draw/score.ts'
import { Wait } from './loop.ts'
import { Make } from './panel.ts'
import { Entries, Store, Written } from './storage.ts'

interface GameName {
  readonly Name: string
  /** As the menu names it. */
  readonly Mission: string
  /** Whether the page saved it by itself. */
  readonly IsAutomatic?: boolean
}
/** The text of Save_Game, packed with gzip. A Blob only comes out of a file: Safari keeps none in a private window. */
type PackedGame = Uint8Array<ArrayBuffer> | Blob
interface SavedGame extends GameName {
  readonly Game: PackedGame
}
type GameList = [time: number, game: SavedGame][]

/** So many of the games that the page saved by itself are kept. Each tab that is open has one, and each that was closed in a game. */
const MOST_AUTOMATIC = 10

const Through = (data: BlobPart, transform: GenericTransformStream): Response => new Response(new Blob([data]).stream().pipeThrough(transform))
const Pack = async (game: string): Promise<Uint8Array<ArrayBuffer>> => new Uint8Array(await Through(game, new CompressionStream('gzip')).arrayBuffer())
async function Unpack(game: PackedGame): Promise<string> {
  return Through(game, new DecompressionStream('gzip')).text().catch(() => {
    throw new Error('This is no saved game, or a part of it is missing')
  })
}

/** What Save_Game writes before the first game. A game of another version of this page takes from it what it lacks. */
let unplayed = ''
export const Remember_Unplayed = (): void => void (unplayed = Save_Game())

/** The states of the running game that it can go back to after an error, the newest first. They need no room in the browser. */
let kept: readonly { readonly Time: number; readonly Text: string }[] = []
/** The second one is at least a minute older, for an error that comes again at once. */
function Remember(Text: string): void {
  const [newest, older] = kept
  const before = newest !== undefined && older !== undefined && newest.Time - older.Time < 60_000 ? older : newest
  kept = [{ Time: Date.now(), Text }, ...(before === undefined ? [] : [before])]
}
export const Kept_Times = (): readonly number[] => kept.map(({ Time }) => Time)
/** After an error nothing of the game is as it should be. This puts a state that was kept in its place, or the one before the first game. */
export const Go_Back = (time: number | null): void => void Load_Game(kept.find(({ Time }) => Time === time)?.Text ?? unplayed)

const Sides: Readonly<Record<string, string>> = { G: 'GDI', B: 'Nod', J: 'Dinosaurs' }
/**
 * SCG04WB is `GDI 4 west b`. Most missions have only one map, and that is the first one in the east. The additional ones, from 20 on, have names of their own:
 * Expansion_Dialog of EXPAND.CPP.
 */
export function Mission_Name(name: string): string {
  const [, side, number, direction, variation] = /^SC([GBJ])(\d+)([EW])([A-D])/.exec(name) ?? []
  if (side === undefined) return name
  const file = Number(number) < 20 ? null : Load_Alloc_Data(`${name}.INI`)
  const own = file === null ? 'x' : WWGetPrivateProfileString('Basic', 'Name', 'x', 128, Read_Profile(file, SHAPE_BUFFER_SIZE))
  if (own !== 'x') return `${Sides[side]}: ${own}`
  return `${Sides[side]} ${Number(number)}${direction === 'W' ? ' west' : ''}${variation === 'A' ? '' : ` ${variation.toLowerCase()}`}`
}

const Current_Mission = (): string => (G.GameToPlay === GAME_NORMAL ? Mission_Name(G.ScenarioName) : 'Skirmish')
const Full_Name = ({ Name, Mission }: GameName): string => (Mission === Name ? Name : `${Name} (${Mission})`)

/** The saved games, the newest first. Each is known by the time at which it was saved. */
async function Games(): Promise<GameList> {
  await Take_In_Left()
  const games = await Entries<SavedGame>(await Store('games', 'readonly'))
  return games.map(([time, game]): GameList[number] => [Number(time), game]).reverse()
}

/** The time by which a game is known, with a fraction that no other tab has. */
const Now = (): number => Date.now() + Math.random()

/**
 * Puts a game in the place of another one, or of none. No other is touched, whatever another tab has saved meanwhile. Both happens or, in a browser without room,
 * nothing.
 */
function Put(store: IDBObjectStore, game: SavedGame, time: number, replaced: number | null): void {
  store.put(game, time)
  if (replaced !== null) store.delete(replaced)
}

/**
 * Where a page that goes away leaves its game, and each tab has a place of its own. Safari keeps nothing else that a page writes at its very end. The text is
 * not packed, since gzip has to be waited for.
 */
const LEFT = 'tiberian-dawn-ts game '
const place = `${LEFT}${Math.random()}`
interface LeftGame extends GameName {
  readonly Time: number
  readonly Replaced: number | null
}

const Leave = (text: string, left: LeftGame): void => localStorage.setItem(place, `${JSON.stringify(left)}\n${text}`)

/** Puts what other pages have left with the saved games. */
export async function Take_In_Left(): Promise<void> {
  try {
    for (const key of Object.keys(localStorage)) {
      const text = key.startsWith(LEFT) && key !== place ? localStorage.getItem(key) : null
      if (text === null) continue
      const end = text.indexOf('\n')
      const { Time, Replaced, ...name } = JSON.parse(text.slice(0, end)) as LeftGame
      const game: SavedGame = { ...name, Game: await Pack(text.slice(end + 1)) }
      const store = await Store('games', 'readwrite')
      Put(store, game, Time, Replaced)
      await Written(store)
      localStorage.removeItem(key)
    }
  } catch (error) {
    console.warn('A game that was left is not taken in:', error)
  }
}

/** The game that this tab has saved without being asked. */
let automatic: number | null = null
/** How many milliseconds that took, and how many nobody sees: at the usual speed a tick is shown for 50. */
let cost = Infinity
const UNSEEN = 50
/** Where it takes longer, as on a slow computer or late in a large battle, it comes seldom. Never would be worse: an error or a dead tab would take the whole mission. */
const SELDOM = 5 * 60_000

/** While somebody plays, every two minutes. */
export const Keep_In_Play = (): void => void ((cost < UNSEEN || Date.now() - (kept[0]?.Time ?? 0) > SELDOM) && Keep_By_Itself())

/** Another mission begins, and an error does not lead back into the last one. */
export function Keep_From_Now_On(): void {
  kept = []
  void Keep_By_Itself()
}

/**
 * Saves the game without being asked, in place of what this tab saved so before. When the page `is_leaving` it may be gone at once after this, and the game is
 * there all the same.
 */
export async function Keep_By_Itself(is_leaving = false): Promise<void> {
  // A tab that closes tells it twice.
  if (!G.GameActive || (kept.length > 0 && automatic !== null && Date.now() - automatic < 1000)) return
  try {
    const start = performance.now()
    const text = Save_Game()
    cost = performance.now() - start
    Remember(text)
    const name: GameName = { Name: Current_Mission(), Mission: Current_Mission(), IsAutomatic: true }
    const time = Now()
    const replaced = automatic
    if (is_leaving) {
      try {
        Leave(text, { ...name, Time: time, Replaced: replaced })
      } catch (error) {
        console.warn('There is no room to leave the game:', error) // A tab that is only hidden has the time to save it below.
      }
      automatic = time
    }

    const game: SavedGame = { ...name, Game: await Pack(text) }
    const store = await Store('games', 'readwrite')
    const Is_Newest = (): boolean => automatic === time || automatic === replaced // Meanwhile a later one may have come.
    if (!Is_Newest()) return
    Put(store, game, time, replaced)
    const automatics = (await Entries<SavedGame>(store)).filter(([, { IsAutomatic }]) => IsAutomatic)
    for (const [old] of automatics.slice(0, -MOST_AUTOMATIC)) store.delete(old)
    await Written(store)
    if (!Is_Newest()) return
    automatic = time
    localStorage.removeItem(place)
  } catch (error) {
    console.warn('The game is not kept:', error)
  }
}

/** Hands a game to the player as a file. */
async function Write_File(game: SavedGame): Promise<void> {
  const link = Make('a', { href: URL.createObjectURL(new Blob([await Pack(await Unpack(game.Game))])), download: `${Full_Name(game)}.tdsave` })
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000)
}

/** Lets the player choose such a file. Null when he chooses none. */
function Read_File(): Promise<File | null> {
  return new Promise((resolve) => {
    const field = Make('input', { type: 'file', accept: '.tdsave', onchange: () => resolve(field.files![0] ?? null), oncancel: () => resolve(null) })
    field.click()
    // Whoever clicks on the page again has closed the window for the files, even if the browser does not say so.
    addEventListener('mousedown', () => resolve(null), { once: true })
  })
}

/** Safari's rule against pages that follow people: https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/ */
const Is_Kept_For_A_Week = async (): Promise<boolean> => navigator.vendor === 'Apple Computer, Inc.' && !(await navigator.storage?.persisted?.().catch(() => false))
let is_told = false

/** The original takes it from the clock. */
export const New_Seed = (): number => 1 + Math.floor(Math.random() * 0x7ffe)

/**
 * Starts a game that was saved. One that the page saved by itself goes on as if nothing had happened, with `is_whole`, and any other as in the original. Returns whether it runs now, and with nothing missing. If it does not fit, the one that was running
 * goes on.
 */
async function Go_On_With(game: PackedGame, is_whole: boolean): Promise<'whole' | 'strange' | null> {
  const before = Save_Game()
  try {
    const text = await Unpack(game)
    if (!G.GameActive) G.CustomSeed = New_Seed()
    const strange = Load_Game(text, unplayed, !is_whole)
    kept = [] // They are of another game.
    Remember(Save_Game())
    if (strange.length === 0) return 'whole'
    console.warn('The saved game differs in', strange)
    return 'strange'
  } catch (error) {
    console.warn('This game cannot be loaded:', error)
    Load_Game(before)
    if (!G.GameActive) Theme.Queue_Song(THEME_MAP1) // That of the menu.
    return null
  }
}

function* Load(game: PackedGame, is_whole: boolean): Screen<boolean> {
  const result = yield* Wait(Go_On_With(game, is_whole))
  if (result === 'strange') yield* Message_Box('This game is from another version of this page. It goes on, but something in it may be missing or begin anew.')
  return result !== null
}

/** The game that runs now. */
const Running_Game = async (Name: string): Promise<SavedGame> => ({ Name, Mission: Current_Mission(), Game: await Pack(Player_Saves()) })

export interface ListedGame extends GameEntry {
  readonly Time: number
  readonly Game: SavedGame
}

/** Such as 2026-12-31 14:05, since the game's fonts have only the letters of 1995. */
function Time_Text(time: number): string {
  const date = new Date(time)
  const Two = (number: number): string => String(number).padStart(2, '0')
  return `${date.getFullYear()}-${Two(date.getMonth() + 1)}-${Two(date.getDate())} ${Two(date.getHours())}:${Two(date.getMinutes())}`
}

/** The saved games as the dialogs of the game see them. */
export const Kept_Games: GameStore<ListedGame> = {
  *List(style) {
    const games = yield* Wait(Games().catch((): GameList => []))
    return games.filter(([, game]) => style !== 'save' || !game.IsAutomatic).map(([Time, Game]) => {
      const Descr = style === 'save' ? Game.Name : `${Game.IsAutomatic ? '[AUTOSAVE] ' : ''}${Full_Name(Game)}`
      return { Descr, Note: Time_Text(Time), Time, Game }
    })
  },

  *Save(descr, replaced) {
    try {
      yield* Wait((async () => {
        const game = await Running_Game(descr)
        const store = await Store('games', 'readwrite')
        Put(store, game, Now(), replaced?.Time ?? null)
        await Written(store)
      })())
    } catch (error) {
      console.warn('The game is not saved:', error)
      return false
    }
    if (!is_told && (yield* Wait(Is_Kept_For_A_Week()))) {
      is_told = true
      yield* Message_Box("Safari deletes your saved games, and the game's files with them, after seven days on which you use Safari but not this page. A game that you save to a file stays.")
    }
    return true
  },

  Load: ({ Game }) => Load(Game.Game, Game.IsAutomatic === true),

  *Delete({ Time }) {
    yield* Wait((async () => {
      const store = await Store('games', 'readwrite')
      store.delete(Time)
      await Written(store)
    })())
  },

  Trouble: 'The browser has no room for this game, or may keep nothing for this page. You can save it to a file.',

  More: {
    load: [
      { Text: 'From a File', *Act() {
        const file = yield* Wait(Read_File())
        if (file === null) return false
        if (yield* Load(file, false)) return true
        yield* Message_Box(TXT_ERROR_LOADING_GAME)
        return false
      } },
      { Text: 'To a File', *Act(game) {
        if (game !== null) yield* Wait(Write_File(game.Game))
        return false
      } },
    ],
    save: [{ Text: 'To a File', *Act(_, descr) {
      yield* Wait(Running_Game(descr || Current_Mission()).then(Write_File))
      return true
    } }],
    delete: [],
  },
}

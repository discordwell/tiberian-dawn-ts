// What judge/port.ts loads for -dialogs: the options in a mission and all that lies behind them, and the main menu, as tools/original/judge.cpp opens them. The page
// shows the same with a few buttons more.

import { closeSync, existsSync, openSync, readSync } from 'node:fs'
import { join } from 'node:path'
import { Load_Dialog, type GameEntry, type GameStore } from '../src/browser/draw/loaddlg.ts'
import { Special_Dialog } from '../src/browser/draw/goptions.ts'
import { Appear, Load_Title_Screen, Main_Menu, Mission_Dialog, Show_Title } from '../src/browser/draw/menus.ts'
import { Message_Box } from '../src/browser/draw/msgbox.ts'
import { Fade_To, type Screen } from '../src/browser/draw/score.ts'
import { BlackPalette, Draw, Palette, Set_Palette, VisiblePage } from '../src/browser/draw/shared.ts'
import * as td from '../src/engine/all.ts'
import { Calculate_CRC } from '../src/formats/crc.ts'

/** The number of the program, 1, and what Version_Number() writes behind it. */
const VERSION = '1.07'

/** The main menu of the original. */
const ENTRIES = [
  td.TXT_START_NEW_GAME, td.TXT_BONUS_MISSIONS, td.TXT_INTERNET, td.TXT_LOAD_MISSION, td.TXT_MULTIPLAYER_GAME, td.TXT_INTRO, td.TXT_EXIT_GAME,
].map((Text) => ({ Text, IsShort: Text === td.TXT_EXIT_GAME }))

/** What is in MOVIES.MIX or SCORES.MIX, by the checksums of the names. These files are large, and only their beginning is read. */
function readIndex(data: string, name: string): Set<number> {
  const file = data.split(':').map((folder) => join(folder, name)).find(existsSync)
  if (file === undefined) return new Set()
  const open = openSync(file, 'r')
  const head = Buffer.alloc(6)
  readSync(open, head, 0, 6, 0)
  const index = Buffer.alloc(head.readUInt16LE(0) * 12)
  readSync(open, index, 0, index.length, 6)
  closeSync(open)
  return new Set(Array.from({ length: index.length / 12 }, (_, i) => index.readInt32LE(i * 12)))
}

interface Kept extends GameEntry {
  readonly Text: string
}

export class Dialogs {
  /** The newest first. */
  private games: Kept[]
  private readonly films: Set<number>
  private readonly songs: Set<number>
  private is_first = true

  /** Whether there is a game to go on with. */
  get HasGames(): boolean {
    return this.games.length > 0
  }

  /** `names` are those of the games that are there from the start, with a | between them. */
  constructor(names: string, data: string) {
    this.films = readIndex(data, 'MOVIES.MIX')
    this.songs = readIndex(data, 'SCORES.MIX')
    this.games = names.split('|').filter(Boolean).map((Descr) => ({ Descr, Text: '' }))
  }

  /** The mission has begun, and the games that are there from the start are saved now. */
  begin(): void {
    if (this.games.length === 0) return
    const Text = td.Player_Saves()
    this.games = this.games.map(({ Descr }) => ({ Descr, Text }))
  }

  private readonly store: GameStore<Kept> = {
    List: function* (this: Dialogs) { return [...this.games] }.bind(this),
    Save: function* (this: Dialogs, Descr: string, replaced: Kept | null) {
      if (replaced !== null) this.games.splice(this.games.indexOf(replaced), 1)
      this.games.unshift({ Descr, Text: td.Player_Saves() })
      for (let i = 0; i < 4; i++) yield true // so often Save_Game() looks after the sound
      return true
    }.bind(this),
    Load: function* ({ Text }) {
      for (let i = 0; i < 3; i++) yield true // and Load_Game() so often before it reads the map, and behind it
      td.Load_Game(Text, undefined, true)
      for (let i = 0; i < 4; i++) yield true
      return true
    },
    Delete: function* (this: Dialogs, game: Kept) { this.games.splice(this.games.indexOf(game), 1) }.bind(this),
  }

  /** The dialog that the player has asked for, if there is one. `turn` comes in each sixtieth of a second, when its page is there. */
  open(turn: () => void): void {
    if (td.G.SpecialDialog === td.SDLG_NONE) return
    if (this.is_first) {
      this.is_first = false
      Object.assign(td.Options, { Volume: 0xA0, ScoreVolume: 0xFF }) // The original begins with an empty CONQUER.INI, and these are what it then takes.
      for (const [song, theme] of td.ThemeClass['_themes'].entries()) theme.Available = this.songs.has(Calculate_CRC(td.ThemeClass.Theme_File_Name(song)))
    }
    const dialog = Special_Dialog({
      Games: this.store,
      Version: VERSION,
      Has_Movie: (name) => this.films.has(Calculate_CRC(`${name}.VQA`)),
      *Play_Movie() { Set_Palette(BlackPalette) }, // nobody watches it, as in the original's build
      Save_Settings() {},
    })
    for (const _ of dialog) turn()
  }

  /** The mission is left. The main menu comes, and the player goes on with a saved game. The pages of the fades are not compared, only how long they take. */
  leave(turn: () => void): void {
    const pass = (screen: Screen, fades: number) => {
      for (const _ of screen) td.Set_System_Ticks(td.SystemTicks + 1)
      td.Set_System_Ticks(td.SystemTicks + fades) // the clock of the original's build goes on whenever it is looked at
    }
    Draw.InMainLoop = false
    pass(Fade_To(BlackPalette, td.FADE_PALETTE_SLOW), 1)
    VisiblePage.Clear()
    const { store } = this
    function* Menu(): Screen {
      for (;;) {
        yield* Main_Menu(ENTRIES, 0, VERSION) // nobody chooses anything else
        yield true
        if (yield* Load_Dialog(store, 'load')) return
        pass(Show_Title(VERSION, false), 0)
      }
    }
    pass(Show_Title(VERSION, true), 1)
    for (const _ of Menu()) turn()
    td.Keyboard.Clear()
    pass(Appear(), 2)
    Draw.InMainLoop = true
  }

  /** The main menu, with the entries of the original. It never ends by itself. A mission has to be loaded, or the files of the game are not there. */
  menu(turn: () => void): void {
    const expansion: string[] = []
    for (const [side, name] of [['G', 'GDI'], ['B', 'NOD']] as const) {
      for (let number = 20; number < 60; number++) {
        const file = td.Load_Alloc_Data(`SC${side}${number}EA.INI`)
        if (file !== null) expansion.push(`${name}: ${td.WWGetPrivateProfileString('Basic', 'Name', 'x', 128, td.Read_Profile(file, 1000))}`)
      }
    }
    const { store } = this
    function* Menu(): Screen {
      Draw.InMainLoop = false
      Load_Title_Screen()
      Set_Palette(Palette)
      for (;;) {
        const choice = ENTRIES[yield* Main_Menu(ENTRIES, 0, VERSION)].Text
        if (choice === td.TXT_START_NEW_GAME && expansion.length > 0) yield* Mission_Dialog(expansion)
        if (choice === td.TXT_LOAD_MISSION) yield* Load_Dialog(store, 'load')
        // These come elsewhere in the game, and are here as in judge.cpp
        if (choice === td.TXT_BONUS_MISSIONS) yield* Message_Box(td.TXT_TO_REPLAY, [td.TXT_YES, td.TXT_NO])
        if (choice === td.TXT_INTERNET) yield* Message_Box(td.TXT_RESTARTING, [])
        if (choice === td.TXT_MULTIPLAYER_GAME) yield* Message_Box(td.TXT_UNABLE_READ_SCENARIO)
        if (choice === td.TXT_INTRO) yield* Message_Box(td.sprintf(td.Text_String(td.TXT_CD_DIALOG_2), 1, 'GDI'), [td.TXT_OK, td.TXT_CANCEL])
      }
    }
    for (const _ of Menu()) turn()
  }
}

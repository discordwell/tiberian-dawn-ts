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

// Translated to TypeScript and changed: THEME.CPP and its header.

import { MixFileClass } from '../formats/mixfile.ts'
import {
  GAME_NORMAL, G, Options, Sim_Random_Pick, Special, THEME_COUNT, THEME_FIRST, THEME_J1, THEME_LAST, THEME_NONE, THEME_PICK_ANOTHER, THEME_WIN1,
  Text_String, ThemeClass_THEME_DELAY, TXT_THEME_AIRSTRIKE, TXT_THEME_80MX, TXT_THEME_CHRG, TXT_THEME_CREP, TXT_THEME_DRIL, TXT_THEME_DRON,
  TXT_THEME_FIST, TXT_THEME_RECON, TXT_THEME_VOICE, TXT_THEME_HEAVYG, TXT_THEME_J1, TXT_THEME_JDI_V2, TXT_THEME_RADIO, TXT_THEME_RAIN, TXT_THEME_AOI,
  TXT_THEME_CCTHANG, TXT_THEME_DIE, TXT_THEME_FWP, TXT_THEME_IND, TXT_THEME_IND2, TXT_THEME_JUSTDOIT, TXT_THEME_LINEFIRE, TXT_THEME_MARCH,
  TXT_THEME_TARGET, TXT_THEME_NOMERCY, TXT_THEME_OTP, TXT_THEME_PRP, TXT_THEME_ROUT, TXT_THEME_HEART, TXT_THEME_STOPTHEM, TXT_THEME_TROUBLE,
  TXT_THEME_WARFARE, TXT_THEME_BEFEARED, TXT_THEME_IAM, TXT_THEME_WIN1, TXT_THEME_VALK,
} from './all.ts'

/** What the music needs of the sound library. A voice is a number, and -1 is none. */
export interface ThemePlayer {
  /** Starts the song of a file. Returns its voice, or -1. */
  File_Stream_Sample_Vol(filename: string, volume: number): number
  Sample_Status(handle: number): boolean
  Stop_Sample(handle: number): void
  /** Lets a song fade within so many ticks of 1/60 second. */
  Fade_Sample(handle: number, ticks: number): void
  /** The volume of all music, 0 to 255. */
  Set_Score_Vol(volume: number): void
  Sound_Callback(): void
}

interface ThemeControl {
  /** Filename of score. */
  readonly Name: string
  /** Text number for full score name. */
  readonly Fullname: number
  /** Scenario when it first becomes available. */
  readonly Scenario: number
  /** Duration of theme in seconds. */
  readonly Duration: number
  /** Allowed in normal game play? */
  readonly Normal: boolean
  /** Is there a variation to the score? */
  readonly Variation: boolean
  /** Always repeat this score? */
  readonly Repeat: boolean
  /** Is the score available? */
  Available: boolean
}

/** By ThemeType, in the order of ThemeControl. */
const Themes: readonly (readonly [string, number, number, number, boolean, boolean, boolean, boolean])[] = [
  ['AIRSTRIK', TXT_THEME_AIRSTRIKE, 0, 200, false, false, false, true],
  ['80MX226M', TXT_THEME_80MX, 0, 248, false, false, false, true],
  ['CHRG226M', TXT_THEME_CHRG, 0, 256, true, false, false, true],
  ['CREP226M', TXT_THEME_CREP, 0, 222, true, false, false, true],
  ['DRIL226M', TXT_THEME_DRIL, 0, 272, true, false, false, true],
  ['DRON226M', TXT_THEME_DRON, 0, 275, true, false, false, true],
  ['FIST226M', TXT_THEME_FIST, 0, 212, true, false, false, true],
  ['RECN226M', TXT_THEME_RECON, 0, 261, true, false, false, true],
  ['VOIC226M', TXT_THEME_VOICE, 0, 306, true, false, false, true],
  ['HEAVYG', TXT_THEME_HEAVYG, 0, 180, true, false, false, true],
  ['J1', TXT_THEME_J1, 4, 187, true, false, false, true],
  ['JDI_V2', TXT_THEME_JDI_V2, 5, 183, true, false, false, true],
  ['RADIO', TXT_THEME_RADIO, 6, 183, true, false, false, true],
  ['RAIN', TXT_THEME_RAIN, 7, 156, true, false, false, true],
  ['AOI', TXT_THEME_AOI, 0, 168, true, true, false, true],
  ['CCTHANG', TXT_THEME_CCTHANG, 12, 193, true, false, false, true],
  ['DIE', TXT_THEME_DIE, 11, 162, false, false, false, true],
  ['FWP', TXT_THEME_FWP, 10, 53, true, false, false, true],
  ['IND', TXT_THEME_IND, 1, 175, true, false, false, true],
  ['IND2', TXT_THEME_IND2, 1, 38, true, false, false, true],
  ['JUSTDOIT', TXT_THEME_JUSTDOIT, 9, 142, true, false, false, true],
  ['LINEFIRE', TXT_THEME_LINEFIRE, 8, 125, true, false, false, true],
  ['MARCH', TXT_THEME_MARCH, 7, 157, true, false, false, true],
  ['TARGET', TXT_THEME_TARGET, 0, 173, true, false, false, true],
  ['NOMERCY', TXT_THEME_NOMERCY, 2, 204, true, false, false, true],
  ['OTP', TXT_THEME_OTP, 3, 182, true, false, false, true],
  ['PRP', TXT_THEME_PRP, 4, 211, true, false, false, true],
  ['ROUT', TXT_THEME_ROUT, 12, 121, false, true, false, true],
  ['HEART', TXT_THEME_HEART, 5, 206, false, true, false, true],
  ['STOPTHEM', TXT_THEME_STOPTHEM, 0, 190, true, false, false, true],
  ['TROUBLE', TXT_THEME_TROUBLE, 6, 191, true, true, false, true],
  ['WARFARE', TXT_THEME_WARFARE, 0, 182, true, false, false, true],
  ['BEFEARED', TXT_THEME_BEFEARED, 13, 164, false, true, false, true],
  ['I_AM', TXT_THEME_IAM, 6, 161, false, false, false, true],
  ['WIN1', TXT_THEME_WIN1, 0, 41, false, true, true, true],
  ['MAP1', TXT_THEME_WIN1, 0, 61, false, false, true, true],
  ['VALKYRIE', TXT_THEME_VALK, 0, 306, false, false, true, true],
]

/** CCFileClass(name).Is_Available() */
const Is_Song_There = (name: string): boolean => MixFileClass.Offset(name) !== null

/**
 * Which song plays, and which comes next. When one ends decides when Next_Song draws a random number, and the sounds of the infantry draw from the same
 * generator. No rule of the game does.
 */
// Page: test/browser/sound.test.ts
export class ThemeClass {
  /** Handle to current score. */
  Current: number = 0
  /** Score number currently being played. */
  Score: number = 0 // ThemeType, 1 byte
  /** Score to play next. */
  Pending: number = 0 // ThemeType, 1 byte

  /**
   * Plays the songs. The browser sets it when it has sound and SCORES.MIX is there: C++ `ScoresPresent && !Debug_Quiet`.
   * Without the songs it must stay null, since Next_Song searches until it finds one.
   */
  Player: ThemePlayer | null = null

  private static readonly _themes: readonly ThemeControl[] = Themes.map(
    ([Name, Fullname, Scenario, Duration, Normal, Variation, Repeat, Available]) => ({ Name, Fullname, Scenario, Duration, Normal, Variation, Repeat, Available }),
  )

  constructor() {
    this.Construct_Theme()
  }

  Construct_Theme(): void {
    this.Current = -1
    this.Score = THEME_NONE
    this.Pending = THEME_NONE
  }

  /** The sound library, or null when there is nothing to play with. */
  private Sound(): ThemePlayer | null {
    return G.SampleType ? this.Player : null
  }

  /** Fetches the base filename for the theme specified. */
  Base_Name(theme: number): string {
    if (theme !== THEME_NONE) {
      return ThemeClass._themes[theme].Name
    }
    return 'No theme'
  }

  /** The name of the song as the player reads it. */
  Full_Name(theme: number): string | null {
    if (theme !== THEME_NONE) {
      return Text_String(ThemeClass._themes[theme].Fullname)
    }
    return null
  }

  /** Starts the next song when the last one has ended. */
  AI(): void {
    const sound = this.Sound()
    if (sound !== null) {
      if (Options.ScoreVolume && !this.Still_Playing() && this.Pending !== THEME_NONE) {
        /*
        **	If the pending song needs to be picked, then pick it now.
        */
        if (this.Pending === THEME_PICK_ANOTHER) {
          this.Pending = this.Next_Song(this.Score)
        }

        /*
        **	Start the song playing and then flag it so that a new song will
        **	be picked when this one ends.
        */
        this.Play_Song(this.Pending)
        this.Pending = THEME_PICK_ANOTHER
      }
      sound.Sound_Callback()
    }
  }

  /**
   * Calculates the next song number to play.
   *
   * Without shuffling the search after THEME_PICK_ANOTHER (-2) begins with THEME_NONE (-1), and Is_Allowed lets that pass. So behind THEME_NONE comes
   * THEME_NONE again, and it stays quiet until somebody asks for a song by its name.
   */
  Next_Song(theme: number): number {
    if (theme === THEME_NONE) {
      theme = this.Next_Song(THEME_PICK_ANOTHER)
    } else {
      if (theme === THEME_PICK_ANOTHER || (!ThemeClass._themes[theme].Repeat && !Options.IsScoreRepeat)) {
        if (Options.IsScoreShuffle) {
          /*
          **	Shuffle the theme, but never pick the same theme that was just
          **	playing.
          */
          const Is_Another = (index: number): boolean => index !== theme && this.Is_Allowed(index)
          if (!Themes.some((_, index) => index <= THEME_LAST && Is_Another(index))) return theme // With a single song the original searches forever.
          let newtheme: number
          do {
            newtheme = Sim_Random_Pick(THEME_FIRST, THEME_LAST)
          } while (!Is_Another(newtheme))
          theme = newtheme
        } else {
          /*
          **	Sequential score playing.
          */
          do {
            theme++
            if (theme > THEME_LAST) {
              theme = THEME_FIRST
            }
          } while (!this.Is_Allowed(theme))
        }
      }
    }
    return theme
  }

  /** Lets the current song fade and the specified one start after it. With THEME_NONE it only fades. */
  Queue_Song(theme: number): void {
    const sound = this.Sound()
    if (sound !== null && (this.Pending === THEME_NONE || this.Pending === THEME_PICK_ANOTHER)) {
      if (!Options.ScoreVolume && theme !== THEME_NONE) return

      this.Pending = theme
      if (this.Current !== -1) sound.Fade_Sample(this.Current, ThemeClass_THEME_DELAY)
    }
  }

  /** Starts the specified theme playing NOW. Returns its voice. */
  Play_Song(theme: number): number {
    const sound = this.Sound()
    if (sound !== null && Options.ScoreVolume) {
      this.Stop()
      this.Score = theme
      if (theme >= THEME_FIRST) {
        this.Current = sound.File_Stream_Sample_Vol(ThemeClass.Theme_File_Name(theme), 0xFF)
      }
    }
    return this.Current
  }

  static Theme_File_Name(theme: number): string {
    const { Name, Variation } = ThemeClass._themes[theme]
    if (Variation && Special.IsVariation) {
      const name = `${Name}.VAR`
      if (Is_Song_There(name)) {
        return name
      }
    }
    return `${Name}.AUD`
  }

  /** Length of the song, in seconds. */
  Track_Length(theme: number): number {
    if (theme >>> 0 < THEME_COUNT) {
      return ThemeClass._themes[theme].Duration
    }
    return 0
  }

  Max_Themes(): number {
    return THEME_COUNT
  }

  What_Is_Playing(): number {
    return this.Score
  }

  Stop(): void {
    const sound = this.Sound()
    if (sound !== null && this.Current !== -1) {
      sound.Stop_Sample(this.Current)
      this.Current = -1
      this.Score = THEME_NONE
      this.Pending = THEME_NONE
    }
  }

  Fade_Out(): void {
    this.Queue_Song(THEME_NONE)
  }

  Still_Playing(): boolean {
    const sound = this.Sound()
    if (sound !== null && this.Current !== -1) {
      return sound.Sample_Status(this.Current)
    }
    return false
  }

  /** Whether the song may be played now, in this mission. */
  Is_Allowed(index: number): boolean {
    // The first release reads the words before the table here. In its program they say that the song is there and normal, and the SDL port wrote that out.
    if (index === THEME_NONE) return true

    const theme = ThemeClass._themes[index]
    return (
      theme.Available &&
      (theme.Normal ||
        (Special.IsVariation && theme.Variation && index !== THEME_WIN1 &&
          (G.GameToPlay !== GAME_NORMAL || theme.Scenario <= G.Scenario) &&
          (index !== THEME_J1 || Special.IsJurassic)))
    )
  }

  /** Determines the theme number from the name specified. */
  From_Name(name: string | null): number {
    if (name) {
      /*
      **	First search for an exact name match with the filename
      **	of the theme. This is guaranteed to be unique.
      */
      for (let theme = THEME_FIRST; theme < THEME_COUNT; theme++) {
        if (ThemeClass._themes[theme].Name.toUpperCase() === name.toUpperCase()) {
          return theme
        }
      }

      /*
      **	If the filename scan failed to find a match, then scan for
      **	a substring within the full name of the score. This might
      **	yield a match, but is not guaranteed to be unique.
      */
      for (let theme = THEME_FIRST; theme < THEME_COUNT; theme++) {
        if (Text_String(ThemeClass._themes[theme].Fullname).includes(name)) {
          return theme
        }
      }
    }

    return THEME_NONE
  }

  /** Scans all scores for availability. */
  static Scan(): void {
    for (let theme = THEME_FIRST; theme < THEME_COUNT; theme++) {
      ThemeClass._themes[theme].Available = Is_Song_There(ThemeClass.Theme_File_Name(theme))
    }
  }
}

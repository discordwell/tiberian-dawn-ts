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

// Translated to TypeScript and changed: SCORE.CPP and its header.
// The screens are in src/browser/draw/score.ts: how they are drawn, what they play, the wait for a click and the input of a name.

import {
  Cardinal_To_Fixed, Fixed_To_Cardinal, G, HOUSE_BAD, HOUSE_GOOD, HOUSE_NEUTRAL, HouseClass, Logic, MAX_MULTI_GAMES, Special, THEME_WIN1,
  TIMER_MINUTE, Theme,
} from './all.ts'
import * as Engine from './all.ts'

/** What the score screen shows of a mission. */
export interface ScoreResult {
  /** 0 for GDI, 1 for Nod: HOUSE_GOOD and HOUSE_BAD. */
  readonly House: number
  readonly Scenario: number
  readonly Minutes: number
  /** In percent, at most 100. */
  readonly Leadership: number
  readonly Efficiency: number
  readonly Total: number
  readonly Credits: number
  readonly NKilled: number
  readonly GKilled: number
  readonly CKilled: number
  readonly NBKilled: number
  readonly GBKilled: number
  readonly CBKilled: number
}

/** A line in the hall of fame. A score of 0 is a line without an entry. */
export interface Fame {
  name: string
  score: number
  /** Number of the mission. */
  level: number
}

export const NUMFAMENAMES = 7
export const MAX_FAMENAME_LENGTH = 12

export class ScoreClass {
  Score: number = 0
  NKilled: number = 0
  GKilled: number = 0
  CKilled: number = 0
  NBKilled: number = 0
  GBKilled: number = 0
  CBKilled: number = 0
  NHarvested: number = 0
  GHarvested: number = 0
  CHarvested: number = 0
  /** In sixtieths of a second at the normal speed: it grows by 4 with each tick. */
  ElapsedTime: number = 0 // 32 bits, no sign

  /** Of the last mission that was won. Init leaves it alone, since the next mission may start before the browser can show it. */
  Result: ScoreResult | null = null

  Init(): void {
    this.Score = 0
    this.NKilled = 0
    this.GKilled = 0
    this.CKilled = 0
    this.NBKilled = 0
    this.GBKilled = 0
    this.CBKilled = 0
    this.NHarvested = 0
    this.GHarvested = 0
    this.CHarvested = 0
    this.ElapsedTime = 0
  }

  /**
   * Main routine to display score. This is the part that counts; the browser shows its Result. When the player leaves that screen,
   * the browser calls Theme.Queue_Song(THEME_NONE), as the original does at the end. The missions with dinosaurs have no such screen.
   */
  Presentation(): void {
    this.Result = null
    const player = G.PlayerPtr!
    const house = player.Class.House // 0 or 1

    if (Special.IsJurassic && G.AreThingiesEnabled) return

    Theme.Queue_Song(THEME_WIN1)

    const minutes = Math.trunc(this.ElapsedTime / TIMER_MINUTE) + 1

    /*
    **	Determine leadership rating.
    */
    let leadership = 0
    for (let index = 0; index < Logic.Count(); index++) {
      const object = Logic.Objects[index]
      if (object.Owner() === house) {
        leadership++
      }
    }

    const good = HouseClass.As_Pointer(HOUSE_GOOD)!
    const bad = HouseClass.As_Pointer(HOUSE_BAD)!
    const neutral = HouseClass.As_Pointer(HOUSE_NEUTRAL)!
    this.GKilled = good.UnitsLost | 0
    this.NKilled = bad.UnitsLost | 0
    this.CKilled = neutral.UnitsLost | 0
    this.GBKilled = good.BuildingsLost | 0
    this.NBKilled = bad.BuildingsLost | 0
    this.CBKilled = neutral.BuildingsLost | 0

    this.GHarvested = good.HarvestedCredits | 0
    this.NHarvested = bad.HarvestedCredits | 0

    // For Nod too it is GDI's losses that count.
    if (!leadership) leadership++
    leadership = Cardinal_To_Fixed(this.GKilled + this.GBKilled + leadership, leadership)
    leadership = Fixed_To_Cardinal(100, leadership)
    if (leadership > 100) leadership = 100

    /*
    **	Determine efficiency rating.
    */
    let efficiency = Cardinal_To_Fixed((house === HOUSE_GOOD ? this.GHarvested : this.NHarvested) + player.InitialCredits + 1, player.Available_Money() + 1)
    if (!efficiency) efficiency++
    efficiency = Fixed_To_Cardinal(100, efficiency)

    if (efficiency > 100) efficiency = 100

    /*
    ** Calculate total score
    */
    let total = Math.trunc((leadership * 40 + 4600 + efficiency * 14) / 100)
    if (!total) total++
    total *= G.BuildLevel + 1

    this.Result = {
      House: house, Scenario: G.Scenario, Minutes: minutes, Leadership: leadership, Efficiency: efficiency, Total: total, Credits: player.Available_Money(),
      NKilled: this.NKilled, GKilled: this.GKilled, CKilled: this.CKilled, NBKilled: this.NBKilled, GBKilled: this.GBKilled, CBKilled: this.CBKilled,
    }
  }
}

/**
 * Puts the score of a mission into the hall of fame, and returns its line, or -1. The name is left for the player to enter.
 * In the original it is a part of ScoreClass::Presentation.
 */
export function Enter_Hall_Of_Fame(hallfame: Fame[], result: ScoreResult): number {
  /*
  ** If the player's score is good enough to bump someone off the list,
  ** remove their data, move everyone down a notch, and set index = where
  ** their info goes. The original empties the last line first if it is not worse, so any score above 0 enters.
  */
  const last = hallfame[NUMFAMENAMES - 1]
  if (last.score >= result.Total) last.score = 0
  const index = hallfame.findIndex((fame) => result.Total > fame.score)
  if (index === -1) return -1
  hallfame.splice(index, 0, { name: ' '.repeat(MAX_FAMENAME_LENGTH - 1), score: result.Total, level: result.Scenario })
  hallfame.length = NUMFAMENAMES
  return index
}

// globals.ts gets it with the start of the program. Until then nothing starts a game of several houses either.
const Get_MPlayerScore = () => (Engine as unknown as { readonly MPlayerScore: readonly { readonly Kills: Int32Array }[] }).MPlayerScore

/**
 * The score of a game against others. This moves the columns. Multi_Score_Screen of the browser shows them, when it has announced the end of the mission,
 * and plays THEME_WIN1 to it.
 */
// Page: test/browser/page.test.ts
export function Multi_Score_Presentation(): void {
  /*
  ** Move all the scores over a notch if there's more games than can be
  ** shown (which is known by MPlayerCurGame == MAX_MULTI_GAMES-1);
  */
  if (G.MPlayerCurGame === MAX_MULTI_GAMES - 1) {
    for (const { Kills } of Get_MPlayerScore()) {
      for (let k = 0; k < MAX_MULTI_GAMES - 1; k++) {
        Kills[k] = Kills[k + 1]
      }
    }
  }
}

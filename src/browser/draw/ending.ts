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

// Translated to TypeScript and changed: ENDING.CPP, what comes after the last mission of each campaign.

import {
  FADE_PALETTE_MEDIUM, G, HOUSE_BAD, HOUSE_GOOD, KN_LMOUSE, KN_RLSE_BIT, Keyboard, Load_Alloc_Data, RESFACTOR, Skip_Sabotaged_Mission, Special, TIMER_SECOND,
  TXT_NO, TXT_SCENARIO_LOST, TXT_SCENARIO_WON, TXT_SEL_TARGET, TXT_TO_REPLAY, TXT_YES,
} from '../../engine/all.ts'
import { Interpolate_2X_Scale, Load_Picture, Read_Interpolation_Palette, Set_Interpolation_Palette } from './interpal.ts'
import type { ScreenStage } from './intro.ts'
import { Message_Box } from './msgbox.ts'
import {
  Alloc_Object, Announce, BlitList, Call_Back_Delay, Fade_To, PseudoSeenBuff, ScoreObjs, ScorePrintClass, TextPrintBuffer, type Screen,
} from './score.ts'
import { BlackPalette, Font, GamePalette, HidPage, Increase_Palette_Luminance, Palette, ScoreFontPtr, SeenBuff, Set_Font, Set_Palette, SysMemPage } from './shared.ts'

const _tanpal = [0x0, 0xED, 0xED, 0x2C, 0x2C, 0xFB, 0xFB, 0xFD, 0xFD, 0x0, 0x0, 0x0, 0x0, 0x0, 0x52, 0x0]

/**
 * What Do_Win shows behind a mission that was won. When the player then chooses the next one on the map, it leaves G.Waits as 'scored', and Map_Selection is next.
 * Behind both comes Next_Mission of the engine.
 */
export function* Victory(stage: ScreenStage, Is_Speaking: () => boolean): Screen {
  const house = G.PlayerPtr!.Class.House
  yield* Announce(TXT_SCENARIO_WON, Is_Speaking)
  yield* stage.Play_Movie(G.WinMovie)
  Keyboard.Clear()

  if (G.Scenario >= 20) yield* stage.Score_Screen()
  else if (house === HOUSE_BAD && G.Scenario === 13) yield* Nod_Ending(stage)
  else if (house === HOUSE_GOOD && G.Scenario === 15) yield* GDI_Ending(stage)
  else if (!Special.IsJurassic || !G.AreThingiesEnabled) {
    yield* stage.Score_Screen()
    Skip_Sabotaged_Mission()
    G.Waits = 'scored'
  }
}

/** What Do_Lose shows behind a mission that was lost. Returns whether the player wants to play it again, for Play_Again of the engine. */
export function* Defeat(stage: Pick<ScreenStage, 'Play_Movie'>, Is_Speaking: () => boolean): Screen<boolean> {
  yield* Announce(TXT_SCENARIO_LOST, Is_Speaking)
  yield* stage.Play_Movie(G.LoseMovie)
  Set_Palette(GamePalette)
  return (yield* Message_Box(TXT_TO_REPLAY, [TXT_YES, TXT_NO])) === 0
}

/** Films, the score, and films. The caller goes on with it once in every sixtieth of a second. */
function* GDI_Ending(stage: ScreenStage): Screen {
  yield* stage.Play_Movie(G.TempleIoned ? 'GDIFINB' : 'GDIFINA')
  yield* stage.Score_Screen()
  yield* stage.Play_Movie(G.TempleIoned ? 'GDIEND2' : 'GDIEND1')
  yield* Teasers(stage)
}

/** Nod_Ending -- play ending movies for Nod players, who choose what they shoot at. A step yields true while the player has the pointer. */
function* Nod_Ending(stage: ScreenStage): Screen {
  const KANEFINL = 'KANEFINL.AUD'
  const LOOPIE6M = 'LOOPIE6M.AUD'
  const oldfontxspacing = Font.FontXSpacing

  yield* stage.Score_Screen()

  const oldfont = Set_Font(ScoreFontPtr)
  TextPrintBuffer.Clear()
  BlitList.Clear()
  SeenBuff.Clear()
  HidPage.Clear()
  PseudoSeenBuff.Clear()

  const localpal = Uint8Array.from(Load_Alloc_Data('SATSEL.PAL')!)
  Load_Picture('SATSEL.CPS', SysMemPage)
  SysMemPage.Blit(PseudoSeenBuff)

  yield* stage.Play_Movie('NODFINAL', { clrscrn: false })

  Set_Palette(localpal) // The C++ makes the colors brighter only behind this, and so for nothing but a table that is not in a file.
  Set_Interpolation_Palette(localpal)
  Increase_Palette_Luminance(localpal, 30, 30, 30, 63)
  Read_Interpolation_Palette('SATSELIN.PAL')
  Interpolate_2X_Scale(PseudoSeenBuff, SeenBuff, 'SATSELIN.PAL')

  Keyboard.Clear()
  stage.Play_Sample(KANEFINL, 128)
  stage.Play_Sample(LOOPIE6M, 128)

  let done = false
  let selection = 1
  let printedtext = false
  while (!done) {
    if (!printedtext && !stage.Is_Sample_Playing(KANEFINL)) {
      printedtext = true
      Alloc_Object(new ScorePrintClass(TXT_SEL_TARGET, 0, 180, _tanpal))
    }
    for (const _ of Call_Back_Delay(1)) yield printedtext
    if (!Keyboard.Check()) {
      if (!stage.Is_Sample_Playing(LOOPIE6M)) stage.Play_Sample(LOOPIE6M, 128)
    } else if (stage.Is_Sample_Playing(KANEFINL)) {
      Keyboard.Clear()
    } else {
      const key = Keyboard.Get()
      if ((key & 0x10FF) === KN_LMOUSE && !(key & KN_RLSE_BIT)) {
        const { MouseQX, MouseQY } = Keyboard
        if (MouseQY >= 22 * RESFACTOR && MouseQY <= 177 * RESFACTOR) {
          done = true
          if (MouseQX < 160 * RESFACTOR && MouseQY < 100 * RESFACTOR) selection = 2
          if (MouseQX < 160 * RESFACTOR && MouseQY >= 100 * RESFACTOR) selection = 3
          if (MouseQX >= 160 * RESFACTOR && MouseQY >= 100 * RESFACTOR) selection = 4
        }
      }
    }
  }

  /* get rid of all the animating objects */
  ScoreObjs.fill(null)
  // erase the "choose a target" text
  for (const place of [SeenBuff, TextPrintBuffer]) place.Fill_Rect(0, 180 * RESFACTOR, 319 * RESFACTOR, 199 * RESFACTOR, 0)

  Keyboard.Clear()

  Set_Font(oldfont)
  Font.FontXSpacing = oldfontxspacing

  yield* stage.Play_Movie(`NODEND${selection}`, { preserve: true })
  yield* Teasers(stage)
  BlitList.Clear()
}

/** What the makers bring out next, behind the picture with the name of this game. */
function* Teasers(stage: ScreenStage): Screen {
  for (const name of ['TRAILER', 'CC2TEASE']) { // Red Alert teaser.
    if (name === 'TRAILER' && !stage.Has_Movie(name)) continue
    yield* Fade_To(BlackPalette, FADE_PALETTE_MEDIUM)
    Load_Picture('ATTRACT2.CPS', SysMemPage, Palette)
    SysMemPage.Scale(SeenBuff, 0, 0, 0, 0, 320, 199, 640, 398)
    yield* Fade_To(Palette, FADE_PALETTE_MEDIUM)
    Keyboard.Clear()
    for (let count = TIMER_SECOND * 3; count > 0; count--) yield
    yield* Fade_To(BlackPalette, FADE_PALETTE_MEDIUM)
    yield* stage.Play_Movie(name)
  }
}

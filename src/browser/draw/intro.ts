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

// Translated to TypeScript and changed: INTRO.CPP, where the player chooses his side at the start of a campaign.

import {
  G, HOUSE_BAD, HOUSE_GOOD, KN_LMOUSE, Keyboard, Load_Alloc_Data, RESFACTOR, SCEN_PLAYER_GDI, SCEN_PLAYER_NOD, Special, TXT_GDI_NAME, TXT_NOD_NAME, TXT_SEL_TRANS,
} from '../../engine/all.ts'
import { Animate_Frame, Get_Animation_Frame_Count, Open_Animation } from '../../formats/wsa.ts'
import { Interpolate_2X_Scale, Read_Interpolation_Palette, Set_Interpolation_Palette } from './interpal.ts'
import {
  Alloc_Object, BlitList, Call_Back_Delay, PseudoSeenBuff, ScoreObjs, ScorePrintClass, ScoreStatics, TextPrintBuffer, type PlaySample, type Screen,
} from './score.ts'
import { Font, HiddenPage, PALETTE_BYTES, Palette, ScoreFontPtr, SeenBuff, Set_Font, Set_Palette, SysMemPage, VisiblePage } from './shared.ts'

/** What the page gives to a screen that shows films or waits for a sound to end. A sound is known by the name of its file, and a film by its name without .VQA. */
export interface ScreenStage {
  /** Plays a sound once, at a volume from 0 to 255. */
  readonly Play_Sample: PlaySample
  Is_Sample_Playing(name: string): boolean
  Stop_Sample(name: string): void
  /** Whether the player has this film. */
  Has_Movie(name: string): boolean
  /**
   * Play_Movie of CONQUER.CPP, as a screen that is over when the film is. A film that the player does not have is passed over. The picture before it fades to
   * black, unless `preserve` is set (PreserveVQAScreen in the C++), and the screen is cleared behind it, unless `clrscrn` is false.
   */
  Play_Movie(name: string, options?: { readonly preserve?: boolean; readonly clrscrn?: boolean }): Screen
  /** The screen with the player's score, and with the best scores, which the page keeps. */
  Score_Screen(): Screen
}

const _yellowpal = [0x0, 0xC9, 0xBA, 0x93, 0x61, 0xEE, 0xEE, 0x0, 0x0, 0x0, 0x0, 0x0, 0x0, 0x0, 0x0, 0x0]
const _redpal = [0x0, 0xA8, 0xD9, 0xDA, 0xE1, 0xD4, 0xDA, 0x0, 0xE1, 0x0, 0x0, 0x0, 0x0, 0x0, 0xD4, 0x0]
const _graypal = [0x0, 0x17, 0x10, 0x12, 0x14, 0x1C, 0x12, 0x1C, 0x14, 0x0, 0x0, 0x0, 0x0, 0x0, 0x1C, 0x0]

const STATIC = 'STRUGGLE.AUD'
/** After so many sixtieths of a second the noise begins again, a little before it is over. */
const STATIC_TIME = 0x3f

/**
 * Play the introduction movies, select house: sets Whom and ScenPlayer. The caller goes on with it once in every sixtieth of a second. A step yields true
 * while the player has the pointer.
 */
export function* Choose_Side(stage: ScreenStage): Screen {
  const oldfontxspacing = Font.FontXSpacing

  TextPrintBuffer.Clear()
  BlitList.Clear()
  /* Change to the six-point font for Text_Print */
  const oldfont = Set_Font(ScoreFontPtr)

  if (Special.IsFromInstall) {
    VisiblePage.Clear()
    yield* stage.Play_Movie('INTRO2', { preserve: true, clrscrn: false })
    G.BreakoutAllowed = true
  }

  const anim = Open_Animation(Load_Alloc_Data('CHOOSE.WSA')!, Palette)
  Set_Interpolation_Palette(Palette)
  Read_Interpolation_Palette('SIDES.PAL')

  HiddenPage.Clear()
  PseudoSeenBuff.Clear()
  SysMemPage.Clear()
  VisiblePage.Clear()
  Set_Palette(Palette)

  stage.Play_Sample(STATIC, 64)
  let sample_ends = ScoreStatics.TickCount + STATIC_TIME
  Alloc_Object(new ScorePrintClass(TXT_GDI_NAME, 0, 180, _yellowpal))
  Alloc_Object(new ScorePrintClass(TXT_NOD_NAME, 180, 180, _redpal))
  Alloc_Object(new ScorePrintClass(TXT_SEL_TRANS, 103, 190, _graypal))
  Keyboard.Clear()

  let frame = 0
  /** The picture at which the screen may end, once the player has chosen. */
  let endframe = 255
  let speech = ''
  while (endframe !== frame || (speech && stage.Is_Sample_Playing(speech))) {
    Animate_Frame(anim, SysMemPage.Buffer, SysMemPage.Width, frame++)
    SysMemPage.Blit(PseudoSeenBuff, 0, 22, 0, 22, 320, 156)

    /*
    ** If the sample has stopped or is about to then restart it
    */
    if (!stage.Is_Sample_Playing(STATIC) || ScoreStatics.TickCount >= sample_ends) {
      stage.Stop_Sample(STATIC)
      stage.Play_Sample(STATIC, 64)
      sample_ends = ScoreStatics.TickCount + STATIC_TIME
    }
    for (const _ of Call_Back_Delay(3)) yield true

    if (frame >= Get_Animation_Frame_Count(anim)) frame = 0
    if (Keyboard.Check() && endframe === 255) {
      if ((Keyboard.Get() & 0x10FF) === KN_LMOUSE) {
        const { MouseQX, MouseQY } = Keyboard
        if (MouseQY > 48 * RESFACTOR && MouseQY < 150 * RESFACTOR) {
          if (MouseQX > 18 * RESFACTOR && MouseQX < 148 * RESFACTOR) {
            // Chose GDI
            G.Whom = HOUSE_GOOD
            G.ScenPlayer = SCEN_PLAYER_GDI
            endframe = 0
            speech = 'GDI_SLCT.AUD'
            stage.Play_Sample(speech, 255)
          } else if (MouseQX > 160 * RESFACTOR && MouseQX < 300 * RESFACTOR) {
            // Chose Nod
            endframe = 14
            G.Whom = HOUSE_BAD
            G.ScenPlayer = SCEN_PLAYER_NOD
            speech = 'NOD_SLCT.AUD'
            stage.Play_Sample(speech, 255)
          }
        }
      }
    }
  }

  // erase the "choose side" text
  PseudoSeenBuff.Fill_Rect(0, 180, 319, 199, 0)
  SeenBuff.Fill_Rect(0, 180 * RESFACTOR, 319 * RESFACTOR, 199 * RESFACTOR, 0)
  Interpolate_2X_Scale(PseudoSeenBuff, SeenBuff, 'SIDES.PAL')
  SysMemPage.Clear()

  Keyboard.Clear()

  /*
  ** Play the scenario 1 briefing movie. Skip the briefings if we're in special mode.
  */
  if (!Special.IsJurassic || !G.AreThingiesEnabled) {
    yield* stage.Play_Movie(G.Whom === HOUSE_GOOD ? 'GDI1' : 'NOD1PRE', { preserve: true, clrscrn: false })
  }

  /* get rid of all the animating objects */
  ScoreObjs.fill(null)

  // Behind the film of Nod its last picture stays, until the next film begins.
  if (G.Whom === HOUSE_GOOD) {
    /*
    ** Make sure the screen's fully clear after the movie plays
    */
    VisiblePage.Clear()
    Set_Palette(new Uint8Array(PALETTE_BYTES).fill(1))
  }
  stage.Stop_Sample(STATIC)

  Set_Font(oldfont)
  Font.FontXSpacing = oldfontxspacing
  BlitList.Clear()
}

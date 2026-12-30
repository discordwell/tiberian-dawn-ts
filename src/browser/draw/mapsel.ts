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

// Translated to TypeScript and changed: MAPSEL.CPP, the globe and the map on which the player chooses where the next mission is. What may be chosen, and what
// follows from it, is in the engine's mapsel.ts.

import {
  BLACK, Choose_Country, Country_Choices, Country_Row, FADE_PALETTE_MEDIUM, G, Get_Mouse_X, Get_Mouse_Y, HOUSE_GOOD, IRandom, KN_LMOUSE, Keyboard, Options, RESFACTOR, Stop_Speaking, TBLACK,
  THEME_MAP1, THEME_NONE, TXT_ANALYZING, TXT_ENHANCING_IMAGE, TXT_ENHANCING_IMAGE_DATA, TXT_ESTABLISHING_TRADITIONAL_BOUNDARIES, TXT_FOR_VISUAL_REFERENCE, TXT_ISOLATING_OPERATIONAL_THEATER,
  TXT_MAP_A00, TXT_MAP_ARMY0, TXT_MAP_C00, TXT_MAP_CLICK2, TXT_MAP_COUNTRYNAME0, TXT_MAP_GDI, TXT_MAP_GDISTAT0, TXT_MAP_GDISTAT2, TXT_MAP_GDISTAT3, TXT_MAP_GDISTAT5, TXT_MAP_GDP00, TXT_MAP_GOVT0,
  TXT_MAP_LOCATE, TXT_MAP_MILITARY0, TXT_MAP_NEXT_MISSION, TXT_MAP_NOD, TXT_MAP_NODSTAT0, TXT_MAP_NODSTAT1, TXT_MAP_NODSTAT2, TXT_MAP_NODSTAT3, TXT_MAP_NODSTAT4, TXT_MAP_P01, TXT_MAP_PC00,
  TXT_MAP_SELECT, TXT_MAP_TO_ATTACK, TXT_READING_IMAGE_DATA, Text_String, Theme, WINDOW_MAIN, type EastWest, type Three,
} from '../../engine/all.ts'
import { Load_Uncompress } from '../../formats/cps.ts'
import { Animate_Frame, Get_Animation_Frame_Count, Open_Animation, type SysAnimHeaderType } from '../../formats/wsa.ts'
import { Interpolate_2X_Scale, Read_Interpolation_Palette, Set_Interpolation_Palette } from './interpal.ts'
import {
  Alloc_Object, BlitList, Call_Back_Delay, Fade_To, MultiStagePrintClass, Play_Sample, PseudoSeenBuff, ScoreObjs, ScorePrintClass, ScoreStatics, Set_Font_Palette, Set_Play_Sample, TextPrintBuffer,
  type PlaySample, type Screen,
} from './score.ts'
import {
  BlackPalette, CC_Draw_Shape, CurrentPalette, GraphicBufferClass, HidPage, HiddenPage, Increase_Palette_Luminance, PALETTE_BYTES, Palette, Retrieve, SHAPE_CENTER, SHAPE_WIN_REL, ScoreFontPtr, SeenBuff,
  Set_Font, Set_Logic_Page, Set_Palette, String_Pixel_Width, SysMemPage,
} from './shared.ts'

/**
 * For each mission, in the order of the engine's list: the frame that shows the land as it was before, the frame at which the arrows to the next countries
 * begin, the color that each of these countries has in CLICK_E.CPS or CLICK_A.CPS, and its shape in COUNTRYE.SHP or COUNTRYA.SHP.
 */
const CountryArray: readonly (readonly [Start: EastWest<number>, ContAnim: EastWest<number>, CountryColor: EastWest<Three>, CountryShape: EastWest<Three>])[] = [
  // GDI, from mission 1
  [[0, 0], [3, 3], [[0x95, 0, 0], [0x95, 0, 0]], [[17, 0, 0], [17, 0, 0]]],
  [[16, 16], [19, 19], [[0x80, 0, 0], [0x80, 0, 0]], [[0, 0, 0], [0, 0, 0]]],
  [[32, 32], [35, 35], [[0x81, 0x82, 0x83], [0x81, 0x82, 0x83]], [[3, 3, 1], [3, 3, 1]]],
  [[48, 64], [51, 67], [[0x84, 0x85, 0], [0x86, 0x87, 0]], [[4, 4, 0], [2, 2, 0]]],
  [[99, 99], [102, 102], [[0x88, 0x89, 0], [0x88, 0x89, 0]], [[7, 7, 0], [7, 7, 0]]],
  [[80, 83], [86, 86], [[0x88, 0x89, 0], [0x88, 0x89, 0]], [[7, 7, 0], [7, 7, 0]]],
  [[115, 0], [118, 0], [[0x8B, 0x8A, 0], [0x8B, 0x8A, 0]], [[6, 8, 0], [6, 8, 0]]],
  [[131, 0], [134, 0], [[0x8C, 0, 0], [0x8C, 0, 0]], [[9, 0, 0], [9, 0, 0]]],
  [[147, 0], [150, 0], [[0x8D, 0x8E, 0], [0, 0, 0]], [[10, 13, 0], [0, 0, 0]]],
  [[163, 0], [166, 0], [[0x8F, 0, 0], [0, 0, 0]], [[16, 0, 0], [0, 0, 0]]],
  [[179, 0], [182, 0], [[0x90, 0x91, 0], [0, 0, 0]], [[14, 15, 0], [0, 0, 0]]],
  [[195, 0], [198, 0], [[0x92, 0x93, 0], [0, 0, 0]], [[12, 12, 0], [0, 0, 0]]],
  [[211, 0], [214, 0], [[0x93, 0, 0], [0, 0, 0]], [[12, 0, 0], [0, 0, 0]]],
  [[0, 0], [3, 0], [[0x81, 0x82, 0x83], [0, 0, 0]], [[0, 0, 0], [0, 0, 0]]],
  // Nod, from mission 1
  [[0, 0], [3, 0], [[0x80, 0x81, 0], [0, 0, 0]], [[4, 4, 0], [0, 0, 0]]],
  [[16, 0], [19, 0], [[0x82, 0x83, 0], [0, 0, 0]], [[6, 6, 0], [0, 0, 0]]],
  [[32, 0], [35, 0], [[0x84, 0x85, 0], [0, 0, 0]], [[5, 5, 0], [0, 0, 0]]],
  [[48, 0], [51, 0], [[0x86, 0, 0], [0, 0, 0]], [[0, 0, 0], [0, 0, 0]]],
  [[64, 0], [67, 0], [[0x87, 0x88, 0x89], [0, 0, 0]], [[1, 2, 3], [0, 0, 0]]],
  [[80, 0], [83, 0], [[0x8A, 0x8B, 0x8C], [0, 0, 0]], [[9, 7, 8], [0, 0, 0]]],
  [[96, 0], [99, 0], [[0x8D, 0x8E, 0], [0, 0, 0]], [[10, 10, 0], [0, 0, 0]]],
  [[112, 0], [115, 0], [[0xA0, 0, 0], [0, 0, 0]], [[4, 4, 0], [0, 0, 0]]],
  [[128, 0], [131, 0], [[0x8F, 0x90, 0], [0, 0, 0]], [[11, 15, 0], [0, 0, 0]]],
  [[144, 0], [147, 0], [[0x91, 0x92, 0], [0, 0, 0]], [[12, 16, 0], [0, 0, 0]]],
  [[160, 0], [163, 0], [[0x93, 0, 0], [0, 0, 0]], [[13, 0, 0], [0, 0, 0]]],
  [[0, 0], [3, 0], [[0x81, 0x82, 0x83], [0, 0, 0]], [[14, 0, 0], [0, 0, 0]]],
]

/** Where the middle of each country's shape lies. */
const _countryx = [
  195, 217, 115, 167, 244, 97, 130, 142, 171, 170, 139, 158, 180, 207, 177, 213, 201, 198,
  /* Nod countries */
  69, 82, 105, 119, 184, 149, 187, 130, 153, 124, 162, 144, 145, 164, 166, 200, 201,
]
const _countryy = [
  35, 57, 82, 75, 93, 111, 108, 91, 100, 111, 120, 136, 136, 117, 158, 143, 167, 21,
  /* Nod countries */
  45, 80, 75, 76, 31, 64, 69, 89, 88, 106, 115, 139, 168, 164, 183, 123, 154,
]

/** What the computer knows about a country. The numbers are places in the lists of texts, and those of Nod in percent where the title is one of percents. */
const GDIStats = [
  // Name, population, area, capital, government, GDP, conflict, military
  [0, 1, 0, 0, 0, 0, 0, 0],
  [1, 2, 1, 1, 1, 1, 1, 3],
  [1, 2, 1, 1, 1, 1, 2, 3],
  [2, 3, 2, 2, 0, 0, 3, 1],
  [3, 4, 3, 3, 3, 2, 4, 1],
  [3, 4, 3, 3, 3, 2, 4, 1],
  [4, 5, 4, 4, 2, 3, 5, 5],
  [4, 5, 4, 4, 2, 3, 6, 5],
  [5, 6, 5, 5, 0, 4, 7, 2],
  [5, 6, 5, 5, 0, 4, 7, 2],
  [6, 7, 6, 6, 0, 0, 8, 0],
  [7, 8, 7, 7, 4, 5, 0, 2],
  [8, 9, 8, 8, 4, 6, 10, 2],
  [9, 10, 9, 9, 0, 7, 11, 1],
  [10, 11, 10, 10, 0, 8, 12, 2],
  [11, 12, 11, 11, 5, 9, 13, 3],
  [12, 13, 12, 12, 6, 10, 14, 2],
  [13, 14, 13, 13, 0, 11, 15, 2],
  [14, 15, 14, 14, 0, 12, 16, 3],
  [14, 15, 14, 14, 0, 12, 17, 3],
  [15, 16, 15, 15, 7, 13, 18, 4],
  // Hack in a slot for Estonia
  [34, 17, 16, 16, 0, 0, 19, 0],
]
const NodStats = [
  // Name, population, expendable, capital, government, corruptible, worth, conflict, military, probability
  [16, 18, 38, 17, 8, 86, 14, 20, 0, 23],
  [17, 19, 75, 18, 0, 18, 15, 21, 1, 82],
  [17, 19, 75, 18, 0, 18, 15, 22, 1, 82],
  [18, 20, 50, 19, 9, 52, 16, 23, 0, 72],
  [18, 20, 50, 19, 9, 52, 16, 24, 0, 72],
  [19, 21, 80, 20, 0, 85, 17, 25, 2, 35],
  [19, 21, 80, 20, 0, 85, 17, 26, 2, 35],
  [20, 22, 50, 21, 10, 48, 17, 27, 2, 24],
  [21, 23, 33, 22, 0, 28, 18, 28, 3, 67],
  [22, 24, 75, 23, 6, 17, 19, 29, 2, 80],
  [23, 25, 60, 24, 7, 93, 20, 30, 3, 50],
  [24, 26, 5, 25, 0, 84, 21, 31, 2, 22],
  [25, 27, 55, 26, 0, 48, 22, 32, 3, 62],
  [26, 28, 65, 27, 0, 41, 23, 33, 2, 49],
  [27, 29, 72, 28, 0, 74, 24, 34, 3, 54],
  [27, 29, 72, 28, 0, 74, 24, 35, 3, 54],
  [17, 30, 45, 29, 6, 3, 15, 36, 3, 100],
  [28, 31, 45, 30, 0, 63, 25, 37, 2, 66],
  [29, 32, 55, 31, 0, 27, 26, 38, 2, 68],
  [30, 33, 5, 32, 0, 65, 27, 39, 4, 74],
  [31, 34, 65, 33, 0, 52, 19, 40, 2, 84],
  [32, 35, 2, 34, 11, 12, 28, 41, 2, 92],
  [33, 36, 10, 35, 0, 8, 29, 42, 1, 100],
]

const _greenpal = [0, 0x41, 0x42, 0x43, 0x44, 0x44, 0x44, 0x44, 0x44, 0x44, 0x44, 0x44, 0x44, 0x44, 0x44, 0x44]
const _othergreenpal = [0, 0x21, 0x22, 0x23, 0x24, 0x25, 0x26, 0x26, 0x26, 0x26, 0x26, 0x26, 0x26, 0x26, 0x26, 0x26]
const _regpal = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]

const Play = (name: string, volume: number): void => Play_Sample(name, Options.Normalize_Sound(volume))
const Animate = (anim: SysAnimHeaderType, page: GraphicBufferClass, frame: number): boolean => Animate_Frame(anim, page.Buffer, page.Width, frame)

/** The colors of the next picture, brighter than in its file, and the table to double it with. */
function Take_Colors(palette: Uint8Array, name: string): void {
  Set_Interpolation_Palette(palette)
  Increase_Palette_Luminance(palette, 30, 30, 30, 63)
  Read_Interpolation_Palette(name)
}

/** Fills the place of a text at the upper edge of the screen: with BLACK to take the letters away, with TBLACK to show the picture there again. */
const Fill_Text = (text: number, color: number, x = 0, height = 12): void =>
  TextPrintBuffer.Fill_Rect(RESFACTOR * x, RESFACTOR * 10, RESFACTOR * (x + String_Pixel_Width(Text_String(text))), RESFACTOR * (10 + height), color)

/** Takes a text away, and what lies behind it. */
function Erase(left: number, top: number, right: number, bottom: number, behind = BLACK): void {
  PseudoSeenBuff.Fill_Rect(left, top, right, bottom, behind)
  TextPrintBuffer.Fill_Rect(RESFACTOR * left, RESFACTOR * top, RESFACTOR * right, RESFACTOR * bottom, BLACK)
}

/**
 * Lets the player choose where the next mission is, and sets ScenDir and ScenVar. The caller goes on with it once in every sixtieth of a second. A step
 * yields true while the player has the pointer.
 */
export function* Map_Selection(play: PlaySample): Generator<boolean | void, void> {
  const is_gdi = G.PlayerPtr!.Class.House === HOUSE_GOOD
  const lastscenario = G.Scenario === (is_gdi ? 14 : 12)
  let attackxcoord = 0
  const localpalette = new Uint8Array(PALETTE_BYTES)
  const grey2palette = new Uint8Array(PALETTE_BYTES)
  const progresspalette = new Uint8Array(PALETTE_BYTES)

  Set_Play_Sample(play)
  Keyboard.Clear()
  Set_Font(ScoreFontPtr) // The C++ does not put the old font back.
  Set_Font_Palette(_regpal)
  Set_Palette(BlackPalette)

  // Check if they're even entitled to map selection this time
  const choices = Country_Choices()
  if (choices === 0) return
  const [Start, ContAnim, CountryColor, CountryShape] = CountryArray[Country_Row()]

  Theme.Queue_Song(THEME_MAP1)

  /*
  ** Extra graphic buffer to draw text into
  */
  TextPrintBuffer.Clear()
  BlitList.Clear()

  /*
  ** Now start the process where we fade the gray earth in.
  */
  const greyearth = Open_Animation(Retrieve('GREYERTH.WSA')!, localpalette)
  const greyearth2 = Open_Animation(Retrieve('E-BWTOCL.WSA')!, grey2palette)

  /*
  ** Load the spinning-globe anim
  */
  const anim = Open_Animation(Retrieve(is_gdi ? 'HEARTH_E.WSA' : 'HEARTH_A.WSA')!, Palette)
  const map = is_gdi ? (lastscenario ? 'HBOSNIA.WSA' : 'EUROPE.WSA') : lastscenario ? 'HSAFRICA.WSA' : 'AFRICA.WSA'
  const progress = Open_Animation(Retrieve(map)!, progresspalette)

  SysMemPage.Clear()
  PseudoSeenBuff.Clear()
  HiddenPage.Clear()

  Take_Colors(Palette, 'MAP1.PAL')

  Animate(greyearth, SysMemPage, 0)

  yield* Bit_It_In_Scale(0, 0, 320, 200, SysMemPage, PseudoSeenBuff)
  PseudoSeenBuff.Put_Pixel(237, 92, TBLACK)
  PseudoSeenBuff.Put_Pixel(237, 93, TBLACK)

  Interpolate_2X_Scale(PseudoSeenBuff, SeenBuff, 'MAP1.PAL')

  Take_Colors(localpalette, 'MAP_LOCL.PAL')

  Play('APPEAR1.AUD', 110)
  yield* Fade_To(localpalette, FADE_PALETTE_MEDIUM)
  for (let i = 1; i < Get_Animation_Frame_Count(greyearth); i++) {
    yield* Call_Back_Delay(4)
    Animate(greyearth, PseudoSeenBuff, i)
  }

  yield* Call_Back_Delay(4)

  SysMemPage.Clear()
  Animate(greyearth2, SysMemPage, 0)

  Take_Colors(grey2palette, 'MAP_GRY2.PAL')
  Set_Palette(grey2palette)

  SysMemPage.Blit(PseudoSeenBuff)

  yield* Call_Back_Delay(4)
  for (let i = 1; i < Get_Animation_Frame_Count(greyearth2); i++) {
    Animate(greyearth2, PseudoSeenBuff, i)
    yield* Call_Back_Delay(4)
  }

  /*
  ** Copy the first frame up to the seenpage (while screen is black)
  */
  SysMemPage.Clear()
  Animate(anim, SysMemPage, 1)
  SysMemPage.Blit(PseudoSeenBuff)

  Interpolate_2X_Scale(PseudoSeenBuff, SeenBuff)

  Stop_Speaking() // The C++ waits here for whoever speaks, but after this nobody does.

  /*
  ** now make the grid appear
  */
  SysMemPage.Blit(PseudoSeenBuff)
  Interpolate_2X_Scale(PseudoSeenBuff, SeenBuff)

  Play('SFX4.AUD', 130)
  Play('TEXT2.AUD', 90)

  let frame = 1

  while (frame < Get_Animation_Frame_Count(anim)) {
    if (frame === 16 || frame === 33 || frame === 44 || frame === 70 || frame === 73) Play('TEXT2.AUD', 90)
    if (frame === 21 || frame === 27) Play('TARGET1.AUD', 90)
    if (frame === 45 || frame === 47 || frame === 49) Play('BEEPY6.AUD', 90)
    if (frame === 51) Play('WORLD2.AUD', 90)
    if (frame === 70 || frame === 72) Play('BEEPY2.AUD', 90)
    if (frame === 74) Play('TARGET2.AUD', 110)

    switch (frame) {
      case 1:
        Alloc_Object(new MultiStagePrintClass(TXT_READING_IMAGE_DATA, 0, 10, _othergreenpal))
        break

      case 16:
        Fill_Text(TXT_READING_IMAGE_DATA, BLACK)
        break

      case 17:
        Fill_Text(TXT_READING_IMAGE_DATA, TBLACK)
        Alloc_Object(new MultiStagePrintClass(TXT_ANALYZING, 0, 10, _othergreenpal))
        break

      case 33:
        Fill_Text(TXT_ANALYZING, BLACK)
        break

      case 34:
        Fill_Text(TXT_ANALYZING, TBLACK)
        Alloc_Object(new MultiStagePrintClass(TXT_ENHANCING_IMAGE_DATA, 0, 10, _othergreenpal))
        break

      case 44:
        Fill_Text(TXT_ENHANCING_IMAGE_DATA, BLACK)
        break

      case 45:
        Fill_Text(TXT_ENHANCING_IMAGE_DATA, TBLACK)
        Alloc_Object(new MultiStagePrintClass(TXT_ISOLATING_OPERATIONAL_THEATER, 0, 10, _othergreenpal))
        break

      case 70:
        Fill_Text(TXT_ISOLATING_OPERATIONAL_THEATER, BLACK)
        break

      case 71:
        Fill_Text(TXT_ISOLATING_OPERATIONAL_THEATER, TBLACK)
        Alloc_Object(new MultiStagePrintClass(TXT_ESTABLISHING_TRADITIONAL_BOUNDARIES, 0, 10, _othergreenpal))
        break

      case 74:
        Alloc_Object(new MultiStagePrintClass(TXT_FOR_VISUAL_REFERENCE, 0, 22, _othergreenpal))
        break
    }

    Animate(anim, PseudoSeenBuff, frame++)
    yield* Call_Back_Delay(3)
  }

  Fill_Text(TXT_ESTABLISHING_TRADITIONAL_BOUNDARIES, BLACK, 0, 24)
  yield* Call_Back_Delay(1)
  Fill_Text(TXT_ESTABLISHING_TRADITIONAL_BOUNDARIES, TBLACK, 0, 24)
  yield* Call_Back_Delay(1)

  Keyboard.Clear()
  BlitList.Clear()

  /*
  ** Freeze on the map of Europe or Africa
  */
  SysMemPage.Clear()
  Animate(progress, SysMemPage, 0)

  SysMemPage.Blit(PseudoSeenBuff)

  Take_Colors(progresspalette, 'MAP_PROG.PAL')

  const europe = new GraphicBufferClass(SysMemPage.Get_Width(), SysMemPage.Get_Height())
  SysMemPage.Blit(europe)

  /*
  ** Now show territories as they existed last scenario
  */
  let startframe = Start[G.ScenDir]
  if (startframe) {
    Animate(progress, SysMemPage, startframe)
    SysMemPage.Blit(PseudoSeenBuff)
  }
  Set_Palette(progresspalette)
  yield* Call_Back_Delay(45)

  /*
  ** Now dissolve in first advance of territories. A text that stands on the map would be drawn over by the next dissolve, so what lies behind it is kept.
  */
  const xcoord = is_gdi ? 0 : 204
  const backpage = new GraphicBufferClass(20 * 6, 8)
  SysMemPage.Blit(backpage, xcoord, 1, 0, 0, 20 * 6, 8)
  Play('TEXT2.AUD', 90)
  Alloc_Object(new ScorePrintClass(is_gdi ? TXT_MAP_GDI : TXT_MAP_NOD, xcoord, 2, _greenpal))
  yield* Call_Back_Delay(60)

  Play('COUNTRY1.AUD', 90)
  Animate(progress, SysMemPage, startframe + 1)
  yield* Bit_It_In_Scale(0, 0, 320, 200, SysMemPage, PseudoSeenBuff, 1, 1)
  backpage.Blit(SysMemPage, 0, 0, xcoord, 1, 20 * 6, 8)
  yield* Call_Back_Delay(85)

  /*
  ** Now dissolve in second advance of territories
  */
  Erase(xcoord, 0, xcoord + 6 * 16, 8)
  Interpolate_2X_Scale(PseudoSeenBuff, SeenBuff)

  SysMemPage.Blit(backpage, xcoord, 1, 0, 0, 20 * 6, 8)
  if (!lastscenario) {
    Play('TEXT2.AUD', 90)
    Alloc_Object(new ScorePrintClass(is_gdi ? TXT_MAP_NOD : TXT_MAP_GDI, xcoord, 12, _greenpal))
    yield* Call_Back_Delay(65)
  }

  Play('COUNTRY1.AUD', 90)
  Animate(progress, SysMemPage, startframe + 2)
  yield* Bit_It_In_Scale(0, 0, 320, 200, SysMemPage, PseudoSeenBuff, 1, 1)
  backpage.Blit(SysMemPage, 0, 0, xcoord, 11, 20 * 6, 8)
  if (!lastscenario) yield* Call_Back_Delay(85)
  Erase(xcoord, 12, xcoord + 6 * 16, 20)
  Interpolate_2X_Scale(PseudoSeenBuff, SeenBuff)

  startframe = ContAnim[G.ScenDir]

  /*
  ** Now print the text over the page
  */
  Play('TEXT2.AUD', 90)
  Alloc_Object(new ScorePrintClass(TXT_MAP_LOCATE, 0, 160, _greenpal))
  yield* Call_Back_Delay(20)
  Alloc_Object(new ScorePrintClass(TXT_MAP_NEXT_MISSION, 0, 170, _greenpal))
  yield* Call_Back_Delay(50)

  if (lastscenario) {
    /*
    ** If we're on the last scenario, erase that text before doing the crosshairs
    */
    SysMemPage.Fill_Rect(0, 160, 20 * 6, 176, TBLACK)
    Erase(0, 160, 20 * 6, 176, TBLACK)
    for (const page of [SeenBuff, HidPage]) page.Fill_Rect(0, RESFACTOR * 160, RESFACTOR * 20 * 6, RESFACTOR * 176, TBLACK)
    BlitList.Clear()
    yield* Bit_It_In_Scale(0, 0, 320, 200, SysMemPage, PseudoSeenBuff)

    /*
    ** Fix up the palette that seems different for the last scenario
    */
    const name = is_gdi ? 'LASTSCNG.PAL' : 'LASTSCNB.PAL'
    Set_Interpolation_Palette(CurrentPalette)
    Read_Interpolation_Palette(name)
    Interpolate_2X_Scale(PseudoSeenBuff, SeenBuff, name)
  }

  let q = 0
  for (frame = 0; frame < (lastscenario ? Get_Animation_Frame_Count(progress) - 4 : 13); frame++) {
    if (frame === 0 || frame === 2) Play('BEEPY3.AUD', 90)
    if (frame === 6) Play('NEWTARG1.AUD', 90)

    if (lastscenario) {
      const x = is_gdi ? 0 : 210
      switch (frame) {
        case 23:
          Alloc_Object(new MultiStagePrintClass(TXT_ENHANCING_IMAGE, x, 10, _othergreenpal))
        // The C++ goes on into the next case.
        case 35:
          Fill_Text(TXT_ENHANCING_IMAGE, BLACK, x)
          break

        case 36:
          Fill_Text(TXT_ENHANCING_IMAGE, TBLACK, x)
          break
      }
    }

    Animate(progress, PseudoSeenBuff, startframe + frame)
    yield* Call_Back_Delay(6)
    /* Cause it to cycle on the flashing on the country for a little while */
    if (!lastscenario && frame === 4 && q < 4) {
      frame = 2
      q++
    }
  }

  // erase the "Locating Coordinates" message...
  Play('BEEPY6.AUD', 90)
  if (!lastscenario) {
    SysMemPage.Fill_Rect(0, 160, 20 * 6, 176, TBLACK)
    Erase(0, 160, 20 * 6, 176, TBLACK)
  }

  Interpolate_2X_Scale(PseudoSeenBuff, SeenBuff)

  /*
  ** Now the crosshairs are over the target countries - loop until a
  ** selection is made. The player does not see the page with a color for each country.
  */
  const click = is_gdi ? (lastscenario ? 'CLICK_EB.CPS' : 'CLICK_E.CPS') : lastscenario ? 'CLICK_SA.CPS' : 'CLICK_A.CPS'
  SysMemPage.Buffer.set(Load_Uncompress(Retrieve(click)!))
  if (!is_gdi && lastscenario) attackxcoord = 200

  Play('TEXT2.AUD', 90)
  Alloc_Object(new ScorePrintClass(TXT_MAP_SELECT, attackxcoord, 160, _greenpal))
  yield* Cycle_Call_Back_Delay(16, progresspalette)
  Alloc_Object(new ScorePrintClass(TXT_MAP_TO_ATTACK, attackxcoord, 170, _greenpal))
  yield* Cycle_Call_Back_Delay(24, progresspalette)

  let selection = 0
  let color = 0
  Keyboard.Clear()
  for (let done = false; !done; ) {
    for (const _ of Cycle_Call_Back_Delay(1, progresspalette)) yield true

    // Check for the mouse button. Without the bit that says whether it went down or up: both count.
    if (Keyboard.Check() && (Keyboard.Get() & 0x10FF) === KN_LMOUSE) {
      for (selection = 0; selection < choices; selection++) {
        color = SysMemPage.Get_Pixel(Math.trunc(Get_Mouse_X() / RESFACTOR), Math.trunc(Get_Mouse_Y() / RESFACTOR))

        /*
        ** Special hack for Egypt the second time through
        */
        const country = CountryColor[G.ScenDir][selection]
        if (country === 0xA0 && (color === 0x80 || color === 0x81)) color = 0xA0

        if (country === color) {
          Play('WORLD2.AUD', 90)
          done = true
          break
        }
        Play('SCOLD1.AUD', 90)
      }
    }
  }
  Choose_Country(selection)

  if (!lastscenario) {
    /*
    ** Now it's time to highlight the country we're going to. First erase "Select country to attack".
    */
    Erase(attackxcoord, 160, attackxcoord + 17 * 6, 178)
    Interpolate_2X_Scale(PseudoSeenBuff, SeenBuff)

    /*
    ** Draw the country's shape in non-fading colors
    */
    Set_Logic_Page(SysMemPage)
    europe.Blit(SysMemPage)
    const shape = CountryShape[G.ScenDir][selection]
    const xyindex = shape + (is_gdi ? 0 : 18)
    const x = _countryx[xyindex]
    const y = _countryy[xyindex]
    CC_Draw_Shape(Retrieve(is_gdi ? 'COUNTRYE.SHP' : 'COUNTRYA.SHP'), shape, x, y, WINDOW_MAIN, SHAPE_WIN_REL | SHAPE_CENTER)
    SysMemPage.Blit(PseudoSeenBuff)
    Interpolate_2X_Scale(PseudoSeenBuff, SeenBuff)

    /*
    ** Now clear the palette of all but the country's colors, and fade
    ** the palette down
    */
    localpalette.set(Retrieve('DARK_E.PAL')!)
    Take_Colors(localpalette, 'MAP_LOC2.PAL')
    Interpolate_2X_Scale(PseudoSeenBuff, SeenBuff, 'MAP_LOC2.PAL')
    yield* Fade_To(localpalette, FADE_PALETTE_MEDIUM)

    yield* Print_Statistics(color & 0x7F, x, y)
  } else {
    localpalette.set(Retrieve(is_gdi ? 'DARK_B.PAL' : 'DARK_SA.PAL')!)
    Take_Colors(localpalette, 'MAP_LOC3.PAL')
    Interpolate_2X_Scale(PseudoSeenBuff, SeenBuff, 'MAP_LOC3.PAL')
    Set_Palette(localpalette)

    Erase(attackxcoord, 160, attackxcoord + 17 * 6, 199) // erase "Select country to attack"
    Interpolate_2X_Scale(PseudoSeenBuff, SeenBuff)

    Animate(progress, PseudoSeenBuff, Get_Animation_Frame_Count(progress) - 1)
    Set_Palette(localpalette)
    PseudoSeenBuff.Blit(SysMemPage)
    yield* Print_Statistics(20, 160, is_gdi ? 0 : 160)
  }

  Theme.Queue_Song(THEME_NONE)
  yield* Fade_To(BlackPalette, FADE_PALETTE_MEDIUM)
  BlitList.Clear()
}

/** Prints statistics on country selected, and waits for a key or a click. xpos and ypos are the country's place on the map: the text goes where it is not. */
function* Print_Statistics(country: number, xpos: number, ypos: number): Screen {
  /* Change to the six-point font for Text_Print */
  const oldfont = Set_Font(ScoreFontPtr)

  let nameindex: number
  let lines: readonly (readonly [title: number, value: number | string])[]
  if (G.PlayerPtr!.Class.House === HOUSE_GOOD) {
    const [name, pop, area, capital, govt, gdp, conflict, military] = GDIStats[country]
    nameindex = name
    const values = [TXT_MAP_P01 - 1 + pop, TXT_MAP_A00 + area, TXT_MAP_C00 + capital, TXT_MAP_GOVT0 + govt, TXT_MAP_GDP00 + gdp, TXT_MAP_PC00 + conflict, TXT_MAP_ARMY0 + military]
    lines = values.map((value, index) => [TXT_MAP_GDISTAT0 + index, value])
  } else { // Nod statistics
    if (country > 30) country = 15 // hack for 2nd time in Egypt
    else if (country >= 15) country++ // hack to account for Egypt
    country++

    const [name, pop, expendable, capital, govt, corruptible, worth, conflict, military, probability] = NodStats[country]
    nameindex = name
    lines = [
      [TXT_MAP_GDISTAT0, TXT_MAP_P01 - 1 + pop], [TXT_MAP_NODSTAT0, `${expendable}%`], [TXT_MAP_GDISTAT2, TXT_MAP_C00 + capital], [TXT_MAP_GDISTAT3, TXT_MAP_GOVT0 + govt],
      [TXT_MAP_NODSTAT1, `${corruptible}%`], [TXT_MAP_NODSTAT2, TXT_MAP_GDP00 + worth], [TXT_MAP_GDISTAT5, TXT_MAP_PC00 + conflict], [TXT_MAP_NODSTAT3, TXT_MAP_MILITARY0 + military],
      [TXT_MAP_NODSTAT4, `${probability}%`],
    ]
  }

  xpos = xpos > 128 ? 8 : 136
  ypos = ypos > 100 ? 8 : 104 - 6
  Alloc_Object(new ScorePrintClass(TXT_MAP_COUNTRYNAME0 + nameindex, xpos, ypos, _greenpal))
  yield* Call_Back_Delay(Text_String(TXT_MAP_COUNTRYNAME0 + nameindex).length * 3)
  ypos += 16
  for (const [title, value] of lines) {
    Alloc_Object(new ScorePrintClass(title, xpos, ypos, _greenpal))
    yield* Call_Back_Delay(Text_String(title + 3).length) // The C++ means the length of the title less 3, and takes that of the third title after it.
    Alloc_Object(new ScorePrintClass(value, xpos + 6 * Text_String(title).length, ypos, _greenpal))
    ypos += 8
  }

  Alloc_Object(new ScorePrintClass(TXT_MAP_CLICK2, 160 - 17 * 3, 193 - 6, _greenpal))

  while (ScoreObjs.some((obj) => obj !== null)) yield* Call_Back_Delay(1)

  Keyboard.Clear()
  while (!Keyboard.Check() && !ScoreStatics.ControlQ) yield* Call_Back_Delay(1)
  Keyboard.Clear()
  Set_Font(oldfont)
}

let _counter = 0

/** Lets the arrows over the countries pulse: every fourth time the colors 249 to 254 move on by one place. */
function* Cycle_Call_Back_Delay(time: number, pal: Uint8Array): Screen {
  while (time--) {
    _counter = (_counter + 1) & 3
    if (_counter === 0) {
      const first = pal.slice(249 * 3, 250 * 3)
      pal.copyWithin(249 * 3, 250 * 3, 255 * 3)
      pal.set(first, 254 * 3)
      Set_Palette(pal)
    }
    yield* Call_Back_Delay(1)
  }
}

/**
 * Pixel fade graphic copy: a picture comes point by point, in an order by chance. The numbers are drawn from the generator that also decides the game. With
 * dagger it grows from the middle of the upper edge as well.
 *
 * @param delay So many sixtieths of a second go by with every second line. Without a delay the original takes as long as the machine needs, and here no time goes by.
 */
export function* Bit_It_In_Scale(x: number, y: number, w: number, h: number, src: GraphicBufferClass, dest: GraphicBufferClass, delay = 0, dagger = 0): Screen {
  const Shuffled = (count: number): number[] => {
    const index = Array.from({ length: count }, (_, i) => i)
    for (let i = 0; i < count; i++) {
      const k = IRandom(0, count - 1)
      const n = index[k]
      index[k] = index[i]
      index[i] = n
    }
    return index
  }
  const xindex = Shuffled(w)
  const yindex = Shuffled(h)
  const Copy = (column: number, row: number): void => dest.Put_Pixel(column, row, src.Get_Pixel(column, row))

  for (let j = 0; j < h; j++) {
    // execute delay every other line
    if (j & 1) for (let i = delay; i > 0; i--) yield* Call_Back_Delay(1)

    for (let i = 0; i < w; i++) Copy(x + xindex[i], y + yindex[(j + i) % h])
    if (dagger) {
      for (let q = j; q >= 0; q--) {
        Copy(160 - (j - q), q)
        Copy(160 + (j - q), q)
      }
    }
  }
}

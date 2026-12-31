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

// Translated to TypeScript and changed: SCORE.CPP with its header and TEXTBLIT.H, the screens after a mission and after a game of several houses, and
// from SCENARIO.CPP what is written over the map when a mission ends. What the screens count is in the engine's score.ts.
//
// The original waits inside of these functions. Here each screen is a generator, and the caller goes on with it once in every sixtieth of a second, shows
// SeenBuff in the colors of CurrentPalette, and hands the keys and clicks to Keyboard as in the game. The screen is over when the generator is.
//
// The pictures are drawn on PseudoSeenBuff, at 320 by 200, and shown twice as large. The texts are written on TextPrintBuffer at the size of the screen,
// and BlitList has the places where they stand. The shaking of the screen when the building falls is left out: Shake_Screen of the original does nothing.

import {
  BLACK, DO_GUN_DEATH, DO_STAND_READY, DO_WALK, Enter_Hall_Of_Fame, FADE_PALETTE_FAST, G, INFANTRY_C1, INFANTRY_E1, INFANTRY_E5, InfantryTypeClass, KA_BACKSPACE,
  KA_NONE, KA_RETURN, KA_SPACE, KA_TILDA, KN_ALT_BIT, KN_CTRL_BIT, KN_LCTRL, KN_Q, Keyboard, LTBLUE, LTCYAN, Lepton_To_Pixel, Load_Alloc_Data, MAX_FAMENAME_LENGTH, MOUSE_NORMAL, MPlayerScore, Map, NUMFAMENAMES,
  Options, RED, RESFACTOR, Random, Score, Sound_Effect_Voctype_Voltype_Int_Short, TBLACK, THEME_NONE, THEME_WIN1, TIMER_SECOND, TPF_CENTER, TPF_VCR, TXT_MAP_CLICK2, TXT_MISSION,
  TXT_SCORE_BUIL, TXT_SCORE_BUIL1, TXT_SCORE_BUIL2, TXT_SCORE_CASU, TXT_SCORE_EFFI, TXT_SCORE_ENDCRED, TXT_SCORE_GDI, TXT_SCORE_LEAD, TXT_SCORE_NEUT, TXT_SCORE_NOD, TXT_SCORE_TIME,
  TXT_SCORE_TIMEFORMAT1, TXT_SCORE_TIMEFORMAT2, TXT_SCORE_TOP, TXT_SCORE_TOTA, Text_String, Theme, VOC_CRUMBLE, VOL_FULL, WHITE, WINDOW_MAIN, type Fame, type ScoreResult,
} from '../../engine/all.ts'
import { Get_Build_Frame_Count } from '../../formats/keyframe.ts'
import { Animate_Frame, Get_Animation_Frame_Count, Open_Animation } from '../../formats/wsa.ts'
import { Interpolate_2X_Scale, Set_Interpolation_Palette } from './interpal.ts'
import { Bit_It_In_Scale } from './mapsel.ts'
import {
  BlackPalette, CC_Draw_Shape, Fade_Palette_To, Fancy_Text_Print, Font, GamePalette, GraphicBufferClass, HidPage, HiddenPage, Increase_Palette_Luminance, LogicPage, Palette, Retrieve,
  SHAPE_CENTER, SHAPE_FADING, SHAPE_WIN_REL, ScoreFontPtr, SeenBuff, Set_Font, Set_Font_Palette_Range, Set_Logic_Page, Set_Palette, String_Pixel_Width, SysMemPage, VisiblePage, sprintf,
} from './shared.ts'

const BUILDING_X = 256
const BUILDING_Y = 128
const CASUALTY_Y = 88
const BARGRAPH_X = 266
const MAX_BAR_X = 318 // max possible is 319 because of bar's right shadow
const SCORETEXT_X = 184
const SIZEGBAR = 119
const HALLFAME_X = 19
const HALLFAME_Y = 120
const NUMINFANTRYMEN = 15
const MAX_ENTRIES = 128
export const MAXSCOREOBJS = 8

/** Colors for the 16 pixel values of a font. */
type FontPalette = ArrayLike<number>

const _redpal = [0x20, 0x22, 0x24, 0x26, 0x28, 0x28, 0x28, 0x28, 0x28, 0x29, 0x2A, 0x2B, 0x2C, 0x2D, 0x21, 0x2F]
const _greenpal = [0x10, 0x12, 0x14, 0x16, 0x18, 0x18, 0x18, 0x18, 0x18, 0x19, 0x1A, 0x1B, 0x1C, 0x1D, 0x10, 0x1F]
const _bluepal = [0x60, 0x62, 0x64, 0x66, 0x68, 0x68, 0x68, 0x68, 0x68, 0x69, 0x6A, 0x6B, 0x6C, 0x6D, 0x61, 0x6F]
const _yellowpal = [0x0, 0x0, 0xEC, 0x0, 0xEB, 0x0, 0xEA, 0x0, 0xE9, 0x0, 0x0, 0x0, 0x0, 0x0, 0xED, 0x0]
const _whitepal = new Uint8Array(16).fill(0x0F)
const _blackpal = new Uint8Array(16).fill(BLACK)

/** A table that changes some colors: a run is a color, and what becomes of it and of those behind it. */
function Remap_Table(...runs: readonly (readonly [first: number, ...colors: number[]])[]): Uint8Array {
  const table = Uint8Array.from({ length: 256 }, (_, index) => index)
  for (const [first, ...colors] of runs) table.set(colors, first)
  return table
}

const RemapCiv = Remap_Table([0x17, 0xD0], [0x1A, 0xD1, 0xD2, 0xD3, 0xD4], [0x1F, 0xD5], [0x7A, 0xD6, 0xD7, 0xD8, 0xD9], [0x7F, 0xDA], [0xD7, 0xDB, 0xDC, 0xDD, 0xDE])
const ScoreRemapYellow = Remap_Table(
  [0x15, 0xB0], [0x17, 0xD0], [0x1A, 0xD1, 0xD2, 0xD3, 0xD4], [0x1F, 0xD5], [0x7A, 0xD6, 0xD7, 0xD8, 0xD9, 0x95, 0xDA], [0x8B, 0x6C], [0xD7, 0xDB, 0xDC, 0xDD, 0xDE],
)
const ScoreRemapGrey = ScoreRemapYellow.map((color, index) => (index >= 0xB0 && index <= 0xBF ? index + 0x10 : color))
const ScoreRemapBldg = Remap_Table(
  [0x72, 0xCE, 0xC5, 0x49, 0x48, 0x47], [0x82, 0xB8], [0x84, 0x7C, 0x7A, 0x76], [0x90, 0x74], [0x96, 0xB5], [0x99, 0xCF, 0x4B, 0x7F], [0xA3, 0x83, 0x79], [0xA8, 0x43, 0x99],
  [0xD8, 0xBB],
)
const ScoreRemapFBall = Remap_Table(
  [0x10, 0xB0, 0xE5, 0x82, 0xE4, 0xE3, 0xE2, 0xB1, 0xD0, 0xE1, 0xE0, 0xD1, 0xD2, 0xD3, 0xD4, 0xDF, 0xD5], [0x2A, 0xE6, 0xE7, 0xA0, 0xE8],
)

/**
 * What the player sees between two missions, and a dialog. The caller goes on with it once in every sixtieth of a second. It yields true while the player has the
 * pointer, and may end with an answer.
 */
export type Screen<T = void> = Generator<boolean | void, T>

/** Plays a sound of the game's files once, at a volume from 0 to 255. A sound that is in none of them, as SFX4.AUD, is no error. */
export type PlaySample = (name: string, volume: number) => void

let Player: PlaySample = () => {}
export const Play_Sample: PlaySample = (name, volume) => Player(name, volume)
export function Set_Play_Sample(play: PlaySample): void {
  Player = play
}

export const ScoreStatics = {
  /** The player skips the screen, with Ctrl and Q. */
  ControlQ: false,
  /** A text was being written when the objects last moved. */
  StillUpdating: false,
  /** Sixtieths of a second that the screens have let go by. */
  TickCount: 0,
}

/** The picture, at half the size of the screen. */
export const PseudoSeenBuff = new GraphicBufferClass(320, 200)
/** The texts. Whoever wants one to disappear fills its place with BLACK, since TBLACK lets the picture through. */
export const TextPrintBuffer = new GraphicBufferClass(320 * RESFACTOR, 200 * RESFACTOR)

/** The places of TextPrintBuffer that go over the picture. When the list is full, more are not taken. */
class TextBlitClass {
  private readonly BlitListo: (readonly [x: number, y: number, w: number, h: number])[] = []

  Add(x: number, y: number, w: number, h: number): void {
    if (this.BlitListo.length < MAX_ENTRIES) this.BlitListo.push([x, y, w, h])
  }

  Clear(): void {
    this.BlitListo.length = 0
  }

  Update(): void {
    for (const [x, y, w, h] of this.BlitListo) TextPrintBuffer.Blit(HidPage, x, y, x, y, w, h, true)
  }
}

export const BlitList = new TextBlitClass()

export const Set_Font_Palette = (palette: FontPalette): void => Set_Font_Palette_Range(palette, 0, 15)

/** Prints on TextPrintBuffer, at a place that is counted as in the picture. */
const Print = (text: string, x: number, y: number, fcolor = TBLACK): void => {
  TextPrintBuffer.Print(text, x * RESFACTOR, y * RESFACTOR, fcolor, TBLACK)
}

/** Something on the screen that changes by itself. */
abstract class ScoreAnimClass {
  protected readonly XPos: number
  protected readonly YPos: number
  /** The object rests until then. */
  private Ends = ScoreStatics.TickCount

  constructor(x: number, y: number, text: string) {
    BlitList.Add(x * RESFACTOR, y * RESFACTOR, RESFACTOR * String_Pixel_Width(text), 8 * RESFACTOR)
    this.XPos = x
    this.YPos = y
  }

  abstract Update(): void

  /** Whether the timer has run out. Then it is set again. */
  protected Is_Time(ticks: number): boolean {
    if (ScoreStatics.TickCount < this.Ends) return false
    this.Ends = ScoreStatics.TickCount + ticks
    return true
  }

  protected Remove(): void {
    ScoreObjs.forEach((obj, index) => {
      if (obj === this) ScoreObjs[index] = null
    })
  }
}

export const ScoreObjs: (ScoreAnimClass | null)[] = Array.from({ length: MAXSCOREOBJS }, () => null)

/** Returns the place of the object. When all are taken, the object is never shown, and this is 0. */
export function Alloc_Object(obj: ScoreAnimClass): number {
  const place = ScoreObjs.indexOf(null)
  if (place === -1) return 0
  ScoreObjs[place] = obj
  return place
}

function Animate_Score_Objs(): void {
  ScoreStatics.StillUpdating = false
  for (let i = 0; i < MAXSCOREOBJS; i++) ScoreObjs[i]?.Update()
}

/** What the original takes a shape file for when it asks how wide the object's text is: its bytes up to the first zero. */
const Shape_Text = (shape: Uint8Array | null): string => (shape ? String.fromCharCode(...shape.subarray(0, shape.indexOf(0))) : '')

/** A picture that moves. */
class ScoreTimeClass extends ScoreAnimClass {
  Stage = 0
  private readonly DataPtr: Uint8Array | null
  private readonly MaxStage: number
  private readonly TimerReset: number

  constructor(xpos: number, ypos: number, data: Uint8Array | null, max: number, timer: number) {
    super(xpos, ypos, Shape_Text(data))
    this.DataPtr = data
    this.MaxStage = max
    this.TimerReset = timer
  }

  Update(): void {
    if (!this.Is_Time(this.TimerReset)) return
    if (++this.Stage >= this.MaxStage) this.Stage = 0
    const oldpage = Set_Logic_Page(PseudoSeenBuff)
    this.Play_Stage()
    CC_Draw_Shape(this.DataPtr, this.Stage, this.XPos, this.YPos, WINDOW_MAIN, SHAPE_WIN_REL)
    Set_Logic_Page(oldpage)
  }

  protected Play_Stage(): void {}
}

/** The coins beside the money that is counted. */
class ScoreCredsClass extends ScoreTimeClass {
  protected override Play_Stage(): void {
    if (this.Stage < 22) {
      Play_Sample('CLOCK1.AUD', Options.Normalize_Sound(70))
    } else if (this.Stage === 24) {
      Play_Sample('CASHTURN.AUD', Options.Normalize_Sound(70))
    }
  }
}

/** A text that is written letter by letter, the newest in white. */
export class ScorePrintClass extends ScoreAnimClass {
  /** So many letters at once. */
  protected readonly Steps: number = 1
  private Stage = 0
  private readonly DataPtr: string
  private readonly PrimaryPalette: FontPalette

  constructor(string: string | number, xpos: number, ypos: number, palette: FontPalette) {
    const text = typeof string === 'number' ? Text_String(string) : string
    super(xpos, ypos, text)
    this.DataPtr = text
    this.PrimaryPalette = palette
  }

  Update(): void {
    const { DataPtr, XPos, YPos } = this
    if (this.Stage > DataPtr.length) {
      this.Remove()
      BlitList.Add(XPos * RESFACTOR, YPos * RESFACTOR, this.Stage * 6 + 14, 8 * RESFACTOR)
      return
    }

    ScoreStatics.StillUpdating = true

    if (!this.Is_Time(1)) return

    for (let step = 0; step < this.Steps && this.Stage <= DataPtr.length; step++) {
      const pos = XPos + this.Stage * 6
      if (this.Stage) {
        const letter = DataPtr[this.Stage - 1]

        /*
        ** Clear out the white letter overlay
        */
        Set_Font_Palette(_blackpal)
        Print(letter, pos - 6, YPos - 1)
        Print(letter, pos - 6, YPos + 1)
        Print(letter, pos - 6 + 1, YPos)

        Set_Font_Palette(this.PrimaryPalette)
        Print(letter, pos - 6, YPos)
      }
      if (this.Stage < DataPtr.length) {
        const letter = DataPtr[this.Stage]
        Set_Font_Palette(_whitepal)
        Print(letter, pos, YPos - 1)
        Print(letter, pos, YPos + 1)
        Print(letter, pos + 1, YPos)
      }
      this.Stage++
    }
  }
}

export class MultiStagePrintClass extends ScorePrintClass {
  protected override readonly Steps = 10
}

const _destx = [0, 80, 107, 134, 180, 228]
const _destw = [6, 20, 30, 40, 60, 80]

/** A letter of the player's name, which flies to its place from the right and becomes smaller. */
class ScoreScaleClass extends ScoreAnimClass {
  private Stage = 5
  private readonly DataPtr: string
  private readonly Palette: FontPalette

  constructor(letter: string, xpos: number, ypos: number, palette: FontPalette) {
    super(xpos, ypos, letter)
    this.DataPtr = letter
    this.Palette = palette
  }

  Update(): void {
    if (!this.Is_Time(1)) return

    const y = this.YPos * RESFACTOR
    /*
    ** Restore the background for the scaled-up letter
    */
    if (this.Stage !== 5) {
      const x = _destx[this.Stage + 1] * RESFACTOR
      const w = _destw[this.Stage + 1] * RESFACTOR
      TextPrintBuffer.Blit(HidPage, x, y, x, y, w, w)
    }
    Set_Font_Palette(this.Palette)
    if (this.Stage) {
      const w = _destw[this.Stage] * RESFACTOR
      TextPrintBuffer.Fill_Rect(0, 0, 7 * RESFACTOR, 7 * RESFACTOR, TBLACK)
      Print(this.DataPtr, 0, 0)
      TextPrintBuffer.Scale(HidPage, 0, 0, _destx[this.Stage] * RESFACTOR, y, 5 * RESFACTOR, 5 * RESFACTOR, w, w, true)
      this.Stage--
    } else {
      this.Remove()
      Print(this.DataPtr, this.XPos, this.YPos)
    }
  }
}

/** Brings the picture and the texts to the screen. The pointer is hidden all the time. */
function Show_Page(): void {
  Interpolate_2X_Scale(PseudoSeenBuff, HidPage)
  BlitList.Update()
  HidPage.Blit(SeenBuff)
}

function* Next_Tick(): Screen {
  yield
  ScoreStatics.TickCount++
}

/**
 * Moves the objects and shows the page, for so many sixtieths of a second, and for one at least. For a player who skips the screen each call is over after one
 * page, and he sees every fourth: some callers go on until he presses a key, so the page has to come.
 */
export function* Call_Back_Delay(time: number): Screen {
  if (!ScoreStatics.ControlQ && Keyboard.Down(KN_LCTRL) && Keyboard.Down(KN_Q)) {
    ScoreStatics.ControlQ = true
    Keyboard.Clear()
  }
  if (ScoreStatics.ControlQ) time = 0

  const end = ScoreStatics.TickCount + time
  do {
    Animate_Score_Objs()
    Show_Page()
    if (ScoreStatics.ControlQ && ScoreStatics.TickCount & 3) ScoreStatics.TickCount++
    else yield* Next_Tick()
  } while (ScoreStatics.TickCount < end)
}

/** Fade_Palette_To with its waiting, in sixtieths of a second. */
export function* Fade_To(palette: Uint8Array, delay: number): Screen {
  let tick = 0
  for (const until of Fade_Palette_To(palette, delay)) {
    for (; tick < until; tick++) yield* Next_Tick()
  }
}

/** The end of a mission, written over the map for three seconds, and for as long as somebody speaks. */
export function* Announce(text: number, Is_Speaking: () => boolean): Screen {
  /*
  **	Determine a cosmetic center point for the text.
  */
  const x = Map.TacPixelX + (Lepton_To_Pixel(Map.TacLeptonWidth) >> 1)
  const y = Map.TacPixelY + (Lepton_To_Pixel(Map.TacLeptonHeight) >> 1) - 32

  Set_Logic_Page(SeenBuff)
  Fancy_Text_Print(TXT_MISSION, x, y, WHITE, TBLACK, TPF_CENTER | TPF_VCR)
  Fancy_Text_Print(text, x, y + 30, WHITE, TBLACK, TPF_CENTER | TPF_VCR)
  for (let left = TIMER_SECOND * 3; left > 0 || Is_Speaking(); left--) yield* Next_Tick()
}

/** Every screen begins and ends like this. */
function* Run(play: PlaySample, body: () => Screen): Screen {
  const oldfont = Font.FontPtr
  const oldfontxspacing = Font.FontXSpacing

  Set_Play_Sample(play)
  PseudoSeenBuff.Clear()
  TextPrintBuffer.Clear()
  BlitList.Clear()
  ScoreStatics.ControlQ = false
  Font.FontXSpacing = 0
  Map.Override_Mouse_Shape(MOUSE_NORMAL)

  VisiblePage.Clear()
  SysMemPage.Clear()
  HiddenPage.Clear()
  Set_Palette(BlackPalette)

  yield* body()

  /* get rid of all the animating objects */
  ScoreObjs.fill(null)
  Theme.Queue_Song(THEME_NONE)
  yield* Fade_To(BlackPalette, FADE_PALETTE_FAST)
  VisiblePage.Clear()
  Set_Palette(GamePalette)

  Set_Font(oldfont)
  Font.FontXSpacing = oldfontxspacing
  ScoreStatics.ControlQ = false
  Set_Logic_Page(SeenBuff)
  BlitList.Clear()
}

/** Shows the first frame of the animation behind a screen in the light of its palette, and then plays the rest. page gets the frame first. */
function* Show_Background(name: string, page: GraphicBufferClass, inter_pal: string, sound: string | null): Screen {
  const anim = Open_Animation(Load_Alloc_Data(name)!, Palette)
  Animate_Frame(anim, page.Buffer, page.Width, 1)
  if (page !== PseudoSeenBuff) page.Blit(PseudoSeenBuff)
  Increase_Palette_Luminance(Palette, 30, 30, 30, 63)
  Set_Interpolation_Palette(Palette)
  Interpolate_2X_Scale(PseudoSeenBuff, SeenBuff, inter_pal)
  yield* Fade_To(Palette, FADE_PALETTE_FAST)

  if (sound) Play_Sample(sound, Options.Normalize_Sound(90))
  for (let frame = 1; frame < Get_Animation_Frame_Count(anim); frame++) {
    Animate_Frame(anim, PseudoSeenBuff.Buffer, PseudoSeenBuff.Width, frame)
    yield* Call_Back_Delay(2)
  }
}

/** Waits until all texts are written. */
function* Wait_For_Text(): Screen {
  while (ScoreStatics.StillUpdating) yield* Call_Back_Delay(1)
}

const ScreenNames = ['S-GDIIN2.WSA', 'SCRSCN1.WSA']

/**
 * The screen after a mission that was won. Also counts, with Score.Presentation of the engine, so the state must still be that of this mission. The missions
 * with dinosaurs have no such screen.
 *
 * @param hallfame The best scores, NUMFAMENAMES of them, which the caller keeps from one time to the next. The new one is put in.
 */
export function* Score_Screen(hallfame: Fame[], play: PlaySample): Screen {
  Score.Presentation()
  const result = Score.Result
  if (result) yield* Run(play, () => Presentation(result, hallfame))
}

function* Presentation(result: ScoreResult, hallfame: Fame[]): Screen {
  const { House: house, Leadership: leadership, Efficiency: efficiency, Total: total } = result

  Set_Logic_Page(SysMemPage)

  // Load up the shapes for the GDI score screen
  const yellowptr = Retrieve('BAR3YLW.SHP')
  const redptr = Retrieve('BAR3RED.SHP')

  /* Change to the six-point font for Text_Print */
  Set_Font(ScoreFontPtr)

  /* --- Now display the background animation --- */
  yield* Show_Background(ScreenNames[house], SysMemPage, house ? 'SNODPAL1.PAL' : 'SCORPAL1.PAL', 'COUNTRY4.AUD')

  /*
  ** Background's up, so now load various shapes and animations
  */
  ScoreObjs[0] = new ScoreTimeClass(233, 2, Retrieve('TIME.SHP'), 30, 4)
  ScoreObjs[1] = new ScoreTimeClass(4, 97, Retrieve('HISCORE1.SHP'), 10, 4)
  ScoreObjs[2] = new ScoreTimeClass(8, 172, Retrieve('HISCORE2.SHP'), 10, 4)

  /* Now display the stuff */
  PseudoSeenBuff.Blit(SysMemPage)

  if (house) {
    /*
    ** load the logo
    */
    CC_Draw_Shape(Retrieve('LOGOS.SHP'), 1, 0, 0, WINDOW_MAIN, SHAPE_WIN_REL)
    yield* Bit_It_In_Scale(0, 0, 128, 104 - 16, SysMemPage, PseudoSeenBuff, 1)
  }

  Set_Logic_Page(PseudoSeenBuff)

  Alloc_Object(new ScorePrintClass(TXT_SCORE_TIME, 206, 3, _greenpal))
  Alloc_Object(new ScorePrintClass(TXT_SCORE_LEAD, 182, 26, _greenpal))
  Alloc_Object(new ScorePrintClass(TXT_SCORE_EFFI, 182, 38, _greenpal))
  Alloc_Object(new ScorePrintClass(TXT_SCORE_TOTA, 182, 50, _greenpal))
  Play_Sample('SFX4.AUD', Options.Normalize_Sound(120))
  yield* Call_Back_Delay(13)

  const max = Math.max(leadership, efficiency)
  let scorecounter = 0
  Keyboard.Clear()

  BlitList.Add(264 * RESFACTOR, 26 * RESFACTOR, 4 * 12, 12)
  BlitList.Add(264 * RESFACTOR, 38 * RESFACTOR, 4 * 12, 12)
  BlitList.Add(264 * RESFACTOR, 50 * RESFACTOR, 4 * 12, 12)
  BlitList.Add(275 * RESFACTOR, 9 * RESFACTOR, 64, 12) // Minutes
  for (let i = 0; i <= 160; i++) {
    Set_Font_Palette(_greenpal)
    Count_Up_Print('%3d%%', i, leadership, 264, 26)
    if (i >= 30) Count_Up_Print('%3d%%', i - 30, efficiency, 264, 38)
    if (i >= 60) {
      Count_Up_Print('%3d', scorecounter, total, 264, 50)
      scorecounter += Math.trunc(total / 100)
    }
    Print_Minutes(result.Minutes)
    yield* Call_Back_Delay(1)
    Play_Sample('BEEPY6.AUD', Options.Normalize_Sound(60))
    if (Keyboard.Check() && i < max - 5) {
      i = 158
      Keyboard.Clear()
    }
  }
  Count_Up_Print('%3d', total, total, 264, 50)

  yield* Call_Back_Delay(60)

  if (house) yield* Show_Credits(house, result.Credits, _greenpal)

  yield* Call_Back_Delay(60)

  /*
  ** Show stats on # of units killed
  */
  Play_Sample('SFX4.AUD', Options.Normalize_Sound(90))
  Alloc_Object(new ScorePrintClass(TXT_SCORE_CASU, house ? 146 : 144, house ? 90 : 78, _redpal))
  yield* Call_Back_Delay(9)
  if (house) {
    Alloc_Object(new ScorePrintClass(TXT_SCORE_NEUT, 200, 114, _redpal))
    yield* Call_Back_Delay(4)
  }

  const sidex = house ? 224 : 150
  Alloc_Object(new ScorePrintClass(TXT_SCORE_GDI, sidex, 90, _redpal))
  Alloc_Object(new ScorePrintClass(TXT_SCORE_NOD, sidex, 102, _redpal))
  yield* Call_Back_Delay(6)

  Set_Font_Palette(_redpal)
  if (house) {
    yield* Do_Nod_Casualties_Graph(result)
  } else {
    yield* Do_GDI_Graph(yellowptr, redptr, result.GKilled + result.CKilled, result.NKilled, 88)
  }

  Set_Logic_Page(PseudoSeenBuff)

  /*
  ** Print out stats on buildings destroyed
  */
  Play_Sample('SFX4.AUD', Options.Normalize_Sound(90))
  if (house) {
    Alloc_Object(new ScorePrintClass(TXT_SCORE_BUIL1, 146, 128, _greenpal))
    Alloc_Object(new ScorePrintClass(TXT_SCORE_BUIL2, 146, 136, _greenpal))
    yield* Call_Back_Delay(9)
    Alloc_Object(new ScorePrintClass(TXT_SCORE_NEUT, 200, 152, _greenpal))
    yield* Call_Back_Delay(4)
  } else {
    Alloc_Object(new ScorePrintClass(TXT_SCORE_BUIL, 144, 126, _greenpal))
    yield* Call_Back_Delay(9)
  }
  Alloc_Object(new ScorePrintClass(TXT_SCORE_GDI, sidex, house ? 128 : 138, _greenpal))
  Alloc_Object(new ScorePrintClass(TXT_SCORE_NOD, sidex, house ? 140 : 150, _greenpal))
  yield* Call_Back_Delay(7)

  if (house) {
    yield* Call_Back_Delay(6)
    Set_Font_Palette(_greenpal)
    yield* Do_Nod_Buildings_Graph(result)
  } else {
    yield* Do_GDI_Graph(yellowptr, redptr, result.GBKilled + result.CBKilled, result.NBKilled, 136)
  }

  yield* Wait_For_Text()

  Keyboard.Clear()

  if (!house) yield* Show_Credits(house, result.Credits, _greenpal)

  /*
  ** Hall of fame display and processing
  */
  Play_Sample('SFX4.AUD', Options.Normalize_Sound(90))
  Alloc_Object(new ScorePrintClass(TXT_SCORE_TOP, 28, 110, _bluepal))
  yield* Call_Back_Delay(9)

  const index = Enter_Hall_Of_Fame(hallfame, result)

  /*
  ** Now display the hall of fame
  */
  Set_Logic_Page(PseudoSeenBuff)
  for (let i = 0; i < NUMFAMENAMES; i++) {
    const { name, score, level } = hallfame[i]
    const y = HALLFAME_Y + i * 8
    Alloc_Object(new ScorePrintClass(name, HALLFAME_X, y, _bluepal))
    if (score) {
      Alloc_Object(new ScorePrintClass(String(score), HALLFAME_X + 6 * 15, y, _bluepal))
      Alloc_Object(new ScorePrintClass(level < 20 ? String(level) : '**', HALLFAME_X + 6 * 12, y, _bluepal))
      yield* Call_Back_Delay(13)
    }
  }

  yield* Wait_For_Text()

  /*
  ** If the player's on the hall of fame, have him enter his name now
  */
  Keyboard.Clear()
  if (index !== -1) {
    yield* Input_Name(hallfame[index], HALLFAME_X, HALLFAME_Y + index * 8, _bluepal)
  } else {
    Alloc_Object(new ScorePrintClass(TXT_MAP_CLICK2, 149, 190, _yellowpal))
    yield* Cycle_Wait_Click()
  }

  Keyboard.Clear()
  ScoreObjs.fill(null)
  yield* Fade_To(BlackPalette, FADE_PALETTE_FAST)
}

/** Waits for a key or a click, but not for the first third of a second. Some colors of the picture move meanwhile. */
export function* Cycle_Wait_Click(): Screen {
  let counter = 0
  let minclicks = 20

  Keyboard.Clear()
  while (minclicks || (!Keyboard.Check() && !ScoreStatics.ControlQ)) {
    yield* Call_Back_Delay(1)
    if (minclicks) {
      minclicks--
      Keyboard.Clear()
    }

    counter = (counter + 1) & 7

    if (!counter) {
      const colors = Palette.subarray(233 * 3, 238 * 3)
      const first = colors.slice(0, 3)
      colors.copyWithin(0, 3)
      colors.set(first, 4 * 3)
      Set_Palette(Palette)
    }
  }
  Keyboard.Clear()
}

/** A commando runs from a construction yard that blows up, and then the losses are counted. */
function* Do_Nod_Buildings_Graph({ GBKilled, NBKilled, CBKilled }: ScoreResult): Screen {
  const factptr = Retrieve('FACT.SHP')!
  const rmboptr = Retrieve('RMBO.SHP')
  const fball1ptr = Retrieve('FBALL1.SHP')!
  const { Frame, Count, Jump } = InfantryTypeClass.As_Reference(INFANTRY_E5).DoControls[DO_WALK]

  /*
  ** Print the # of buildings on the hidpage so we only need to do it once
  */
  PseudoSeenBuff.Blit(SysMemPage)
  Set_Logic_Page(SysMemPage)
  yield* Call_Back_Delay(30)
  const rows = [BUILDING_Y, BUILDING_Y + 12, BUILDING_Y + 24]
  for (const y of rows) BlitList.Add(RESFACTOR * (BUILDING_X + 8), RESFACTOR * y, 5 * 12, 12)
  for (const y of rows) Print('0', BUILDING_X + 8, y)

  /*
  ** Here's the animation/draw loop for blowing up the factory
  */
  for (let i = 0; i < 98; i++) {
    SysMemPage.Blit(SysMemPage, BUILDING_X, BUILDING_Y, 0, 0, 320 - BUILDING_X, 48)
    let shapenum = 0 // no damage
    if (i >= 60) {
      shapenum = Get_Build_Frame_Count(factptr) - 2 // some damage
      if (i === 60) Sound_Effect_Voctype_Voltype_Int_Short(VOC_CRUMBLE, VOL_FULL, 0)
      if (i > 65) shapenum = Get_Build_Frame_Count(factptr) - 1 // mega damage
    }

    /*
    ** Draw the building before Rambo
    */
    if (i < 68) CC_Draw_Shape(factptr, shapenum, 0, 0, WINDOW_MAIN, SHAPE_FADING | SHAPE_WIN_REL, ScoreRemapBldg)

    /*
    ** Now draw some fires, if appropriate
    */
    const Draw_Fire = (start: number, x: number, y: number): void => {
      const shapeindex = (i - start) >> 1
      if (shapeindex < Get_Build_Frame_Count(fball1ptr)) {
        CC_Draw_Shape(fball1ptr, shapeindex, x, y, WINDOW_MAIN, SHAPE_FADING | SHAPE_CENTER | SHAPE_WIN_REL, ScoreRemapFBall)
      }
    }
    if (i >= 61) Draw_Fire(61, 10, 10)
    if (i > 64) Draw_Fire(64, 50, 30)

    /*
    ** Draw the Rambo character running away from the building
    */
    CC_Draw_Shape(rmboptr, Frame + Jump * 6 + ((i >> 1) % Count), i + 32, 40, WINDOW_MAIN, SHAPE_FADING | SHAPE_CENTER | SHAPE_WIN_REL, ScoreRemapYellow)
    SysMemPage.Blit(PseudoSeenBuff, 0, 0, BUILDING_X, BUILDING_Y, 320 - BUILDING_X, 48)
    Show_Page()

    if (!Keyboard.Check()) yield* Call_Back_Delay(1)
  }

  for (let q = 0; q <= Math.max(GBKilled, NBKilled, CBKilled); q++) {
    Count_Up_Print('%d', q, GBKilled, BUILDING_X + 8, BUILDING_Y)
    Count_Up_Print('%d', q, NBKilled, BUILDING_X + 8, BUILDING_Y + 12)
    Count_Up_Print('%d', q, CBKilled, BUILDING_X + 8, BUILDING_Y + 24)
    if (!Keyboard.Check()) {
      Play_Sample('BEEPY6.AUD', Options.Normalize_Sound(110))
      yield* Call_Back_Delay(1)
    }
  }
}

/** Two bars, one for each side, and beside them the numbers. */
function* Do_GDI_Graph(yellowptr: Uint8Array | null, redptr: Uint8Array | null, gkilled: number, nkilled: number, ypos: number): Screen {
  let max = Math.max(gkilled, nkilled) || 1
  let gdikilled = Math.trunc((gkilled * SIZEGBAR) / max)
  let nodkilled = Math.trunc((nkilled * SIZEGBAR) / max)
  if (max < 20) {
    gdikilled = gkilled * 5
    nodkilled = nkilled * 5
  }

  max = Math.max(gdikilled, nodkilled) || 1

  // Draw the white-flash shape on the hidpage
  Set_Logic_Page(SysMemPage)
  SysMemPage.Fill_Rect(0, 0, 124, 9, TBLACK)
  CC_Draw_Shape(redptr, 120, 0, 0, WINDOW_MAIN, SHAPE_WIN_REL)
  Set_Logic_Page(PseudoSeenBuff)

  function* Bar(shape: Uint8Array | null, length: number, killed: number, y: number): Screen {
    BlitList.Add(RESFACTOR * 297, RESFACTOR * (y + 2), 5 * 12, 12)
    for (let i = 1; i <= length; i++) {
      if (i !== length) {
        CC_Draw_Shape(shape, i, 172, y, WINDOW_MAIN, SHAPE_WIN_REL)
      } else {
        SysMemPage.Blit(PseudoSeenBuff, 0, 0, 172, y, 3 + length, 9)
      }

      Count_Up_Print('%d', Math.trunc((i * killed) / max), killed, 297, y + 2)
      if (!Keyboard.Check()) {
        Play_Sample('BEEPY6.AUD', Options.Normalize_Sound(110))
        yield* Call_Back_Delay(2)
      }
    }

    /*
    ** Make sure accurate count is printed at end
    */
    CC_Draw_Shape(shape, length, 172, y, WINDOW_MAIN, SHAPE_WIN_REL)
    Count_Up_Print('%d', killed, killed, 297, y + 2)
    if (!Keyboard.Check()) yield* Call_Back_Delay(40)
  }

  yield* Bar(yellowptr, gdikilled, gkilled, ypos)
  yield* Bar(redptr, nodkilled, nkilled, ypos + 12)
}

/** One of the soldiers and civilians who stand on the bars of the Nod screen, and die when the bar comes to them. */
interface InfantryAnim {
  xpos: number
  ypos: number
  shapefile: Uint8Array | null
  remap: Uint8Array
  /** DoType. -1 when he is dead. */
  anim: number
  stage: number
  delay: number
  Class: InfantryTypeClass
}
const InfantryMan: InfantryAnim[] = []

/**
 * The soldiers stand and die by Random() of the game, as in the original: the next mission begins with the state that this leaves. How often it is asked
 * depends on the losses, and not on the time or on what the player presses.
 */
function* Do_Nod_Casualties_Graph({ GKilled, NKilled, CKilled }: ScoreResult): Screen {
  let max = Math.max(GKilled, NKilled, CKilled) || 1
  const room = MAX_BAR_X - BARGRAPH_X
  const [gdikilled, nodkilled, civkilled] = [GKilled, NKilled, CKilled].map((killed) => (max > room ? Math.trunc((killed * room) / max) : killed)) as [number, number, number]
  max = Math.max(gdikilled, nodkilled, civkilled) || 1

  /*
  ** Initialize a bunch of objects for the infantrymen who pose for the bar
  ** graphs of casualties.
  */
  const e1ptr = Retrieve('E1.SHP')
  const c1ptr = Retrieve('C1.SHP')
  const e1 = InfantryTypeClass.As_Reference(INFANTRY_E1)
  const c1 = InfantryTypeClass.As_Reference(INFANTRY_C1)
  const q = NUMINFANTRYMEN / 3
  for (let i = 0; i < q; i++) {
    const man = { xpos: i * 10 + 7, anim: DO_STAND_READY, stage: 0, delay: Random() & 0x1F }
    InfantryMan[i] = { ...man, ypos: 11, shapefile: e1ptr, remap: ScoreRemapYellow, Class: e1 }
    InfantryMan[i + q] = { ...man, ypos: 21, shapefile: e1ptr, remap: ScoreRemapGrey, Class: e1 }
    InfantryMan[i + q * 2] = { ...man, ypos: 31, shapefile: c1ptr, remap: RemapCiv, Class: c1 }
  }

  const Blit_Graph = (): void => SysMemPage.Blit(PseudoSeenBuff, 0, 0, BARGRAPH_X, CASUALTY_Y, 320 - BARGRAPH_X, 34)
  const Print_Counts = (Part: (killed: number) => number): void => {
    Count_Up_Print('%d', Part(GKilled), GKilled, SCORETEXT_X + 64, CASUALTY_Y + 2)
    Count_Up_Print('%d', Part(NKilled), NKilled, SCORETEXT_X + 64, CASUALTY_Y + 14)
    Count_Up_Print('%d', Part(CKilled), CKilled, SCORETEXT_X + 64, CASUALTY_Y + 26)
  }

  /*
  ** Draw the infantrymen and pause briefly before running the graph
  */
  Draw_InfantryMen()
  Blit_Graph()
  Show_Page()

  yield* Call_Back_Delay(40)

  for (const y of [2, 14, 26]) BlitList.Add(RESFACTOR * (SCORETEXT_X + 64), RESFACTOR * (CASUALTY_Y + y), 5 * 12, 12)

  for (let i = 1; i <= max; i++) {
    // Draw & update infantrymen 3 times for every tick on the graph (i)
    for (let step = 0; step < 3; step++) {
      Draw_InfantryMen()
      Draw_Bar_Graphs(i, gdikilled, nodkilled, civkilled)
      Blit_Graph()
      Print_Counts((killed) => Math.trunc((i * killed) / max))
      if (!Keyboard.Check()) yield* Call_Back_Delay(3)
    }
    Play_Sample('BEEPY6.AUD', Options.Normalize_Sound(110))
  }
  Keyboard.Clear()

  /*
  ** Make sure accurate count is printed at end
  */
  Print_Counts((killed) => killed)

  /*
  ** Finish up death animations, if there are any active
  */
  let dying = true
  while (dying) {
    dying = InfantryMan.some(({ anim }) => anim >= DO_GUN_DEATH)
    if (dying) Draw_InfantryMen()
    Draw_Bar_Graphs(max, gdikilled, nodkilled, civkilled)
    Blit_Graph()
    yield* Call_Back_Delay(1)
  }
}

/** Counts up the money that was left at the end of the mission. */
function* Show_Credits(house: number, credits: number, pal: FontPalette): Screen {
  const [credsy, credpx, credpy, credty] = house ? [58, 236, 74, 62] : [173, 228, 189 - 12, 179 - 12]

  Alloc_Object(new ScorePrintClass(TXT_SCORE_ENDCRED, 182, credty, pal))
  yield* Call_Back_Delay(15)

  const creds = new ScoreCredsClass(276, credsy, Retrieve('CREDS.SHP'), 32, 2)
  const credobj = Alloc_Object(creds)
  const min = Math.trunc(credits / 100)

  /*
  ** Print out total credits left at end of scenario
  */
  let i = -50

  BlitList.Add(RESFACTOR * credpx, RESFACTOR * credpy, 5 * 12, 12)

  do {
    let add = 5
    if (credits - i > 100) add += 15
    if (credits - i > 1000) add += 30
    if (add < min) add = min
    i = Math.max(i + add, 0)

    Set_Font_Palette(pal)
    Count_Up_Print('%d', i, credits, credpx, credpy)
    yield* Call_Back_Delay(2)
    if (Keyboard.Check()) {
      i = credits - 5
      Keyboard.Clear()
    }
  } while (i < credits)

  // Make sure the credits object doesn't freeze on the white stage
  while (creds.Stage >= 20 && !ScoreStatics.ControlQ) yield* Call_Back_Delay(1)
  ScoreObjs[credobj] = null
}

function Print_Minutes(minutes: number): void {
  if (minutes >= 60) {
    if (Math.trunc(minutes / 60) > 9) minutes = 9 * 60 + 59
    Print(sprintf(Text_String(TXT_SCORE_TIMEFORMAT1), Math.trunc(minutes / 60), minutes % 60), 275, 9)
  } else {
    Print(sprintf(Text_String(TXT_SCORE_TIMEFORMAT2), minutes), 275, 9)
  }
}

/** Prints a number, or max if that is less, over the one before. */
function Count_Up_Print(str: string, percent: number, max: number, xpos: number, ypos: number): void {
  const destbuf = sprintf(str, Math.min(percent, max))
  const width = destbuf.length * 7
  TextPrintBuffer.Fill_Rect(xpos * RESFACTOR, ypos * RESFACTOR, (xpos + width) * RESFACTOR, (ypos + 7) * RESFACTOR, BLACK)
  Print(destbuf, xpos, ypos, WHITE)
}

/** Get_Key of the library: the character of the next key, or 0 if it is let go or a click. Together with Ctrl or Alt it is none that a name can have. */
function Get_Key(): number {
  const key = Keyboard.Get()
  const ascii = Keyboard.To_ASCII(key)
  return ascii && ascii | (key & (KN_CTRL_BIT | KN_ALT_BIT))
}

/** Lets the player write his name into the hall of fame. The letters come flying. */
export function* Input_Name(fame: Fame, xpos: number, ypos: number, pal: FontPalette): Screen {
  const str = fame.name.padEnd(MAX_FAMENAME_LENGTH, '\0').split('')
  let key = KA_NONE
  let index = 0

  /*
  ** Ready the hidpage so it can restore background under zoomed letters
  */
  PseudoSeenBuff.Blit(SysMemPage)

  /** Makes room for a letter. A new one leaves the last line of its place in the picture as it is, one that is taken back does not: that is what height is for. */
  const Erase = (height: number): void => {
    const x = xpos + index * 6
    PseudoSeenBuff.Fill_Rect(x, ypos, x + 6, ypos + height, TBLACK)
    SysMemPage.Fill_Rect(x, ypos, x + 6, ypos + height, TBLACK)
    TextPrintBuffer.Fill_Rect(x * RESFACTOR, ypos * RESFACTOR, (x + 6) * RESFACTOR, (ypos + 6) * RESFACTOR, BLACK)
  }

  do {
    Animate_Score_Objs()
    Animate_Cursor(index, ypos)
    Show_Page()
    yield* Next_Tick()

    if (Keyboard.Check()) {
      key = Get_Key()

      if (index === MAX_FAMENAME_LENGTH - 2) Keyboard.Clear()

      /*
      ** If they hit 'backspace' when they're on the last letter,
      ** turn it into a space instead.
      */
      if (key === KA_BACKSPACE && index === MAX_FAMENAME_LENGTH - 2 && str[index] !== '\0' && str[index] !== ' ') key = KA_SPACE

      if (key === KA_BACKSPACE) {
        if (index) {
          str[--index] = '\0'
          Erase(6)
        }
      } else if (key >= KA_SPACE && key <= KA_TILDA) {
        const letter = String.fromCharCode(key).toUpperCase()
        Erase(5)
        str[index] = letter
        str[index + 1] = '\0'

        Play_Sample('KEYSTROK.AUD', Options.Normalize_Sound(255))
        // The empty lines of the list are objects too, for the first two ticks. The original does not find a place for a letter that comes so early, and
        // waits for the clock in the place 0 to go away, which it never does. Here the letter waits for a place.
        while (!ScoreObjs.includes(null)) yield* Call_Back_Delay(1)
        const objindex = Alloc_Object(new ScoreScaleClass(letter, xpos + index * 6, ypos, pal))
        while (ScoreObjs[objindex]) yield* Call_Back_Delay(1)

        if (index < MAX_FAMENAME_LENGTH - 2) index++
      }
    }
  } while (key !== KA_RETURN)
  fame.name = str.slice(0, str.indexOf('\0')).join('')
}

/** As the last player left them. */
const Cursor = { _lastpos: 0, _state: false, _ends: 0 }

/** The line under the letter that comes next. It blinks. */
function Animate_Cursor(pos: number, ypos: number): void {
  ypos += 7 // move cursor to bottom of letter

  const Draw = (at: number, color: number, textcolor: number): void => {
    const x = HALLFAME_X + at * 6
    PseudoSeenBuff.Draw_Line(x, ypos, x + 5, ypos, color)
    TextPrintBuffer.Fill_Rect(RESFACTOR * x, RESFACTOR * ypos, RESFACTOR * (x + 5), RESFACTOR * ypos + 1, textcolor)
  }

  // If they moved the cursor, erase old one and force state=0, to make green draw right away
  if (pos !== Cursor._lastpos) {
    Draw(Cursor._lastpos, TBLACK, BLACK)
    Cursor._lastpos = pos
    Cursor._state = false
  }

  Draw(pos, Cursor._state ? LTBLUE : TBLACK, Cursor._state ? LTBLUE : BLACK)

  /*
  ** Toggle the color of the cursor, green or black, if it's time to do so.
  */
  if (ScoreStatics.TickCount >= Cursor._ends) {
    Cursor._state = !Cursor._state
    Cursor._ends = ScoreStatics.TickCount + 5
  }
}

/** Draws all of them into the corner of SysMemPage, and leaves that as the logic page. */
function Draw_InfantryMen(): void {
  /*
  ** First restore the background
  */
  SysMemPage.Blit(SysMemPage, BARGRAPH_X, CASUALTY_Y, 0, 0, 320 - BARGRAPH_X, 34)
  Set_Logic_Page(SysMemPage)

  /*
  ** Then draw all the infantrymen on the clean SysMemPage
  */
  for (const man of InfantryMan) Draw_InfantryMan(man)
}

function Draw_InfantryMan(man: InfantryAnim): void {
  /* If the infantryman's dead, just abort this function */
  if (man.anim === -1) return

  const { Frame, Count } = man.Class.DoControls[man.anim]
  CC_Draw_Shape(man.shapefile, man.stage + Frame, man.xpos, man.ypos, WINDOW_MAIN, SHAPE_FADING | SHAPE_CENTER | SHAPE_WIN_REL, man.remap)

  /*
  ** see if it's time to run a new anim
  */
  if (--man.delay < 0) {
    man.delay = 3
    if (++man.stage >= Count) {
      /*
      ** was he playing a death anim? If so, and it's done, erase him
      */
      if (man.anim >= DO_GUN_DEATH) {
        man.anim = -1
      } else {
        New_Infantry_Anim(man, DO_STAND_READY)
      }
    }
  }
}

function New_Infantry_Anim(man: InfantryAnim, anim: number): void {
  man.anim = anim
  man.stage = 0
  man.delay = anim >= DO_GUN_DEATH ? 1 : Random() & 15 // the dying start right away
}

/** Draws the bars up to i, and lets those die who stand there. */
function Draw_Bar_Graphs(i: number, gkilled: number, nkilled: number, ckilled: number): void {
  const bars: [killed: number, y: number, color: number][] = [[gkilled, 4, LTCYAN], [nkilled, 16, RED], [ckilled, 28, RED]]
  bars.forEach(([killed, y, color], row) => {
    if (!killed) return
    const length = Math.min(i, killed)
    LogicPage.Fill_Rect(0, y, length, y + 1, color)
    LogicPage.Draw_Line(1, y + 2, length + 1, y + 2, TBLACK)
    LogicPage.Draw_Line(length + 1, y + 1, length + 1, y + 1, TBLACK)
    if (i <= killed) {
      const place = Math.trunc(i / 11)
      const man = InfantryMan[row * (NUMINFANTRYMEN / 3) + place]
      if (man.anim !== -1 && man.anim < DO_GUN_DEATH) New_Infantry_Anim(man, DO_GUN_DEATH + (place ? Random() & 3 : 0))
    }
  })
}

const _multigreenpal = [0x0, 0x12, 0x14, 0x16, 0x18, 0x18, 0x18, 0x0, 0x18, 0x0, 0x0, 0x0, 0x0, 0x0, 0x10, 0x0]
const _multiredpal = [0x0, 0x22, 0x24, 0x26, 0x28, 0x28, 0x28, 0x0, 0x28, 0x0, 0x0, 0x0, 0x0, 0x0, 0x20, 0x0]
const _multigraypal = [0x0, 0xCA, 0xCB, 0xCC, 0xCD, 0xCD, 0xCD, 0x0, 0xCD, 0x0, 0x0, 0x0, 0x0, 0x0, 0xC8, 0x0]
const _multiorangepal = [0x0, 0xD1, 0xD2, 0xD3, 0xD4, 0xD4, 0xD4, 0x0, 0xD4, 0x0, 0x0, 0x0, 0x0, 0x0, 0xD0, 0x0]
const _multibluepal = [0x0, 0x2, 0x0A, 0xB, 0x0B, 0xB, 0x0B, 0x0, 0x0B, 0x0, 0x0, 0x0, 0x0, 0x0, 0x09, 0x0]
const _multiyellowpal = [0x0, 0x5, 0xEE, 0xF1, 0xF2, 0xF2, 0xF2, 0xF2, 0xF2, 0x0, 0x0, 0x0, 0x0, 0x0, 0x7D, 0x0]
const _cycleyellowpal = [0x0, 0xEC, 0xEB, 0xEA, 0xE9, 0xE9, 0xE9, 0x0, 0xE9, 0x0, 0x0, 0x0, 0x0, 0x0, 0xED, 0x0]
const _colors = [_multiyellowpal, _multiredpal, _multibluepal, _multiorangepal, _multigreenpal, _multigraypal]

/**
 * The screen after a game of several houses: all of them that were played one after the other. The engine has counted them before, moved the columns, and
 * raised MPlayerCurGame, which the original does behind this screen.
 */
export function Multi_Score_Screen(play: PlaySample): Screen {
  return Run(play, Multi_Score_Presentation)
}

function* Multi_Score_Presentation(): Screen {
  Theme.Queue_Song(THEME_WIN1)

  /*
  ** Display the background animation
  */
  yield* Show_Background('MLTIPLYR.WSA', PseudoSeenBuff, 'MULTSCOR.PAL', null)

  /* Change to the six-point font for Text_Print */
  Set_Font(ScoreFontPtr)
  Set_Logic_Page(PseudoSeenBuff)

  let y = 41
  for (const { Name, Wins, Kills, Color } of MPlayerScore) {
    if (!Name) continue
    const pal = _colors[Color]

    Alloc_Object(new ScorePrintClass(Name, 15, y, pal))
    yield* Call_Back_Delay(20)

    Alloc_Object(new ScorePrintClass(String(Wins), 118, y, pal))
    yield* Call_Back_Delay(6)

    for (let k = 0; k < G.MPlayerCurGame; k++) {
      if (Kills[k] >= 0) {
        Alloc_Object(new ScorePrintClass(String(Kills[k]), 225 + 24 * k, y, pal))
        yield* Call_Back_Delay(6)
      }
    }
    y += 12
  }

  Alloc_Object(new ScorePrintClass(TXT_MAP_CLICK2, 109, 185, _cycleyellowpal))
  yield* Cycle_Wait_Click()
}

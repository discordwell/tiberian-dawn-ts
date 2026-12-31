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

// Translated to TypeScript and changed: Play_Movie and VQ_Call_Back of CONQUER.CPP and SetPalette of WINSTUB.CPP. What task.cpp and audio.cpp of
// WINVQ/VQA32 do, to keep the pictures with the sound, is written new for the browser.

import { FADE_PALETTE_MEDIUM, KN_ESC, Keyboard, Load_Alloc_Data, THEME_NONE, TIMER_SECOND, Theme } from '../../engine/all.ts'
import { Read_Whole } from '../../formats/source.ts'
import { VQAClass, type VQAFrame } from '../../formats/vqa.ts'
import { Load_Interpolated_Palettes } from '../blit.ts'
import { Comfort } from '../comfort.ts'
import { Fade_To, type Screen } from '../draw/score.ts'
import {
  BlackPalette, Create_Palette_Interpolation_Table, GraphicBufferClass, Increase_Palette_Luminance, Interpolate_2X_Scale, SeenBuff, Set_Palette, SysMemPage,
  VisiblePage,
} from '../draw/shared.ts'
import type { PlayerFolder } from './files.ts'
import type { PageSound } from './sound.ts'

/** So many seconds are unpacked ahead, and their sound is with the sound card. So it goes on while the machine is busy with something else. */
const AHEAD = 2.5
/** So many seconds have to be there before the film begins, and before it goes on when the disc or the net was too slow. */
const ENOUGH = 0.5
/** So many frames are unpacked in one sixtieth of a second, at most. */
const AT_ONCE = 4
/** The way of an order to the sound card, in seconds. The sound comes in pieces, and one that is late would still sound under the next: see sound-output.ts. */
const DELAY = 0.1
/** The clock of the sound card may take a second to start. When it stood still for so many sixtieths it does not work, and the film goes on without it. */
const DEAF = 3 * TIMER_SECOND

/** What a new palette of the film becomes on the screen. */
interface Colors {
  readonly Palette: Uint8Array
  /** For two pixels the one that comes between them. */
  readonly Table: Uint8Array
}

interface Picture {
  /** When it is due, in seconds from the beginning of the film. */
  readonly Time: number
  readonly Image: Uint8Array
  readonly Colors: Colors | null
}

/** The palette gets brighter by 15 percent. */
function Brighter(palette: Uint8Array): Uint8Array {
  const brighter = palette.slice()
  Increase_Palette_Luminance(brighter, 15, 15, 15, 63)
  return brighter
}

/** One film while it plays. */
class MovieClass {
  private readonly Folder: PlayerFolder
  private readonly Context: AudioContext
  private readonly Name: string
  private Volume: GainNode

  /** Null until it is open. */
  private Film: VQAClass | null = null
  private Tables: Uint8Array[] = []
  /** What is unpacked and not yet shown. */
  private readonly Pictures: Picture[] = []
  /** What is unpacked and not yet with the sound card. */
  private readonly Sounds: { readonly Time: number; readonly Samples: Int16Array }[] = []
  /** Sound for pictures that are still to come: the films bring half a second ahead. It waits here, or it would go on alone when the disc is too slow. */
  private Early = new Int16Array(0)
  private Frames = 0
  private Palettes = 0
  /** So many samples of each channel are in Sounds, or were. */
  private Length = 0
  private IsLoading = false
  private IsLoaded = false

  /** How far the film is, in seconds. */
  private Position = 0
  /** When it began, by the clock of the sound card. */
  private Begin = 0
  private Latency = 0
  /** It has not begun, or stands still until more of it is there. */
  private IsWaiting = true
  private Now = -1
  private Still = 0
  private Table: Uint8Array = new Uint8Array(1 << 16)
  /** Escape has ended it. */
  IsBrokenOut = false

  constructor(folder: PlayerFolder, context: AudioContext, name: string) {
    this.Folder = folder
    this.Context = context
    this.Name = name
    this.Volume = this.New_Volume()
  }

  /** The original plays films at their full volume, whatever the player has set for effects and music. */
  private New_Volume(): GainNode {
    const volume = new GainNode(this.Context)
    volume.connect(this.Context.destination)
    return volume
  }

  /** A step comes in each sixtieth of a second. */
  *Play(): Screen {
    while (!(this.IsBrokenOut = this.Is_Broken_Out()) && !this.Is_Over()) {
      if (!this.IsLoading && !this.IsLoaded && this.Loaded() - this.Position < AHEAD) void this.Load()
      this.Keep_Time()
      this.Show()
      yield
    }
  }

  /** Nothing more is loaded or heard. */
  Close(): void {
    this.IsLoaded = true
    this.Volume.disconnect()
  }

  /** Escape ends a film. All else that was pressed is forgotten, so it does nothing in the game either. */
  private Is_Broken_Out(): boolean {
    let is_escape = false
    while (Keyboard.Check()) is_escape = Keyboard.Get() === KN_ESC || is_escape
    return is_escape
  }

  /** The original stops with the last picture, and what is left of the sound is not heard. */
  private Is_Over(): boolean {
    return this.IsLoaded && this.Position >= this.Loaded()
  }

  /** So many seconds of pictures are unpacked. */
  private Loaded(): number {
    return this.Film === null ? 0 : this.Frames / this.Film.Header.FPS
  }

  private async Load(): Promise<void> {
    this.IsLoading = true
    try {
      if (this.Film === null) await this.Open()
      for (let i = 0; i < AT_ONCE && !this.IsLoaded; i++) {
        const frame = await this.Film!.Next()
        if (frame === null) this.IsLoaded = true
        else this.Take(frame)
      }
    } catch (error) {
      // What is there still plays.
      console.warn(`The film ${this.Name} breaks off:`, error)
      this.IsLoaded = true
    }
    this.IsLoading = false
  }

  private async Open(): Promise<void> {
    this.Film = await VQAClass.Open(this.Folder.Film(`${this.Name}.VQA`)!)
    if (this.Film === null) throw new Error('This is no film')
    const name = `${this.Name}.VQP`
    const source = this.Folder.Film(name)
    const data = Load_Alloc_Data(name) ?? (source && (await Read_Whole(source)))
    if (data !== null) this.Tables = Load_Interpolated_Palettes(data)
  }

  private Take({ Image, Palette, Sound }: VQAFrame): void {
    const { FPS, SampleRate, Channels } = this.Film!.Header
    let colors: Colors | null = null
    if (Palette !== null) {
      // The tables of the discs are nearest to one made from the palette before it gets brighter.
      colors = { Palette: Brighter(Palette), Table: this.Tables[this.Palettes++] ?? Create_Palette_Interpolation_Table(Palette) }
    }
    this.Pictures.push({ Time: this.Frames++ / FPS, Image: Image.slice(), Colors: colors })
    if (SampleRate === 0) return
    const all = new Int16Array(this.Early.length + Sound.length)
    all.set(this.Early)
    all.set(Sound, this.Early.length)
    const due = Math.round((this.Frames * SampleRate) / FPS - this.Length) * Channels
    this.Early = all.slice(due)
    if (all.length === 0) return
    this.Sounds.push({ Time: this.Length / SampleRate, Samples: all.subarray(0, due) })
    this.Length += Math.min(due, all.length) / Channels
  }

  /** The sound leads, since a gap in it is heard at once. Pictures follow its clock, and a slow machine leaves some out. */
  private Keep_Time(): void {
    const now = this.Context.currentTime
    this.Still = now === this.Now ? this.Still + 1 : 0
    this.Now = now
    const is_deaf = this.Still > DEAF

    if (this.IsWaiting) {
      if (!this.IsLoaded && this.Loaded() - this.Position < ENOUGH) return
      if (this.Still > 0 && !is_deaf) return
      this.IsWaiting = false
      this.Begin = this.On_Sample(now + DELAY - this.Position)
      this.Latency = this.Get_Latency()
    }

    if (is_deaf) {
      if (this.Still === DEAF + 1) {
        // Should it work again, what it still has would come too late.
        this.Volume.disconnect()
        this.Volume = this.New_Volume()
      }
      this.Sounds.length = 0
      this.Position += 1 / TIMER_SECOND
      this.Begin = this.On_Sample(now - this.Position)
    } else {
      for (const { Time, Samples } of this.Sounds.splice(0)) this.Sound(now, Time, Samples)
      this.Latency += (this.Get_Latency() - this.Latency) / TIMER_SECOND // Browsers guess it anew all the time.
      this.Position = Math.max(this.Position, now - this.Begin - this.Latency)
    }

    if (this.IsLoaded || this.Position < this.Loaded()) return
    this.Position = this.Loaded()
    this.IsWaiting = true
  }

  /**
   * So many seconds later than the sound card's clock the player hears a sound. Safari does not tell. Firefox (162, on Linux) must not be asked: now and then,
   * while it opens the sound card, it never answers, and the page stands still for good.
   */
  private Get_Latency(): number {
    return navigator.userAgent.includes('Firefox') ? 0 : this.Context.outputLatency || 0
  }

  /** Between two samples the browser would make up new ones. */
  private On_Sample(time: number): number {
    return Math.round(time * this.Context.sampleRate) / this.Context.sampleRate
  }

  private Sound(now: number, time: number, samples: Int16Array): void {
    const { SampleRate, Channels } = this.Film!.Header
    if (this.Begin + time < now) this.Begin = this.On_Sample(now + DELAY - time) // It was too late, and all that follows waits for it.
    const buffer = new AudioBuffer({ length: samples.length / Channels, numberOfChannels: Channels, sampleRate: SampleRate })
    for (let side = 0; side < Channels; side++) {
      const channel = buffer.getChannelData(side)
      for (let i = 0; i < channel.length; i++) channel[i] = samples[i * Channels + side] / 0x8000
    }
    const source = new AudioBufferSourceNode(this.Context, { buffer })
    source.connect(this.Volume)
    source.start(this.Begin + time)
  }

  /** Shows the picture that is due now. */
  private Show(): void {
    let image: Uint8Array | null = null
    while (!this.IsWaiting && this.Pictures.length > 0 && this.Pictures[0].Time <= this.Position) {
      const { Image, Colors } = this.Pictures.shift()!
      image = Image
      if (Colors === null) continue
      Set_Palette(Colors.Palette)
      this.Table = Colors.Table
    }
    if (image === null) return

    // It lies in the middle of 320 by 200, which is doubled.
    const { ImageWidth, ImageHeight } = this.Film!.Header
    const picture = new GraphicBufferClass(ImageWidth, ImageHeight, image)
    picture.Blit(SysMemPage, 0, 0, (SysMemPage.Width - ImageWidth) >> 1, (SysMemPage.Height - ImageHeight) >> 1)
    Interpolate_2X_Scale(SysMemPage, SeenBuff, this.Table)
    if (Comfort.IsFilmFilled) for (let line = 0; line < VisiblePage.Buffer.length; line += 2 * VisiblePage.Width) VisiblePage.Buffer.copyWithin(line + VisiblePage.Width, line, line + VisiblePage.Width)
  }
}

export interface MovieOptions {
  /** Whether the screen is black behind it. Otherwise the last picture stays. */
  readonly clrscrn?: boolean
  /** PreserveVQAScreen: it goes on from the picture that is there, which does not fade first. */
  readonly preserve?: boolean
  /** The song that begins with the film and goes on behind it. */
  readonly theme?: number
}

/** The films that the player has. */
export class MoviesClass {
  private readonly Folder: PlayerFolder
  private readonly Sound: PageSound
  private readonly Show: (screen: Screen) => Promise<void>
  /** Escape has ended the last film. */
  IsBrokenOut = false

  /** `show` lets a screen go on by a step in each sixtieth of a second, and gives it the keys. */
  constructor(folder: PlayerFolder, sound: PageSound, show: (screen: Screen) => Promise<void>) {
    this.Folder = folder
    this.Sound = sound
    this.Show = show
  }

  Play(name: string, options?: MovieOptions): Promise<void> {
    return this.Show(this.Play_Movie(name, options))
  }

  /** `name` is that of the file without its ending, or an `x` where a mission has none. */
  Has(name: string): boolean {
    return this.Folder.Film(`${name}.VQA`) !== null
  }

  /** The song that plays fades, and no other one begins by itself. The picture fades too, even if there is no film. */
  *Play_Movie(name: string, { clrscrn = true, preserve = false, theme = THEME_NONE }: MovieOptions = {}): Screen {
    Theme.Queue_Song(theme)
    if (!preserve) {
      yield* Fade_To(BlackPalette, FADE_PALETTE_MEDIUM)
      VisiblePage.Clear()
      Theme.AI() // Also behind a fade that has nothing to do. So `theme` begins with the film.
    }
    Keyboard.Clear()
    this.IsBrokenOut = false
    if (!this.Has(name)) return
    SysMemPage.Clear()

    this.Sound.InMovie = true
    const movie = new MovieClass(this.Folder, this.Sound.Context, name)
    try {
      yield* movie.Play()
    } catch (error) {
      console.warn(`The film ${name} does not play:`, error)
    } finally {
      movie.Close()
      this.Sound.InMovie = false
    }
    this.IsBrokenOut = movie.IsBrokenOut
    if (this.IsBrokenOut || clrscrn) {
      VisiblePage.Clear()
      Set_Palette(BlackPalette)
    }
  }
}

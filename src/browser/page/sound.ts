// Plays what the engine asks for: effects and speech from its SoundQueue, and songs for its ThemeClass.

import { Is_Available, Load_Alloc_Data, Map as GameMap, Options, SoundQueue, Special, Theme, type SoundRequest, type ThemePlayer } from '../../engine/all.ts'
import { Uncompress_Pieces } from '../../formats/aud.ts'
import { Audio_Init, SONG } from '../sound-output.ts'
import { Sound_Effect, Sound_Effect_Coord, type SoundGame } from '../sound-effect.ts'
import { SoundClass, type Sample } from '../sound.ts'
import { SpeechClass } from '../speech.ts'

const AUD_FLAG_16BIT = 2
/** A song goes to the sound card in pieces of so many samples while it plays, and all else as a whole. */
const PIECE = 1 << 16

/** The numbers come from the header, and the samples are unpacked while the sound plays. */
function Read_Sample(data: Uint8Array): Sample {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength)
  const Length = view.getInt32(6, true) >> (view.getUint8(10) & AUD_FLAG_16BIT ? 1 : 0)
  return { Rate: view.getUint16(0, true), Length, Blocks: () => Uncompress_Pieces(data, Length > SONG ? PIECE : Length) }
}

export class PageSound {
  private readonly Samples = new Map<string, Sample | null>()
  readonly Context: AudioContext
  private readonly Sound: SoundClass
  private readonly Speech: SpeechClass
  private readonly Game: SoundGame
  /** A film plays. What sounds already goes on under it, and a song fades, but nothing new begins. */
  InMovie = false

  /** `tickcount` counts 60 to a second, also while the game stands still, since music goes on then. */
  constructor(tickcount: () => number) {
    const { Context, Output } = Audio_Init()
    this.Context = Context
    this.Sound = new SoundClass(tickcount, Output)
    this.Game = {
      get Volume() { return Options.Volume },
      get IsJuvenile() { return Special.IsJuvenile },
      get TacticalCoord() { return GameMap.TacticalCoord },
      get TacLeptonWidth() { return GameMap.TacLeptonWidth },
      In_View: (cell) => GameMap.In_View(cell),
      Retrieve: (name) => this.Retrieve(name),
    }
    this.Speech = new SpeechClass(this.Sound, this.Game)
  }

  private Retrieve(name: string): Sample | null {
    let sample = this.Samples.get(name)
    if (sample === undefined) {
      const data = Load_Alloc_Data(name)
      sample = data === null ? null : Read_Sample(data)
      this.Samples.set(name, sample)
    }
    return sample
  }

  /**
   * The songs lie in SCORES.MIX, and not every player has it. Without them ThemeClass must not have a player, since it searches until it finds a song that is
   * allowed. This one is allowed in every mission. (MAP1 and WIN1 are always there, but they are for other places.)
   */
  Start_Music(): void {
    this.Samples.clear() // The player may have added files.
    const { Sound } = this
    const player: ThemePlayer = {
      File_Stream_Sample_Vol: (filename, volume) => {
        const data = Load_Alloc_Data(filename)
        return Sound.File_Stream_Sample_Vol(data === null ? null : Read_Sample(data), volume)
      },
      Sample_Status: (handle) => Sound.Sample_Status(handle),
      Stop_Sample: (handle) => Sound.Stop_Sample(handle),
      Fade_Sample: (handle, ticks) => Sound.Fade_Sample(handle, ticks),
      Set_Score_Vol: (volume) => void Sound.Set_Score_Vol(volume),
      Sound_Callback: () => Sound.Sound_Callback(),
    }
    Theme.Player = Is_Available('AOI.AUD') ? player : null
    Options.One_Time()
  }

  /** Comes after each tick and each look at the mouse and the keys. */
  Call_Back(): void {
    // The films of a mission that begins anew are for whoever shows them.
    if (!this.InMovie) SoundQueue.splice(0, Infinity, ...SoundQueue.filter((request) => !this.Start(request)))
    this.Sound.Sound_Callback()
    if (this.InMovie) return
    Theme.AI()
    this.Speech.Speak_AI()
  }

  /** Returns whether it is a sound. */
  private Start(request: SoundRequest): boolean {
    switch (request.What) {
      case 'Sound_Effect':
        Sound_Effect(this.Sound, this.Game, request.voc, request.volume, request.variation, request.pan_value)
        break

      case 'Sound_Effect_Coordinate':
        Sound_Effect_Coord(this.Sound, this.Game, request.voc, request.coord, request.variation)
        break

      case 'Speak':
        this.Speech.Speak(request.voice)
        break

      case 'Stop_Speaking':
        this.Speech.Stop_Speaking()
        break

      case 'Play_Movie':
        return false
    }
    return true
  }

  /** Play_Sample of the original, for the screens between two missions. */
  Play(name: string, volume: number): void {
    this.Sound.Play_Sample(this.Retrieve(name), 255, volume)
  }

  Is_Playing(name: string): boolean {
    return this.Sound.Is_Sample_Playing(this.Retrieve(name))
  }

  Stop(name: string): void {
    this.Sound.Stop_Sample_Playing(this.Retrieve(name))
  }

  Is_Speaking(): boolean {
    return this.Speech.Is_Speaking()
  }

  /** Whether the browser lets the page make a sound. Most do not before the first click or key, and a slow one answers late when it does. */
  async Is_Allowed(): Promise<boolean> {
    const resumed = this.Context.resume().catch(() => {})
    if (navigator.userActivation?.hasBeenActive) return true
    await Promise.race([resumed, new Promise((resolve) => setTimeout(resolve, 300))])
    return this.Context.state === 'running'
  }

  /** A page that nobody sees makes no sound. */
  Hold(hidden: boolean): void {
    void (hidden ? this.Context.suspend() : this.Context.resume())
  }
}

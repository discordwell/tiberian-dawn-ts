/*
**	Command & Conquer Red Alert(tm)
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

// Translated to TypeScript and changed: SOUNDIO.CPP and SOUNDINT.CPP of WIN32LIB/AUDIO, the sound library of the Windows version.

import { TIMER_SECOND } from '../engine/defines.ts'

/** One voice of these is left over for the music. */
export const MAX_SFX = 5

/** A sound out of the archives: the numbers from its header, and its samples when they are to be heard. */
export interface Sample {
  /** Samples a second. */
  readonly Rate: number
  /** Number of samples. */
  readonly Length: number
  /** The samples of one channel in as many pieces as the decoder likes: signed 16-bit ones, or unsigned 8-bit ones around 128. */
  Blocks(): Iterable<Int16Array | Uint8Array>
}

/** What makes the sounds heard. The game never asks it anything. */
export interface SoundOutput {
  /** Starts a sample on a voice, in place of what that voice still plays. `gain` runs from 0 to 1, `pan` from -1 (left) to 1. */
  Play(handle: number, sample: Sample, gain: number, pan: number): void
  Stop(handle: number): void
  Set_Volume(handle: number, gain: number): void
  /** Comes with each Sound_Callback, to fetch more of what is long. */
  Callback(): void
}

export const Silence: SoundOutput = { Play() {}, Stop() {}, Set_Volume() {}, Callback() {} }

class SampleTrackerType {
  Active = false
  IsScore = false
  Original: Sample | null = null
  Priority = 0
  /** 0 to 255, times 128. */
  Volume = 0
  /** What the volume loses with each tick while it fades. */
  Reducer = 0
  /** The tick at which the sample has been played. */
  End = 0
}

/** The library takes all that lies near 22 kHz for 22050. */
export const Playback_Rate = ({ Rate }: Sample): number => (Rate > 20000 && Rate < 24000 ? 22050 : Rate)

/** How long a sample plays, in ticks. */
const Sample_Length = (sample: Sample): number => Math.trunc(sample.Length / Math.trunc(Playback_Rate(sample) / TIMER_SECOND))

/** DirectSound counts in hundredths of a decibel below full volume. This is the curve from the game's 0 to 255 to them. */
export function Convert_HMI_To_Direct_Sound_Volume(volume: number): number {
  if (volume === 0) return -10000
  if (volume === 255) return 0
  return Math.trunc(-Math.fround(Math.exp((255 - volume) / 27.68597374) - 1))
}

const Gain = (volume: number): number => (volume === 0 ? 0 : 10 ** (Convert_HMI_To_Direct_Sound_Volume(volume) / 2000))

/**
 * The voices, and which of them gives way to a new sound.
 *
 * What plays is reckoned from the ticks alone: a sample ends when as many ticks have gone by as it is long. So each question has the same answer
 * in every run of a game, with or without an output, however fast the machine is.
 *
 * No rule of the game asks one. The original waits for a voice only when a mission is won, lost or left (Is_Speaking), and otherwise asks in menus,
 * films and the choice of the next song, which draws from Sim_Random. No rule draws from that.
 */
export class SoundClass {
  private readonly SampleTracker = Array.from({ length: MAX_SFX }, () => new SampleTrackerType())
  private readonly Output: SoundOutput
  private readonly TickCount: () => number
  private Serviced: number
  private StartingFileStream = false
  private ScoreVolume = 255

  /** `tickcount` counts 60 to a second: the ticks that the game has let go by, not those of a clock. */
  constructor(tickcount: () => number, output: SoundOutput = Silence) {
    this.TickCount = tickcount
    this.Output = output
    this.Serviced = tickcount()
  }

  /** maintenance_callback of the original, which a timer calls. Here every function that gives an answer catches up with the ticks first. */
  private Maintenance(): void {
    const now = this.TickCount()
    const ticks = now - this.Serviced
    if (ticks === 0) return
    this.Serviced = now

    this.SampleTracker.forEach((st, index) => {
      if (st.Active && now >= st.End) {
        // The output may lag behind the ticks. The end of a sound may still be heard, but not under the next song.
        if (st.IsScore) this.Output.Stop(index)
        this.Release(st)
      }
      if (!st.Active || st.Reducer === 0) return
      st.Volume = Math.max(0, st.Volume - st.Reducer * ticks)
      if (st.Volume === 0) this.Stop_Sample(index)
      else this.Output.Set_Volume(index, this.Current_Gain(st))
    })
  }

  private Current_Gain(st: SampleTrackerType): number {
    return Gain(Math.trunc(((st.IsScore ? this.ScoreVolume : 255) * (st.Volume >> 7)) / 256))
  }

  private Release(st: SampleTrackerType): void {
    st.Active = false
    st.Priority = 0
    if (!st.IsScore) st.Original = null
  }

  Sound_Callback(): void {
    this.Maintenance()
    this.Output.Callback()
  }

  Stop_Sample(handle: number): void {
    const st = this.SampleTracker[handle]
    if (st === undefined || !st.Active) return
    this.Release(st)
    this.Output.Stop(handle)
  }

  Sample_Status(handle: number): boolean {
    this.Maintenance()
    return this.SampleTracker[handle]?.Active ?? false
  }

  Is_Sample_Playing(sample: Sample | null): boolean {
    this.Maintenance()
    return sample !== null && this.SampleTracker.some((st) => st.Original === sample && st.Active)
  }

  Stop_Sample_Playing(sample: Sample | null): void {
    if (sample !== null) this.Stop_Sample(this.SampleTracker.findIndex((st) => st.Original === sample))
  }

  /** The highest voice that is free. When none is, the lowest one whose priority is not above the new one's gives way. */
  Get_Free_Sample_Handle(priority: number): number {
    this.Maintenance()

    let id: number
    for (id = MAX_SFX - 1; id >= 0; id--) {
      const st = this.SampleTracker[id]!
      if (st.Active) continue
      if (this.StartingFileStream || !st.IsScore) break
      // Meant to keep the voice of the last song for the next one. The flag stays up until a song starts, so only the first sound after a song leaves it alone.
      this.StartingFileStream = true
    }

    if (id < 0) {
      id = this.SampleTracker.findIndex((st) => st.Priority <= priority)
      if (id === -1) return -1
      this.Stop_Sample(id)
    }

    const st = this.SampleTracker[id]!
    if (!st.IsScore) st.Original = null
    st.IsScore = false
    return id
  }

  /** Returns the voice, or -1 when the sound is not played. `panloc` runs from -0x7FFF (left) to 0x7FFF. The Windows version ignored it; the DOS version did not. */
  Play_Sample(sample: Sample | null, priority = 0xff, volume = 0xff, panloc = 0): number {
    return this.Play_Sample_Handle(sample, priority, volume, panloc, this.Get_Free_Sample_Handle(priority))
  }

  Play_Sample_Handle(sample: Sample | null, priority: number, volume: number, panloc: number, id: number): number {
    if (sample === null || id === -1) return -1
    this.Maintenance()

    const st = this.SampleTracker[id]!
    st.Active = true
    st.Original = sample
    st.Priority = priority
    st.Volume = volume << 7
    st.Reducer = 0
    st.End = this.Serviced + Sample_Length(sample)
    this.Output.Play(id, sample, this.Current_Gain(st), panloc / 0x8000)
    return id
  }

  /** Plays a song. In the original it comes from the disk piece by piece. */
  File_Stream_Sample_Vol(sample: Sample | null, volume: number): number {
    if (sample === null) return -1
    const handle = this.Get_Free_Sample_Handle(0xff)
    if (handle === -1) return -1
    this.SampleTracker[handle]!.IsScore = true
    this.StartingFileStream = false
    return this.Play_Sample_Handle(sample, 0xff, volume, 0, handle)
  }

  /** The volume of all music, 0 to 255. Returns the one before. */
  Set_Score_Vol(volume: number): number {
    this.Maintenance()
    const old = this.ScoreVolume
    this.ScoreVolume = volume & 0xff
    this.SampleTracker.forEach((st, index) => {
      if (st.IsScore && st.Active) this.Output.Set_Volume(index, this.Current_Gain(st))
    })
    return old
  }

  /** Lets a sample fade within so many ticks, and then stops it. */
  Fade_Sample(handle: number, ticks: number): void {
    if (!this.Sample_Status(handle)) return
    if (ticks === 0) return this.Stop_Sample(handle)
    const st = this.SampleTracker[handle]!
    st.Reducer = ((Math.trunc(st.Volume / ticks) + 1) << 16) >> 16
  }
}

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

// Written new in TypeScript: the part that DirectSound had in the original.

import { Playback_Rate, type Sample, type SoundOutput } from './sound.ts'

/** Nearly all sounds of the game have this rate. A context of the same rate joins the pieces of a sample without a seam. */
export const SAMPLE_RATE = 22050

/** So many seconds of each voice are handed over ahead of time, since a slow tick must not tear a hole into the music. */
const AHEAD = 2
/** The way of an order to the sound card. */
const DELAY = 0.02
/**
 * What has more samples than this is a song and comes in pieces, and its order goes out earlier. Firefox tells the time up to a twentieth of a second too late. With
 * a late order the first piece would begin late too, and still sound when the second begins.
 */
export const SONG = 10 * SAMPLE_RATE
const DELAY_OF_SONG = 0.1

interface Voice {
  readonly Rate: number
  readonly Delay: number
  readonly Blocks: Iterator<Int16Array | Uint8Array>
  readonly Gain: GainNode
  /** When the voice was asked for, by the clock on the wall. */
  readonly Asked: number
  /** The time in the context at which the next piece begins, or 0 before the first. */
  Next: number
  Done: boolean
}

/** Plays the voices through Web Audio. */
export class WebAudioOutput implements SoundOutput {
  private readonly Context: BaseAudioContext
  private readonly Voices = new Map<number, Voice>()

  constructor(context: BaseAudioContext) {
    this.Context = context
  }

  Play(handle: number, sample: Sample, gain: number, pan: number): void {
    this.Stop(handle)
    const node = new GainNode(this.Context, { gain })
    if (pan === 0) node.connect(this.Context.destination)
    else node.connect(new StereoPannerNode(this.Context, { pan })).connect(this.Context.destination)
    const voice: Voice = { Rate: Playback_Rate(sample), Delay: sample.Length > SONG ? DELAY_OF_SONG : DELAY, Blocks: sample.Blocks()[Symbol.iterator](), Gain: node, Asked: performance.now(), Next: 0, Done: false }
    this.Voices.set(handle, voice)
    this.Fetch(voice)
  }

  Stop(handle: number): void {
    this.Voices.get(handle)?.Gain.disconnect()
    this.Voices.delete(handle)
  }

  Set_Volume(handle: number, gain: number): void {
    this.Voices.get(handle)?.Gain.gain.setTargetAtTime(gain, this.Context.currentTime, 0.01)
  }

  Callback(): void {
    for (const voice of this.Voices.values()) this.Fetch(voice)
  }

  private Fetch(voice: Voice): void {
    const now = this.Context.currentTime
    // A browser lets no page sound before the player has touched it. Until then the time stands at 0. Then a song begins where it would be by now.
    if (now === 0) return
    let skip = 0
    if (voice.Next === 0) {
      const late = (performance.now() - voice.Asked) / 1000
      if (late > 0.25) skip = Math.round(late * voice.Rate)
    }

    while (!voice.Done && voice.Next < now + AHEAD) {
      const { value, done } = voice.Blocks.next()
      if (done) {
        voice.Done = true
        return
      }
      const block = value.subarray(skip)
      skip = Math.max(0, skip - value.length)
      if (block.length === 0) continue

      const buffer = new AudioBuffer({ length: block.length, sampleRate: voice.Rate })
      const channel = buffer.getChannelData(0)
      if (block instanceof Int16Array) for (let i = 0; i < block.length; i++) channel[i] = block[i]! / 0x8000
      else for (let i = 0; i < block.length; i++) channel[i] = (block[i]! - 0x80) / 0x80

      // Unpacking has taken its time. A piece that comes too late begins at once, and the next one would not wait for its end.
      const { currentTime } = this.Context
      if (voice.Next < currentTime) voice.Next = currentTime + voice.Delay
      const source = new AudioBufferSourceNode(this.Context, { buffer })
      source.connect(voice.Gain)
      source.start(voice.Next)
      voice.Next += buffer.duration
    }
  }
}

/** Opens the sound card. The sound begins with the first key or click of the player, as browsers demand, and comes back with one after Context.suspend(). */
export function Audio_Init(): { Context: AudioContext; Output: WebAudioOutput } {
  const context = new AudioContext({ sampleRate: SAMPLE_RATE })
  const Resume = (): void => void (context.state === 'running' || context.resume())
  for (const event of ['pointerdown', 'keydown']) addEventListener(event, Resume, { capture: true })
  return { Context: context, Output: new WebAudioOutput(context) }
}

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

// Translated to TypeScript and changed: the speech of AUDIO.CPP.

import { VOX_NONE } from '../engine/defines.ts'
import type { SoundGame } from './sound-effect.ts'
import type { Sample, SoundClass } from './sound.ts'

/** For each VoxType its file. */
const Speech = `
  ACCOM1 FAIL1 BLDG1 CONSTRU1 UNITREDY NEWOPT1 DEPLOY1 GDIDEAD1 NODDEAD1 CIVDEAD1 NOCASH1 BATLCON1 REINFOR1 CANCEL1 BLDGING1 LOPOWER1 NOPOWER1 MOCASH1
  BASEATK1 INCOME1 ENEMYA NUKE1 NOBUILD1 PRIBLDG1 NODCAPT1 GDICAPT1 IONCHRG1 IONREDY1 NUKAVAIL NUKLNCH1 UNITLOST STRCLOST NEEDHARV SELECT1 AIRREDY1 NOREDY1
  TRANSSEE TRANLOAD ENMYAPP1 SILOS1 ONHOLD1 REPAIR1 ESTRUCX GSTRUC1 NSTRUC1 ENMYUNIT
`.trim().split(/\s+/)

/** The computer's voice. One message speaks, one waits, and any further one is dropped. */
export class SpeechClass {
  SpeakQueue = VOX_NONE
  private Last = VOX_NONE
  private SpeechBuffer: Sample | null = null
  private readonly Sound: SoundClass
  private readonly Game: SoundGame

  constructor(sound: SoundClass, game: SoundGame) {
    this.Sound = sound
    this.Game = game
  }

  /** The original also means to drop the message that is being spoken, but never notes which one that is. */
  Speak(voice: number): void {
    if (this.Game.Volume !== 0 && voice !== VOX_NONE && this.SpeakQueue === VOX_NONE) this.SpeakQueue = voice
  }

  /** Lets the message that waits speak as soon as the one before has ended. Comes with every tick. */
  Speak_AI(): void {
    if (this.SpeakQueue === VOX_NONE || this.Sound.Is_Sample_Playing(this.SpeechBuffer)) return

    // Some files were never on the discs. The first request for one is silent. A second one straight behind it says what is in the buffer: the message before.
    let sample = this.SpeechBuffer
    if (this.SpeakQueue !== this.Last) {
      sample = this.Game.Retrieve(`${Speech[this.SpeakQueue]!}.AUD`)
      if (sample !== null) this.SpeechBuffer = sample
      this.Last = this.SpeakQueue
    }
    if (sample !== null) this.Sound.Play_Sample(sample, 254, this.Game.Volume)
    this.SpeakQueue = VOX_NONE
  }

  Stop_Speaking(): void {
    this.SpeakQueue = VOX_NONE
    this.Sound.Stop_Sample_Playing(this.SpeechBuffer)
  }

  /** Whether a message speaks or waits. */
  Is_Speaking(): boolean {
    this.Speak_AI()
    return this.SpeakQueue !== VOX_NONE || this.Sound.Is_Sample_Playing(this.SpeechBuffer)
  }
}

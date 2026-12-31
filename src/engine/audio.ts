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

// Translated to TypeScript and changed: AUDIO.CPP.
// The engine plays nothing. It puts what is to be heard into SoundQueue, and src/browser plays it by the rules of the original. sound-effect.ts has the
// second half of Sound_Effect: volume and side by the distance, and SoundEffectName with the file, its priority and its variations. speech.ts has the files
// of the speech, and decides which message has to wait or is dropped.

import { G, Options, SAMPLE_NONE, VOC_NONE, VOX_NONE, type COORDINATE } from './all.ts'

export type SoundRequest =
  /** `volume` from 0 to 255 is what is heard: Options.Volume does not change it any more. */
  | { What: 'Sound_Effect'; voc: number; volume: number; variation: number; pan_value: number }
  /** Of Options.Volume, less with the distance from the view. A `coord` of 0 is no place. */
  | { What: 'Sound_Effect_Coordinate'; voc: number; coord: COORDINATE; variation: number }
  | { What: 'Speak'; voice: number }
  | { What: 'Stop_Speaking' }
  | { What: 'Play_Movie'; name: string }

/**
 * What the game wants to be heard, in the order in which it asked. Whoever plays it takes the requests out after each tick. The order counts,
 * since a new sound can take the voice of one before it. A game that nobody listens to sets `G.SampleType` to SAMPLE_NONE, or the list only grows.
 *
 * A film stands here too. The original shows it at once, in the middle of a tick. Here it comes when the tick is over, and what stands behind it is heard after it.
 */
export const SoundQueue: SoundRequest[] = []

/** The two halves of the C++ ask this. Its SoundOn is false exactly when there is no SampleType. */
const Is_Silent = (voc: number): boolean => !Options.Volume || voc === VOC_NONE || G.SampleType === SAMPLE_NONE

/** A sound at a place on the map. The player hears it fade with the distance. */
export function Sound_Effect_Voctype_Coordinate_Int(voc: number, coord: COORDINATE = 0, variation: number = 1): void {
  if (Is_Silent(voc)) return
  // Page: test/browser/sound.test.ts
  SoundQueue.push({ What: 'Sound_Effect_Coordinate', voc, coord, variation })
}

/** A sound without a place. The C++ returns its voice, which nobody asks for. */
export function Sound_Effect_Voctype_Voltype_Int_Short(voc: number, volume: number, variation: number = 1, pan_value: number = 0): void {
  if (Is_Silent(voc)) return
  // Page: test/browser/sound.test.ts
  SoundQueue.push({ What: 'Sound_Effect', voc, volume, variation, pan_value })
}

/** Whether the message is heard, waits or is dropped depends on the one that speaks. So the browser decides it, and has SpeakQueue and CurrentVoice. */
export function Speak(voice: number): void {
  // Page: test/browser/sound.test.ts
  if (Options.Volume && G.SampleType !== SAMPLE_NONE && voice !== VOX_NONE) SoundQueue.push({ What: 'Speak', voice })
}

/** Nothing waits here for its turn. The browser lets the next message speak, with each tick. */
// Page: test/browser/sound.test.ts
export function Speak_AI(): void {}

export function Stop_Speaking(): void {
  // Page: test/browser/sound.test.ts
  if (G.SampleType !== SAMPLE_NONE) SoundQueue.push({ What: 'Stop_Speaking' })
}

/** The engine never waits for a voice: loops such as the one in EventClass::Execute would not end. Whoever shows the end of a mission waits. */
export function Is_Speaking(): boolean {
  return false
}

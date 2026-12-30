// The voices, the effects and the speech against the original. A judge that compares the game's ticks cannot hear them.

import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { test } from 'node:test'
import { Sound_Effect, Sound_Effect_Coord, type SoundGame } from '../../src/browser/sound-effect.ts'
import { SoundClass, type Sample, type SoundOutput } from '../../src/browser/sound.ts'
import { SpeechClass } from '../../src/browser/speech.ts'
import { VOC_COUNT, VOX_COUNT, VOX_NONE } from '../../src/engine/defines.ts'

const Hash = (text: string): number => [...text].reduce((hash, letter) => Math.imul(hash ^ letter.charCodeAt(0), 16777619) >>> 0, 2166136261)

/** Files that are made of their names alone. An eighth of them is missing. */
const Files = new Map<string, Sample | null>()
function Retrieve(name: string): Sample | null {
  if (!Files.has(name)) {
    const hash = Hash(name)
    const Length = (2000 + (hash % 60000)) * (name.startsWith('SONG') ? 6 : 1)
    const Rate = [11025, 22222, 22050, 22050][(hash >>> 28) & 3]!
    Files.set(name, hash % 8 === 0 ? null : { Rate, Length: (hash >>> 27) & 1 ? Length >> 1 : Length, Blocks: () => [] })
  }
  return Files.get(name)!
}

test('random requests get the answers of the original', () => {
  let seed = 2654435761
  const Random = (count: number): number => {
    seed ^= seed << 13
    seed ^= seed >>> 17
    seed ^= seed << 5
    return (seed >>>= 0) % count
  }
  const Pick = (...list: number[]): number => list[Random(list.length)]!
  const Place = (): number => (Random(64) << 24) | (Random(256) << 16) | (Random(64) << 8) | Random(256)

  let tick = 0
  const heard = Array.from({ length: 5 }, () => ({ volume: 0, pan: 0 }))
  const Set_Volume = (handle: number, gain: number): void => void (heard[handle]!.volume = gain === 0 ? -10000 : Math.round(2000 * Math.log10(gain)))
  const Play = (handle: number, _: Sample, gain: number, pan: number): void => {
    Set_Volume(handle, gain)
    heard[handle]!.pan = pan * 0x8000
  }
  const output: SoundOutput = { Play, Stop() {}, Set_Volume, Callback() {} }
  const sound = new SoundClass(() => tick, output)
  const game = { Volume: 102, IsJuvenile: false, TacticalCoord: 0, TacLeptonWidth: 20 * 256, In_View: (cell: number) => cell % 3 === 0, Retrieve } satisfies SoundGame
  const speech = new SpeechClass(sound, game)

  const lines: string[] = []
  for (let i = 0; i < 50000; i++) {
    const what = Random(100)
    let answer: number | boolean = 0
    if (what < 40) {
      for (let count = Pick(1, 1, 2, 3, 3, Random(20), Random(200)); count > 0; count--) {
        tick++
        sound.Sound_Callback()
        speech.Speak_AI()
      }
    } else if (what < 55) answer = Sound_Effect(sound, game, Random(VOC_COUNT + 1) - 1, Random(256), Random(9) - 4)
    else if (what < 68) Sound_Effect_Coord(sound, game, Random(VOC_COUNT + 1) - 1, Pick(0, Place(), Place()), Random(9) - 4)
    else if (what < 74) speech.Speak(Pick(Random(VOX_COUNT + 1) - 1, Random(3)))
    else if (what < 75) speech.Stop_Speaking()
    else if (what < 77) answer = speech.Is_Speaking()
    else if (what < 82) answer = sound.Play_Sample(Retrieve(`MENU${Random(9)}`), Pick(255, 254, 20, 10, Random(256)), Pick(255, 128, 0, Random(256)))
    else if (what < 86) answer = sound.File_Stream_Sample_Vol(Retrieve(`SONG${Random(6)}`), Pick(255, 255, Random(256)))
    else if (what < 88) sound.Stop_Sample(Random(9) - 2)
    else if (what < 90) answer = sound.Sample_Status(Random(9) - 2)
    else if (what < 92) answer = sound.Is_Sample_Playing(Retrieve(`MENU${Random(9)}`))
    else if (what < 93) sound.Stop_Sample_Playing(Retrieve(`MENU${Random(9)}`))
    else if (what < 97) sound.Fade_Sample(Random(7) - 1, Pick(60, 60, 0, 2 + Random(300)))
    else if (what < 99) answer = sound.Set_Score_Vol(Pick(255, 64, 0, Random(257)))
    else Object.assign(game, { Volume: Pick(0, 255, 102, Random(256)), IsJuvenile: Random(2) === 1, TacticalCoord: Place() })

    const playing = heard.map(({ volume, pan }, handle) => (sound.Sample_Status(handle) ? `${volume}/${pan}` : ''))
    lines.push(`${Number(answer)} ${speech.SpeakQueue === VOX_NONE ? '' : speech.SpeakQueue} ${playing}`)
  }
  // The same requests to SOUNDIO.CPP and AUDIO.CPP, built with a DirectSound that only remembers what it is told, gave this.
  assert.equal(createHash('sha256').update(lines.join('\n')).digest('hex'), '1b7b4cd7b9561d06d194615a48720412a24328dc020d8328f6bec6ba3a20556b')
})

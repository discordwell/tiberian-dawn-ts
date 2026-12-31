import assert from 'node:assert/strict'
import { test } from 'node:test'

// Firefox tells the time of the sound card up to a twentieth of a second too late, and what is ordered for a time gone by begins at once.
const BEHIND = 0.05
const sounds: { readonly begin: number; readonly end: number }[] = []
class Node { connect() {} disconnect() {} }
Object.assign(globalThis, {
  GainNode: Node,
  AudioBuffer: class {
    readonly duration: number
    readonly length: number
    constructor({ length, sampleRate }: { length: number; sampleRate: number }) { this.length = length; this.duration = length / sampleRate }
    getChannelData() { return new Float32Array(this.length) }
  },
  AudioBufferSourceNode: class extends Node {
    readonly duration: number
    constructor(_: unknown, { buffer }: { buffer: { duration: number } }) { super(); this.duration = buffer.duration }
    start(at: number) { const begin = Math.max(at, 1 + BEHIND); sounds.push({ begin, end: begin + this.duration }) }
  },
})
const { WebAudioOutput, SAMPLE_RATE, SONG } = await import('../../src/browser/sound-output.ts')

test('no two pieces of a song sound at once, though the browser tells the time too late', () => {
  const second = new Int16Array(SAMPLE_RATE)
  new WebAudioOutput({ currentTime: 1, destination: null } as never).Play(0, { Rate: SAMPLE_RATE, Length: SONG + 1, Blocks: () => Array(11).fill(second) }, 1, 0)
  assert.ok(sounds.length > 1)
  sounds.forEach(({ begin }, index) => assert.ok(index === 0 || Math.abs(begin - sounds[index - 1]!.end) < 1e-9, `piece ${index} begins at ${begin}, and the one before ends at ${sounds[index - 1]?.end}`))
})

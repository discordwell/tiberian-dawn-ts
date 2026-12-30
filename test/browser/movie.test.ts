// How the pictures of a film keep with its sound, without a browser and by a clock that the test can stop.

import assert from 'node:assert/strict'
import { test } from 'node:test'

const FPS = 15
const RATE = 22050
const SECONDS = 10

/** A name of 4 letters, the size and the data. */
function Chunk(name: string, ...data: Uint8Array[]): Buffer {
  const head = Buffer.from(`${name}\0\0\0\0`)
  head.writeUInt32BE(data.reduce((sum, part) => sum + part.length, 0), 4)
  return Buffer.concat([head, ...data])
}

/** A film with sound whose pictures, of 8 by 4, each have their number as their colour. */
function Make_Film(): Uint8Array {
  const header = new DataView(new ArrayBuffer(42))
  ;[2, 1, SECONDS * FPS, 8, 4].forEach((value, field) => header.setUint16(field * 2, value, true))
  ;[4, 2, FPS, 8].forEach((value, field) => header.setUint8(10 + field, value))
  header.setUint16(16, 2, true)
  header.setUint16(24, RATE, true)
  header.setUint8(26, 1)
  header.setUint8(27, 16)
  const frames = Array.from({ length: SECONDS * FPS }, (_, frame) => {
    const colors = frame === 0 ? [Chunk('CBF0', new Uint8Array(16)), Chunk('CPL0', new Uint8Array(768))] : []
    const sound = Chunk('SND0', new Uint8Array(new Int16Array(RATE / FPS).fill(1000).buffer))
    return Buffer.concat([sound, Chunk('VQFR', ...colors, Chunk('VPT0', new Uint8Array(4).fill(frame + 1), new Uint8Array(4).fill(15)))])
  })
  return Chunk('FORM', Buffer.from('WVQA'), Chunk('VQHD', new Uint8Array(header.buffer)), Chunk('FINF', new Uint8Array(SECONDS * FPS * 4)), ...frames)
}

/**
 * Plays the film. Returns by how many seconds the sound was ahead of the picture, at most and at least, how many pictures were left out, and how often the
 * sound broke off.
 */
async function Play_By(clock: { Now: number }, step: (count: number) => void, Read: (part: Uint8Array) => Promise<Uint8Array>) {
  const sounds: { at: number; length: number }[] = []
  class Node { connect() {} disconnect() {} }
  Object.assign(globalThis, {
    GainNode: Node,
    AudioBuffer: class {
      readonly length: number
      constructor({ length }: { length: number }) { this.length = length }
      getChannelData() { return new Float32Array(this.length) }
    },
    AudioBufferSourceNode: class extends Node {
      readonly length: number
      constructor(_: unknown, { buffer }: { buffer: { length: number } }) { super(); this.length = buffer.length / RATE }
      start(at: number) { sounds.push({ at, length: this.length }) }
    },
  })
  const film = Make_Film()
  const [{ MoviesClass }, { VisiblePage }] = await Promise.all([import('../../src/browser/page/movie.ts'), import('../../src/browser/draw/shared.ts')])
  const folder = { Film: (name: string) => (name === 'MADEUP.VQA' ? { Size: film.length, Read: (start: number, end: number) => Read(film.slice(start, end)) } : null) }
  const context = { get currentTime() { return clock.Now }, sampleRate: RATE, destination: null }
  const result = { least: Infinity, most: -Infinity, skipped: 0, gaps: 0 }
  let last = 0
  await new MoviesClass(folder as never, { Context: context, InMovie: false } as never, async (screen) => {
    for (let count = 0; !screen.next().done; count++) {
      const picture = VisiblePage.Buffer[200 * 640 + 320]!
      if (picture > 0) {
        const heard = sounds.reduce((sum, { at, length }) => sum + Math.max(0, Math.min(length, clock.Now - at)), 0)
        const ahead = heard - (picture - 1) / FPS
        result.least = Math.min(result.least, ahead)
        result.most = Math.max(result.most, ahead)
        result.skipped += Math.max(0, picture - last - 1)
        last = picture
      }
      await new Promise(setImmediate)
      step(count)
    }
  }).Play('MADEUP')
  assert.equal(last, SECONDS * FPS)
  result.gaps = sounds.filter(({ at }, index) => index > 0 && at > sounds[index - 1]!.at + sounds[index - 1]!.length + 1e-6).length
  return result
}
const NEAR = 1.5 / FPS

test('the sound of a film goes on while the page is busy for two seconds, and the pictures follow it', async () => {
  const clock = { Now: 1 }
  const { least, most, skipped, gaps } = await Play_By(clock, (count) => void (clock.Now += count === 200 ? 2 : 1 / 60), async (part) => part)
  assert.equal(gaps, 0)
  assert.ok(skipped > 20 && skipped < 40, `${skipped} pictures left out`)
  assert.ok(least > -NEAR && most < NEAR + 1 / FPS, `${least} to ${most}`)
})

test('sound and picture of a film wait together for a disc that is too slow', async () => {
  const clock = { Now: 1 }
  const waiting: { until: number; go: () => void }[] = []
  const { least, most, skipped, gaps } = await Play_By(clock, () => {
    clock.Now += 1 / 60
    for (const one of waiting) if (one.until <= clock.Now) one.go()
  }, (part) => new Promise((resolve) => waiting.push({ until: clock.Now + 5, go: () => resolve(part) })))
  assert.ok(gaps > 0) // Or the disc was fast enough, and nothing is shown here.
  assert.equal(skipped, 0)
  assert.ok(least > -NEAR && most < NEAR + 1 / FPS, `${least} to ${most}`)
})

import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { test } from 'node:test'
import { VQAClass, type VQAFrame } from '../../src/formats/vqa.ts'

/** A name of 4 letters, the size and the data, filled up to an even size. */
function Chunk(name: string, ...data: Uint8Array[]): Uint8Array {
  const size = data.reduce((sum, part) => sum + part.length, 0)
  const head = Buffer.from(`${name}\0\0\0\0`)
  head.writeUInt32BE(size, 4)
  return Buffer.concat([head, ...data, new Uint8Array(size & 1)])
}

/** A film of 8 pictures of 8 by 4, not compressed, with this sound. */
function Make_Film(channels: number, sounds: Uint8Array[]): Uint8Array {
  const header = new DataView(new ArrayBuffer(42))
  ;[2, 1, 8, 8, 4].forEach((value, field) => header.setUint16(field * 2, value, true))
  ;[4, 2, 15, 8].forEach((value, field) => header.setUint8(10 + field, value))
  header.setUint16(16, 2, true)
  header.setUint16(24, 22050, true)
  header.setUint8(26, channels)
  header.setUint8(27, 16)
  const book = Chunk('CBF0', Uint8Array.from({ length: 16 }, (_, i) => i))
  const frames = Array.from({ length: 8 }, (_, i) =>
    Chunk('VQFR', ...(i === 0 ? [book, Chunk('CPL0', new Uint8Array(768).fill(9))] : []), Chunk('VPT0', Uint8Array.of(0, 1, i, 1, 0, 0, 15, 0))),
  )
  return Chunk('FORM', Buffer.from('WVQA'), Chunk('VQHD', new Uint8Array(header.buffer)), Chunk('FINF', new Uint8Array(32)), ...frames.flatMap((frame, i) => [Chunk('SND2', sounds[i]!), frame]))
}

// GDI3LOSE is the only film in stereo, and its first piece of sound has an odd size. The hash is that of what the original's player makes of this film.
test('sound in stereo goes on rightly behind a piece with an odd number of samples', async () => {
  const sounds = Array.from({ length: 8 }, (_, i) => Uint8Array.from({ length: i === 0 ? 11025 : 1470 }, (_, at) => (at * at * 7 + i * 31 + (at >> 3)) & 0xff))
  const film = Make_Film(2, sounds)
  const vqa = await VQAClass.Open({ Size: film.length, Read: async (start, end) => film.subarray(start, end) })
  assert.ok(vqa)
  const sound: Int16Array[] = []
  for (let frame: VQAFrame | null; (frame = await vqa.Next()) !== null; ) sound.push(frame.Sound)
  const bytes = Buffer.concat(sound.map((piece) => new Uint8Array(piece.buffer, piece.byteOffset, piece.byteLength)))
  assert.equal(`${bytes.length} ${createHash('sha1').update(bytes).digest('hex')}`, '85260 b68f0535e6d7eac34143a762577b4fcd7255ebfd')
})

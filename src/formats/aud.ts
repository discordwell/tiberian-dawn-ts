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

// Translated to TypeScript and changed: ADPCM.CPP, ITABLE.CPP, DTABLE.CPP, AUDUNCMP.ASM and Sample_Copy of SOUNDINT.CPP.

/*
**	A sound (.AUD, and the voices .V00 to .R03).
**
**	AUDHeaderType, 12 bytes:  Rate (16 bits), Size and UncompSize (32 bits each), Flags, Compression (8 bits
**	each). Then blocks: compressed size, uncompressed size (16 bits each), 0xDEAF (32 bits), data.
*/
const AUD_HEADER_SIZE = 12
const AUD_FLAG_STEREO = 1
const AUD_FLAG_16BIT = 2
const MAGICNUMBER = 0xdeaf

const SCOMP_WESTWOOD = 1 // Steps of 2 or 4 bits, 8-bit sound.
const SCOMP_SOS = 99 // ADPCM of 4 bits, 16-bit sound.

/**
 * Uncompresses a sound as it is asked for, about `size` samples at a time, since a song in one go holds up the game. One channel: signed 16-bit samples, or
 * unsigned 8-bit ones around 128. Gives nothing for the kinds that the game does not play either.
 */
export function* Uncompress_Pieces(sample: Uint8Array, size: number): Generator<Int16Array | Uint8Array, void> {
  const view = new DataView(sample.buffer, sample.byteOffset, sample.byteLength)
  const compression = view.getUint8(11)
  const bits = view.getUint8(10) & AUD_FLAG_16BIT ? 16 : 8
  if (view.getUint8(10) & AUD_FLAG_STEREO) return
  if (!(compression === SCOMP_SOS && bits === 16) && !(compression === SCOMP_WESTWOOD && bits === 8)) return

  const length = Math.min(size + 0xffff, view.getInt32(6, true) >> (bits >> 4))
  const Room = (): Int16Array | Uint8Array => (bits === 16 ? new Int16Array(length) : new Uint8Array(length))
  let samples = Room()
  const sosinfo: _SOS_COMPRESS_INFO = { dwSampleIndex: 0, dwPredicted: 0 }

  let out = 0
  for (let at = AUD_HEADER_SIZE; at + 8 <= sample.length; ) {
    const fsize = view.getUint16(at, true)
    const dsize = view.getUint16(at + 2, true)
    if (view.getUint32(at + 4, true) !== MAGICNUMBER) break
    at += 8

    const frame = sample.subarray(at, at + fsize)
    const dest = samples.subarray(out)
    if (fsize === dsize) {
      // Not compressed.
      if (dest instanceof Uint8Array) dest.set(frame)
      else for (let i = 0; i < fsize >> 1; i++) dest[i] = view.getInt16(at + i * 2, true)
    } else if (dest instanceof Uint8Array) Decompress_Frame(frame, dest, dsize)
    else sosCODECDecompressData(sosinfo, frame, dest)

    at += fsize
    // The last ADPCM block can claim one sample more than its data has.
    out += fsize === dsize || bits === 8 ? dsize / (bits / 8) : fsize * 2
    if (out < size) continue
    yield samples.subarray(0, out)
    samples = Room()
    out = 0
  }
  yield samples.subarray(0, out)
}

const _2bitdecode = [-2, -1, 0, 1]
const _4bitdecode = [-9, -8, -6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 8]

/** Uncompresses one block of Westwood's compression into count bytes. */
export function Decompress_Frame(source: Uint8Array, dest: Uint8Array, count: number): void {
  let previous = 0x80
  let from = 0
  let to = 0

  const Add_Delta = (delta: number): void => {
    previous = Math.max(0, Math.min(0xff, previous + delta))
    dest[to++] = previous
  }

  while (to < count && from < source.length) {
    const code = source[from]! >> 6
    let data = source[from++]! & 0x3f

    if (code === 2) {
      if (data & 0x20) {
        // The lower 5 bits are a signed delta. This one wraps.
        previous = (previous + ((data << 27) >> 27)) & 0xff
        dest[to++] = previous
      } else {
        // The lower 5 bits hold the number of raw samples that follow, less one.
        for (; data >= 0; data--) dest[to++] = previous = source[from++]!
      }
    } else if (code === 1) {
      for (; data >= 0; data--) {
        const deltacodes = source[from++]!
        Add_Delta(_4bitdecode[deltacodes & 0x0f]!)
        Add_Delta(_4bitdecode[deltacodes >> 4]!)
      }
    } else if (code === 0) {
      for (; data >= 0; data--) {
        const deltacodes = source[from++]!
        for (let shift = 0; shift < 8; shift += 2) Add_Delta(_2bitdecode[(deltacodes >> shift) & 3]!)
      }
    } else {
      // The previous sample again.
      for (; data >= 0; data--) dest[to++] = previous
    }
  }
}

/*
**	RA/itable.cpp and RA/dtable.cpp: for each of the 89 steps and 16 codes, the row of the next step and
**	the difference to the next sample.
*/
export const _steps = [
  7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 19, 21, 23, 25, 28, 31, 34, 37, 41, 45, 50, 55, 60, 66, 73, 80, 88, 97, 107,
  118, 130, 143, 157, 173, 190, 209, 230, 253, 279, 307, 337, 371, 408, 449, 494, 544, 598, 658, 724, 796, 876, 963,
  1060, 1166, 1282, 1411, 1552, 1707, 1878, 2066, 2272, 2499, 2749, 3024, 3327, 3660, 4026, 4428, 4871, 5358, 5894,
  6484, 7132, 7845, 8630, 9493, 10442, 11487, 12635, 13899, 15289, 16818, 18500, 20350, 22385, 24623, 27086, 29794,
  32767,
]
const IndexTable = new Uint16Array(_steps.length * 16)
const DiffTable = new Int32Array(_steps.length * 16)
for (let index = 0; index < _steps.length; index++) {
  for (let token = 0; token < 16; token++) {
    const size = token & 7
    const next = index + (size < 4 ? -1 : (size - 3) * 2)
    IndexTable[index * 16 + token] = Math.max(0, Math.min(_steps.length - 1, next)) * 16
    // Each part is rounded down by itself. The SDL port rounds their sum, and its sound drifts.
    const step = _steps[index]!
    let diff = step >> 3
    if (size & 1) diff += step >> 2
    if (size & 2) diff += step >> 1
    if (size & 4) diff += step
    DiffTable[index * 16 + token] = token & 8 ? -diff : diff
  }
}

/** What the decoder keeps from one block to the next. */
export interface _SOS_COMPRESS_INFO {
  dwSampleIndex: number
  dwPredicted: number
}

/** Uncompresses ADPCM of 4 bits a sample: two samples from each byte, the lower half first, as far as dest has room. */
export function sosCODECDecompressData(info: _SOS_COMPRESS_INFO, source: Uint8Array, dest: Int16Array): void {
  let fastindex = info.dwSampleIndex
  let sample = info.dwPredicted
  const count = Math.min(source.length * 2, dest.length)
  for (let i = 0; i < count; i++) {
    const token = source[i >> 1]!
    fastindex += i & 1 ? token >> 4 : token & 0x0f
    sample += DiffTable[fastindex]!
    fastindex = IndexTable[fastindex]!
    if (sample > 32767) sample = 32767
    if (sample < -32768) sample = -32768
    dest[i] = sample
  }
  info.dwSampleIndex = fastindex
  info.dwPredicted = sample
}

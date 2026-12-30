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

// Translated to TypeScript and changed: the player of films, LOADER.CPP, DRAWER.CPP and UNVQBUFF.ASM of WINVQ/VQA32. Here it only unpacks. The page shows
// the pictures and plays the sound.

import { type _SOS_COMPRESS_INFO, Decompress_Frame, sosCODECDecompressData } from './aud.ts'
import { LCW_Uncompress } from './lcw.ts'

/** Where a film lies. It has up to 35 MB, often inside a file of hundreds, so it is read piece by piece while it plays. */
export interface FilmSource {
  readonly Size: number
  /** The bytes from `start` up to `end`, counted from the film's first byte. */
  Read(start: number, end: number): Promise<Uint8Array>
}

export interface VQAHeader {
  readonly Frames: number
  readonly ImageWidth: number
  readonly ImageHeight: number
  /** Pictures in a second. */
  readonly FPS: number
  /** Samples in a second, or 0 for a film without sound. */
  readonly SampleRate: number
  readonly Channels: number
}

export interface VQAFrame {
  /** ImageWidth * ImageHeight colours. The next frame is unpacked into the same place. */
  readonly Image: Uint8Array
  /** 256 times red, green and blue from 0 to 63, when this frame brings a new palette. */
  readonly Palette: Uint8Array | null
  /** The sound that lies before and in this frame, which may be more or less than the frame lasts. */
  readonly Sound: Int16Array
}

/*
**	A film (.VQA) is an IFF file. FORM, its size and WVQA are followed by chunks: a name of 4 letters, the size (32 bits, the highest byte first) and the
**	data, filled up to an even size. The first ones are VQHD (the header) and FINF (where each frame starts, not needed here). Then come, for each frame,
**	its sound (SND0, SND1 or SND2) and a VQFR that holds more chunks:
**	  CBF0, CBFZ   a codebook: blocks of 4 by 2 pixels, or of 4 by 4 in the title film. A name that ends in Z is compressed with LCW.
**	  CBP0, CBPZ   a part of one. When there are as many parts as Groupsize says, they are the codebook of the frames behind this one.
**	  CPL0, CPLZ   the palette
**	  VPT0, VPTZ   for each block of the picture its number in the codebook: first the lower bytes of all, then the upper ones. With an upper byte of 0x0F,
**	               or of 0xFF for blocks of 4 by 4, the lower one is the colour of the whole block.
*/
const VQAHD_VER1 = 1
const VQAHDF_AUDIO = 1
const VQAHEADER_SIZE = 42

/** So many frames are loaded ahead. A film with less than these does not play, in the original neither. */
const NumFrameBufs = 6
const NumCBBufs = 3
const Max_Pal_Size = 768 + 1024

/** So many bytes are read at a time. */
const PIECE = 1 << 16

interface VQACBNode {
  readonly Buffer: Uint8Array
  /** Where the compressed data starts: near the end of the buffer, and it is unpacked to the start of the same buffer. */
  CBOffset: number
  /** The codebook is whole and still compressed. */
  IsPacked: boolean
}

interface VQAFrameNode {
  readonly Pointers: Uint8Array
  /** Where the compressed data starts, or null when it is not compressed. */
  PtrOffset: number | null
  readonly Palette: Uint8Array
  PalOffset: number | null
  HasPalette: boolean
  Codebook: VQACBNode
  Sound: Int16Array[]
}

interface Chunk {
  readonly Id: string
  readonly Size: number
}

const Pad = (size: number): number => size + (size & 1)

/** The film's bytes one after the other. */
class FilmStream {
  At = 0
  private Piece = new Uint8Array(0)
  private Start = 0
  private readonly Source: FilmSource

  constructor(source: FilmSource) {
    this.Source = source
  }

  /** The next bytes, or null when there are not that many or they cannot be read. */
  async Read(count: number): Promise<Uint8Array | null> {
    if (this.At + count > this.Start + this.Piece.length) {
      if (this.At + count > this.Source.Size) return null
      this.Start = this.At
      try {
        this.Piece = await this.Source.Read(this.At, Math.min(this.At + Math.max(count, PIECE), this.Source.Size))
      } catch {
        this.Piece = new Uint8Array(0)
      }
      if (this.Piece.length < count) return null
    }
    const from = this.At - this.Start
    this.At += count
    return this.Piece.subarray(from, from + count)
  }

  async Chunk(): Promise<Chunk | null> {
    const head = await this.Read(8)
    if (head === null) return null
    const size = new DataView(head.buffer, head.byteOffset).getInt32(4)
    return size < 0 ? null : { Id: String.fromCharCode(...head.subarray(0, 4)), Size: size }
  }

  /** Reads a chunk's data to a place in a buffer, if it has room there. */
  async Read_To(buffer: Uint8Array, at: number, size: number): Promise<boolean> {
    if (at < 0 || at + size > buffer.length) return false
    const data = await this.Read(size)
    if (data !== null) buffer.set(data, at)
    return data !== null
  }
}

export class VQAClass {
  readonly Header: VQAHeader
  private readonly BlockHeight: number
  private readonly Groupsize: number
  private readonly BitsPerSample: number
  private readonly Stream: FilmStream

  private readonly Max_CB_Size: number
  private readonly CBData: VQACBNode[]
  /** The number of the codebook that is loaded, and of the last whole one. Both count on without end. */
  private CurCB = 0
  private FullCB = 0
  private NumPartialCB = 0
  private PartialCBSize = 0

  private readonly FrameData: VQAFrameNode[]
  private readonly Image: Uint8Array
  private LoadedFrames = 0
  private DrawnFrames = 0
  /** Loads one frame after the other. It is false when there is no further one. */
  private Loading: Promise<boolean> = Promise.resolve(true)
  /** One for each channel. */
  private readonly ADPCM_Info: _SOS_COMPRESS_INFO[]
  private HalfSample: number[] = []

  private constructor(header: VQAHeader, blockheight: number, groupsize: number, cbentries: number, bits: number, stream: FilmStream) {
    this.Header = header
    this.BlockHeight = blockheight
    this.Groupsize = groupsize
    this.BitsPerSample = bits
    this.Stream = stream
    this.Image = new Uint8Array(header.ImageWidth * header.ImageHeight)
    this.ADPCM_Info = Array.from({ length: header.Channels }, () => ({ dwSampleIndex: 0, dwPredicted: 0 }))

    this.Max_CB_Size = (cbentries * 4 * blockheight + 250) & 0xfffc
    // The parts of a codebook may be a little larger than the first of them promised. The original then writes past the end.
    this.CBData = Array.from({ length: NumCBBufs }, () => ({ Buffer: new Uint8Array(this.Max_CB_Size + PIECE), CBOffset: 0, IsPacked: false }))
    const pointers = ((header.ImageWidth >> 2) * Math.floor(header.ImageHeight / blockheight) * 2 + 1024) & 0xfffc
    this.FrameData = Array.from({ length: NumFrameBufs }, () => ({
      Pointers: new Uint8Array(pointers),
      PtrOffset: null,
      Palette: new Uint8Array(Max_Pal_Size),
      PalOffset: null,
      HasPalette: false,
      Codebook: this.CBData[0]!,
      Sound: [],
    }))
  }

  /** Null when this is no film that the game could play. */
  static async Open(source: FilmSource): Promise<VQAClass | null> {
    const stream = new FilmStream(source)
    const form = await stream.Read(12)
    if (form === null || !/^FORM[^]{4}WVQA$/.test(String.fromCharCode(...form))) return null

    let film: VQAClass | null = null
    for (;;) {
      const chunk = await stream.Chunk()
      if (chunk === null) return null
      if (chunk.Id === 'VQHD') {
        const header = chunk.Size === VQAHEADER_SIZE ? await stream.Read(VQAHEADER_SIZE) : null
        if (header === null) return null
        film = VQAClass.Read_Header(new DataView(header.buffer, header.byteOffset), stream)
        if (film === null) return null
        continue
      }
      stream.At += Pad(chunk.Size)
      if (chunk.Id === 'FINF') break
    }
    if (film === null) return null
    for (let i = 0; i < NumFrameBufs; i++) {
      if (!(await film.LoadFrame())) return null
    }
    return film
  }

  private static Read_Header(view: DataView, stream: FilmStream): VQAClass | null {
    const version = view.getUint16(0, true)
    const audio = (view.getUint16(2, true) & VQAHDF_AUDIO) !== 0
    const header: VQAHeader = {
      Frames: view.getUint16(4, true),
      ImageWidth: view.getUint16(6, true),
      ImageHeight: view.getUint16(8, true),
      FPS: view.getUint8(12),
      // The first version knew only this sound.
      SampleRate: !audio ? 0 : version === VQAHD_VER1 ? 22050 : view.getUint16(24, true),
      Channels: !audio ? 0 : version === VQAHD_VER1 ? 1 : view.getUint8(26),
    }
    const bits = version === VQAHD_VER1 ? 8 : view.getUint8(27)
    const groupsize = view.getUint8(13)
    // The original draws into a picture of 320 by 200, and of 640 by 400 for the title. It draws no other blocks than these.
    const blockheight = view.getUint8(11)
    if (view.getUint8(10) !== 4 || (blockheight !== 2 && blockheight !== 4) || header.ImageWidth > 640 || header.ImageHeight > 400) return null
    if (header.ImageWidth < 4 || header.ImageHeight < blockheight || header.FPS === 0 || groupsize === 0) return null
    if (audio && (header.SampleRate === 0 || header.Channels < 1 || header.Channels > 2 || (bits !== 8 && bits !== 16))) return null
    return new VQAClass(header, blockheight, groupsize, view.getUint16(16, true), bits, stream)
  }

  /** The next frame, or null behind the last one. */
  async Next(): Promise<VQAFrame | null> {
    if (this.DrawnFrames === this.LoadedFrames) await this.Loading
    if (this.DrawnFrames === this.LoadedFrames) return null
    const curframe = this.FrameData[this.DrawnFrames % NumFrameBufs]!

    this.Prepare_Frame(curframe)
    this.UnVQ(curframe.Codebook.Buffer, curframe.Pointers)
    const frame: VQAFrame = {
      Image: this.Image,
      Palette: curframe.HasPalette ? curframe.Palette.slice(0, 768).map((gun) => gun & 63) : null,
      Sound: Join(curframe.Sound),
    }

    // This frame's place is free now.
    this.DrawnFrames++
    this.Loading = this.Loading.then((more) => more && this.LoadFrame())
    return frame
  }

  /** Loads the next frame with the sound before it. False at the end of the film, or where it is damaged. */
  private async LoadFrame(): Promise<boolean> {
    if (this.LoadedFrames >= this.Header.Frames) return false
    const curframe = this.FrameData[this.LoadedFrames % NumFrameBufs]!

    // A codebook that ends in this frame, or is in it, is for the next one. Only the first frame uses its own.
    curframe.Codebook = this.CBData[this.FullCB % NumCBBufs]!
    curframe.HasPalette = false
    curframe.Sound = []

    for (;;) {
      const chunk = await this.Stream.Chunk()
      if (chunk === null) return false
      let loaded: boolean
      switch (chunk.Id) {
        case 'VQFR':
        case 'VQFK':
          loaded = await this.Load_VQF(curframe, chunk.Size)
          break

        case 'SND0':
        case 'SND1':
        case 'SND2':
          loaded = await this.Load_SND(curframe, chunk)
          break

        default:
          loaded = (await this.Load_Part(curframe, chunk)) ?? this.Skip(chunk)
          break
      }
      if (!loaded) return false
      // In the first version the parts of a frame follow each other without a VQFR around them, and the pointers are the last.
      if (/^VQF[RK]$|^VPT[0ZDK]$/.test(chunk.Id)) break
    }
    this.LoadedFrames++
    return true
  }

  private Skip(chunk: Chunk): boolean {
    this.Stream.At += Pad(chunk.Size)
    return true
  }

  private async Load_VQF(curframe: VQAFrameNode, frame_iffsize: number): Promise<boolean> {
    for (let bytes_loaded = 0; bytes_loaded < Pad(frame_iffsize); ) {
      const chunk = await this.Stream.Chunk()
      if (chunk === null || !(await this.Load_Part(curframe, chunk))) return false
      bytes_loaded += 8 + Pad(chunk.Size)
    }
    return true
  }

  /** A codebook, a palette or pointers. Null for any other chunk. */
  private async Load_Part(curframe: VQAFrameNode, chunk: Chunk): Promise<boolean | null> {
    const padsize = Pad(chunk.Size)
    const curcb = this.CBData[this.CurCB % NumCBBufs]!
    switch (chunk.Id) {
      case 'CBF0':
      case 'CBFZ': {
        const at = chunk.Id === 'CBF0' ? 0 : this.Max_CB_Size - padsize
        if (!(await this.Stream.Read_To(curcb.Buffer, at, padsize))) return false
        this.NumPartialCB = 0
        curcb.CBOffset = at
        curcb.IsPacked = chunk.Id === 'CBFZ'
        this.FullCB = this.CurCB++
        return true
      }

      case 'CBP0':
      case 'CBPZ': {
        // The first part's size tells how much room all of them need at the end of the buffer.
        if (chunk.Id === 'CBP0') curcb.CBOffset = 0
        else if (this.PartialCBSize === 0) curcb.CBOffset = this.Max_CB_Size - (padsize * this.Groupsize + 100)
        if (!(await this.Stream.Read_To(curcb.Buffer, curcb.CBOffset + this.PartialCBSize, padsize))) return false
        this.PartialCBSize += chunk.Size
        if (++this.NumPartialCB === this.Groupsize) {
          this.NumPartialCB = 0
          this.PartialCBSize = 0
          curcb.IsPacked = chunk.Id === 'CBPZ'
          this.FullCB = this.CurCB++
        }
        return true
      }

      case 'CPL0':
      case 'CPLZ': {
        const at = chunk.Id === 'CPL0' ? 0 : Max_Pal_Size - padsize
        if (!(await this.Stream.Read_To(curframe.Palette, at, padsize))) return false
        curframe.PalOffset = chunk.Id === 'CPL0' ? null : at
        curframe.HasPalette = true
        return true
      }

      case 'VPT0':
      case 'VPTZ':
      case 'VPTD':
      case 'VPTK': {
        const at = chunk.Id === 'VPT0' ? 0 : curframe.Pointers.length - padsize
        if (!(await this.Stream.Read_To(curframe.Pointers, at, padsize))) return false
        curframe.PtrOffset = chunk.Id === 'VPT0' ? null : at
        return true
      }

      default:
        return null
    }
  }

  private async Load_SND(curframe: VQAFrameNode, chunk: Chunk): Promise<boolean> {
    const { Channels, SampleRate } = this.Header
    if (SampleRate === 0) return this.Skip(chunk)
    // The original's buffer holds one and a half seconds.
    const room = 1.5 * SampleRate * Channels * (this.BitsPerSample / 8)
    if (chunk.Size * (chunk.Id === 'SND2' ? this.BitsPerSample / 4 : 1) > room) return false
    const data = await this.Stream.Read(Pad(chunk.Size))
    if (data === null) return false

    if (chunk.Id === 'SND2') {
      const samples = new Int16Array(chunk.Size * 2)
      if (Channels === 1) {
        sosCODECDecompressData(this.ADPCM_Info[0]!, data.subarray(0, chunk.Size), samples)
      } else {
        // The bytes belong to the left and the right by turns. Of an odd number of samples the last ones take only half of their bytes.
        for (let side = 0; side < 2; side++) {
          const one = new Int16Array(chunk.Size)
          sosCODECDecompressData(this.ADPCM_Info[side]!, data.filter((_, i) => i % 2 === side), one)
          for (let i = 0; i < chunk.Size; i++) samples[i * 2 + side] = one[i]!
        }
      }
      // Of 8 bits only the upper ones are left.
      curframe.Sound.push(this.BitsPerSample === 8 ? samples.map((sample) => sample & 0xff00) : samples)
      return true
    }

    let bytes = data.subarray(0, chunk.Size)
    if (chunk.Id === 'SND1') {
      if (data.length < 4) return false
      const UnCompSize = data[0]! | (data[1]! << 8)
      const CompSize = data[2]! | (data[3]! << 8)
      bytes = new Uint8Array(UnCompSize)
      if (UnCompSize === CompSize) bytes.set(data.subarray(4, 4 + UnCompSize))
      else Decompress_Frame(data.subarray(4), bytes, UnCompSize)
    }
    if (this.BitsPerSample === 8) {
      curframe.Sound.push(Int16Array.from(bytes, (sample) => (sample - 128) << 8))
      return true
    }
    // A chunk may end in the middle of a sample.
    const all = [...this.HalfSample, ...bytes]
    this.HalfSample = all.length & 1 ? [all.pop()!] : []
    curframe.Sound.push(Int16Array.from({ length: all.length / 2 }, (_, i) => all[i * 2]! | (all[i * 2 + 1]! << 8)))
    return true
  }

  private Prepare_Frame(curframe: VQAFrameNode): void {
    const Unpack = (buffer: Uint8Array, from: number | null, length: number) => {
      if (from !== null) LCW_Uncompress(buffer.subarray(from), buffer.subarray(0, length), length)
      return null
    }
    const codebook = curframe.Codebook
    if (codebook.IsPacked) Unpack(codebook.Buffer, codebook.CBOffset, this.Max_CB_Size)
    codebook.IsPacked = false
    curframe.PalOffset = Unpack(curframe.Palette, curframe.PalOffset, Max_Pal_Size)
    curframe.PtrOffset = Unpack(curframe.Pointers, curframe.PtrOffset, curframe.Pointers.length)
  }

  /** The picture out of its blocks. What a width or height leaves over beside whole blocks stays black. */
  /** UnVQ_4x2 and UnVQ_4x4. The published assembly of the second reads the numbers of an older kind of film. The one for the title film is not among it. */
  private UnVQ(codebook: Uint8Array, pointers: Uint8Array): void {
    const buffer = this.Image
    const height = this.BlockHeight
    const one_color = height === 4 ? 0xff : 0x0f
    const bufwidth = this.Header.ImageWidth
    const blocksperrow = bufwidth >> 2
    const entries = blocksperrow * Math.floor(this.Header.ImageHeight / height)
    for (let block = 0, edi = 0; block < entries; edi += bufwidth * height) {
      for (let to = edi; to < edi + blocksperrow * 4; to += 4, block++) {
        const low = pointers[block]!
        const high = pointers[entries + block]!
        const word = ((high << 8) | low) * 4 * height
        for (let row = 0; row < height; row++) {
          const line = to + row * bufwidth
          if (high === one_color) buffer.fill(low, line, line + 4)
          else for (let i = 0; i < 4; i++) buffer[line + i] = codebook[word + row * 4 + i]!
        }
      }
    }
  }
}

function Join(pieces: Int16Array[]): Int16Array {
  if (pieces.length === 1) return pieces[0]!
  const all = new Int16Array(pieces.reduce((sum, piece) => sum + piece.length, 0))
  let at = 0
  for (const piece of pieces) {
    all.set(piece, at)
    at += piece.length
  }
  return all
}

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

// Translated to TypeScript and changed: MIXFILE.CPP and MIXFILE.H.

import { Calculate_CRC } from './crc.ts'

/*
**	A MIX file:  the number of files in it (16 bits), the size of the data section (32 bits), a SubBlock of 12 bytes for each file, the data section.
*/
export const FILE_HEADER_SIZE = 6
export const SUB_BLOCK_SIZE = 12

export interface SubBlock {
  /** The checksum of the file's name in upper case, signed. The blocks are sorted by it. */
  CRC: number
  /** From the start of the data section. */
  Offset: number
  Size: number
}

/** A file that holds many files. All that are open form a list, and a file is looked for in each of them in turn. */
export class MixFileClass {
  static readonly MixList: MixFileClass[] = []

  readonly Filename: string
  readonly Buffer: SubBlock[] = []
  readonly DataSize: number = 0
  readonly DataStart: number = 0
  /** The data section while it is cached. The game may write into it. */
  Data: Uint8Array | null = null
  private readonly File: Uint8Array

  /**
   * `file` is the content of the MIX file, or as much of it as holds the header if only that is wanted. Null when there is no such file. Then this holds
   * nothing and is not listed.
   */
  constructor(filename: string, file: Uint8Array | null) {
    this.Filename = filename
    this.File = file ?? new Uint8Array(0)
    if (file === null) return

    const view = new DataView(file.buffer, file.byteOffset, file.byteLength)
    const count = view.getInt16(0, true)
    this.DataSize = view.getInt32(2, true)
    this.DataStart = FILE_HEADER_SIZE + count * SUB_BLOCK_SIZE
    for (let at = FILE_HEADER_SIZE; at < this.DataStart; at += SUB_BLOCK_SIZE) {
      this.Buffer.push({ CRC: view.getInt32(at, true), Offset: view.getInt32(at + 4, true), Size: view.getInt32(at + 8, true) })
    }
    MixFileClass.MixList.push(this)
  }

  /** Takes the file off the list, as the original's destructor does. */
  Unlink(): void {
    const index = MixFileClass.MixList.indexOf(this)
    if (index !== -1) MixFileClass.MixList.splice(index, 1)
  }

  /** The first file whose name ends in this one. So `LOCAL.MIX` may also find `CCLOCAL.MIX`. */
  private static Finder(filename: string): MixFileClass | null {
    const name = filename.toUpperCase()
    return MixFileClass.MixList.find((mixfile) => mixfile.Filename.toUpperCase().endsWith(name)) ?? null
  }

  static Free(filename: string): boolean {
    const mixfile = MixFileClass.Finder(filename)
    mixfile?.Free()
    return mixfile !== null
  }

  static Cache(filename: string): boolean {
    return MixFileClass.Finder(filename)?.Cache() ?? false
  }

  Free(): void {
    this.Data = null
  }

  /** Loads the data section. A file that is cut short is fatal in the original. */
  Cache(): boolean {
    if (this.Data !== null) return true
    const data = this.File.slice(this.DataStart, this.DataStart + this.DataSize)
    if (data.length !== this.DataSize) throw new Error(`Corrupt .MIX file "${this.Filename}". Tried to read ${this.DataSize}, but got ${data.length}.`)
    this.Data = data
    return true
  }

  /** The bytes of a file in this one, from the cache if it is there. */
  Content(block: SubBlock): Uint8Array {
    const section = this.Data ?? this.File.subarray(this.DataStart)
    return section.subarray(block.Offset, block.Offset + block.Size)
  }

  /** Looks for a file in all MIX files, the oldest first. */
  static Offset(filename: string): { mixfile: MixFileClass; block: SubBlock } | null {
    const crc = Calculate_CRC(filename.toUpperCase())
    for (const mixfile of MixFileClass.MixList) {
      const block = bsearch(mixfile.Buffer, crc)
      if (block !== null) return { mixfile, block }
    }
    return null
  }

  /** The bytes of a file, or null when it is not there or its MIX file is not cached. */
  static Retrieve(filename: string): Uint8Array | null {
    const found = MixFileClass.Offset(filename)
    return found === null || found.mixfile.Data === null ? null : found.mixfile.Content(found.block)
  }
}

function bsearch(blocks: readonly SubBlock[], crc: number): SubBlock | null {
  let low = 0
  let high = blocks.length
  while (low < high) {
    const middle = (low + high) >> 1
    const block = blocks[middle]!
    if (block.CRC === crc) return block
    if (block.CRC < crc) low = middle + 1
    else high = middle
  }
  return null
}

// Files that are read piece by piece, wherever they lie: on the player's disk, at an address, on the image of a disc, or inside a MIX file.

import { Calculate_CRC } from '../../formats/crc.ts'
import { MixFileClass } from '../../formats/mixfile.ts'
import type { FilmSource } from '../../formats/vqa.ts'

/** The header of a MIX file has 12 bytes for each file in it, and the largest has a hundred films. */
const HEADER = 1 << 16
/** So many milliseconds a server may need for a part of a file. Neither the game nor a film waits longer. */
const PATIENCE = 15000

export interface Source extends FilmSource {
  /** Set when it lies on the player's disk, or in what the browser keeps. No part of it is in memory. */
  readonly Blob?: Blob
}

export const Of_Blob = (Blob: Blob): Source => ({
  Size: Blob.size, Blob, Read: async (start, end) => new Uint8Array(await Blob.slice(start, end).arrayBuffer()),
})

export const Of_Bytes = (data: Uint8Array): Source => ({ Size: data.length, Read: async (start, end) => data.slice(start, end) })

const Part = (whole: Source, start: number, size: number): Source =>
  whole.Blob !== undefined ? Of_Blob(whole.Blob.slice(start, start + size)) : { Size: size, Read: (from, to) => whole.Read(start + from, start + Math.min(to, size)) }

export const Read_Whole = (source: Source): Promise<Uint8Array> => source.Read(0, source.Size)

export async function Get(url: URL, init: RequestInit = {}): Promise<Response> {
  const response = await fetch(url, init)
  if (!response.ok) throw new Error(`${response.url} answers ${response.status}`)
  return response
}

/** The bytes, or the whole file on its way if the server does not hand out parts. */
async function Get_Part(url: URL, start: number, end: number): Promise<Uint8Array | Response> {
  const abort = new AbortController()
  const timer = setTimeout(() => abort.abort(), PATIENCE)
  try {
    const response = await Get(url, { headers: { range: `bytes=${start}-${end - 1}` }, signal: abort.signal })
    return response.status === 206 ? new Uint8Array(await response.arrayBuffer()) : response
  } finally {
    clearTimeout(timer)
  }
}

/** The film of a server that hands out no parts. One plays at a time, so one is enough. */
let whole: { readonly Url: URL; readonly Blob: Promise<Blob> } | null = null

/** A film that lies open at an address. */
export async function Of_Address(url: URL): Promise<Source> {
  // Asked for a part, a server does not name the size of the packed file.
  const { headers } = await Get(url, { method: 'HEAD', headers: { range: 'bytes=0-' }, signal: AbortSignal.timeout(PATIENCE) })
  const size = headers.get('content-length')
  if (size === null) throw new Error(`${url} does not say how large it is`)
  return {
    Size: Number(size),
    async Read(start, end) {
      if (whole?.Url !== url) {
        const response = await Get_Part(url, start, end)
        if (response instanceof Uint8Array) return response
        // Another piece may have been asked for at the same time.
        if ((whole as { Url: URL } | null)?.Url === url) void response.body?.cancel()
        else {
          whole = { Url: url, Blob: response.blob() }
          whole.Blob.catch(() => (whole = null))
        }
      }
      return Of_Blob(await whole!.Blob).Read(start, end)
    },
  }
}

/** Any other file at an address, of which nobody has to know the size. It comes as a whole, or in parts if the server hands them out. */
export const Of_Address_In_Parts = (url: URL): Source => ({
  Size: Infinity,
  async Read(start, end) {
    if (end === Infinity) return new Uint8Array(await (await Get(url)).arrayBuffer())
    const response = await Get_Part(url, start, end)
    if (response instanceof Uint8Array) return response
    void response.body?.cancel()
    throw new Error(`${url} comes only as a whole`)
  },
})

const SECTOR = 2048
const Text = (data: Uint8Array): string => String.fromCharCode(...data)

/**
 * All files on the image of a disc (ISO 9660), by their paths, or none if it is no such image. Its sectors have 2048 bytes. Sector 16 describes the disc and
 * holds the entry of the uppermost folder. A folder is a list of entries:
 *   at 0   the length of the entry, 0 where the rest of a sector is empty
 *   at 2   the first sector of the file or folder (32 bits), at 10 its size (32 bits), at 25 flags, of which 2 says that it is a folder
 *   at 32  the length of the name, and the name. The first two entries are the folder itself and the one above it, with the names 0 and 1.
 */
export async function Open_Disc(disc: Source): Promise<[path: string, source: Source][]> {
  const head = await disc.Read(16 * SECTOR, 17 * SECTOR)
  if (Text(head.subarray(1, 6)) !== 'CD001') return []
  const Files = async (entry: DataView, path: string): Promise<[string, Source][]> => {
    const place = Part(disc, entry.getUint32(2, true) * SECTOR, entry.getUint32(10, true))
    if ((entry.getUint8(25) & 2) === 0) return [[path, place]]
    const data = await Read_Whole(place)
    const inside: Promise<[string, Source][]>[] = []
    for (let at = 0; at < data.length; ) {
      const length = data[at]!
      if (length === 0) {
        at = (Math.floor(at / SECTOR) + 1) * SECTOR
        continue
      }
      const name = Text(data.subarray(at + 33, at + 33 + data[at + 32]!)).replace(/;\d+$/, '')
      if (name > '\x01') inside.push(Files(new DataView(data.buffer, data.byteOffset + at, length), path === '' ? name : `${path}/${name}`))
      at += length
    }
    return (await Promise.all(inside)).flat()
  }
  return Files(new DataView(head.buffer, head.byteOffset + 156, 34), '')
}

/** How long a MIX file is, by its own header. One that is still being copied is shorter. */
export function Size_Of_Mix(name: string, header: Uint8Array): number {
  try {
    const mix = new MixFileClass(name, header)
    mix.Unlink()
    return mix.DataStart + mix.DataSize
  } catch {
    return Infinity // Not even its header is there.
  }
}

/** What a MIX file holds. Only its header has been read. */
export interface MixSource {
  /** Tells it from others of the same name. */
  readonly Mark: string
  Find(name: string): Source | null
}

/** Null when a part of the file is missing. */
export async function Open_Mix(name: string, source: Source): Promise<MixSource | null> {
  const header = await source.Read(0, Math.min(HEADER, source.Size))
  const size = Size_Of_Mix(name, header)
  const last = size === Infinity ? null : await source.Read(size - 1, size).catch(() => null) // A server may refuse what is behind the end.
  if (!last?.length) return null
  const mix = new MixFileClass(name, header)
  mix.Unlink()
  return {
    Mark: `${name} ${Calculate_CRC(JSON.stringify(mix.Buffer))}`,
    Find(name) {
      const crc = Calculate_CRC(name.toUpperCase())
      const block = mix.Buffer.find(({ CRC }) => CRC === crc)
      return block === undefined ? null : Part(source, mix.DataStart + block.Offset, block.Size)
    },
  }
}

/** Whether both hold the same bytes. */
export function Is_Same(one: Uint8Array, other: Uint8Array): boolean {
  if (one.length !== other.length) return false
  for (let index = 0; index < one.length; index++) if (one[index] !== other[index]) return false
  return true
}

/**
 * Both discs have a GENERAL.MIX, and each lacks the missions of the other side. Gives one with the files of both, and where both have a file that of the
 * first. `second` itself comes back when it lacks nothing.
 */
export function Merge_Mix(name: string, first: Uint8Array, second: Uint8Array): Uint8Array {
  const Files = (data: Uint8Array): Map<number, Uint8Array> => {
    const mix = new MixFileClass(name, data)
    mix.Unlink()
    return new Map(mix.Buffer.map((block) => [block.CRC, mix.Content(block)]))
  }
  const before = Files(second)
  const files = new Map([...before, ...Files(first)])
  if (files.size === before.size && [...files].every(([crc, file]) => Is_Same(file, before.get(crc)!))) return second

  const sorted = [...files].sort(([a], [b]) => a - b)
  const size = sorted.reduce((sum, [, file]) => sum + file.length, 0)
  const start = 6 + 12 * sorted.length
  const merged = new Uint8Array(start + size)
  const view = new DataView(merged.buffer)
  view.setInt16(0, sorted.length, true)
  view.setInt32(2, size, true)
  let end = 0
  sorted.forEach(([crc, file], index) => {
    ;[crc, end, file.length].forEach((value, field) => view.setInt32(6 + 12 * index + 4 * field, value, true))
    merged.set(file, start + end)
    end += file.length
  })
  return merged
}

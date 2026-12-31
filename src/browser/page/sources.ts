// Files at an address, and what a MIX file holds, wherever it lies.

import { Calculate_CRC } from '../../formats/crc.ts'
import { MixFileClass } from '../../formats/mixfile.ts'
import { Of_Blob, Part, type Source } from '../../formats/source.ts'

/** The header of a MIX file has 12 bytes for each file in it, and the largest has a hundred films. */
const HEADER = 1 << 16
/** So many milliseconds a server may need for a part of a file. Neither the game nor a film waits longer. */
const PATIENCE = 15000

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

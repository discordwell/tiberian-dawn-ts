// A file that is read piece by piece, wherever it lies: on a disk, on the image of a disc, inside a MIX file, or at an address.

export interface Source {
  readonly Size: number
  /** In a browser, when it lies on the player's disk or in what the browser keeps. No part of it is in memory. */
  readonly Blob?: Blob
  /** The bytes from `start` up to `end`. */
  Read(start: number, end: number): Promise<Uint8Array>
}

export const Of_Blob = (Blob: Blob): Source => ({
  Size: Blob.size, Blob, Read: async (start, end) => new Uint8Array(await Blob.slice(start, end).arrayBuffer()),
})

export const Of_Bytes = (data: Uint8Array): Source => ({ Size: data.length, Read: async (start, end) => data.slice(start, end) })

export const Part = (whole: Source, start: number, size: number): Source =>
  whole.Blob !== undefined ? Of_Blob(whole.Blob.slice(start, start + size)) : { Size: size, Read: (from, to) => whole.Read(start + from, start + Math.min(to, size)) }

export const Read_Whole = (source: Source): Promise<Uint8Array> => source.Read(0, source.Size)

/** One file out of several, without copying them. */
export function Join(parts: readonly Source[]): Source {
  const ends: number[] = []
  let Size = 0
  for (const part of parts) ends.push((Size += part.Size))
  return {
    Size,
    async Read(start, end) {
      const bytes = new Uint8Array(Math.max(0, Math.min(end, Size) - start))
      for (let index = ends.findIndex((last) => last > start), at = 0; at < bytes.length; index++) {
        const from = start + at - (ends[index] - parts[index].Size)
        const piece = await parts[index].Read(from, from + bytes.length - at)
        bytes.set(piece, at)
        at += piece.length
      }
      return bytes
    },
  }
}

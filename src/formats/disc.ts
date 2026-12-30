// Not translated: reads the image of a disc (.ISO), and finds in it what the game had when it was installed and its disc lay in the drive.

import { Explode, Read_Archive } from './installer.ts'
import { FILE_HEADER_SIZE, MixFileClass, SUB_BLOCK_SIZE } from './mixfile.ts'
import type { FilmSource } from './vqa.ts'

/*
**	ISO 9660: sectors of 2048 bytes. Sector 16 describes the disc, and at 156 of it stands the entry of the top folder. A folder is a list of entries:
**	at 0   its size, or 0 when the next entry starts in the next sector
**	at 2   the first sector (32 bits, and once more with the highest byte first)
**	at 10  the size of the file (likewise)
**	at 25  bit 1 is set for a folder
**	at 32  the length of the name, the name, which may end in `;1`
*/
const SECTOR = 2048
const DESCRIPTION = 16 * SECTOR
const TOP_FOLDER = 156

export const Part = (whole: FilmSource, start: number, size: number): FilmSource => ({
  Size: size,
  Read: (from, to) => whole.Read(start + from, start + Math.min(to, size)),
})

/** All files of a disc by their path in upper case, with `/` between folders. Null when this is no image of a disc. */
export async function Read_Disc(image: FilmSource): Promise<Map<string, FilmSource> | null> {
  const files = new Map<string, FilmSource>()
  const Read_Folder = async (entry: DataView, path: string): Promise<void> => {
    const start = entry.getUint32(2, true) * SECTOR
    const folder = await image.Read(start, start + entry.getUint32(10, true))
    const view = new DataView(folder.buffer, folder.byteOffset, folder.byteLength)
    let number = 0
    for (let at = 0; at < folder.length; ) {
      const length = folder[at]!
      if (length === 0) {
        at = (Math.floor(at / SECTOR) + 1) * SECTOR
        continue
      }
      const name = path + String.fromCharCode(...folder.subarray(at + 33, at + 33 + folder[at + 32]!)).replace(/;\d+$/, '').toUpperCase()
      const one = new DataView(view.buffer, view.byteOffset + at, length)
      // The first two entries are the folder itself and the one above it.
      if (number++ > 1) {
        if (folder[at + 25]! & 2) await Read_Folder(one, `${name}/`)
        else files.set(name, Part(image, one.getUint32(2, true) * SECTOR, one.getUint32(10, true)))
      }
      at += length
    }
  }
  const sector = await image.Read(DESCRIPTION, DESCRIPTION + SECTOR)
  if (sector.length < SECTOR || String.fromCharCode(...sector.subarray(1, 6)) !== 'CD001') return null
  await Read_Folder(new DataView(sector.buffer, sector.byteOffset + TOP_FOLDER, 34), '')
  return files
}

/** What lies on the disc. GENERAL.MIX and MOVIES.MIX hold other missions and films on each of the two. */
const OnDisc = [
  'CONQUER.MIX', 'DESERT.MIX', 'TEMPERAT.MIX', 'WINTER.MIX', 'GENERAL.MIX', 'MOVIES.MIX', 'SCORES.MIX', 'SOUNDS.MIX', 'SIZZLE.VQA', 'SIZZLE.VQP', 'SIZZLE2.VQA', 'SIZZLE2.VQP',
]

/** What the installer unpacked onto the hard disk. INSTALL/CCLOCAL.MIX, which lies beside its archive, is not the one: it is German. */
const ARCHIVE = 'INSTALL/SETUP.Z'
const Installed = [
  'CCLOCAL.MIX', 'UPDATE.MIX', 'UPDATEC.MIX', 'SPEECH.MIX', 'TRANSIT.MIX', 'DESEICNH.MIX', 'TEMPICNH.MIX', 'WINTICNH.MIX', 'CONQUER.INI', 'VERSION.TXT', 'LOGO.VQA', 'LOGO.VQP',
]

/** All files that the game needs, from one disc or from both. With both it has the missions and films of both sides without changing discs. */
export async function Game_Files(discs: readonly Map<string, FilmSource>[]): Promise<Map<string, FilmSource>> {
  const files = new Map<string, FilmSource>()
  const All = (name: string): FilmSource[] => discs.flatMap((disc) => disc.get(name) ?? [])
  for (const name of OnDisc) {
    const found = All(name)
    if (found.length === 0) throw new Error(`${name} is on no disc`)
    files.set(name, name.endsWith('.MIX') ? await Merge_Mix(found) : found[0]!)
  }
  const [source] = All(ARCHIVE)
  const archive = source === undefined ? null : Read_Archive(await source.Read(0, source.Size))
  if (archive === null) throw new Error(`${ARCHIVE} is on no disc`)
  for (const name of Installed) {
    const packed = archive.find((file) => file.Name.toUpperCase() === name)
    if (packed === undefined) throw new Error(`${name} is not in ${ARCHIVE}`)
    const bytes = Explode(packed)
    files.set(name, { Size: bytes.length, Read: async (start, end) => bytes.subarray(start, end) })
  }
  return files
}

/** One file out of several, without copying them. */
function Join(parts: readonly FilmSource[]): FilmSource {
  const ends: number[] = []
  let Size = 0
  for (const part of parts) ends.push((Size += part.Size))
  return {
    Size,
    async Read(start, end) {
      const bytes = new Uint8Array(Math.max(0, Math.min(end, Size) - start))
      for (let index = ends.findIndex((last) => last > start), at = 0; at < bytes.length; index++) {
        const from = start + at - (ends[index]! - parts[index]!.Size)
        const piece = await parts[index]!.Read(from, from + bytes.length - at)
        bytes.set(piece, at)
        at += piece.length
      }
      return bytes
    },
  }
}

/** A MIX file with the files of all of these. Of two with one name it takes the first. When the first lacks nothing it comes back as it is. */
export async function Merge_Mix(mixes: readonly FilmSource[]): Promise<FilmSource> {
  const files = new Map<number, FilmSource>()
  let first: number | undefined
  for (const source of mixes) {
    const count = new DataView((await source.Read(0, 2)).slice().buffer).getInt16(0, true)
    const mix = new MixFileClass('', await source.Read(0, FILE_HEADER_SIZE + count * SUB_BLOCK_SIZE))
    mix.Unlink()
    for (const { CRC, Offset, Size } of mix.Buffer) if (!files.has(CRC)) files.set(CRC, Part(source, mix.DataStart + Offset, Size))
    first ??= files.size
  }
  if (files.size === first) return mixes[0]!
  const sorted = [...files].sort(([a], [b]) => a - b)
  const header = new DataView(new ArrayBuffer(FILE_HEADER_SIZE + sorted.length * SUB_BLOCK_SIZE))
  let offset = 0
  sorted.forEach(([crc, { Size }], index) => {
    const at = FILE_HEADER_SIZE + index * SUB_BLOCK_SIZE
    header.setInt32(at, crc, true)
    header.setInt32(at + 4, offset, true)
    header.setInt32(at + 8, Size, true)
    offset += Size
  })
  header.setInt16(0, sorted.length, true)
  header.setInt32(2, offset, true)
  const bytes = new Uint8Array(header.buffer)
  return Join([{ Size: bytes.length, Read: async (start, end) => bytes.subarray(start, end) }, ...sorted.map(([, file]) => file)])
}

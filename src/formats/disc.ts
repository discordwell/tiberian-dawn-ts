// Not translated: reads the image of a disc (.ISO), and finds in it what the game had when it was installed and its disc lay in the drive.

import { Explode, Read_Archive } from './installer.ts'
import { FILE_HEADER_SIZE, MixFileClass, SUB_BLOCK_SIZE } from './mixfile.ts'
import { Join, Of_Bytes, Part, Read_Whole, type Source } from './source.ts'

/*
**	ISO 9660: sectors of 2048 bytes. Sector 16 describes the disc, and at 156 of it stands the entry of the top folder. A folder is a list of entries:
**	at 0   its size, or 0 when the next entry starts in the next sector
**	at 2   the first sector (32 bits, and once more with the highest byte first)
**	at 10  the size of the file (likewise)
**	at 25  bit 1 is set for a folder
**	at 32  the length of the name, the name, which may end in `;1`. The first two entries are the folder itself and the one above it, with the names 0 and 1
*/
const SECTOR = 2048
const DESCRIPTION = 16 * SECTOR
const TOP_FOLDER = 156

const Text = (data: Uint8Array): string => String.fromCharCode(...data)

/** All files of a disc by their path in upper case, with `/` between folders. Null when this is no image of a disc. */
export async function Read_Disc(image: Source): Promise<Map<string, Source> | null> {
  const head = await image.Read(DESCRIPTION, DESCRIPTION + SECTOR)
  if (Text(head.subarray(1, 6)) !== 'CD001') return null
  const Files = async (entry: DataView, path: string): Promise<[string, Source][]> => {
    const place = Part(image, entry.getUint32(2, true) * SECTOR, entry.getUint32(10, true))
    if ((entry.getUint8(25) & 2) === 0) return [[path, place]]
    const folder = await Read_Whole(place)
    const inside: Promise<[string, Source][]>[] = []
    for (let at = 0; at < folder.length; ) {
      const length = folder[at]
      if (length === 0) {
        at = (Math.floor(at / SECTOR) + 1) * SECTOR
        continue
      }
      const name = Text(folder.subarray(at + 33, at + 33 + folder[at + 32])).replace(/;\d+$/, '').toUpperCase()
      if (name > '\x01') inside.push(Files(new DataView(folder.buffer, folder.byteOffset + at, length), path === '' ? name : `${path}/${name}`))
      at += length
    }
    return (await Promise.all(inside)).flat()
  }
  return new Map(await Files(new DataView(head.buffer, head.byteOffset + TOP_FOLDER, 34), ''))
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
export async function Game_Files(discs: readonly Map<string, Source>[]): Promise<Map<string, Source>> {
  const files = new Map<string, Source>()
  const All = (name: string): Source[] => discs.flatMap((disc) => disc.get(name) ?? [])
  for (const name of OnDisc) {
    const found = All(name)
    if (found.length === 0) throw new Error(`${name} is on no disc`)
    files.set(name, name.endsWith('.MIX') ? await Merge_Mix(found) : found[0])
  }
  const [source] = All(ARCHIVE)
  const archive = source === undefined ? null : Read_Archive(await Read_Whole(source))
  if (archive === null) throw new Error(`${ARCHIVE} is on no disc`)
  for (const name of Installed) {
    const packed = archive.find((file) => file.Name.toUpperCase() === name)
    if (packed === undefined) throw new Error(`${name} is not in ${ARCHIVE}`)
    files.set(name, Of_Bytes(Explode(packed)))
  }
  return files
}

/**
 * A MIX file with the files of all of these: each disc has a GENERAL.MIX that lacks the missions of the other side. Of two files with one name it takes the
 * first. When the first MIX file lacks nothing it comes back as it is.
 */
export async function Merge_Mix(mixes: readonly Source[]): Promise<Source> {
  const files = new Map<number, Source>()
  let first: number | undefined
  for (const source of mixes) {
    const count = new DataView((await source.Read(0, 2)).slice().buffer).getInt16(0, true)
    const mix = new MixFileClass('', await source.Read(0, FILE_HEADER_SIZE + count * SUB_BLOCK_SIZE))
    mix.Unlink()
    for (const { CRC, Offset, Size } of mix.Buffer) if (!files.has(CRC)) files.set(CRC, Part(source, mix.DataStart + Offset, Size))
    first ??= files.size
  }
  if (files.size === first) return mixes[0]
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
  return Join([Of_Bytes(new Uint8Array(header.buffer)), ...sorted.map(([, file]) => file)])
}

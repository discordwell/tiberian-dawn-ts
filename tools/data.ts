// Takes the game's data, which is not in this repository, from images of the two discs of Command & Conquer for Windows 95, and puts it into the folder
// TD_DATA, or data/ if that is not set.
//
//   node tools/data.ts GDI95.ISO NOD95.ISO
//
// With one disc there are the missions and films of one side. Files that the folder has already are written again.

import { mkdirSync } from 'node:fs'
import { open } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { Game_Files, Read_Disc } from '../src/formats/disc.ts'

/** So many bytes are copied at a time. */
const PIECE = 1 << 24

const images = process.argv.slice(2)
if (images.length === 0) throw new Error('from where? node tools/data.ts GDI95.ISO NOD95.ISO')
const folder = resolve(process.env.TD_DATA ?? 'data')

const discs = []
const handles = []
for (const image of images) {
  const file = await open(image)
  handles.push(file)
  const disc = await Read_Disc({
    Size: (await file.stat()).size,
    async Read(start, end) {
      const { buffer, bytesRead } = await file.read(new Uint8Array(end - start), 0, end - start, start)
      return buffer.subarray(0, bytesRead)
    },
  })
  if (disc === null) throw new Error(`${image} is no image of a disc`)
  discs.push(disc)
}

mkdirSync(folder, { recursive: true })
for (const [name, source] of await Game_Files(discs)) {
  const file = await open(join(folder, name), 'w')
  for (let at = 0; at < source.Size; at += PIECE) {
    const piece = await source.Read(at, Math.min(at + PIECE, source.Size))
    if (piece.length < Math.min(PIECE, source.Size - at)) throw new Error(`the image ends inside ${name}`)
    await file.writeFile(piece)
  }
  await file.close()
  console.log(`${name} ${source.Size}`)
}
for (const handle of handles) await handle.close()

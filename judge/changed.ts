// Changed missions. Much that a player can meet happens in no mission of the discs, or only by luck: a cargo plane whose airstrip is gone, an engineer in every kind of building. A play for
// that says in its comments how its mission differs from the one in the player's data, which is changed when the play runs:
//
//   # [UNITS] 900=GoodGuy,HTNK,256,1234,0,Guard,None      this line is new in the section, or takes the place of the one with that name
//   # [UNITS]                                             nothing is left of the section
//
// The changed mission goes into a MIX file, in a folder that comes before those of the data. Both sides read it there like any other.

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { Calculate_CRC } from '../src/formats/crc.ts'
import { WWWritePrivateProfileString } from '../src/engine/profile.ts'
import { FILE_HEADER_SIZE, MixFileClass, SUB_BLOCK_SIZE } from '../src/formats/mixfile.ts'

const LINE = /^# \[(\w+)\](?: ([^=]+)=(.*))?$/gm

/** The folders with the data for a play: those in `data`, and before them, if the play changes its mission, `folder`, which gets the changed one. */
export function dataOf(play: string, mission: string, data: string, folder: string): string {
  const changes = [...play.matchAll(LINE)]
  if (changes.length === 0) return data
  let text = missionFile(`${mission}.INI`, data).toString('latin1')
  for (const [, section, name] of changes) if (name === undefined) text = WWWritePrivateProfileString(section!, null, null, text)
  // Each new line goes to the start of its section, so the last one is the first to go. Of two with one name the last one counts
  const done = new Set<string>()
  for (const [, section, name, value] of changes.reverse()) {
    const place = `${section} ${name}`.toUpperCase()
    if (name !== undefined && !done.has(place)) text = WWWritePrivateProfileString(section!, name, value!, text)
    done.add(place)
  }
  const ini = Buffer.from(text, 'latin1')
  const mix = Buffer.alloc(FILE_HEADER_SIZE + SUB_BLOCK_SIZE + ini.length)
  mix.writeInt16LE(1, 0)
  ;[ini.length, Calculate_CRC(`${mission}.INI`), 0, ini.length].forEach((value, i) => mix.writeInt32LE(value, 2 + 4 * i))
  ini.copy(mix, FILE_HEADER_SIZE + SUB_BLOCK_SIZE)
  mkdirSync(folder, { recursive: true })
  // The game takes in every SC*.MIX, and this one is the first of them by its name
  writeFileSync(join(folder, 'SC!.MIX'), mix)
  return `${folder}:${data}`
}

/** A file of a mission as it lies in the data. */
function missionFile(name: string, data: string): Buffer {
  for (const folder of data.split(':')) {
    for (const file of readdirSync(folder).sort()) {
      if (!/^(GENERAL|SC.*)\.MIX$/i.test(file)) continue
      const mix = new MixFileClass(file, readFileSync(join(folder, file)))
      const block = mix.Buffer.find(({ CRC }) => CRC === Calculate_CRC(name))
      mix.Unlink()
      if (block) return Buffer.from(mix.Content(block))
    }
  }
  throw new Error(`the data has no ${name}`)
}

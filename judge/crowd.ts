// Writes missions into which one of everything has been put, near the place where the view starts: every kind of vehicle, soldier and building for the player and his
// enemy, with money, nuclear strikes, air strikes and the ion cannon for both. A few minutes on them show more than hours of the real ones.
//
//   node judge/crowd.ts 1 ../crowded                                                     the number is the seed for what stands where
//   TD_DATA=../crowded:$TD_DATA node judge/picture.ts --player 1 --plan wild --clicker 1
//
// They come from the missions in TD_DATA, so the folder must lie outside the repository. `--maps` does it with the maps for several players, for
// `--skirmish random --seed 1`: with another seed the player can get another house.

import { mkdirSync, writeFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import * as td from '../src/engine/all.ts'
import { Open_Folder, Start_Mission } from '../src/engine/index.ts'
import { Calculate_CRC } from '../src/formats/crc.ts'
import { randomSettings } from './options.ts'
import { DATA, missions } from './original.ts'
import { Dice } from './plays/dice.ts'

const [seed, out, kind] = process.argv.slice(2)
if (!seed || !out) throw new Error('usage: node judge/crowd.ts <seed> <folder> [--maps]')
const folder = resolve(out)
if (!relative(resolve(import.meta.dirname, '..'), folder).startsWith('..')) throw new Error(`${folder} lies in the repository, and the missions are the game's`)
const maps = kind === '--maps'
const dice = new Dice(Number(seed))

type Side = 'GoodGuy' | 'BadGuy'
const VEHICLES = ['HTNK', 'MTNK', 'MSAM', 'JEEP', 'APC', 'MLRS', 'FTNK', 'STNK', 'STNK', 'ARTY', 'BGGY', 'LTNK', 'BIKE', 'HARV', 'MCV', 'MHQ', 'VICE', 'TRIC', 'TREX', 'RAPT', 'STEG']
const MEN = ['E1', 'E2', 'E3', 'E4', 'E5', 'E6', 'RMBO', 'C1', 'C10', 'MOEBIUS', 'DELPHI', 'CHAN']
const BUILDINGS: Record<Side, string[]> = {
  GoodGuy: ['FACT', 'NUK2', 'NUK2', 'NUK2', 'EYE', 'PROC', 'WEAP', 'PYLE', 'HPAD', 'FIX', 'ATWR', 'GTWR', 'SILO', 'GUN'],
  BadGuy: ['FACT', 'NUK2', 'NUK2', 'NUK2', 'TMPL', 'PROC', 'AFLD', 'HAND', 'HQ', 'OBLI', 'OBLI', 'SAM', 'GUN', 'SILO', 'HPAD'],
}
const other = (side: Side): Side => (side === 'GoodGuy' ? 'BadGuy' : 'GoodGuy')
const facing = () => 32 * dice.below(8)

/** The free ground of the mission that is loaded. */
class Ground {
  private readonly taken = new Set<number>()

  private free(x: number, y: number): boolean {
    const { MapCellX, MapCellY, MapCellWidth, MapCellHeight } = td.Map
    if (x <= MapCellX || y <= MapCellY || x >= MapCellX + MapCellWidth - 1 || y >= MapCellY + MapCellHeight - 1) return false
    const cell = td.Map.Cell(td.XY_Cell(x, y))
    return !this.taken.has(td.XY_Cell(x, y)) && cell.Cell_Occupier() === null && cell.Is_Generally_Clear()
  }

  /** Takes a rectangle as near to x and y as there is one, with a lane around it, and returns its first cell, or -1. */
  take(x: number, y: number, width: number, height: number): number {
    const places = Array.from({ length: td.MAP_CELL_TOTAL }, (_, cell) => ({ cell, far: Math.max(Math.abs(td.Cell_X(cell) - x), Math.abs(td.Cell_Y(cell) - y)) }))
    for (const { cell } of places.sort((a, b) => a.far - b.far)) {
      const cells = Array.from({ length: width * height }, (_, i) => cell + (i % width) + Math.floor(i / width) * td.MAP_CELL_W)
      if (!cells.every((one) => this.free(td.Cell_X(one), td.Cell_Y(one)))) continue
      if (cells.some((one) => [-65, -64, -63, -1, 1, 63, 64, 65].some((step) => this.taken.has(one + step)))) continue
      for (const one of cells) this.taken.add(one)
      return cell
    }
    return -1
  }
}

/** The lines for one side around x and y, by their sections. */
function crowd(ground: Ground, house: string, side: Side, x: number, y: number): Record<string, string[]> {
  const lines: Record<string, string[]> = { STRUCTURES: [], UNITS: [], INFANTRY: [] }
  const strength = () => dice.pick([256, 256, 150, 60])
  for (const name of dice.some(BUILDINGS[side], 99)) {
    const type = td.BuildingTypeClass.As_Reference(td.BuildingTypeClass.From_Name(name))
    const cell = ground.take(x, y, type.Width(), type.Height())
    if (cell >= 0) lines.STRUCTURES!.push(`${house},${name},${strength()},${cell},0,None`)
  }
  for (const name of dice.some(VEHICLES, 14)) {
    const cell = ground.take(x, y, 1, 1)
    if (cell >= 0) lines.UNITS!.push(`${name === 'VICE' ? 'Neutral' : house},${name},${strength()},${cell},${facing()},${dice.pick(['Guard', 'Area Guard', 'Hunt'])},None`)
  }
  for (const name of dice.some(MEN, 9)) {
    const cell = ground.take(x, y, 1, 1)
    if (cell >= 0) for (let i = dice.below(4) + 1; i >= 0; i--) lines.INFANTRY!.push(`${house},${name},${strength()},${cell},${i},${dice.pick(['Guard', 'Area Guard', 'Hunt'])},${facing()},None`)
  }
  return lines
}

function change(name: string): string {
  const settings = maps ? randomSettings(name, 1).split(' ').map(Number) : undefined
  Start_Mission(name, 1, 1, settings)
  const text = Buffer.from(td.Load_Alloc_Data(`${name}.INI`)!).toString('latin1').split(/\r?\n/)
  const mine = td.G.PlayerPtr!.Class.IniName
  const side: Side = mine === 'BadGuy' ? 'BadGuy' : 'GoodGuy'
  const foe = !maps ? other(side) : mine === 'Multi1' ? 'Multi2' : 'Multi1'
  const ground = new Ground()
  const [x, y] = [td.Cell_X(td.Coord_Cell(td.Map.TacticalCoord)) + 9, td.Cell_Y(td.Coord_Cell(td.Map.TacticalCoord)) + 7]
  const [dx, dy] = dice.pick([[14, 0], [-14, 0], [0, 12], [0, -12]] as const)
  const sides = [crowd(ground, mine, side, x, y), crowd(ground, foe, other(side), x + dx, y + dy)]
  const more: Record<string, string[]> = {
    TRIGGERS: [`zn1=Time,Nuclear Missile,2,${foe},None,0`, `zn2=Time,Nuclear Missile,2,${mine},None,0`, `zi1=Time,Ion Cannon,3,${foe},None,0`, `za1=Time,Airstrike,1,${mine},None,0`, `za2=Time,Airstrike,4,${foe},None,0`],
  }
  for (const part of ['STRUCTURES', 'UNITS', 'INFANTRY']) more[part] = sides.flatMap((lines) => lines[part]!).map((line, i) => `x${i}=${line}`)
  const lines: string[] = []
  let section = ''
  for (const line of text) {
    if (line.startsWith('[')) section = line.trim().slice(1, -1).toUpperCase()
    if (/^Credits=/i.test(line) && [mine, foe].some((house) => house.toUpperCase() === section)) lines.push('Credits=900')
    else if (/^BuildLevel=/i.test(line) && section === 'BASIC') lines.push('BuildLevel=15')
    else lines.push(line)
    if (line.startsWith('[')) lines.push(...(more[section]?.splice(0) ?? []))
  }
  for (const [part, rest] of Object.entries(more)) if (rest.length > 0) lines.push(`[${part}]`, ...rest)
  return lines.join('\r\n')
}

Open_Folder(DATA)
const files = missions(maps ? 'map' : 'mission').map((name) => ({ crc: Calculate_CRC(`${name}.INI`), data: Buffer.from(change(name), 'latin1') }))
// A MIX file: how many files and bytes, a line of three numbers for each file, sorted by the first, and the files. The game takes in every SC*.MIX before its own
const head = Buffer.alloc(6)
head.writeInt16LE(files.length, 0)
head.writeInt32LE(files.reduce((sum, { data }) => sum + data.length, 0), 2)
let at = 0
const index = files.map(({ crc, data }) => {
  const line = Buffer.alloc(12)
  line.writeInt32LE(crc, 0)
  line.writeInt32LE(at, 4)
  line.writeInt32LE(data.length, 8)
  at += data.length
  return { crc, line }
})
mkdirSync(folder, { recursive: true })
writeFileSync(join(folder, 'SC-CROWD.MIX'), Buffer.concat([head, ...index.sort((a, b) => a.crc - b.crc).map(({ line }) => line), ...files.map(({ data }) => data)]))
console.log(`${files.length} missions in ${folder}`)

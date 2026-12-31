// Plays missions in the original and in the port, side by side, and holds what both show against each other: the page of 640 by 400 pixels and its
// palette, tick for tick. It says for each part of the screen where the port first differs, and whether the game itself differs too.
//
//   node judge/picture.ts                      every mission in the data
//   node judge/picture.ts SCG01EA SCB03EA      these
//   node judge/picture.ts judge/orders/SCG01EA-won.txt    a whole play, while somebody at the mouse follows it with the view
//   node judge/picture.ts --plays              every whole play in judge/orders
//     --ticks 1000 --seed 1 --difficulty 1     as in run.ts
//     --every 1                                only each so many ticks
//     --orders file --clicks file              the player's orders, his mouse and keys, for one mission, as in run.ts. Behind the order NEXT
//                                              come the screens between two missions, a page for each sixtieth of a second, with numbers from -1 down
//     --skirmish random                        on the maps for several players, as in run.ts
//     --player 7 --plan wild --clicker 7       the same by chance. Orders and clicks can go together
//     --asker 7                                somebody opens the options over and over, or the main menu with `menu` in place of a mission, and uses what he finds there by
//                                              chance: plays/asker.ts. A page for each sixtieth of a second in a dialog, with numbers from -1 down
//     --save folder                            writes the page of the original, that of the port and the difference as PNG, for the first tick in which
//                                              a part differs. They hold the game's art, so the folder must lie outside the repository
//     --at 100,250                             saves these ticks instead
//     --port port                              what is judged: port, picture (the original against itself), or a command line as in run.ts
//     --pixel "77 100 50"                      a fault to plant in what is judged: the pixel at 100, 50 in tick 77
//     --jobs 4
//
// It needs TD_DATA and TD_ORIGINAL as run.ts does, and the original's variant `picture`.

import { spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { availableParallelism, tmpdir } from 'node:os'
import { basename, join, relative, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { crc32, deflateSync } from 'node:zlib'
import { compare as compareRecords, report } from './compare.ts'
import { randomSettings } from './options.ts'
import { Dice } from './plays/dice.ts'
import { dataFor, missions, playOf, plays, program, run } from './original.ts'

const WIDTH = 640
const HEIGHT = 400
const COLORS = 768
const RECORD = 4 + COLORS + WIDTH * HEIGHT

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    ticks: { type: 'string', default: '1000' },
    seed: { type: 'string', default: '1' },
    difficulty: { type: 'string', default: '1' },
    every: { type: 'string', default: '1' },
    orders: { type: 'string' },
    clicks: { type: 'string' },
    player: { type: 'string' },
    plan: { type: 'string', default: 'chance' },
    clicker: { type: 'string' },
    asker: { type: 'string' },
    plays: { type: 'boolean', default: false },
    skirmish: { type: 'string' },
    save: { type: 'string' },
    at: { type: 'string' },
    port: { type: 'string', default: 'port' },
    pixel: { type: 'string' },
    jobs: { type: 'string', default: String(Math.ceil(availableParallelism() / 2)) },
  },
})
const save = values.save && resolve(values.save)
if (save && !relative(resolve(import.meta.dirname, '..'), save).startsWith('..')) throw new Error(`${save} lies in the repository, and the pictures hold the game's art`)
const at = new Set(values.at?.split(',').map(Number))
const game = ['-ticks', values.ticks, '-seed', values.seed, '-difficulty', values.difficulty]
const every = Number(values.every)
if (!(Number(values.ticks) >= 1 && every >= 1)) throw new Error('there is no tick to compare')
const hasPage = (tick: number) => tick < 0 || (tick < Number(values.ticks) && tick % every === 0)
if (![...at].every(Number.isInteger)) throw new Error(`--at ${values.at}: no list of ticks`)
if (values.at && !save) throw new Error('--at needs --save')
const planted = values.pixel?.split(' ').map(Number)
const [tick = -1, x = -1, y = -1] = planted ?? []
if (planted && !(planted.every(Number.isInteger) && hasPage(tick) && x >= 0 && x < WIDTH && y >= 0 && y < HEIGHT)) {
  throw new Error(`--pixel ${values.pixel}: no pixel of a page that is compared`)
}

/** The parts of the screen: x and y of the upper left corner, and of the pixel behind the lower right one. */
const PARTS = {
  'bar at the top': [0, 0, WIDTH, 16],
  field: [0, 16, 480, HEIGHT],
  radar: [480, 16, WIDTH, 155],
  sidebar: [480, 155, WIDTH, HEIGHT],
} as const

/** So many seconds a program may take. */
const LONGEST = 1800

interface Page {
  tick: number
  palette: Buffer
  pixels: Buffer
}

/** Runs a program and hands out its pages as they come. `error` holds its last words when it did not end well. */
class Player {
  error = ''
  private readonly output
  private readonly ended: Promise<void>

  constructor(command: string[], args: string[]) {
    // A shell's pipe, since a program cannot open the one that Node gives it
    const child = spawn('bash', ['-c', `set -o pipefail; timeout ${LONGEST} "$@" -pages /dev/fd/3 3>&1 >/dev/null | cat`, 'bash', ...command, ...args], { stdio: ['ignore', 'pipe', 'pipe'] })
    this.output = child.stdout
    let words = ''
    child.stderr.on('data', (data: Buffer) => (words = (words + data).slice(-4000)))
    this.ended = new Promise((done) => {
      child.on('close', (code) => {
        const last = words.split('\n').findLast((line) => /^(\w*Error|Undrawn|judge|picture)\b/.test(line))
        // The shell adds 128 to the number of a signal
        const how = code === 124 ? `no end within ${LONGEST} s` : code! > 128 ? `it crashed (signal ${code! - 128})` : `it ended with code ${code}`
        if (code !== 0) this.error = [how, last].filter(Boolean).join(': ')
        done()
      })
    })
  }

  async *pages(): AsyncGenerator<Page> {
    let record = Buffer.allocUnsafe(RECORD)
    let filled = 0
    for await (const chunk of this.output as AsyncIterable<Buffer>) {
      for (let from = 0; from < chunk.length; ) {
        const copied = chunk.copy(record, filled, from)
        from += copied
        filled += copied
        if (filled < RECORD) continue
        yield { tick: record.readInt32LE(0), palette: record.subarray(4, 4 + COLORS), pixels: record.subarray(4 + COLORS) }
        record = Buffer.allocUnsafe(RECORD)
        filled = 0
      }
    }
    await this.ended
  }
}

/** How two pages differ in one part: how many pixels, and the rectangle around them. */
interface Difference {
  count: number
  left: number
  top: number
  right: number
  bottom: number
}

function compare(a: Buffer, b: Buffer): Map<string, Difference> {
  const found = new Map<string, Difference>()
  if (a.equals(b)) return found
  for (const [part, [left, top, right, bottom]] of Object.entries(PARTS)) {
    const difference = { count: 0, left: WIDTH, top: HEIGHT, right: 0, bottom: 0 }
    for (let y = top; y < bottom; y++) {
      for (let x = left, i = y * WIDTH + left; x < right; x++, i++) {
        if (a[i] === b[i]) continue
        difference.count++
        difference.left = Math.min(difference.left, x)
        difference.right = Math.max(difference.right, x)
        difference.top = Math.min(difference.top, y)
        difference.bottom = y
      }
    }
    if (difference.count > 0) found.set(part, difference)
  }
  return found
}

function png(color: (i: number) => readonly [number, number, number]): Buffer {
  const chunk = (type: string, data: Buffer) => {
    const body = Buffer.concat([Buffer.from(type), data])
    const ends = Buffer.alloc(8)
    ends.writeUInt32BE(data.length, 0)
    ends.writeUInt32BE(crc32(body), 4)
    return Buffer.concat([ends.subarray(0, 4), body, ends.subarray(4)])
  }
  const header = Buffer.from([0, 0, 0, 0, 0, 0, 0, 0, 8, 2, 0, 0, 0]) // 8 bits for each of red, green and blue
  header.writeUInt32BE(WIDTH, 0)
  header.writeUInt32BE(HEIGHT, 4)
  const line = 1 + WIDTH * 3
  const rows = Buffer.alloc(line * HEIGHT)
  for (let i = 0; i < WIDTH * HEIGHT; i++) rows.set(color(i), Math.floor(i / WIDTH) * line + 1 + (i % WIDTH) * 3)
  return Buffer.concat([Buffer.from('\x89PNG\r\n\x1a\n', 'latin1'), chunk('IHDR', header), chunk('IDAT', deflateSync(rows)), chunk('IEND', Buffer.alloc(0))])
}

function savePages(mission: string, ours: Page, theirs: Page): void {
  mkdirSync(save!, { recursive: true })
  const shown = ({ palette, pixels }: Page) => (i: number) => [0, 1, 2].map((gun) => (palette[pixels[i] * 3 + gun] * 255) / 63) as [number, number, number]
  const original = shown(ours)
  const write = (name: string, image: Buffer) => writeFileSync(join(save!, `${mission}-${ours.tick}-${name}.png`), image)
  write('original', png(original))
  write('port', png(shown(theirs)))
  // What differs is red, and the rest is dim
  write('difference', png((i) => (ours.pixels[i] === theirs.pixels[i] ? (original(i).map((gun) => gun / 4) as [number, number, number]) : [255, 0, 0])))
}

/** What the player does in a mission, or in a whole play: the options for both sides. */
async function played(name: string): Promise<string[]> {
  const play = name.endsWith('.txt') ? playOf(name) : null
  if (play === null && name.endsWith('.txt')) throw new Error(`${name} does not begin with the line of a play`)
  const settings = values.skirmish === 'random' ? randomSettings(name, Number(values.seed)) : values.skirmish
  const options = play ? [play.mission, ...play.options] : [name, ...game, ...(settings ? ['-skirmish', settings] : [])]
  const byChance = async (who: string, seed: string, ...more: string[]) => {
    const file = join(folder, `${basename(name, '.txt')}.${who}`)
    const { error } = await run(program(who), [...options, '-player', seed, ...more, '-out', file], LONGEST)
    if (error) console.log(`${name}: the port under a ${who}: ${error}`)
    return file
  }
  const idle = join(folder, 'idle')
  // A play through several missions goes on only if every order is given
  if (play && /^\d+ (NEXT|AGAIN|RESTART)\b/m.test(readFileSync(name, 'utf8'))) return [...options, '-clicks', idle, '-orders', resolve(name)]
  if (play) {
    const clicks = await byChance('clicker', values.clicker ?? '1', '-plan', 'look', '-orders', resolve(name))
    // Where the view stands, reinforcements come in elsewhere. So not every order can be given again
    return [...options, '-clicks', clicks, '-orders', await byChance('player', '1', '-plan', 'nothing', '-play', resolve(name), '-clicks', clicks)]
  }
  if (values.asker) {
    // Between none and more than the list has room for. A battle against others cannot be saved
    const dice = new Dice(Number(values.asker) * 100 + name.length)
    const games = Array.from({ length: dice.pick([0, 1, 5, 40]) }, (_, i) => `${dice.pick(['before the bridge', 'GDI', 'the last stand at the river', 'x'])} ${i}`).join('|')
    const asked = ['-dialogs', 'on', ...(games && name !== 'menu' && !settings ? ['-games', games] : [])]
    return [...options, ...asked, '-clicks', await byChance('asker', values.asker, ...asked)]
  }
  // Somebody always sits there, since the original's build has a clock only with his hand on the mouse
  const given = values.orders ? ['-orders', resolve(values.orders)] : []
  const clicks = values.clicker ? await byChance('clicker', values.clicker, ...given) : values.clicks ? resolve(values.clicks) : idle
  const orders = values.player ? await byChance('player', values.player, '-plan', values.plan, '-clicks', clicks, ...given) : values.orders && resolve(values.orders)
  return [...options, '-clicks', clicks, ...(orders ? ['-orders', orders] : [])]
}

async function judge(name: string): Promise<boolean> {
  const mission = basename(name, '.txt')
  const play = await played(name)
  const options = [...play, '-every', values.every, '-data', dataFor(play, join(folder, `${mission}.data`))]
  const expected = name === 'menu' ? 0 : Math.ceil(Number(options[options.indexOf('-ticks') + 1]) / every)
  const records = ['original', 'port'].map((side) => join(folder, `${mission}.${side}`)) as [string, string]
  const original = new Player(program('picture'), [...options, '-record', records[0]])
  const port = new Player(program(values.port), [...options, '-record', records[1], ...(values.pixel ? ['-pixel', values.pixel] : [])])
  const pages = port.pages()
  const firsts: string[] = []
  const ticks = new Map<string, number>()
  let compared = 0
  let between = 0
  let same = 0
  let failure = ''
  for await (const ours of original.pages()) {
    const next = await pages.next()
    if (next.done) {
      failure = `the port: ${port.error || 'it wrote too few pages'}`
      break
    }
    const theirs = next.value
    if (ours.tick !== theirs.tick) {
      failure = `page ${ours.tick} of the original stands beside page ${theirs.tick} of the port`
      break
    }
    if (ours.tick < 0) between++
    else compared++
    const found = compare(ours.pixels, theirs.pixels)
    const colors = [...Array(256).keys()].filter((color) => ours.palette.compare(theirs.palette, color * 3, color * 3 + 3, color * 3, color * 3 + 3) !== 0)
    const known = firsts.length
    for (const [part, { count, left, top, right, bottom }] of found) {
      if (!ticks.has(part)) firsts.push(`  tick ${ours.tick}, ${part}: ${count} pixels, x ${left} to ${right}, y ${top} to ${bottom}`)
      ticks.set(part, (ticks.get(part) ?? 0) + 1)
    }
    if (colors.length > 0) {
      if (!ticks.has('palette')) firsts.push(`  tick ${ours.tick}, palette: ${colors.length} colours, ${colors[0]} to ${colors.at(-1)}`)
      ticks.set('palette', (ticks.get('palette') ?? 0) + 1)
    }
    if (firsts.length === 0) same++
    if (save && (values.at ? at.has(ours.tick) : firsts.length > known)) savePages(mission, ours, theirs)
  }
  // To the end of both, so that neither waits for a reader and both say how they ended
  let more = 0
  for await (const _ of pages) more++
  if (!failure && (original.error || compared < expected)) failure = `the original: ${original.error || 'it wrote too few pages'}`
  if (!failure && (port.error || more > 0)) failure = `the port: ${port.error || `it wrote ${more} pages more`}`
  const result = failure || name === 'menu' ? null : compareRecords(readFileSync(records[0]), readFileSync(records[1]))
  if (result?.failure) failure = result.failure
  const lines: string[] = []
  if (failure) lines.push(`${mission}: FAILED after ${compared} of ${expected} pages: ${failure}`)
  else if (firsts.length === 0) lines.push(`${mission}: all ${compared + between} pages are the same`)
  else lines.push(`${mission}: the first ${same} of ${compared + between} pages are the same`)
  lines.push(...firsts)
  if (firsts.length > 0) lines.push(`  pages that differ: ${[...ticks].map(([part, count]) => `${part} ${count}`).join(', ')}`)
  // What is shown wrongly may be played wrongly
  if (result && result.tick !== null) lines.push(`  the game differs too. ${report(mission, result)}`)
  console.log(lines.join('\n'))
  return !failure && firsts.length === 0 && (name === 'menu' ? between > 0 : result?.tick === null)
}

const folder = mkdtempSync(join(tmpdir(), 'judge-'))
writeFileSync(join(folder, 'idle'), '0 move 240 200\n')
const names = positionals.length > 0 ? [...new Set(positionals)] : values.plays ? plays() : missions(values.skirmish ? 'map' : 'mission')
const started = performance.now()
const waiting = [...names]
let whole = 0
const work = async () => {
  for (let mission = waiting.shift(); mission; mission = waiting.shift()) if (await judge(mission)) whole++
}
try {
  await Promise.all(Array.from({ length: Number(values.jobs) }, work))
} finally {
  rmSync(folder, { recursive: true })
}
console.log(`${whole} of ${names.length} ${names[0]?.endsWith('.txt') ? 'plays look the same' : `missions look the same for ${values.ticks} ticks`}, ${((performance.now() - started) / 1000).toFixed(0)} s`)
process.exitCode = names.length > 0 && whole === names.length ? 0 : 1

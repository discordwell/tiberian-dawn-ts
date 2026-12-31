// Runs the original, or anything that takes the same command line, and reads its log of one tick.

import { execFile, execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, join, resolve } from 'node:path'
import { dataOf } from './changed.ts'

/** The folder that tools/original/build.sh builds into, and the folder with the game's data, or several with `:` between them. */
const BUILD = resolve(process.env.TD_ORIGINAL ?? 'build/original')
export const DATA = (process.env.TD_DATA ?? 'data').split(':').map((folder) => resolve(folder)).join(':')

/** What to run for a name: a variant of the original, the port, or any other command line. */
export function program(name: string): string[] {
  if (name === 'port') return [process.execPath, resolve(import.meta.dirname, 'port.ts')]
  if (name === 'asker') return [process.execPath, resolve(import.meta.dirname, 'plays', 'asker.ts')]
  if (name === 'clicker') return [process.execPath, resolve(import.meta.dirname, 'plays', 'clicker.ts')]
  if (name === 'player') return [process.execPath, resolve(import.meta.dirname, 'plays', 'generate.ts')]
  if (name.includes(' ') || name.includes('/')) return name.split(' ')
  const folder = join(BUILD, name)
  if (!existsSync(join(folder, 'td'))) throw new Error(`${folder}/td is missing: build it with tools/original/build.sh, and set TD_ORIGINAL`)
  if (readFileSync(join(folder, '.stamp'), 'utf8').trim() !== stamp(name)) throw new Error(`${folder} is older than tools/original: build it again`)
  return [join(folder, 'td')]
}

/** The checksum that build.sh makes of what it builds with. */
function stamp(variant: string): string {
  const folder = resolve(import.meta.dirname, '..', 'tools', 'original')
  const checksum = (files: string[]) => files.reduce((hash, file) => hash.update(readFileSync(join(folder, file))), createHash('sha256')).digest('hex').slice(0, 16)
  const common = checksum(['changes.patch', 'judge.h', 'judge.cpp', ...readdirSync(join(folder, 'sdl')).sort().map((name) => join('sdl', name))])
  if (variant !== 'picture') return common
  return `${common}-${checksum([...['changes.patch', 'picture.cpp', 'picture.h', 'tasm2nasm.py'].map((name) => join('picture', name)), 'build.sh'])}`
}

export interface Outcome {
  /** Empty when the program ended well, or else its last words. */
  error: string
  seconds: number
}

/** The data for a run with these arguments, the first of which is the mission. When the play behind -orders changes it, the changed one goes into `folder`. */
export function dataFor(args: readonly string[], folder: string): string {
  const orders = args.indexOf('-orders') + 1
  return orders > 0 ? dataOf(readFileSync(args[orders], 'utf8'), args[0], DATA, folder) : DATA
}

export function run(command: string[], args: string[], seconds = 600, env: Record<string, string> = {}): Promise<Outcome> {
  const started = performance.now()
  const changed = mkdtempSync(join(tmpdir(), 'judge-data-'))
  const data = dataFor(args, changed)
  return new Promise((done) => {
    execFile(command[0], [...command.slice(1), ...args, '-data', data], { timeout: seconds * 1000, maxBuffer: 1 << 28, env: { ...process.env, ...env } }, (error, _, stderr) => {
      rmSync(changed, { recursive: true })
      const lines = stderr.trim().split('\n')
      const words = lines.find((line) => /^\w*Error\b/.test(line)) ?? lines.at(-1) ?? ''
      const how = error?.killed ? `no end within ${seconds} s` : error?.signal ? `it crashed (${error.signal})` : `it ended with code ${error?.code}`
      done({ error: error ? [how, words].filter(Boolean).join(': ') : '', seconds: (performance.now() - started) / 1000 })
    })
  })
}

/** The missions in the data, or the maps for a skirmish. */
export function missions(kind: 'mission' | 'map' = 'mission'): string[] {
  const text = execFileSync(program('native')[0], ['list', '-data', DATA], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
  return [...text.matchAll(new RegExp(`^${kind} (\\w+)$`, 'gm'))].map((match) => match[1])
}

/**
 * The first line of a play, as `# SCG01EA -seed 1 -difficulty 0 -ticks 8157 won`. A campaign that is won to its end, or left behind a lost mission, is `over`, and a play that only shows something, and is no whole game, is
 * `done`. Without the last word nobody has looked at how it ends. `ends` says how each of its missions ends, and is empty for one that is `done`.
 */
export function playOf(path: string): { mission: string; options: string[]; ends?: string[] } | null {
  const text = readFileSync(path, 'utf8')
  const [, mission, options, end] = /^# (\w+) (.*-ticks \d+)(?: (won|lost|over|done))?$/m.exec(text.split('\n', 1)[0]) ?? []
  const before = Array.from(text.matchAll(/^\d+ (NEXT|AGAIN) \d$/gm), ([, order]) => (order === 'NEXT' ? 'won' : 'lost'))
  return mission === undefined ? null : { mission, options: options.match(/"[^"]*"|\S+/g)!.map((word) => word.replaceAll('"', '')), ends: end === undefined ? undefined : end === 'done' ? [] : end === 'over' ? before : [...before, end] }
}

/** The files of the plays in judge/orders whose mission is in the data. */
export function plays(): string[] {
  const folder = join(import.meta.dirname, 'orders')
  const whole = readdirSync(folder).sort().map((name) => join(folder, name)).filter((path) => playOf(path)?.ends)
  const data = [...missions('mission'), ...missions('map')]
  const absent = whole.filter((path) => !data.includes(playOf(path)!.mission))
  if (absent.length > 0) console.log(`not judged, since the data has no such mission: ${absent.map((path) => basename(path, '.txt')).join(' ')}`)
  return whole.filter((path) => !absent.includes(path))
}

/** One line of the log of a tick: a draw, a new value of a field, an object that came or went, a trigger that sprang. */
export interface Entry {
  tick: number
  type: 'draw' | 'write' | 'new' | 'gone' | 'order' | 'spring'
  /** For a write: kind, id, field, old value, new value. For a draw: the generator, how many steps, and lowest, highest and drawn number if a range was asked. */
  words: string[]
  /** The C++ functions that were running, the innermost first. */
  stack: string[]
}

/** Runs the original up to `ticks` (as `77` or `70-77`) and returns what happened in them, in order. `options` are those of the run. */
export async function log(mission: string, options: string[], ticks: string, cell = -1): Promise<Entry[]> {
  const folder = mkdtempSync(join(tmpdir(), 'judge-'))
  try {
    const file = join(folder, 'log')
    const outcome = await run(program('detail'), [mission, ...options, '-detail', ticks, file, '-cell', String(cell)])
    if (outcome.error) throw new Error(`the original's log of ${mission}: ${outcome.error}`)
    return read(readFileSync(file, 'utf8'))
  } finally {
    rmSync(folder, { recursive: true })
  }
}

let symbols: Map<string, string> | undefined

/** The function at an address, without its parameters. */
function functionAt(address: string): string {
  if (!symbols) {
    const text = execFileSync('nm', ['-C', '--defined-only', program('detail')[0]], { encoding: 'utf8', maxBuffer: 1 << 28 })
    symbols = new Map([...text.matchAll(/^0*([0-9a-f]+) [tTwWuV] (.*)$/gm)].map((match) => [match[1], shorten(match[2])]))
  }
  return symbols.get(address) ?? address
}

/** Leaves out the parameters, the template arguments and the type of what is returned. */
function shorten(name: string): string {
  let short = name.replace(/ (const|\[.*\])$/, '').replace(/\((?:[^()]|\([^()]*\))*\)$/, '')
  while (/<[^<>]*>/.test(short)) short = short.replace(/<[^<>]*>/g, '')
  const operator = short.indexOf('operator')
  const from = (operator < 0 ? short : short.slice(0, operator)).lastIndexOf(' ') + 1
  return short.slice(from)
}

/** The functions that hand a draw or a value on, not the ones that ask for it. */
const PASSES_ON = /::operator (new|delete)$|^(Write_Event$|operator|(Dynamic)?VectorClass::|T?FixedI?HeapClass::|Watcom_Rand$|IRandom$|Random$|Random_Picky$|Sim_(I?Random|Random_Pick)$|FacingClass::Set|TCountDownTimerClass::|Judge_)/

const GENERATORS = ['IRandom', 'Random', 'Sim_Random']

function read(text: string): Entry[] {
  const entries: Entry[] = []
  let tick = 0
  for (const line of text.split('\n')) {
    const [what, where] = line.split(' |')
    const [type, ...words] = what.split(' ')
    if (type === 'tick') tick = Number(words[0])
    if (where === undefined) continue
    const stack = where.trim().split(' ').map(functionAt)
    while (stack.length > 1 && PASSES_ON.test(stack[0])) stack.shift()
    if (type === 'draw') entries.push({ tick, type, words: [GENERATORS[Number(words[0])], '1'], stack })
    else if (type === 'pick') {
      // The steps of this pick stand before it
      let steps = 0
      while (entries.at(-1)?.type === 'draw' && entries.at(-1)!.words.length === 2 && entries.at(-1)!.stack.join() === stack.join()) {
        entries.pop()
        steps++
      }
      entries.push({ tick, type: 'draw', words: ['IRandom', String(steps), ...words], stack })
    } else entries.push({ tick, type: type as Entry['type'], words, stack })
  }
  return entries
}

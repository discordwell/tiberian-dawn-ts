// Holds two records against each other and names the first tick, object and field in which they differ, with the C++ functions that write it.
//
//   node judge/compare.ts <record of the original> <record of the port>

import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { FIELDS, KINDS, RecordReader, show, target, type Kind } from './format.ts'
import { WRITERS } from './writers.ts'

export interface Difference {
  /** `RANDOM`, `EVENT`, or the kind of the object or list. */
  kind: string
  id: number
  /** The field, or `order` for the list of the objects of this kind. */
  field: string
  original: string
  port: string
}

export interface Comparison {
  /** How many ticks agree. The state after loading is tick -1, so 0 means that the first tick of the game differs, and -1 the loading. */
  agrees: number
  /** How many ticks the original's record has. */
  of: number
  /** Why nothing can be said, or why a run is no agreement although nothing differs: a run broke off, or it is another run. */
  failure: string | null
  /** What differs in the first tick that differs. */
  tick: number | null
  differences: Difference[]
  /** `KIND` or `KIND.field` that only one of the two records holds. */
  uncompared: string[]
}

export function compare(originalRecord: Buffer, portRecord: Buffer): Comparison {
  const result: Comparison = { agrees: -1, of: 0, failure: null, tick: null, differences: [], uncompared: [] }
  const fail = (failure: string): Comparison => ({ ...result, failure })
  let original: RecordReader, port: RecordReader
  try {
    original = new RecordReader(originalRecord)
    result.of = Number(original.header.get('ticks'))
  } catch {
    return fail('the original wrote no record')
  }
  try {
    port = new RecordReader(portRecord)
  } catch {
    return fail('the port wrote no record')
  }
  for (const [name, value] of original.header) {
    if (port.header.get(name) !== value) return fail(`not the same run: ${name} ${value} and ${name} ${port.header.get(name)}`)
  }

  const shared = new Map<string, string[]>()
  for (const kind of KINDS) {
    const ours = original.fields.get(kind) ?? []
    const theirs = port.fields.get(kind) ?? []
    const both = ours.filter((field) => theirs.includes(field))
    const known = original.fields.has(kind) && port.fields.has(kind)
    // A list has no fields, only its order
    if (!known || (both.length === 0 && ours.length > 0)) result.uncompared.push(kind)
    else {
      shared.set(kind, both)
      result.uncompared.push(...[...ours, ...theirs].filter((field) => !both.includes(field)).map((field) => `${kind}.${field}`))
    }
  }

  if (shared.size === 0) return fail('the two records share no field')

  const last = `end ${result.of - 1}`
  const lastTick = originalRecord.lastIndexOf('\ntick ')
  if (originalRecord.equals(portRecord) && originalRecord.toString('latin1', lastTick + 6).startsWith(`${result.of - 1} `) && originalRecord.subarray(-last.length - 2).toString() === `\n${last}\n`) {
    return { ...result, agrees: result.of }
  }

  for (;;) {
    const [more, moreToo] = [original.next(), port.next()]
    if (!more && original.ended !== last) return fail(`the original's run broke off after tick ${result.agrees - 1}`)
    if (!moreToo && port.ended !== last) return fail(`the port's run broke off after tick ${result.agrees - 1}`)
    if (!more || !moreToo) return result.agrees === result.of ? result : fail(`only ${result.agrees} ticks are recorded`)
    if (original.tick !== port.tick) return fail(`tick ${original.tick} of the original stands beside tick ${port.tick}`)
    result.differences = differences(original, port, shared)
    if (result.differences.length > 0) {
      result.tick = original.tick
      return result
    }
    result.agrees = original.tick + 1
  }
}

function differences(original: RecordReader, port: RecordReader, shared: Map<string, string[]>): Difference[] {
  const found: Difference[] = []
  const add = (kind: string, id: number, field: string, ours: unknown, theirs: unknown) =>
    found.push({ kind, id, field, original: String(ours), port: String(theirs) })

  for (const [kind, fields] of shared) {
    const [ours, theirs] = [original.orders.get(kind) ?? [], port.orders.get(kind) ?? []]
    if ((original.reordered.has(kind) || port.reordered.has(kind)) && ours.join() !== theirs.join()) {
      const at = ours.findIndex((id, i) => id !== theirs[i])
      const from = Math.max(0, (at < 0 ? ours.length : at) - 2)
      const list = (ids: number[]) => `${ids.length} objects, from place ${from}: ${ids.slice(from, from + 8).map((id) => name(kind, id)).join(', ')}`
      add(kind, (at < 0 ? theirs[ours.length] : ours[at])!, 'order', list(ours), list(theirs))
    }
    const alone = kind === 'GAME' || kind === 'NODE' || kind === 'CELL'
    const ids = new Set([...(original.touched.get(kind) ?? []), ...(port.touched.get(kind) ?? [])])
    for (const id of [...ids].sort((a, b) => a - b)) {
      if (!alone && !(ours.includes(id) && theirs.includes(id))) continue
      for (const field of fields) {
        const [a, b] = [original.rows.get(kind)?.get(id)?.get(field), port.rows.get(kind)?.get(id)?.get(field)]
        if (a !== b) add(kind, id, field, a === undefined ? 'nothing' : show(kind, field, a), b === undefined ? 'nothing' : show(kind, field, b))
      }
    }
  }
  const [ours, theirs] = [original.random, port.random]
  if (ours[0] !== theirs[0] || ours[1] !== theirs[1]) add('RANDOM', 0, 'IRandom', `${ours[1]} draws, then ${ours[0]}`, `${theirs[1]} draws, then ${theirs[0]}`)
  if (ours[2] !== theirs[2]) add('RANDOM', 0, 'Random', ours[2], theirs[2])
  if (ours[3] !== theirs[3]) add('RANDOM', 0, 'Sim_Random', ours[3], theirs[3])
  if (original.events.join('\n') !== port.events.join('\n')) {
    add('EVENT', 0, 'events', original.events.join(', ') || 'none', port.events.join(', ') || 'none')
  }
  return found
}

/** How a member of a list is shown: an id as it is, and a TARGET by its name. */
function name(kind: string, id: number): string {
  return FIELDS[kind as Kind].length > 0 || kind === 'LEFT' || kind === 'RIGHT' ? String(id) : target(id)
}

/** The C++ functions that write a field, as seen in the original's logs, the most frequent first. */
export function writtenBy({ kind, field }: Difference): string[] {
  return WRITERS[`${kind}.${field}`] ?? []
}

export function describe(difference: Difference): string {
  const { kind, id, field, original, port } = difference
  const what = kind === 'RANDOM' ? `the generator of ${field}()` : kind === 'EVENT' ? 'the triggers that sprang' : `${kind} ${id} ${field}`
  const functions = writtenBy(difference)
  return `${what}: ${original} in the original, ${port} in the port${functions.length ? `\n      written by ${functions.slice(0, 6).join(', ')}` : ''}`
}

export function report(name: string, result: Comparison): string {
  const lines: string[] = []
  if (result.failure) lines.push(`${name}: FAILED, ${result.failure} (${Math.max(0, result.agrees)} of ${result.of} ticks agree)`)
  else if (result.tick === null) lines.push(`${name}: all ${result.of} ticks agree`)
  else {
    lines.push(`${name}: differs first at ${result.tick < 0 ? 'loading' : `tick ${result.tick}`}`)
    for (const difference of result.differences.slice(0, 12)) lines.push(`    ${describe(difference)}`)
    if (result.differences.length > 12) lines.push(`    and ${result.differences.length - 12} more`)
  }
  if (result.uncompared.length > 0) lines.push(`    not compared, since only one of the two holds it: ${result.uncompared.join(' ')}`)
  return lines.join('\n')
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [original, port] = process.argv.slice(2)
  if (!original || !port) throw new Error('usage: node judge/compare.ts <record of the original> <record of the port>')
  const result = compare(readFileSync(original), readFileSync(port))
  console.log(report(result.failure ? port : original, result))
  process.exitCode = result.failure || result.tick !== null ? 1 : 0
}

// Prints what happens in one tick of the original, or in a few: each draw of a random number and each change of a recorded field, with the C++
// function that made it and its callers.
//
//   node judge/detail.ts SCG01EA 77 [UNIT 3] [--seed 1] [--difficulty 1] [--orders file] [--skirmish "nine numbers"]
//   node judge/detail.ts SCG01EA 70-77 CELL 1234

import { parseArgs } from 'node:util'
import { show } from './format.ts'
import { log, type Entry } from './original.ts'

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { seed: { type: 'string', default: '1' }, difficulty: { type: 'string', default: '1' }, orders: { type: 'string' }, skirmish: { type: 'string' } },
})
const [mission, ticks, kind, id] = positionals
if (!mission || !ticks) throw new Error('usage: node judge/detail.ts <mission> <tick, or first-last> [kind id]')
const options = ['-ticks', String(Number(ticks.split('-').at(-1)) + 1), '-seed', values.seed, '-difficulty', values.difficulty, ...(values.skirmish ? ['-skirmish', values.skirmish] : []), ...(values.orders ? ['-orders', values.orders] : [])]
let tick = -1
for (const entry of await log(mission, options, ticks, kind === 'CELL' ? Number(id) : -1)) {
  if (kind && !(entry.words[0] === kind && entry.words[1] === id)) continue
  if (entry.tick !== tick) console.log(`tick ${(tick = entry.tick)}`)
  console.log(`  ${text(entry)}\n      ${entry.stack.slice(0, 8).join(' < ')}`)
}
if (tick === -1) console.log(`nothing is drawn or written there${kind ? ` for ${kind} ${id}` : ''}`)

function text({ type, words }: Entry): string {
  if (type === 'draw') return words.length > 2 ? `draw ${words[2]}..${words[3]} = ${words[4]}, ${words[1]} steps` : `draw by ${words[0]}()`
  if (type !== 'write') return `${type} ${words.join(' ')}`
  const [kind, id, field, from, to] = words
  return `${kind} ${id} ${field}: ${show(kind!, field!, Number(from))} -> ${show(kind!, field!, Number(to))}`
}

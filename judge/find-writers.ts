// Writes judge/writers.ts: for each field of the record the C++ functions that were seen writing it, the most frequent first. They are read
// from the original's logs of some ticks of every mission. It takes a few minutes.
//
//   node judge/find-writers.ts [--ticks 0-12,2000-2008]

import { writeFileSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { FIELDS } from './format.ts'
import { log, missions } from './original.ts'

const { values } = parseArgs({
  options: { ticks: { type: 'string', default: '0-12,150-160,700-708,2000-2008,4000-4008' } },
})
const seen = new Map<string, Map<string, number>>()
const count = (field: string, functions: string[]) => {
  const counts = seen.get(field) ?? new Map<string, number>()
  seen.set(field, counts)
  // Of the constructors of a class and its bases, the outermost one
  const isConstructor = (name: string | undefined) => /^(\w+)::~?\1$/.test(name ?? '')
  let at = 0
  while (isConstructor(functions[at]) && isConstructor(functions[at + 1])) at++
  const name = functions[at]!
  counts.set(name, (counts.get(name) ?? 0) + 1)
}

const waiting = missions().flatMap((mission) => values.ticks.split(',').map((ticks) => ({ mission, ticks })))
await Promise.all(
  Array.from({ length: availableParallelism() }, async () => {
    for (let next = waiting.shift(); next; next = waiting.shift()) {
      for (const { type, words, stack } of await log(next.mission, [], next.ticks)) {
        if (type === 'write') count(`${words[0]}.${words[2]}`, stack)
        else if (type === 'new' || type === 'gone' || type === 'order') count(`${words[0]}.order`, stack)
        else if (type === 'draw') count(`RANDOM.${words[0]}`, stack)
        else count('EVENT.events', stack)
      }
    }
  }),
)

const lines = Object.entries(FIELDS)
  .flatMap(([kind, fields]) => [...fields, 'order'].map((field) => `${kind}.${field}`))
  .concat('RANDOM.IRandom', 'RANDOM.Random', 'RANDOM.Sim_Random', 'EVENT.events')
  .flatMap((field) => {
    const names = [...(seen.get(field) ?? [])].sort((a, b) => b[1] - a[1]).slice(0, 8)
    return names.length > 0 ? [`  '${field}': [${names.map(([name]) => `'${name}'`).join(', ')}],`] : []
  })
writeFileSync(
  join(import.meta.dirname, 'writers.ts'),
  `// Written by judge/find-writers.ts. Do not edit.\n\nexport const WRITERS: Record<string, string[]> = {\n${lines.join('\n')}\n}\n`,
)

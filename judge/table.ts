// Writes the table of all missions into README.md, between its two marker comments, from the results of judge/run.ts.
//
//   node judge/table.ts
//
// All of them lie in judge/results, and each may be missing:
//   port.json      without orders: node judge/run.ts --out judge/results/port.json
//   orders.json    with the orders of somebody who does things by chance: node judge/run.ts --player 1 --out judge/results/orders.json
//   plays.json     the whole plays of judge/orders, won and lost: node judge/run.ts --plays --out judge/results/plays.json

import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Results } from './run.ts'

const BEGIN = '<!-- judge/table.ts writes from here -->'
const END = '<!-- to here -->'

const root = join(import.meta.dirname, '..')
const [port, orders, plays] = ['port', 'orders', 'plays'].map((name): Results | null => {
  try {
    return JSON.parse(readFileSync(join(root, 'judge', 'results', `${name}.json`), 'utf8')) as Results
  } catch {
    return null
  }
})

function cell(results: Results | null | undefined, name: string): string {
  const result = results?.missions[name]
  if (!result) return '-'
  if (result.failure) return result.agrees > 0 ? `${result.agrees}, then the run broke off` : 'does not run'
  if (result.field === null) return `**all ${result.of}**`
  const where = result.agrees < 0 ? 'differs at loading' : String(result.agrees)
  return `${where}: ${result.field}${result.function ? `, \`${result.function}\`` : ''}`
}

const names = [...new Set([port, orders].flatMap((results) => Object.keys(results?.missions ?? {})))].sort()
const whole = (results: Results) => Object.values(results.missions).filter((result) => result.failure === null && result.field === null).length
const count = (results: Results) => `${whole(results)} of ${Object.keys(results.missions).length}`
const uncompared = [...new Set(Object.values(port?.missions ?? {}).flatMap((result) => result.uncompared))].sort()
const lines = port
  ? [
      `How many ticks each mission runs exactly like the original, of ${port.ticks}, without orders from the player (seed ${port.seed}, difficulty ${port.difficulty}, ${port.date}). ` +
        'Where it differs, the first field that does stands behind the number, with the C++ function that writes it.',
      '',
      `**${count(port)} missions agree in every tick.**` +
        (orders ? ` With the orders of somebody who plays by chance, ${count(orders)} do for ${orders.ticks} ticks.` : '') +
        (plays ? ` Of the whole plays, won and lost, ${count(plays)} agree from the first tick to the last.` : ''),
      '',
      ...(uncompared.length > 0 ? [`Not compared, because only one of the two records holds it: ${uncompared.join(', ')}.`, ''] : []),
      '| Mission | Without orders | With orders by chance | A won play | A lost play |',
      '|---|---|---|---|---|',
      ...names.map((name) => `| ${[name, cell(port, name), cell(orders, name), cell(plays, `${name}-won`), cell(plays, `${name}-lost`)].join(' | ')} |`),
    ]
  : ['No mission has been judged yet.']

const path = join(root, 'README.md')
const readme = readFileSync(path, 'utf8')
const [begin, end] = [readme.indexOf(BEGIN), readme.indexOf(END)]
if (begin < 0 || end < begin) throw new Error(`README.md needs the two comments ${BEGIN} and ${END}`)
writeFileSync(path, `${readme.slice(0, begin + BEGIN.length)}\n\n${lines.join('\n')}\n\n${readme.slice(end)}`)

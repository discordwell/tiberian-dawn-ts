// Says what of src/engine no run has ever reached. What a run of judge/run.ts reaches and agrees on is proven, the rest is only translated.
//
//   node judge/reach.ts --plays SCG05EA                  every whole play in judge/orders, and this mission without orders
//   node judge/run.ts --player 7 --keep ../plays && node judge/reach.ts ../plays/*.txt     what players by chance did
//   node judge/reach.ts "SCG01EA -seed 3 -ticks 900 -clicks clicks.txt"                    any run, with the options of judge/port.ts
//     --missions               every mission without orders
//     --ticks 5000             for missions without orders
//     --out ../reached.json    keeps what was reached. Such a file counts as a run too, but where the engine has changed since: node judge/reach.ts a.json b.json
//     --only building          lists only what is unreached in these files
//     --jobs 8
//
// Only the port runs here, and nothing is compared. The part of a line that was never reached stands between « and ». Left out are throws, which stand for what cannot
// happen or what only the page draws, the answer to a null pointer, functions that only src/browser calls or nobody, as many in the original, and what stands behind a comment with "// Never:" and the
// reason: the statement or function below it and the functions that follow without an empty line, or the line that it ends.

import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { availableParallelism, tmpdir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import ts from 'typescript'
import { missions, playOf, plays, program, run } from './original.ts'

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    plays: { type: 'boolean', default: false },
    missions: { type: 'boolean', default: false },
    ticks: { type: 'string', default: '5000' },
    out: { type: 'string' },
    only: { type: 'string' },
    jobs: { type: 'string', default: String(availableParallelism()) },
  },
})

const ENGINE = resolve(import.meta.dirname, '..', 'src', 'engine')
const sources = new Map(readdirSync(ENGINE).filter((name) => name.endsWith('.ts')).map((name) => [name, readFileSync(join(ENGINE, name), 'utf8')]))
/** For each character of each file whether some run has come there. */
const reached = new Map([...sources].map(([name, text]) => [name, new Uint8Array(text.length)]))

/** What Node writes into the folder that NODE_V8_COVERAGE names. The ranges of a function are nested, the outer ones first. */
interface Coverage {
  result: { url: string; functions: { ranges: { startOffset: number; endOffset: number; count: number }[] }[] }[]
}
function add(coverage: Coverage): void {
  for (const { url, functions } of coverage.result) {
    const all = url.includes('/src/engine/') ? reached.get(basename(url)) : undefined
    if (all === undefined) continue
    const now = new Uint8Array(all.length)
    for (const { ranges } of functions) for (const { startOffset, endOffset, count } of ranges) now.fill(count > 0 ? 1 : 0, startOffset, endOffset)
    for (let i = 0; i < all.length; i++) all[i]! |= now[i]!
  }
}

/** The file of --out: the text of each file of the engine, and the characters where reached and unreached take turns. */
type Kept = Record<string, { text: string; turns: number[] }>
function keep(): Kept {
  const turns = (hits: Uint8Array) => [...hits.keys()].filter((i) => hits[i] !== (hits[i - 1] ?? 0))
  return Object.fromEntries([...reached].map(([name, hits]) => [name, { text: sources.get(name)!, turns: turns(hits) }]))
}
function addKept(path: string): void {
  for (const [name, { text, turns }] of Object.entries(JSON.parse(readFileSync(path, 'utf8')) as Kept)) {
    const [now, hits] = [sources.get(name) ?? '', reached.get(name) ?? new Uint8Array()]
    // Where the file has changed since, between its first and its last change, nothing counts
    let [head, tail] = [0, 0]
    while (head < text.length && text[head] === now[head]) head++
    while (tail < Math.min(text.length, now.length) - head && text.at(-1 - tail) === now.at(-1 - tail)) tail++
    const moved = now.length - text.length
    for (let i = 0; i < turns.length; i += 2) {
      const [from, to] = [turns[i]!, turns[i + 1] ?? text.length]
      hits.fill(1, from, Math.min(to, head))
      hits.fill(1, Math.max(from, text.length - tail) + moved, Math.max(to, text.length - tail) + moved)
    }
  }
}

/** The options of judge/port.ts for a run as it was named. */
function optionsOf(name: string): string[] {
  if (name.includes(' ')) return name.match(/"[^"]*"|\S+/g)!.map((word) => word.replaceAll('"', ''))
  if (!name.endsWith('.txt')) return [name, '-ticks', values.ticks]
  const play = playOf(name)
  if (play === null) throw new Error(`${name} does not begin with the line of a play`)
  return [play.mission, ...play.options, '-orders', resolve(name)]
}

const names = [...positionals, ...(values.missions ? missions() : []), ...(values.plays ? plays() : [])]
for (const path of names.filter((name) => name.endsWith('.json'))) addKept(path)
const waiting = names.filter((name) => !name.endsWith('.json'))
const folder = mkdtempSync(join(tmpdir(), `judge-reach-${process.pid}-`))
let failed = 0
try {
  await Promise.all(
    Array.from({ length: Number(values.jobs) }, async (_, worker) => {
      const mine = join(folder, String(worker))
      for (let name = waiting.shift(); name; name = waiting.shift()) {
        const { error } = await run(program('port'), optionsOf(name), 7200, { NODE_V8_COVERAGE: mine })
        // One that stopped has shown nothing, since nobody compared how
        if (error) failed++, console.log(`${name} does not count: ${error}`)
        else for (const file of readdirSync(mine)) add(JSON.parse(readFileSync(join(mine, file), 'utf8')) as Coverage)
        rmSync(mine, { recursive: true, force: true })
      }
    }),
  )
} finally {
  rmSync(folder, { recursive: true })
}
if (values.out) {
  mkdirSync(dirname(resolve(values.out)), { recursive: true })
  writeFileSync(values.out, JSON.stringify(keep()))
}

/** Code that is a piece of its own: a function, by the name of its class too, or what a file does when it is loaded. */
interface Piece {
  file: string
  name: string
  /** The words of each line. */
  words: Map<number, { start: number; end: number; open: boolean }[]>
  /** Every name that it uses. */
  uses: Set<string>
}
const SIGNS = new Set([
  ts.SyntaxKind.OpenBraceToken, ts.SyntaxKind.CloseBraceToken, ts.SyntaxKind.OpenParenToken, ts.SyntaxKind.CloseParenToken, ts.SyntaxKind.SemicolonToken, ts.SyntaxKind.CommaToken,
  ts.SyntaxKind.EndOfFileToken,
])
/** What does nothing when the game runs, or only throws. */
const silent = (node: ts.Node): boolean =>
  (ts.isMethodDeclaration(node) && node.body?.statements.length === 1 && ts.isThrowStatement(node.body.statements[0]!)) ||
  ts.isTypeNode(node) || ts.isInterfaceDeclaration(node) || ts.isTypeAliasDeclaration(node) || ts.isImportDeclaration(node) || ts.isExportDeclaration(node) || ts.isThrowStatement(node) ||
  ts.isBreakStatement(node) || ts.isModifier(node)
/** The answer to a null pointer, and what stands behind `??`. */
const spare = (node: ts.Node): boolean => {
  const { parent } = node
  if (ts.isSourceFile(node)) return false
  if (ts.isBinaryExpression(parent)) return parent.right === node && parent.operatorToken.kind === ts.SyntaxKind.QuestionQuestionToken
  const only = ts.isBlock(node) && node.statements.length === 1 ? node.statements[0]! : node
  return ts.isIfStatement(parent) && parent.thenStatement === node && ts.isReturnStatement(only) && /^[\w.]+ === null( \|\| [\w.]+ === null)*$/.test(parent.expression.getText())
}
const nameOf = (node: ts.Node, within: string): string => {
  if (ts.isConstructorDeclaration(node)) return node.parent.name!.text
  if ((ts.isMethodDeclaration(node) || ts.isAccessor(node)) && ts.isClassLike(node.parent)) return `${node.parent.name?.text}.${node.name.getText()}`
  if (ts.isFunctionDeclaration(node) || (ts.isVariableDeclaration(node) && node.initializer && ts.isArrowFunction(node.initializer) && within === '')) return node.name!.getText()
  return within
}
const parse = (name: string, text: string) => ts.createSourceFile(name, text, ts.ScriptTarget.Latest, true)

const files = new Map([...sources].sort().map(([name, text]) => [name, parse(name, text)]))
const pieces = new Map<string, Piece>()
let excused = 0
for (const [name, file] of files) {
  const [text, hits] = [file.text, reached.get(name)!]
  const says = (from: number, to: number) => text.slice(from, to).includes('// Never:')
  /** Whether the member of the class before this one had such a comment. */
  const above = { never: false }
  const visit = (node: ts.Node, within: string, never: boolean): void => {
    if (silent(node) || spare(node)) return
    within = nameOf(node, within)
    if (ts.isClassElement(node) && !/\n\s*\n/.test(text.slice(node.pos, node.getStart()))) never ||= above.never
    never ||= (ts.isStatement(node) || ts.isClassElement(node) || ts.isCaseOrDefaultClause(node)) && says(ts.getLeadingCommentRanges(text, node.pos)?.[0]?.pos ?? node.getStart(), node.getStart())
    if (ts.isClassElement(node)) above.never = never
    const children = node.getChildren(file)
    if (children.length > 0) return children.forEach((child) => visit(child, within, never))
    const start = node.getStart()
    const key = `${name} ${within}`
    const piece = pieces.get(key) ?? pieces.set(key, { file: name, name: within, words: new Map(), uses: new Set() }).get(key)!
    if (ts.isIdentifier(node)) piece.uses.add(node.text)
    if (SIGNS.has(node.kind) || node.getWidth() === 0 || ts.isJSDoc(node)) return
    const { line } = file.getLineAndCharacterOfPosition(start)
    const open = hits[start] === 0
    never ||= open && says(start, text.indexOf('\n', start))
    piece.words.set(line, [...(piece.words.get(line) ?? []), { start, end: node.getEnd(), open: open && !never }])
    if (open && never) excused++
  }
  visit(file, '', false)
}

/** The pieces that somebody comes to who uses these names. A name counts for all classes that have it. */
function called(names: Iterable<string>): Set<Piece> {
  const found = new Set<Piece>()
  const seen = new Set(names)
  for (const name of seen) {
    for (const piece of byName.get(name) ?? []) {
      found.add(piece)
      for (const other of piece.uses) seen.add(other)
    }
  }
  return found
}
const byName = new Map<string, Piece[]>()
for (const piece of pieces.values()) {
  const name = piece.name.split('.').at(-1)!
  byName.set(name, [...(byName.get(name) ?? []), piece])
}
const namesIn = (folder: string, only = /\.ts$/) =>
  readdirSync(folder, { recursive: true, encoding: 'utf8' }).filter((name) => only.test(name)).flatMap((name) => readFileSync(join(folder, name), 'utf8').match(/\w+/g) ?? [])
const loading = [...pieces.values()].filter(({ name }) => name === '').flatMap(({ uses }) => [...uses])
const game = called([...loading, ...namesIn(import.meta.dirname, /^(port|clicks-port|next)\.ts$/)])
const page = called([...loading, ...namesIn(join(ENGINE, '..', 'browser'))])

/** A line with what was never reached between « and ». */
function show(file: ts.SourceFile, line: number, words: readonly { start: number; end: number; open: boolean }[]): string {
  const { text } = file
  let [shown, at, inside] = ['', file.getPositionOfLineAndCharacter(line, 0), false]
  for (const { start, open } of [...words, { start: text.indexOf('\n', at), open: false }]) {
    const [, code, space] = /^(.*?)(\s*)$/s.exec(text.slice(at, start))!
    shown += open === inside ? code! + space! : inside ? `${code}»${space}` : `${code}${space}«`
    ;[at, inside] = [start, open]
  }
  return shown.trim()
}

const [ours, theirs, nobodys] = [{ lines: 0, open: 0 }, { lines: 0, open: 0 }, { lines: 0, open: 0 }]
for (const [name, file] of files) {
  const list: string[] = []
  for (const piece of pieces.values()) {
    if (piece.file !== name) continue
    const { words } = piece
    const open = [...words].filter(([, tokens]) => tokens.some((token) => token.open))
    const kind = piece.name === '' || game.has(piece) ? ours : page.has(piece) ? theirs : nobodys
    kind.lines += words.size
    kind.open += open.length
    if (kind !== ours || open.length === 0) continue
    const whole = open.length === words.size && open.every(([, tokens]) => tokens.every((token) => token.open))
    list.push(`  ${piece.name || 'while it loads'}${whole ? `: never called, ${open.length} lines from ${open[0]![0] + 1}` : ''}`)
    if (!whole) for (const [line, tokens] of open) list.push(`    ${line + 1} ${show(file, line, tokens)}`)
  }
  if (list.length > 0 && (!values.only || values.only.split(' ').includes(basename(name, '.ts')))) console.log(`${name}\n${list.join('\n')}`)
}
console.log(`${ours.open} of ${ours.lines} lines that a game can come to were never reached: ${((100 * ours.open) / ours.lines).toFixed(1)} %${failed ? `. ${failed} runs failed` : ''}`)
console.log(`besides ${theirs.lines} lines that only the page calls, ${nobodys.lines} that nobody calls, and ${excused} words behind "// Never:"`)

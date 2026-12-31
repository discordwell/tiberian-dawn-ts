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
// happen or what only the page draws, the answer to a null pointer, functions that only src/browser calls or nobody, as many in the original, and what stands behind a
// comment with a reason, `// Never: the screen has 640 pixels` for what cannot happen, and `// Page: test/browser/sound.test.ts` for what only the page does. It speaks for
// the statement or function below it and the functions that follow without an empty line, or for the line that it ends.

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
const KEPT = new Map<string, (readonly [number, number, number])[]>()
function keep(): Kept {
  const turns = (hits: Uint8Array) => [...hits.keys()].filter((i) => hits[i] !== (hits[i - 1] ?? 0))
  return Object.fromEntries([...reached].map(([name, hits]) => [name, { text: sources.get(name)!, turns: turns(hits) }]))
}
function addKept(path: string): void {
  for (const [name, { text, turns }] of Object.entries(JSON.parse(readFileSync(path, 'utf8')) as Kept)) {
    const [now, all] = [sources.get(name), reached.get(name)]
    if (now === undefined || all === undefined) continue
    const hits = new Uint8Array(text.length)
    for (let i = 0; i < turns.length; i += 2) hits.fill(1, turns[i], turns[i + 1] ?? text.length)
    // Where the engine has changed since, a line counts if it is still there
    for (const [from, to, length] of now === text ? [[0, 0, text.length] as const] : kept(text, now)) for (let i = 0; i < length; i++) all[to + i]! |= hits[from + i]!
  }
}

/** The lines that both texts have, in order: where each begins in the one and in the other, and its length. */
function kept(old: string, now: string): (readonly [from: number, to: number, length: number])[] {
  const known = KEPT.get(old)
  if (known !== undefined) return known
  const [a, b] = [old.split('\n'), now.split('\n')]
  const width = b.length + 1
  /** The longest list of common lines from line i of the one and line j of the other on. */
  const best = new Uint16Array((a.length + 1) * width)
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) best[i * width + j] = a[i] === b[j] ? best[(i + 1) * width + j + 1]! + 1 : Math.max(best[(i + 1) * width + j]!, best[i * width + j + 1]!)
  const found: (readonly [number, number, number])[] = []
  for (let i = 0, j = 0, from = 0, to = 0; i < a.length && j < b.length; ) {
    const same = a[i] === b[j]
    const [left, right] = [same || best[(i + 1) * width + j]! >= best[i * width + j + 1]!, same || best[(i + 1) * width + j]! < best[i * width + j + 1]!]
    if (same) found.push([from, to, a[i]!.length])
    if (left) from += a[i++]!.length + 1
    if (right) to += b[j++]!.length + 1
  }
  KEPT.set(old, found)
  return found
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
/** The answer to a null pointer, in an `if` or between `?` and `:`, and what stands behind `??`. */
const spare = (node: ts.Node): boolean => {
  const { parent } = node
  if (ts.isSourceFile(node)) return false
  if (ts.isBinaryExpression(parent)) return parent.right === node && parent.operatorToken.kind === ts.SyntaxKind.QuestionQuestionToken
  const nothing = /^[\w.]+ (=|!)== null$/
  if (ts.isConditionalExpression(parent) && nothing.test(parent.condition.getText())) return node === (parent.condition.getText().includes('===') ? parent.whenTrue : parent.whenFalse)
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
/** Lines behind a comment with the reason why no run reaches them. */
const excused = { Never: new Set<string>(), Page: new Set<string>() }
type Excuse = keyof typeof excused
for (const [name, file] of files) {
  const [text, hits] = [file.text, reached.get(name)!]
  const says = (from: number, to: number) => /\/\/ (Never|Page): /.exec(text.slice(from, to))?.[1] as Excuse | undefined
  /** Whether the member of the class before this one had such a comment. */
  const above: { excuse?: Excuse } = {}
  const visit = (node: ts.Node, within: string, excuse?: Excuse): void => {
    if (silent(node) || spare(node)) return
    within = nameOf(node, within)
    if (ts.isClassLike(node)) above.excuse = undefined
    if (ts.isClassElement(node) && !/\n\s*\n/.test(text.slice(node.pos, node.getStart()))) excuse ??= above.excuse
    if (ts.isStatement(node) || ts.isClassElement(node) || ts.isCaseOrDefaultClause(node)) excuse ??= says(ts.getLeadingCommentRanges(text, node.pos)?.[0]?.pos ?? node.getStart(), node.getStart())
    if (ts.isClassElement(node)) above.excuse = excuse
    const children = node.getChildren(file)
    if (children.length > 0) return children.forEach((child) => visit(child, within, excuse))
    const start = node.getStart()
    const key = `${name} ${within}`
    const piece = pieces.get(key) ?? pieces.set(key, { file: name, name: within, words: new Map(), uses: new Set() }).get(key)!
    if (ts.isIdentifier(node)) piece.uses.add(node.text)
    if (SIGNS.has(node.kind) || node.getWidth() === 0 || ts.isJSDoc(node)) return
    const { line } = file.getLineAndCharacterOfPosition(start)
    const open = hits[start] === 0
    if (open) excuse ??= says(start, text.indexOf('\n', start))
    piece.words.set(line, [...(piece.words.get(line) ?? []), { start, end: node.getEnd(), open: open && excuse === undefined }])
    if (open && excuse) excused[excuse].add(`${name} ${line}`)
  }
  visit(file, '')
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
console.log(`besides ${theirs.lines} lines that only the page calls, ${nobodys.lines} that nobody calls, ${excused.Never.size} behind "// Never:" and ${excused.Page.size} behind "// Page:"`)

// Reads the original C++ with clang (tools/cpp.ts) and writes the derived parts of docs/source-map.md, or tables of all that is in it.
//
//   node tools/source-map.ts <folder of the original C++> [--tables <folder>]
//
// Text between `<!-- derived:NAME -->` and `<!-- end -->` is replaced. In the table of files only the derived columns are
// replaced: what a person wrote in the other columns stays.
import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

import { readAll, units, type Facts, type Fn } from './cpp.ts'

const DOC = new URL('../docs/source-map.md', import.meta.url)
const SRC = new URL('../src/', import.meta.url)

const full = (fn: Fn) => (fn.cls ? `${fn.cls}::${fn.name}` : fn.name)
/** `TD/drive.cpp` and `TD/drive.h` are one module, as they become one TypeScript file. */
const moduleOf = (file: string) =>
  file.startsWith('WINVQ/') ? 'WINVQ' : file.startsWith('port/') ? 'port' : file.replace('/include/', '/').replace(/^TD\//, '').replace(/\.\w+$/, '')
const plain = (type: string) => type.replace(/\bconst\b/g, '').replace(/\s+/g, ' ').trim()
const signature = (fn: Fn) => `${fn.params.map((p) => plain(p.type)).join(', ')}${fn.const ? ' const' : ''}`

/** Functions of files that stay which belong to play over a wire or to the editor, and are not followed. */
const STOP = new Set(['Queue_AI_Multiplayer', 'Map_Edit_Loop', 'Go_Editor'])

class Graph {
  readonly facts: Facts
  readonly goes: Map<string, Side>
  readonly byName = new Map<string, Fn[]>()
  readonly heirs = new Map<string, string[]>()
  /** Every function that a virtual one overrides, and all that override it. */
  readonly over = new Map<string, string>()
  readonly overriders = new Map<string, string[]>()
  readonly destructors = new Map<string, string>()

  constructor(facts: Facts, goes: Map<string, Side>) {
    this.facts = facts
    this.goes = goes
    const members = new Map<string, Fn[]>()
    for (const fn of Object.values(facts.fns)) {
      this.byName.set(full(fn), [...(this.byName.get(full(fn)) ?? []), fn])
      if (fn.cls) members.set(fn.cls, [...(members.get(fn.cls) ?? []), fn])
      if (fn.kind === 'destructor') this.destructors.set(fn.cls, fn.key)
    }
    for (const c of Object.values(facts.classes)) for (const base of c.bases) this.heirs.set(base, [...(this.heirs.get(base) ?? []), c.name])
    // From the bases to the heirs, so that a function that overrides an override is virtual too.
    const depth = (name: string): number => Math.max(0, ...(facts.classes[name]?.bases ?? []).map((b) => depth(b) + 1))
    for (const name of [...members.keys()].sort((a, b) => depth(a) - depth(b))) {
      for (const fn of members.get(name)!) {
        for (const base of this.ancestors(name)) {
          const same = members.get(base)?.find((b) => b.virtual && (fn.kind === 'destructor' ? b.kind === 'destructor' : b.name === fn.name && signature(b) === signature(fn)))
          if (!same) continue
          fn.virtual = true
          if (!this.over.has(fn.key)) this.over.set(fn.key, same.key)
          this.overriders.set(same.key, [...(this.overriders.get(same.key) ?? []), fn.key])
        }
      }
    }
  }
  /** The nearest first. */
  ancestors(name: string): string[] {
    const found: string[] = []
    const queue = [...(this.facts.classes[name]?.bases ?? [])]
    while (queue.length) {
      const base = queue.shift()!
      if (!found.includes(base)) found.push(base)
      queue.push(...(this.facts.classes[base]?.bases ?? []))
    }
    return found
  }
  descendants(name: string): string[] {
    const found = new Set<string>()
    const walk = (each: string) => this.heirs.get(each)?.forEach((heir) => !found.has(heir) && (found.add(heir), walk(heir)))
    walk(name)
    return [...found]
  }
  dropped(fn: Fn) {
    return this.goes.get(moduleOf(fn.file || fn.declared)) === 'dropped'
  }
  /** Everything that a run can come to from these functions. A call of a virtual function goes to all that override it. */
  reach(roots: string[], multi: boolean, stop: (fn: Fn) => boolean): Set<string> {
    const seen = new Set<string>()
    const open = [...roots]
    while (open.length) {
      const key = open.pop()!
      const fn = this.facts.fns[key]
      if (!fn || seen.has(key)) continue
      seen.add(key)
      open.push(...(this.overriders.get(key) ?? []))
      if (fn.kind === 'constructor') open.push(this.destructors.get(fn.cls) ?? '')
      if (stop(fn)) continue
      for (const call of fn.calls) if (call.guard === '' || (multi && call.guard === 'multi')) open.push(call.to)
    }
    return seen
  }
}

type Side = 'engine' | 'both' | 'formats' | 'browser' | 'dropped'
/** Where each module went: the files that the table in the document names, which a person fills in. */
function destinations(): Map<string, Side> {
  const goes = new Map<string, Side>()
  for (const line of /<!-- derived:files -->([\s\S]*?)<!-- end -->/.exec(readFileSync(DOC, 'utf8'))![1].split('\n')) {
    const [, first, , to] = line.split('|').map((cell) => cell.trim())
    const name = /^`([^`]+)`$/.exec(first ?? '')?.[1]
    if (!name) continue
    const files = [...(to ?? '').matchAll(/(\w+)\/[\w/-]+/g)]
    for (const [file] of files) if (!existsSync(new URL(`${file}.ts`, SRC))) throw new Error(`${name} went to src/${file}.ts, which is not there`)
    const folders = new Set(files.map(([, folder]) => folder))
    goes.set(name, folders.has('engine') ? (folders.has('browser') ? 'both' : 'engine') : folders.has('browser') ? 'browser' : folders.has('formats') ? 'formats' : 'dropped')
  }
  return goes
}

const row = (cells: (string | number | boolean)[]) => cells.map((c) => (typeof c === 'boolean' ? (c ? 'yes' : '') : String(c).replace(/[\t\n]/g, ' '))).join('\t')
const params = (fn: Fn) => fn.params.map((p) => (p.type === '...' ? '...' : `${p.type}${p.name ? ` ${p.name}` : ''}${p.init ? ` = ${p.init}` : ''}`)).join(' ; ')
const byPlace = (a: Fn, b: Fn) => ((a.file || a.declared) < (b.file || b.declared) ? -1 : (a.file || a.declared) > (b.file || b.declared) ? 1 : (a.from || a.declaredLine) - (b.from || b.declaredLine))

function tables(graph: Graph, into: string) {
  const { facts } = graph
  const all = Object.values(facts.fns).filter((fn) => fn.kind !== 'filescope')
  const roots = [...(graph.byName.get('main') ?? []), ...Object.values(facts.fns).filter((fn) => fn.kind === 'filescope' && graph.goes.get(moduleOf(fn.file)) !== 'dropped')].map((fn) => fn.key)
  const stop = (fn: Fn) => STOP.has(fn.name) || (graph.dropped(fn) && fn.name !== 'main')
  const one = graph.reach(roots, false, stop)
  const many = graph.reach(roots, true, stop)
  // The functions of an instance of a template stand for those of the template.
  const pattern = (fn: Fn) => `${full(fn).replace(/<.*?>(?=::|$)/g, '')}/${fn.params.length}${fn.const}`
  const instances = new Map<string, Fn[]>()
  for (const fn of all) if (fn.instance) instances.set(pattern(fn), [...(instances.get(pattern(fn)) ?? []), fn])
  const overloads = new Map<string, Set<string>>()
  for (const fn of all) if (!fn.instance) overloads.set(full(fn), (overloads.get(full(fn)) ?? new Set()).add(signature(fn)))

  const lines = [row(['file', 'class', 'name', 'kind', 'returns', 'parameters', 'static', 'virtual', 'pure', 'const', 'access', 'overloads', 'overrides', 'body', 'from', 'to', 'declared', 'reachable', 'mangled'])]
  for (const fn of all.filter((f) => !f.instance && !f.declared.startsWith('RA/')).sort(byPlace)) {
    const same = [fn, ...(instances.get(pattern(fn)) ?? [])]
    const reached = same.some((f) => one.has(f.key)) ? 'yes' : same.some((f) => many.has(f.key)) ? 'multi' : 'no'
    const overrides = graph.facts.fns[graph.over.get(fn.key) ?? '']?.cls ?? ''
    const body = !fn.file ? (fn.pure ? 'pure' : 'none') : fn.file.endsWith('.h') ? 'header' : 'cpp'
    lines.push(row([fn.file || fn.declared, fn.cls, fn.name, fn.kind, fn.ret, params(fn), fn.static, fn.virtual, fn.pure, fn.const, fn.access, overloads.get(full(fn))!.size, overrides, body,
      fn.from || fn.declaredLine, fn.to || fn.declaredLine, `${fn.declared}:${fn.declaredLine}`, graph.dropped(fn) ? `dropped, ${reached === 'no' ? 'not asked for' : 'asked for'}` : reached, fn.key]))
  }
  writeFileSync(join(into, 'functions.tsv'), lines.join('\n') + '\n')

  const fields = [row(['file', 'class', 'kind', 'bases', 'name', 'type', 'bits', 'array', 'static', 'access', 'initial value', 'set by constructors', 'line'])]
  for (const c of Object.values(facts.classes).filter((c) => !c.instance)) {
    for (const f of c.fields) fields.push(row([c.file, c.name, c.kind, c.bases.join(', '), f.name, f.type, f.bits, f.array, f.static, f.access, f.init || (f.static ? facts.globals[`${c.name}::${f.name}`]?.init ?? '' : ''), f.made, f.line]))
    if (!c.fields.length) fields.push(row([c.file, c.name, c.kind, c.bases.join(', '), '', '', '', '', '', '', '', '', c.line]))
  }
  writeFileSync(join(into, 'fields.tsv'), fields.join('\n') + '\n')

  const globals = [row(['file', 'line', 'name', 'type', 'array', 'static', 'initial value', 'in function'])]
  for (const g of Object.values(facts.globals).sort((a, b) => (a.file < b.file ? -1 : a.file > b.file ? 1 : a.line - b.line))) {
    globals.push(row([g.file, g.line, g.name, g.type, g.array, g.static, g.init, g.within ? full(facts.fns[g.within]) : '']))
  }
  writeFileSync(join(into, 'globals.tsv'), globals.join('\n') + '\n')
  const used = uses(graph, root)
  writeFileSync(join(into, 'uses.tsv'), [row(['file', 'line', 'column', 'spelled', 'taken', 'kind', 'virtual', 'in function']), ...used].join('\n') + '\n')
  const gone = removed(root)
  writeFileSync(join(into, 'dropped.tsv'), [row(['file', 'from', 'to', 'lines of code', 'condition']), ...gone].join('\n') + '\n')
  console.log(`${lines.length - 1} functions, ${fields.length - 1} fields, ${globals.length - 1} variables, ${used.length} choices among overloads, ${gone.length} removed ranges`)
}

/** Every place where a name stands for several functions, or where a class's own operator or conversion is called, and what clang took there. */
function uses(graph: Graph, root: string): string[] {
  const { facts } = graph
  const engine = (file: string) => /^TD\//.test(file) && ['engine', 'both'].includes(graph.goes.get(moduleOf(file)) ?? '')
  const signatures = new Map<string, Set<string>>()
  for (const fn of Object.values(facts.fns)) signatures.set(full(fn), (signatures.get(full(fn)) ?? new Set()).add(signature(fn)))
  const family = new Map<string, boolean>()
  const overloaded = (fn: Fn) => {
    if (/^operator\W|^operator (?!new|delete)/.test(fn.name)) return true
    if (fn.name.startsWith('operator')) return false
    if (!family.has(full(fn))) {
      const names = fn.cls && fn.kind === 'method' && !fn.static ? [fn.cls, ...graph.ancestors(fn.cls), ...graph.ancestors(fn.cls).concat(fn.cls).flatMap((c) => graph.descendants(c))].map((c) => `${c}::${fn.name}`) : [full(fn)]
      family.set(full(fn), new Set(names.flatMap((n) => [...(signatures.get(n) ?? [])])).size > 1)
    }
    return family.get(full(fn))!
  }
  const texts = new Map<string, string[]>()
  const spelled = (file: string, line: number, col: number) => {
    if (!texts.has(file)) texts.set(file, readFileSync(join(root, file), 'latin1').split(/\r?\n/))
    const rest = texts.get(file)![line - 1].slice(col - 1)
    return /^(?:(?:::)?~?\w+|[-+*/%&|^!<>=~]+|\[)/.exec(rest)?.[0] ?? rest.slice(0, 20)
  }
  const found = new Map<string, [string, number, number, string]>()
  for (const fn of Object.values(facts.fns)) {
    if (!fn.file || !engine(fn.file)) continue
    for (const call of fn.calls) {
      const target = facts.fns[call.to]
      if (!target || !overloaded(target)) continue
      const name = `${full(target)}(${target.params.map((p) => p.type).join(', ')})${target.const ? ' const' : ''}`
      const place = `${fn.file}:${call.line}:${call.col}`
      // One instance of a template speaks for all.
      if (fn.instance && [...found.keys()].some((key) => key.startsWith(`${place} `) && key.endsWith(` ${target.name}`))) continue
      const text = row([fn.file, call.line, call.col, spelled(fn.file, call.line, call.col), name, target.kind === 'conversion' ? 'conversion' : target.kind === 'constructor' ? 'constructor' : target.name.startsWith('operator') ? 'operator' : 'call', target.virtual, full(fn)])
      found.set(`${place} ${name} ${target.name}`, [fn.file, call.line, call.col, text])
    }
  }
  return [...found.values()].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1] || a[2] - b[2])).map((f) => f[3])
}

/** The lines that the preprocessor removes. Each branch gets a mark in a copy of the source, and the marks that come through are there. */
function removed(root: string): string[] {
  const copy = mkdtempSync(join(tmpdir(), 'source-map-'))
  cpSync(join(root, 'TD'), join(copy, 'TD'), { recursive: true })
  for (const folder of ['RA', 'SDLLIB', 'port', 'WINVQ']) symlinkSync(join(root, folder), join(copy, folder))
  type Branch = { file: string; from: number; to: number; condition: string }
  const branches: Branch[] = []
  const files = readdirSync(join(root, 'TD')).filter((f) => /\.(cpp|h)$/i.test(f)).map((f) => `TD/${f}`)
  const texts = new Map<string, string[]>()
  for (const file of files) {
    const lines = readFileSync(join(root, file), 'latin1').split('\n')
    texts.set(file, lines)
    const open: { condition: string; branch: Branch }[] = []
    const out: string[] = []
    let comment = false
    lines.forEach((line, i) => {
      out.push(line)
      const directive = comment ? undefined : /^\s*#\s*(if|ifdef|ifndef|elif|else|endif)\b(.*)/.exec(line)
      for (let rest = line.replace(/"(?:\\.|[^"\\])*"/g, '""'); ; ) { // whether the next line is inside a comment
        if (comment) { const end = rest.indexOf('*/'); if (end < 0) break; comment = false; rest = rest.slice(end + 2) } else {
          const start = rest.indexOf('/*'), slashes = rest.indexOf('//')
          if (start < 0 || (slashes >= 0 && slashes < start)) break
          comment = true
          rest = rest.slice(start + 2)
        }
      }
      if (!directive) return
      const [, word, tail] = directive as unknown as [string, string, string]
      const starts = word.startsWith('if')
      if (!starts) open.at(-1)!.branch.to = i // the line before this directive, counted from 1
      const before = starts ? '' : open.pop()!.condition
      if (word === 'endif') return
      const condition = `#${word} ${tail.replace(/\/[/*].*/, '').trim()}`.trim()
      const branch = { file, from: i + 2, to: 0, condition: starts ? condition : word === 'else' ? `#else of ${before}` : condition }
      branches.push(branch)
      open.push({ condition: starts ? condition : before, branch })
      if (!comment) out.push(`__BRANCH_${branches.length - 1}__`)
    })
    if (open.length) throw new Error(`${file}: a condition stays open`)
    writeFileSync(join(copy, file), out.join('\n'), 'latin1')
  }
  const there = new Set<number>()
  for (const { file, flags } of units(root, sdl)) {
    if (!file.startsWith('TD/')) continue
    const text = execFileSync('clang++', ['-E', '-w', ...flags, file], { cwd: copy, encoding: 'latin1', maxBuffer: 1 << 28 })
    for (const m of text.matchAll(/__BRANCH_(\d+)__/g)) there.add(Number(m[1]))
  }
  rmSync(copy, { recursive: true })
  const compiled = new Set(graph.facts.files)
  const gone = branches.filter((b, i) => !there.has(i) && compiled.has(b.file) && b.to >= b.from)
  // A branch inside a removed branch is not named again.
  return gone.filter((b) => !gone.some((o) => o !== b && o.file === b.file && o.from <= b.from && b.to <= o.to && (o.from !== b.from || o.to !== b.to)))
    .map((b) => row([b.file, b.from, b.to, codeLines(texts.get(b.file)!.slice(b.from - 1, b.to).join('\n')), b.condition]))
}

function codeLines(text: string): number {
  return text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*/g, '').split('\n').filter((line) => line.trim()).length
}

// ---------------------------------------------------------------------------------------------------- the document

/** The game's generator. `Random_Pick` is a macro over the template `Random_Picky`. */
const DRAWS = new Set(['Random_Picky', 'IRandom'])
/** These ask the C library, the table in RandNumb, or the generator of what is only heard and seen. */
const OTHER_DRAWS = new Set(['Random', 'rand', 'Sim_Random_Pick', 'Sim_IRandom', 'Sim_Random'])
/** Coord_Scatter draws a direction for its caller, so a call of it is a draw too. */
const DRAWS_HIDDEN = new Set([...DRAWS, 'Coord_Scatter'])
/** Templates that hold other classes. What they call in those is not a need of their own. */
const CONTAINERS = new Set(['vector', 'heap'])
/** Functions that only draw or debug. */
const DRAWING = /::(?:Draw_\w+|Render\w*|Debug_Dump|Print\w*)$/
/** Functions through which the engine is not followed: drawing, clicks, menus and what comes after a mission. */
const OUTSIDE = new RegExp(`${DRAWING.source}|::(?:Active_Click_With|What_Action|Player_Assign_Mission|Response_\\w+)$|^MouseClass::AI$|` +
  '^(?:Do_Win|Do_Lose|Do_Restart|Call_Back|Play_Movie|Force_CD_Available|Restate_Mission|Shake_The_Screen|Save_Game|Load_Game|Computer_Message|Main_Loop|Prog_End)$|^(?:MonoClass|CCMessageBox)')
/** Where a tick, an order or the start of a mission enters the engine. */
const ENTRIES = { tick: 'LogicClass::AI', order: 'EventClass::Execute', start: 'Read_Scenario' }

const cells = (line: string) => line.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map((cell) => cell.trim())
const code = (name: string) => '`' + name + '`'

/** Replaces the derived cells of the tables in a region. Rows are known by the name in their first cell. */
function refill(text: string, region: string, derived: Map<string, Record<string, string>>, complain: (message: string) => void): string {
  return text.replace(new RegExp(`(<!-- derived:${region} -->\n)([\\s\\S]*?)(<!-- end -->)`), (_, open: string, body: string, end: string) => {
    let columns: string[] = []
    const placed = new Set<string>()
    const lines = body.split('\n').map((line, i, all) => {
      if (!line.startsWith('|') || /^\|[\s:|-]+\|$/.test(line)) return line
      if (/^\|[\s:|-]+\|$/.test(all[i + 1] ?? '')) {
        columns = cells(line)
        return line
      }
      const own = cells(line)
      const name = /`([^`]+)`/.exec(own[0])?.[1] ?? own[0]
      const values = derived.get(name)
      if (!values) {
        complain(`${region}: ${name} is not in the C++`)
        return line
      }
      placed.add(name)
      columns.forEach((column, c) => {
        if (column in values) own[c] = values[column]
        else if (!own[c]) complain(`${region}: ${name} has no "${column}"`)
      })
      return `| ${own.join(' | ')} |`
    })
    for (const [name, values] of derived) {
      if (placed.has(name)) continue
      complain(`${region}: ${name} is missing`)
      lines.splice(lines.length - 1, 0, `| ${code(name)} | ${columns.slice(1).map((column) => values[column] ?? '').join(' | ')} |`)
    }
    return open + lines.join('\n') + end
  })
}

const replace = (text: string, region: string, body: string) => {
  const region_ = new RegExp(`(<!-- derived:${region} -->\n)[\\s\\S]*?(<!-- end -->)`)
  if (!region_.test(text)) throw new Error(`the document has no place for ${region}`)
  return text.replace(region_, (_, open: string, end: string) => open + body + '\n' + end)
}

const count = <K>(map: Map<K, number>, key: K, by = 1) => map.set(key, (map.get(key) ?? 0) + by)
/** The names most used first, at most `most` of them. */
function ranked(counts: Map<string, number>, most: number): string {
  const names = [...counts].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).map(([name]) => name)
  return names.slice(0, most).join(', ') + (names.length > most ? ` +${names.length - most}` : '') || '-'
}

function document(graph: Graph, root: string): string[] {
  const { facts, goes } = graph
  const complaints: string[] = []
  const complain = (message: string) => complaints.push(message)
  let text = readFileSync(DOC, 'utf8')
  const fns = Object.values(facts.fns).filter((fn) => fn.file)

  // Which module uses which.
  const needs = new Map<string, Map<string, number>>()
  const neededBy = new Map<string, Map<string, number>>()
  const use = (from: string, to: string) => {
    if (!to || from === to || (CONTAINERS.has(from) && !CONTAINERS.has(to))) return
    for (const [map, a, b] of [[needs, from, to], [neededBy, to, from]] as const) {
      if (!map.has(a)) map.set(a, new Map())
      count(map.get(a)!, b)
    }
  }
  const homes = new Map<string, string>()
  for (const g of Object.values(facts.globals)) if (!g.within) homes.set(g.name, g.file)
  const sizes = new Map<string, number>()
  for (const fn of fns) {
    const from = moduleOf(fn.file)
    if (!fn.instance && fn.kind !== 'filescope') count(sizes, from)
    for (const { to } of fn.calls) { const target = facts.fns[to]; if (target) use(from, moduleOf(target.file || target.declared)) }
    for (const field of fn.fields) use(from, moduleOf(facts.classes[field.slice(0, field.lastIndexOf('.'))]?.file ?? ''))
    for (const name of fn.globals) use(from, moduleOf(homes.get(name) ?? ''))
  }
  for (const c of Object.values(facts.classes)) for (const base of c.bases) use(moduleOf(c.file), moduleOf(facts.classes[base]?.file ?? ''))

  // Every file of the game, and those of the libraries that are compiled.
  const compiled = new Set(facts.files)
  const modules = new Map<string, string[]>()
  const all = [...readdirSync(join(root, 'TD')).filter((name) => /\.(cpp|h)$/.test(name)).map((name) => `TD/${name}`), ...facts.files.filter((file) => /^(SDLLIB|WINVQ|port)\//.test(file))]
  for (const file of [...new Set(all)].sort()) modules.set(moduleOf(file), [...(modules.get(moduleOf(file)) ?? []), file])
  // What is dropped says nothing about what is needed.
  const stays = (name: string) => goes.get(name) !== 'dropped'
  const staying = (map: Map<string, number> | undefined) => new Map([...(map ?? [])].filter(([name]) => stays(name)))
  const total = [...goes.keys()].filter(stays).length
  const everywhere = new Set([...modules.keys()].filter((name) => stays(name) && staying(neededBy.get(name)).size > total / 3))
  const rows = new Map<string, Record<string, string>>()
  for (const [name, files] of modules) {
    const by = staying(neededBy.get(name))
    rows.set(name, {
      Lines: String(files.reduce((sum, file) => sum + codeLines(readFileSync(join(root, file), 'latin1')), 0)),
      Functions: files.some((file) => compiled.has(file)) ? String(sizes.get(name) ?? 0) : 'not compiled',
      Needs: ranked(new Map([...staying(needs.get(name))].filter(([other]) => !everywhere.has(other))), 8),
      'Needed by': by.size || !neededBy.has(name) ? ranked(by, everywhere.has(name) ? 4 : 8) : 'only what is not translated',
    })
  }
  text = refill(text, 'files', rows, complain)
  text = replace(text, 'everywhere', [...everywhere].join(', ') + '.')

  // Classes as trees.
  const kept = (name: string) => stays(moduleOf(facts.classes[name].file)) && !facts.classes[name].instance && !facts.classes[name].file.startsWith('WINVQ') && !name.includes('::') && !name.startsWith('(')
  const drawn = new Set<string>()
  const tree = (name: string, depth: number): string[] => {
    const { file, bases } = facts.classes[name]
    drawn.add(name)
    const heirs = (graph.heirs.get(name) ?? []).filter((heir) => facts.classes[heir].bases[0] === name && kept(heir)).sort()
    return ['  '.repeat(depth) + `${name}${bases.length > 1 ? ` + ${bases.slice(1).join(' + ')}` : ''}  (${file.replace(/^TD\//, '')})`, ...heirs.flatMap((heir) => tree(heir, depth + 1))]
  }
  const tops = Object.keys(facts.classes).filter((name) => kept(name) && !facts.classes[name].bases.some((base) => facts.classes[base])).sort()
  const trees = tops.filter((name) => graph.heirs.has(name)).flatMap((name) => tree(name, 0))
  text = replace(text, 'classes', '```\n' + trees.join('\n') + '\n```\n\nWithout a base and without heirs: ' + tops.filter((name) => !drawn.has(name)).join(', ') + '.')

  // Functions that look like an override and are none.
  const hidden: string[] = []
  for (const fn of Object.values(facts.fns)) {
    if (!fn.cls || fn.kind !== 'method' || fn.instance || graph.over.has(fn.key) || !stays(moduleOf(fn.file || fn.declared))) continue
    const other = graph.ancestors(fn.cls).flatMap((base) => (graph.byName.get(`${base}::${fn.name}`) ?? []).filter((f) => f.virtual))[0]
    if (other) hidden.push(`| ${code(`${full(fn)}(${signature(fn)})`)} | ${code(`${full(other)}(${signature(other)})`)} | ${fn.declared.replace(/^TD\//, '')} ${fn.declaredLine} |`)
  }
  text = replace(text, 'hidden', `| Function | The virtual one that it does not override | Declared |\n|---|---|---|\n${[...new Set(hidden)].sort().join('\n')}`)

  // Draws of random numbers.
  const source = new Map<string, string[]>()
  const expression = (file: string, number: number, names: Set<string>): string => {
    if (!source.has(file)) source.set(file, readFileSync(join(root, file), 'latin1').split(/\r?\n/))
    const line = source.get(file)![number - 1]
    const found: string[] = []
    for (const match of line.matchAll(/\b(\w+)\s*\(/g)) {
      if (!names.has(match[1].replace(/^Random_Pick$/, 'Random_Picky'))) continue
      let end = match.index + match[0].length
      for (let open = 1; open && end < line.length; end++) open += line[end] === '(' ? 1 : line[end] === ')' ? -1 : 0
      found.push(line.slice(match.index, end))
    }
    return found.join(', ')
  }
  const reached = Object.entries(ENTRIES).map(([when, name]) => {
    const roots = (graph.byName.get(name) ?? []).map((fn) => fn.key)
    if (!roots.length) throw new Error(`no ${name}`)
    const stop = (fn: Fn) => OUTSIDE.test(full(fn)) || graph.dropped(fn)
    return { when, one: graph.reach(roots, false, stop), many: graph.reach(roots, true, stop) }
  })
  const drawing = (names: Set<string>) => {
    const table: string[] = []
    let calls = 0
    for (const fn of [...fns].sort(byPlace)) {
      if (names.has(fn.name) || fn.instance) continue
      const own = fn.calls.filter(({ to, guard }) => names.has(facts.fns[to]?.name ?? '') && guard !== 'never')
      if (!own.length) continue
      calls += own.length
      const when = reached.flatMap(({ when, one, many }) => (one.has(fn.key) ? [when] : many.has(fn.key) ? [`${when} (several players)`] : [])).join(', ') || (graph.dropped(fn) ? 'not translated' : 'neither')
      const places = [...new Map(own.map((c) => [c.line, c])).values()].map((c) => `${c.line} ${code(expression(fn.file, c.line, names).replace(/\|/g, '\\|'))}${c.guard ? ' (several players)' : ''}`)
      table.push(`| ${code(full(fn))} | ${moduleOf(fn.file)} | ${when} | ${places.join('<br>')} |`)
    }
    return `${calls} calls in ${table.length} functions.\n\n| Function | File | When | Line and call |\n|---|---|---|---|\n${table.join('\n')}`
  }
  text = replace(text, 'draws', drawing(DRAWS))
  text = replace(text, 'other-draws', drawing(OTHER_DRAWS))
  text = replace(text, 'scatter', [...fns].sort(byPlace).flatMap((fn) => fn.calls.filter(({ to }) => facts.fns[to]?.name === 'Coord_Scatter').map(({ line }) => `${code(full(fn))} ${line}`)).join(', ') + '.')
  const twice = facts.operands.map(({ calls, ...rest }) => ({ ...rest, calls: calls.map((each) => each.map((to) => facts.fns[to]?.name ?? '').filter((name) => DRAWS_HIDDEN.has(name))).filter((each) => each.length) })).filter(({ calls }) => calls.length > 1)
  text = replace(text, 'operands', '| Place | Function | Draws, from left to right |\n|---|---|---|\n' +
    twice.map(({ file, line, fn, calls }) => `| ${file.replace(/^TD\//, '')}:${line} | ${code(full(facts.fns[fn]))} | ${calls.map((each) => code(each.join(' + '))).join(', then ')} |`).join('\n'))

  // A full heap gives no object, and then the arguments of `new` are not evaluated: no draw.
  const unmade = fns.filter((fn) => !fn.instance).sort(byPlace).flatMap((fn) => {
    const news = new Set(fn.calls.filter((c) => c.how === 'new' && facts.fns[c.to]?.cls).map((c) => c.line))
    const lines = [...new Set(fn.calls.filter((c) => news.has(c.line) && DRAWS_HIDDEN.has(facts.fns[c.to]?.name ?? '')).map((c) => c.line))]
    return lines.length ? [`${code(full(fn))} ${lines.join(', ')}`] : []
  })
  text = replace(text, 'unmade', unmade.join('; ') + '.')

  // What the engine asks of files that do not belong to it alone.
  const across = (file: string) => goes.get(moduleOf(file)) === 'browser' || goes.get(moduleOf(file)) === 'dropped'
  const engine = new Set(reached.flatMap(({ one }) => [...one]))
  const asked = new Map<string, string>()
  const askers = new Map<string, Map<string, number>>()
  for (const key of engine) {
    const fn = facts.fns[key]
    if (!fn.file || across(fn.file) || CONTAINERS.has(moduleOf(fn.file))) continue
    for (const { to, guard } of fn.calls) {
      const target = facts.fns[to]
      const file = target?.file || target?.declared
      if (!target || !file || guard || !across(file) || DRAWING.test(full(target))) continue
      const name = full(target)
      if (!askers.has(name)) askers.set(name, new Map())
      count(askers.get(name)!, full(fn))
      asked.set(name, `${moduleOf(file)}${goes.get(moduleOf(file)) === 'dropped' ? ' (not translated)' : ''}`)
    }
  }
  text = replace(text, 'asked', '| Function | In | Asked by |\n|---|---|---|\n' + [...asked].sort(([a, x], [b, y]) => (x < y ? -1 : x > y ? 1 : a < b ? -1 : 1)).map(([name, file]) => `| ${code(name)} | ${file} | ${ranked(askers.get(name)!, 5)} |`).join('\n'))
  writeFileSync(DOC, text)
  return complaints
}

const source = process.argv[2]
const option = (name: string) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : undefined)
if (!source) throw new Error('usage: node tools/source-map.ts <folder of the original C++> [--tables folder]')
const sdl = resolve(option('--sdl') ?? new URL('original/sdl', import.meta.url).pathname)
const root = resolve(source)
const graph = new Graph(await readAll(root, sdl), destinations())
if (option('--tables')) tables(graph, option('--tables')!)
else {
  const complaints = document(graph, root)
  for (const complaint of complaints) console.log(complaint)
  process.exitCode = complaints.length ? 1 : 0
}

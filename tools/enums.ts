// Writes src/engine/defines.ts from the enums of the original's headers and their numeric macros.
// The compiler reads the headers and counts, so that no name or value is copied by hand.
//
//   node tools/enums.ts <folder of the original C++> [--widths out.tsv]
//
// An enum or a constant inside a class has the name of that class in front: EventClass::EMPTY is EventClass_EMPTY.
// --widths also writes how many bytes the values of each enum need, which is how wide the original's compiler made it.
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, join, resolve } from 'node:path'

const source = process.argv[2]
if (!source) throw new Error('usage: node tools/enums.ts <folder of the original C++> [--widths out.tsv]')
const widths = process.argv[3] === '--widths' ? process.argv[4] : undefined
const root = resolve(source)
const flags = ['-std=c++11', '-w', '-fpermissive', '-fno-access-control', '-DWIN32', '-DPORTABLE=1', '-DTD=1', '-D__cdecl=', '-D__far=', '-D__stdcall=', '-Dcdecl=', '-Dfar=',
  ...['TD', 'RA', 'SDLLIB/include', 'port', 'WINVQ/INCLUDE'].map((d) => `-I${join(root, d)}`)]
const work = mkdtempSync(join(tmpdir(), 'enums-'))
const run = (program: string, args: string[]) => execFileSync(program, args, { encoding: 'utf8', maxBuffer: 1 << 29 })

// function.h brings in the rest, except the dialogs of the options.
const includes = ['function', 'gamedlg', 'sounddlg', 'visudlg', 'savedlg', 'confdlg'].map((h) => `#include "${h}.h"\n`).join('')
const HEADERS = /\/(TD|SDLLIB\/include)\/\w+\.h$/
const main = join(work, 'main.cpp')
writeFileSync(main, includes)

type Node = { kind: string; name?: string; loc?: Loc; inner?: Node[] }
type Loc = { file?: string; offset?: number; expansionLoc?: Loc; spellingLoc?: Loc }
type Enum = { name: string; scope: string; path: string; file: string; members: string[] }
const enums: Enum[] = []
/** clang names a file only where it changes, so each location has to be passed in the order of the text. */
let file = ''
const pass = (value: unknown): void => {
  if (Array.isArray(value)) return value.forEach(pass)
  if (typeof value !== 'object' || value === null) return
  for (const [key, v] of Object.entries(value)) {
    if (key === 'file' && typeof v === 'string') file = v
    else if (key !== 'includedFrom' && key !== 'inner') pass(v)
  }
}
function walk(node: Node, path: string[]): void {
  pass(node)
  const at = file
  const inner = node.inner ?? []
  if (node.kind === 'EnumDecl' && HEADERS.test(at)) {
    enums.push({
      name: node.name ?? '', scope: path.at(-1) ?? '', path: path.join('::'), file: at.slice(root.length + 1),
      members: inner.filter((n) => n.kind === 'EnumConstantDecl').map((n) => n.name!),
    })
  } else if (node.kind === 'TypedefDecl') {
    // `typedef enum { ... } Name;` has its name only here.
    const last = enums.at(-1)
    if (last && last.name === '' && last.file === at.slice(root.length + 1) && JSON.stringify(node).includes('"ownedTagDecl"')) last.name = node.name!
  }
  const isClass = node.kind === 'CXXRecordDecl' && node.name
  for (const n of inner) {
    if (node.kind === 'TranslationUnitDecl' || node.kind === 'LinkageSpecDecl' || node.kind === 'CXXRecordDecl') walk(n, isClass ? [...path, node.name!] : path)
    else walk(n, path)
  }
}
walk(JSON.parse(run('clang++', [...flags.filter((f) => f !== '-fpermissive'), '-fsyntax-only', '-Xclang', '-ast-dump=json', main])) as Node, [])
if (enums.length === 0) throw new Error('no enum found')

// Macros without parameters whose value is a constant number. The compiler decides which those are.
const seen = new Set<string>()
const macros: { name: string; file: string }[] = []
const defined = new Set([...run('g++', [...flags, '-dM', '-E', main]).matchAll(/^#define (\w+) \S/gm)].map((m) => m[1]!))
const used = [...new Set([...run('g++', [...flags, '-E', main]).matchAll(/^# \d+ "(.*?)"/gm)].map((m) => m[1]!))].filter((f) => HEADERS.test(f) && !f.endsWith('/memcheck.h'))
for (const f of used) {
  for (const m of readFileSync(f, 'latin1').matchAll(/^\s*#\s*define\s+([A-Za-z]\w*)[ \t]+\S/gm)) {
    if (!defined.has(m[1]!) || seen.has(m[1]!)) continue
    seen.add(m[1]!)
    macros.push({ name: m[1]!, file: f.slice(root.length + 1) })
  }
}

// A macro that is not a constant number does not compile here and is dropped. A member of an enum never is.
const members = enums.flatMap((e) => e.members.map((n) => (e.path ? `${e.path}::${n}` : n)))
const head = `${includes}#include <type_traits>
template<class T> void show(char const * n, T v) {
  if (std::is_floating_point<T>::value) ::printf("%s %.17g\\n", n, (double)v);
  else ::printf("%s %lld\\n", n, sizeof(T) > 4 ? (long long)(int)(long long)v : (long long)v);
}
int main() {
`
const program = join(work, 'print.cpp')
let kept = macros.map((m) => m.name)
for (;;) {
  writeFileSync(program, head + [...members, ...kept].map((n) => `  { constexpr auto v = (${n}); static_assert(std::is_arithmetic<decltype(v)>::value || std::is_enum<decltype(v)>::value, ""); show("${n}", v); }\n`).join('')
    + enums.filter((e) => e.name).map((e) => `  ::printf("sizeof:${e.path}::${e.name} %d\\n", (int)sizeof(${e.path ? `${e.path}::` : ''}${e.name}));\n`).join('') + '}\n')
  const made = spawnSync('g++', [...flags, '-fmax-errors=0', '-fno-diagnostics-show-caret', '-c', program, '-o', join(work, 'print.o')], { encoding: 'utf8', maxBuffer: 1 << 28 })
  if (made.status === 0) break
  const first = head.split('\n').length
  const bad = new Set([...made.stderr.matchAll(/print\.cpp:(\d+):/g)].map((m) => Number(m[1]) - first).filter((i) => i >= 0))
  const badMember = [...bad].find((i) => i < members.length)
  const dropped = kept.filter((_, i) => bad.has(members.length + i))
  if (badMember !== undefined || dropped.length === 0) throw new Error(`does not compile: ${badMember === undefined ? '' : members[badMember]}\n${made.stderr.slice(0, 2000)}`)
  console.log(`no constant number: ${dropped.join(' ')}`)
  kept = kept.filter((n) => !dropped.includes(n))
}
run('g++', [join(work, 'print.o'), '-o', join(work, 'print'), '-Wl,--unresolved-symbols=ignore-all'])
const value = new Map(run(join(work, 'print'), []).trim().split('\n').map((l) => {
  const cut = l.lastIndexOf(' ')
  return [l.slice(0, cut), Number(l.slice(cut + 1))] as const
}))

const notice = /\/\*[\s\S]*?\*\//.exec(readFileSync(join(root, 'TD/defines.h'), 'latin1'))![0]
const out = [notice, '',
  '// Translated to TypeScript and changed: the enums of the headers and their numeric macros.', '// Generated by tools/enums.ts. Do not edit.', '',
  '// "bytes" is the narrowest width that holds all values, which is the width that the original\'s compiler gave the type.', '']
const table = ['enum\tbytes\tsigned\tmin\tmax\tbytes_in_fork\tfile']
const constants = new Set<string>()
const types = new Set<string>()
const put = (n: string, v: number) => {
  if (constants.has(n)) throw new Error(`two constants have the name ${n}`)
  constants.add(n)
  out.push(`export const ${n} = ${v}`)
}
for (const e of enums) {
  const values = e.members.map((n) => value.get(e.path ? `${e.path}::${n}` : n)!)
  if (values.length === 0) continue
  if (values.some((v) => v === undefined)) throw new Error(`no value in ${e.path}::${e.name}`)
  const min = Math.min(...values), max = Math.max(...values)
  const signed = min < 0
  const bits = signed ? Math.max(Math.ceil(Math.log2(-min)), Math.ceil(Math.log2(max + 1))) + 1 : Math.ceil(Math.log2(max + 1))
  const bytes = bits <= 8 ? 1 : bits <= 16 ? 2 : 4
  const type = e.scope ? `${e.scope}_${e.name}` : e.name
  const width = `${bytes} ${bytes === 1 ? 'byte' : 'bytes'}, ${signed ? 'signed' : max < 2 ** (8 * bytes - 1) ? 'either sign' : 'unsigned'}`
  out.push(`// ${basename(e.file)}${e.name ? '' : `, an enum without a name${e.path ? ` in ${e.path}` : ''}`}: ${width}`)
  if (e.name) {
    if (types.has(type)) throw new Error(`two enums have the name ${type}`)
    types.add(type)
    out.push(`export type ${type} = number`)
    table.push([type, bytes, signed ? 'signed' : max < 2 ** (8 * bytes - 1) ? 'either' : 'unsigned', min, max, value.get(`sizeof:${e.path}::${e.name}`), e.file].join('\t'))
  }
  e.members.forEach((n, i) => put(e.scope ? `${e.scope}_${n}` : n, values[i]!))
  out.push('')
}
let from = ''
for (const m of macros) {
  if (!value.has(m.name)) continue
  if (m.file !== from) out.push('', `// ${basename(m.file)}: macros`)
  from = m.file
  put(m.name, value.get(m.name)!)
}
writeFileSync('src/engine/defines.ts', out.join('\n') + '\n')
if (widths) writeFileSync(widths, table.join('\n') + '\n')
console.log(`${enums.length} enums, ${members.length} members, ${macros.filter((m) => value.has(m.name)).length} macros`)

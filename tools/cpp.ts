// Reads the original C++ with clang and says what is in it: functions, classes, variables, and which call goes where.
// tools/source-map.ts makes documents and tables of it.
import { execFile } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'

/** Where a call stands. `multi`: only reached when several people play. `never`: only with a debug switch. */
export type Guard = '' | 'multi' | 'never'
export type Call = { to: string; line: number; col: number; guard: Guard; how: 'call' | 'new' | 'delete' | 'construct' | 'convert' | 'refer' }
export type Param = { type: string; name: string; init: string }
export type Fn = {
  key: string; cls: string; name: string; kind: string; type: string; ret: string; params: Param[]
  static: boolean; virtual: boolean; pure: boolean; const: boolean; access: string
  /** The declaration in a header, or the definition itself. */
  declared: string; declaredLine: number
  /** The body. Empty if there is none. */
  file: string; from: number; to: number
  /** The class template, for the functions of its instances. */
  template: string; instance: boolean
  calls: Call[]; fields: string[]; globals: string[]
}
export type Field = { name: string; type: string; bits: string; array: string; static: boolean; access: string; init: string; made: string; line: number }
export type Class = { name: string; kind: string; file: string; line: number; to: number; bases: string[]; fields: Field[]; template: string; instance: boolean }
export type Global = { name: string; file: string; line: number; type: string; array: string; static: boolean; init: string; within: string }
/** A call or an operator of which at least two operands call something: C++ leaves their order open. */
export type Operands = { fn: string; file: string; line: number; kind: string; calls: string[][] }
export type Facts = { fns: Record<string, Fn>; classes: Record<string, Class>; globals: Record<string, Global>; operands: Operands[]; files: string[] }
type Unit = { file: string; flags: string[] }

const empty = (): Facts => ({ fns: {}, classes: {}, globals: {}, operands: [], files: [] })

// 32 bits, as the original was.
const COMMON = ['-m32', '-std=c++11', '-DWIN32', '-D__cdecl=', '-D__far=', '-D__stdcall=', '-Dcdecl=', '-Dfar=']
export const FLAGS = [...COMMON, '-DPORTABLE=1', '-DTD=1', '-ITD', '-IRA', '-ISDLLIB/include', '-Iport', '-IWINVQ/INCLUDE']

/** What the build of the original compiles, from its CMakeLists.txt, with the flags given there. `sdl` is a folder with an SDL.h. */
export function units(root: string, sdl: string): Unit[] {
  const of = (folder: string, flags: string[]) => [...readFileSync(join(root, folder, 'CMakeLists.txt'), 'latin1').matchAll(/^\s+((?:\.\.\/)?[\w/]+\.cpp)\s*$/gm)]
    .map((m) => join(folder, m[1]!)).filter((f) => existsSync(join(root, f)) && !/(^|\/)(dde|ccdde)\.cpp$/.test(f)).map((file) => ({ file, flags: [...flags, `-I${sdl}`] }))
  return [
    ...of('TD', FLAGS), ...of('SDLLIB', [...COMMON, '-ISDLLIB/include', '-UWIN32']), ...of('WINVQ/VQA32', [...COMMON, '-DPORTABLE=1', '-Iport', '-IWINVQ/INCLUDE']),
    ...of('port', [...COMMON, '-DPORTABLE=1', '-Iport']),
  ]
}

// ---------------------------------------------------------------------------------------------------- one file

type Spot = { offset?: number; file?: string; line?: number; col?: number; tokLen?: number; spellingLoc?: Spot; expansionLoc?: Spot }
type Node = {
  id: string; kind: string; name?: string; mangledName?: string; loc?: Spot; range?: { begin: Spot; end: Spot }; inner?: Node[]
  type?: { qualType: string; desugaredQualType?: string }; previousDecl?: string; parentDeclContextId?: string; isImplicit?: boolean
  virtual?: boolean; pure?: boolean; storageClass?: string; tagUsed?: string; completeDefinition?: boolean; access?: string; init?: string; variadic?: boolean
  bases?: { type: { qualType: string } }[]; isBitfield?: boolean; opcode?: string; castKind?: string; value?: unknown
  referencedDecl?: Node; referencedMemberDecl?: string; operatorNewDecl?: Node; operatorDeleteDecl?: Node; conversionFunc?: Node
  anyInit?: Node; ownedTagDecl?: Node; baseInit?: { qualType: string }; ctorType?: { qualType: string }; hasElse?: boolean; explicitlyDeleted?: boolean
}
type At = { file: string; line: number; col: number; offset: number; end: number }

const FUNCTIONS = new Set(['FunctionDecl', 'CXXMethodDecl', 'CXXConstructorDecl', 'CXXDestructorDecl', 'CXXConversionDecl'])
const OPERANDS = new Set(['CallExpr', 'CXXMemberCallExpr', 'CXXOperatorCallExpr', 'CXXConstructExpr', 'CXXTemporaryObjectExpr', 'BinaryOperator', 'CompoundAssignOperator'])
/** Switches that nobody playing the game can set. */
const DEBUG = /^(Debug_(?!Check_Map)\w+)$/

/** `HeapClass<AnimClass> *` and `const AnimClass &` are named by their class alone. */
export const className = (type: string) => type.replace(/\b(?:const|volatile|class|struct|enum|union)\b/g, '').replace(/\[.*$/, '').replace(/[*&]/g, '').trim()

function parse(unit: Unit, root: string, tree: Node): Facts {
  const facts = empty()
  const functions = new Map<string, string>() // id -> key
  const variables = new Map<string, string>()
  const fields = new Map<string, string>()
  const records = new Map<string, string>()
  const implicit = new Set<string>()
  const made: [string, string, string][] = []
  const files = new Set<string>()
  const texts = new Map<string, string>()
  const text = (from: At, to: At) => {
    if (!from.file || from.file !== to.file || from.file.startsWith('/')) return ''
    if (!texts.has(from.file)) texts.set(from.file, readFileSync(join(root, from.file), 'latin1'))
    return texts.get(from.file)!.slice(from.offset, to.end).replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/.*/g, ' ').replace(/\s+/g, ' ').trim()
  }
  /** Files of another game's folder count only where this unit is one of them. */
  const ours = (file: string) => (/^(TD|SDLLIB|WINVQ|port)\//.test(file) && !unit.file.startsWith('RA/')) || file === unit.file

  // clang names a file or line only where it changes, so every place has to be passed in the order of the text.
  let file = ''
  let line = 0
  const pass = (spot: Spot | undefined): At => {
    if (!spot) return { file, line, col: 0, offset: 0, end: 0 }
    if (spot.expansionLoc || spot.spellingLoc) {
      let result: At | undefined
      for (const [key, inner] of Object.entries(spot)) if (key === 'spellingLoc' || key === 'expansionLoc') {
        const at = pass(inner as Spot)
        if (key === 'expansionLoc') result = at
      }
      return result!
    }
    if (spot.file !== undefined) file = spot.file.replace(/^\.\//, '')
    if (spot.line !== undefined) line = spot.line
    return { file: spot.offset === undefined ? '' : file, line, col: spot.col ?? 0, offset: spot.offset ?? 0, end: (spot.offset ?? 0) + (spot.tokLen ?? 0) }
  }

  type Scope = { cls: string; fn?: Fn; template: string; instance: boolean; guard: Guard; access: string; at: At }
  const worse = (a: Guard, b: Guard): Guard => (a === 'never' || b === 'never' ? 'never' : a || b)

  /** What a condition is when one person plays and no debug switch is set. */
  const GAME_NORMAL = 0
  type Known = { value: number; why: Guard } | undefined
  const evaluate = (node: Node | undefined): Known => {
    if (!node) return undefined
    const [a, b] = node.inner ?? []
    switch (node.kind) {
      case 'IntegerLiteral': return { value: Number(node.value), why: 'never' }
      case 'CXXBoolLiteralExpr': return { value: node.value ? 1 : 0, why: 'never' }
      case 'ParenExpr': case 'ImplicitCastExpr': case 'ConstantExpr': case 'CStyleCastExpr': return node.castKind === 'UserDefinedConversion' ? undefined : evaluate(a)
      case 'DeclRefExpr': {
        const name = node.referencedDecl?.name ?? ''
        if (node.referencedDecl?.kind === 'EnumConstantDecl') return name.startsWith('GAME_') ? { value: name === 'GAME_NORMAL' ? GAME_NORMAL : 1000 + name.length * 31 + name.charCodeAt(5), why: '' } : undefined
        if (node.referencedDecl?.kind !== 'VarDecl') return undefined
        return name === 'GameToPlay' ? { value: GAME_NORMAL, why: 'multi' } : DEBUG.test(name) ? { value: 0, why: 'never' } : undefined
      }
      case 'UnaryOperator': {
        const v = evaluate(a)
        return v && node.opcode === '!' ? { value: v.value ? 0 : 1, why: v.why } : v && node.opcode === '-' ? { value: -v.value, why: v.why } : undefined
      }
      case 'BinaryOperator': {
        const x = evaluate(a), y = evaluate(b)
        // The mission belongs to GDI, Nod or the dinosaurs.
        if (/^[!=]=$/.test(node.opcode ?? '') && /"ScenPlayer"/.test(JSON.stringify(a)) && /"SCEN_PLAYER_(2PLAYER|MPLAYER)"/.test(JSON.stringify(b))) return { value: node.opcode === '==' ? 0 : 1, why: 'multi' }
        if (node.opcode === '&&') return x && !x.value ? x : y && !y.value ? y : x && y ? { value: 1, why: worse(x.why, y.why) } : undefined
        if (node.opcode === '||') return x?.value ? x : y?.value ? y : x && y ? { value: 0, why: x.why === 'multi' || y.why === 'multi' ? 'multi' : 'never' } : undefined
        if (!x || !y) return undefined
        const why = worse(x.why, y.why)
        if (node.opcode === '==') return { value: x.value === y.value ? 1 : 0, why }
        if (node.opcode === '!=') return { value: x.value !== y.value ? 1 : 0, why }
        return undefined
      }
    }
    return undefined
  }

  const keyOf = (node: Node, cls: string) => {
    const base = node.mangledName ?? `${cls}::${node.name}|${node.type?.qualType}`
    return node.kind === 'FunctionDecl' && node.storageClass === 'static' ? `${base}@${file}` : base
  }
  /** A class without a name is known by the type or the member that it is written for. */
  const UNNAMED = /\((?:unnamed|anonymous)[^)]*\)/
  const called = new Map<string, string>()
  const nameless = (nodes: Node[]) => nodes.forEach((n, i) => {
    const next = nodes[i + 1]
    if (n.kind !== 'CXXRecordDecl' || n.name || !next?.name) return
    if (next.kind === 'TypedefDecl' ? next.inner?.some((t) => t.ownedTagDecl?.id === n.id) : next.kind === 'FieldDecl' && UNNAMED.test(next.type!.qualType)) called.set(n.id, next.name)
  })
  const arrayOf = (type: string) => [type.replace(/\s*\[.*$/, ''), [...type.matchAll(/\[(\d*)\]/g)].map((m) => m[1]).join('x')] as const

  /** Walks a node and everything under it. Gives back the functions called there. */
  const walk = (node: Node, scope: Scope): string[] => {
    const at = node.loc ? pass(node.loc) : undefined
    const from = pass(node.range?.begin)
    const to = pass(node.range?.end)
    const here = at ?? from
    if (here.file) files.add(here.file)
    const inner = node.inner ?? []
    if (node.kind === 'CXXRecordDecl') nameless(inner)
    const children = (next: Scope) => inner.flatMap((n) => walk(n, next))
    const record = (list: string, how: Call['how'], place: At) => {
      if (scope.fn) scope.fn.calls.push({ to: list, line: place.line, col: place.col, guard: scope.guard, how })
      return list
    }

    if (node.kind === 'AccessSpecDecl') {
      scope.access = node.access ?? ''
      return []
    }
    if (node.kind === 'CXXRecordDecl' || node.kind === 'ClassTemplateSpecializationDecl' || node.kind === 'ClassTemplatePartialSpecializationDecl') {
      if (node.isImplicit) return []
      const special = node.kind !== 'CXXRecordDecl'
      const args = special ? `<${inner.filter((n) => n.kind === 'TemplateArgument').map((n) => n.type?.qualType ?? String(n.value ?? '')).join(', ')}>` : ''
      const own = node.name ? node.name + args : (called.get(node.id) ?? `(${node.tagUsed} at line ${here.line})`)
      const name = scope.cls && scope.cls !== own ? `${scope.cls}::${own}` : own
      records.set(node.id, name)
      const next: Scope = { cls: name, template: scope.template || (special ? node.name! : ''), instance: special || scope.instance, guard: '', access: node.tagUsed === 'class' ? 'private' : 'public', at: here }
      if (node.completeDefinition) {
        if (ours(here.file) && !facts.classes[name]) {
          facts.classes[name] = {
            name, kind: node.tagUsed ?? '', file: here.file, line: here.line, to: to.line, bases: (node.bases ?? []).map((b) => className(b.type.qualType)),
            fields: [], template: next.template, instance: next.instance,
          }
        }
        children(next)
      }
      return []
    }
    if (node.kind === 'ClassTemplateDecl' || node.kind === 'FunctionTemplateDecl') {
      for (const n of inner) walk(n, { ...scope, template: node.name!, instance: node.kind === 'FunctionTemplateDecl' && n !== inner.find((i) => FUNCTIONS.has(i.kind)) })
      return []
    }
    if (FUNCTIONS.has(node.kind)) {
      const cls = node.kind === 'FunctionDecl' ? '' : ((node.parentDeclContextId && records.get(node.parentDeclContextId)) ?? scope.cls)
      const key = (node.previousDecl && functions.get(node.previousDecl)) || keyOf(node, cls)
      functions.set(node.id, key)
      if (node.isImplicit) {
        implicit.add(key)
        return []
      }
      const type = node.type!.qualType.replace(/ (?:throw\(\)|noexcept)$/, '')
      const params = inner.filter((n) => n.kind === 'ParmVarDecl')
      const body = inner.some((n) => n.kind === 'CompoundStmt')
      let fn = facts.fns[key]
      if (!fn && ours(here.file)) {
        const close = (() => { // the return type ends before the parenthesis that opens the list of parameters
          let depth = 0
          for (let i = type.lastIndexOf(')'); i >= 0; i--) { depth += type[i] === ')' ? 1 : type[i] === '(' ? -1 : 0; if (depth === 0) return i }
          return type.length
        })()
        fn = facts.fns[key] = {
          key, cls, name: node.name!, kind: node.kind.replace(/^CXX|Decl$/g, '').toLowerCase(), type, ret: /Constructor|Destructor/.test(node.kind) ? '' : type.slice(0, close).trim(), params: [],
          static: node.storageClass === 'static' || (node.kind === 'CXXMethodDecl' && /^operator (new|delete)/.test(node.name!)), virtual: false, pure: false, const: / const( noexcept)?$/.test(type), access: scope.cls ? scope.access : '',
          declared: here.file, declaredLine: here.line, file: '', from: 0, to: 0, template: scope.template, instance: scope.instance, calls: [], fields: [], globals: [],
        }
      }
      if (fn) {
        if (node.virtual) fn.virtual = true
        if (node.pure) fn.pure = true
        if (inner.some((n) => n.kind === 'OverrideAttr')) fn.virtual = true
      }
      const owner = fn && body && !fn.file ? fn : undefined
      if (owner) Object.assign(owner, { file: here.file, from: from.line, to: to.line })
      const next: Scope = { ...scope, cls, guard: '', fn: owner }
      const list = params.map((p) => {
        const place = pass(p.loc)
        const begin = pass(p.range?.begin), end = pass(p.range?.end)
        void place
        for (const n of p.inner ?? []) walk(n, { ...next, fn: undefined })
        const whole = p.init ? text(begin, end) : ''
        return { type: p.type!.qualType, name: p.name ?? '', init: p.init ? whole.slice(whole.indexOf('=') + 1).trim() : '' }
      })
      if (fn) {
        if (node.variadic || /\.\.\.\)( const)?$/.test(type)) list.push({ type: '...', name: '', init: '' })
        fn.params = list.map((p, i) => ({ type: p.type, name: (body && p.name) || fn.params[i]?.name || p.name, init: fn.params[i]?.init || p.init }))
      }
      for (const n of inner) if (n.kind !== 'ParmVarDecl') walk(n, next)
      return []
    }
    switch (node.kind) {
      case 'CXXCtorInitializer': {
        const values = inner.flatMap((n) => walk(n, scope))
        if (scope.fn && node.anyInit) made.push([node.anyInit.id, scope.fn.key, initial.get(node) ?? ''])
        return values
      }
      case 'FieldDecl': {
        const cls = scope.cls
        fields.set(node.id, `${cls}.${node.name ?? ''}`)
        const bits = node.isBitfield ? String((inner[0] as Node | undefined)?.value ?? '') : ''
        children({ ...scope, fn: undefined })
        const [spelled, array] = arrayOf(node.type!.qualType)
        const type = node.name ? spelled.replace(/^(struct|union|class) \((unnamed|anonymous).*\)/, `${cls}::${node.name}`) : spelled
        const into = facts.classes[cls]
        if (into && !into.fields.some((f) => f.name === (node.name ?? '') && f.line === here.line)) into.fields.push({ name: node.name ?? '', type, bits, array, static: false, access: scope.access, init: '', made: '', line: here.line })
        return []
      }
      case 'VarDecl': {
        const cls = (node.parentDeclContextId && records.get(node.parentDeclContextId)) ?? (scope.fn ? '' : scope.cls)
        const local = !!scope.fn
        const full = local ? `${scope.fn!.key}/${node.name}` : cls ? `${cls}::${node.name}` : node.storageClass === 'static' ? `${node.name}@${here.file}` : node.name!
        const [type, array] = arrayOf(node.type!.qualType)
        const whole = node.init ? text(from, to) : ''
        const init = !node.init ? '' : node.init === 'c' ? whole.slice(whole.indexOf('=') + 1).trim() : whole.slice(whole.indexOf(node.name!) + node.name!.length).replace(/^(\s*\[[^\]]*\])+/, '').trim()
        if (!local) variables.set(node.id, full)
        if (!local && scope.cls && ours(here.file)) {
          facts.classes[scope.cls]?.fields.push({ name: node.name!, type, bits: '', array, static: true, access: scope.access, init, made: '', line: here.line })
        } else if (ours(here.file) && (local ? node.storageClass === 'static' : node.storageClass !== 'extern' || node.init)) {
          facts.globals[full] ??= { name: cls ? `${cls}::${node.name}` : node.name!, file: here.file, line: here.line, type, array, static: node.storageClass === 'static', init: init.length > 200 ? `${init.slice(0, 200)}...` : init, within: local ? scope.fn!.key : '' }
        }
        if (local || !ours(here.file) || !inner.length) return children(scope)
        // Calls that make a variable of the file run before the program starts.
        const key = `(file scope)@${here.file}`
        const fn = (facts.fns[key] ??= {
          key, cls: '', name: '(file scope)', kind: 'filescope', type: '', ret: '', params: [], static: true, virtual: false, pure: false, const: false, access: '', declared: here.file, declaredLine: 0,
          file: here.file, from: 0, to: 0, template: '', instance: false, calls: [], fields: [], globals: [],
        })
        return children({ ...scope, fn })
      }
      case 'IfStmt': case 'ConditionalOperator': {
        const known = evaluate(inner[0])
        return inner.flatMap((n, i) => {
          const dead = known && known.why && i > 0 && (i === 1) !== !!known.value
          return walk(n, dead ? { ...scope, guard: worse(scope.guard, known.why) } : scope)
        })
      }
      case 'SwitchStmt': {
        const known = evaluate(inner[0])
        if (!known || !known.why) return children(scope)
        walk(inner[0]!, scope)
        const block = inner[1]!
        pass(block.range?.begin)
        pass(block.range?.end)
        let guard: Guard = ''
        for (const n of block.inner ?? []) {
          if (n.kind === 'CaseStmt' || n.kind === 'DefaultStmt') {
            guard = known.why
            for (let c: Node | undefined = n; c; c = c.inner?.find((i) => i.kind === 'CaseStmt' || i.kind === 'DefaultStmt')) {
              if (c.kind === 'CaseStmt' && evaluate(c.inner?.[0])?.value === known.value) guard = ''
            }
          }
          walk(n, { ...scope, guard: worse(scope.guard, guard) })
        }
        return []
      }
      case 'MemberExpr': {
        const values = children(scope)
        const id = node.referencedMemberDecl
        if (id) {
          values.push(record(`#${id}`, 'call', to))
        }
        return values
      }
      case 'DeclRefExpr': {
        const target = node.referencedDecl
        if (!target) return []
        if (target.kind === 'VarDecl') {
          scope.fn?.globals.push(`#${target.id}`)
          return []
        }
        // `Class::Name` begins with the class, and ends with the name. An operator stands where it begins.
        return FUNCTIONS.has(target.kind) ? [record(`#${target.id}`, 'refer', /^operator\W/.test(target.name ?? '') ? here : to)] : []
      }
      case 'CXXConstructExpr': case 'CXXTemporaryObjectExpr': {
        const cls = className(node.type!.qualType)
        const values = perChild(node, inner, scope, here)
        return [...values, record(`!${cls}|${node.ctorType?.qualType ?? ''}`, 'construct', from)]
      }
      case 'CXXNewExpr': {
        const values = children(scope)
        if (node.operatorNewDecl) values.push(record(`#${node.operatorNewDecl.id}`, 'new', from))
        return values
      }
      case 'CXXDeleteExpr': {
        const values = children(scope)
        const type = className(inner[0]?.type?.qualType ?? '')
        values.push(record(`!~${type}`, 'delete', from))
        if (node.operatorDeleteDecl) values.push(record(`#${node.operatorDeleteDecl.id}`, 'delete', from))
        return values
      }
      case 'CXXMemberCallExpr': case 'CallExpr': case 'CXXOperatorCallExpr': case 'BinaryOperator': case 'CompoundAssignOperator':
        return perChild(node, inner, scope, here)
    }
    return children(scope)
  }
  const perChild = (node: Node, inner: Node[], scope: Scope, here: At): string[] => {
    const known = node.opcode === '&&' ? evaluate(inner[0]) : undefined
    const calls = inner.map((n, i) => walk(n, i === 1 && known?.why && !known.value ? { ...scope, guard: worse(scope.guard, known.why) } : scope))
    if (scope.fn && OPERANDS.has(node.kind) && !['&&', '||', ','].includes(node.opcode ?? '') && calls.filter((c) => c.length).length > 1) {
      // The called function itself is not an operand.
      const operands = node.kind.endsWith('CallExpr') ? calls.slice(1) : calls
      if (operands.filter((c) => c.length).length > 1) facts.operands.push({ fn: scope.fn.key, file: here.file, line: here.line, kind: node.opcode ?? node.kind, calls: operands })
    }
    return calls.flat()
  }

  // The text of a constructor's initializers is cut out of the source by their own offsets, before the walk moves on.
  const initial = new Map<Node, string>()
  const offsets = (node: Node | undefined): [number, number] | undefined => {
    const b = node?.range?.begin.expansionLoc ?? node?.range?.begin, e = node?.range?.end.expansionLoc ?? node?.range?.end
    return b?.offset === undefined || e?.offset === undefined ? undefined : [b.offset, e.offset + (e.tokLen ?? 0)]
  }
  const collect = (node: Node, current: { file: string }) => {
    for (const spot of [node.loc, node.range?.begin, node.range?.end]) for (const s of [spot, spot?.spellingLoc, spot?.expansionLoc]) if (s?.file) current.file = s.file
    for (const n of node.inner ?? []) {
      if (n.kind === 'CXXCtorInitializer' && n.anyInit) {
        const cut = offsets(n.inner?.[0])
        const f = current.file
        if (cut && !f.startsWith('/')) {
          if (!texts.has(f)) texts.set(f, readFileSync(join(root, f), 'latin1'))
          initial.set(n, texts.get(f)!.slice(...cut).replace(/\s+/g, ' '))
        }
      }
      collect(n, current)
    }
  }
  collect(tree, { file: '' })

  nameless(tree.inner ?? [])
  for (const n of tree.inner ?? []) walk(n, { cls: '', template: '', instance: false, guard: '', access: '', at: { file: '', line: 0, col: 0, offset: 0, end: 0 } })

  // Now every declaration is known, also of members that are used in their class before they are declared.
  const constructors = new Map<string, string[]>()
  const destructors = new Map<string, string>()
  for (const fn of Object.values(facts.fns)) {
    const plain = fn.cls.replace(/<.*/, '')
    if (fn.kind === 'constructor') for (const c of new Set([fn.cls, plain])) constructors.set(c, [...(constructors.get(c) ?? []), fn.key])
    if (fn.kind === 'destructor') for (const c of new Set([fn.cls, plain])) destructors.set(c, fn.key)
  }
  const resolve = (to: string): string | undefined => {
    if (to.startsWith('#')) return functions.get(to.slice(1))
    if (to.startsWith('!~')) return destructors.get(to.slice(2)) ?? destructors.get(to.slice(2).replace(/<.*/, ''))
    const [cls, type] = to.slice(1).split('|') as [string, string]
    const all = constructors.get(cls) ?? constructors.get(cls.replace(/<.*/, '')) ?? []
    return all.find((key) => facts.fns[key]!.type === type.replace(/ noexcept$/, '')) ?? (all.length === 1 && !/^void \((const )?[\w:<>]+ &&?\)/.test(type) ? all[0] : undefined)
  }
  for (const fn of Object.values(facts.fns)) {
    fn.fields = [...new Set(fn.calls.flatMap(({ to }) => (to.startsWith('#') && fields.has(to.slice(1)) ? [fields.get(to.slice(1))!] : [])))]
    fn.globals = [...new Set([...fn.globals, ...fn.calls.map((c) => c.to)].flatMap((to) => variables.get(to.slice(1)) ?? []))]
    fn.calls = fn.calls.flatMap((c) => { const to = resolve(c.to); return to && !implicit.has(to) ? [{ ...c, to }] : [] })
  }
  for (const each of facts.operands) each.calls = each.calls.map((calls) => calls.flatMap((to) => resolve(to) ?? []))
  facts.operands = facts.operands.filter(({ calls }) => calls.filter((c) => c.length).length > 1)
  for (const [id, by, value] of made) {
    const field = fields.get(id)
    if (!field) continue
    const cut = field.lastIndexOf('.')
    const f = facts.classes[field.slice(0, cut)]?.fields.find((x) => x.name === field.slice(cut + 1))
    if (f && value && value !== facts.fns[by]!.name) f.made += `${f.made ? ' | ' : ''}(${facts.fns[by]!.params.map((p) => p.type).join(', ')}) ${value}`
  }
  facts.files = [...files].filter(ours)
  return facts
}

// ---------------------------------------------------------------------------------------------------- all files

function merge(into: Facts, more: Facts) {
  for (const [key, fn] of Object.entries(more.fns)) {
    const have = into.fns[key]
    if (!have) into.fns[key] = fn
    else if (!have.file && fn.file) {
      into.fns[key] = { ...fn, virtual: fn.virtual || have.virtual, declared: have.declared, declaredLine: have.declaredLine, params: fn.params.map((p, i) => ({ ...p, init: p.init || have.params[i]?.init || '' })) }
    } else if (fn.virtual) have.virtual = true
  }
  for (const [name, c] of Object.entries(more.classes)) {
    const have = into.classes[name]
    if (!have) into.classes[name] = c
    else c.fields.forEach((f, i) => { if (have.fields[i]) have.fields[i].made = [...new Set([...have.fields[i].made.split(' | '), ...f.made.split(' | ')])].filter(Boolean).join(' | ') })
  }
  for (const [name, g] of Object.entries(more.globals)) into.globals[name] ??= g
  into.operands.push(...more.operands)
  into.files.push(...more.files)
}

/** Reads every file that the build compiles. `threads` clangs run side by side; each needs up to 1 GB. */
export async function readAll(root: string, sdl: string, threads = 4): Promise<Facts> {
  const queue = units(root, sdl)
  const order = queue.map((u) => u.file).sort()
  const results = new Map<string, Facts>()
  await Promise.all(Array.from({ length: threads }, () => new Promise<void>((done, fail) => {
    const worker = new Worker(new URL(import.meta.url), { workerData: { root }, resourceLimits: { maxOldGenerationSizeMb: 3000 } })
    const next = () => {
      const unit = queue.shift()
      if (unit) worker.postMessage(unit)
      else void worker.terminate().then(() => done())
    }
    worker.on('message', ({ file, facts }: { file: string; facts: Facts }) => {
      results.set(file, facts)
      next()
    })
    worker.on('error', fail)
    next()
  })))
  const all = empty()
  for (const file of order) merge(all, results.get(file)!)
  all.files = [...new Set([...all.files, ...order])].sort()
  const seen = new Set<string>()
  all.operands = all.operands.filter((each) => { const s = JSON.stringify(each); return !seen.has(s) && seen.add(s) })
  return all
}

if (!isMainThread && workerData?.root) {
  const { root } = workerData as { root: string }
  parentPort!.on('message', (unit: Unit) => {
    execFile('clang++', [...unit.flags, '-w', '-fsyntax-only', '-Xclang', '-ast-dump=json', unit.file], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 29 }, (error, out) => {
      if (error) throw new Error(`clang failed on ${unit.file}: ${error.message.slice(0, 2000)}`)
      parentPort!.postMessage({ file: unit.file, facts: parse(unit, root, JSON.parse(out) as Node) })
    })
  })
}

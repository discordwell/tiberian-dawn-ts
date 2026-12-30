#!/usr/bin/env python3
"""Turns an assembly file of the original, written for TASM in its IDEAL mode, into one for NASM. The instructions stay one to one.

    tasm2nasm.py [-dNAME] FILE.ASM OUT.asm FOLDER...      the folders hold what the file includes, and NAME is defined
"""
import re, sys, os

SIZES = {'byte': 1, 'word': 2, 'dword': 4}
NAMES = {1: 'byte', 2: 'word', 4: 'dword'}
REG = {**{r: 4 for r in 'eax ebx ecx edx esi edi ebp esp'.split()}, **{r: 2 for r in 'ax bx cx dx si di bp sp'.split()}, **{r: 1 for r in 'al ah bl bh cl ch dl dh'.split()}}

class Conv:
    def __init__(s, incdirs, defined=()):
        s.inc = incdirs; s.out = []; s.types = {}; s.fields = {}; s.structs = {}; s.eq = {'pharlap_tnt': '0', **{d.lower(): '1' for d in defined}}; s.glob = set(); s.defd = set()
        s.macros = {}; s.proc = None; s.uniq = 0; s.struc = None; s.skip = []; s.prefix = ''
        s.args = {}; s.locals = {}; s.uses = []; s.pending = False; s.spelling = {}

    def read(s, path):
        lines = open(path, encoding='latin1').read().replace('\x1a', '').splitlines()
        r = []
        for l in lines:
            l = l.split(';')[0].rstrip().replace('\t', ' ')
            if re.match(r'\s*(global|extrn|proc)\b', l, re.I):  # C++ knows these names as they are written
                for n in re.findall(r'\w+', l): s.spelling.setdefault(n.lower(), n)
            l = l.lower()
            if l.strip() == 'end': break
            m = re.match(r'\s*include\s+"?([^"\s]+)"?', l)
            if m:
                f = m.group(1).split('\\')[-1]
                if f == 'profile.inc': continue
                for d in s.inc:
                    c = [x for x in os.listdir(d) if x.lower() == f]
                    if c: r += s.read(os.path.join(d, c[0])); break
                else: raise SystemExit('no include ' + f)
                continue
            if l.strip(): r.append(l.strip())
        return r

    def ev(s, e):
        e = s.expr(e)
        for k in sorted(s.eq, key=len, reverse=True): e = re.sub(r'(?<![\w?])' + re.escape(k) + r'(?![\w?])', '(' + s.eq[k] + ')', e)
        e = re.sub(r'\b([0-9][0-9a-f]*)h\b', lambda m: str(int(m.group(1), 16)), e)
        e = re.sub(r'\b([01]+)b\b', lambda m: str(int(m.group(1), 2)), e)
        return eval(e)

    def expr(s, e):
        e = re.sub(r'\bnot\b', '~', e); e = re.sub(r'\bor\b', '|', e); e = re.sub(r'\band\b', '&', e)
        e = re.sub(r'\boffset\s+', '', e); e = re.sub(r'\bsize\s+(\w+)', r'\1__size', e); e = re.sub(r'\b(near|far)\s+ptr\s+', '', e)
        return e.strip()

    # macros and repeats are unrolled here
    def expand(s, lines):
        i = 0; res = []
        while i < len(lines):
            l = lines[i]
            m = re.match(r'(?:macro\s+(\w+)(.*)|(\w+)\s+macro(.*))$', l)
            if m and l != 'endm':
                name = m.group(1) or m.group(3); par = [p.strip() for p in (m.group(2) or m.group(4) or '').split(',') if p.strip()]
                j = i + 1; body = []
                while lines[j] != 'endm': body.append(lines[j]); j += 1
                s.macros[name] = (par, body); i = j + 1; continue
            m = re.match(r'rept\s+(\w+)', l)
            if m:
                j = i + 1; depth = 1; body = []
                while True:
                    if re.match(r'rept\b', lines[j]): depth += 1
                    if lines[j] == 'endm':
                        depth -= 1
                        if depth == 0: break
                    body.append(lines[j]); j += 1
                for _ in range(int(m.group(1))): res += s.expand(s.fresh(body))
                i = j + 1; continue
            m = re.match(r'(?:(\S+:)\s*)?(\w+)(?:\s+(.*))?$', l)
            if m and m.group(2) in s.macros and m.group(2) != 'use':
                if m.group(1): res.append(m.group(1))
                res += s.expand(s.fresh(s.macros[m.group(2)][1])); i += 1; continue
            res.append(l); i += 1
        return res

    def fresh(s, body):
        loc = [m.group(1) for l in body for m in [re.match(r'local\s+(\w+)$', l)] if m]
        if not loc: return list(body)
        s.uniq += 1; n = s.uniq
        out = []
        for l in body:
            if re.match(r'local\s+\w+$', l): continue
            for x in loc: l = re.sub(r'(?<![\w?])' + x + r'(?!\w)', f'{x}_m{n}', l)
            out.append(l)
        return out

    def lab(s, t):  # ?? and @@ labels belong to their procedure
        return re.sub(r'(?:\?\?|@@)(\w+)', lambda m: f'L_{s.proc or "file"}_{m.group(1)}', t)

    def mem(s, op):
        i = op.index('['); inner = op[i + 1:op.rindex(']')].strip(); size = None
        pre = op[:i].strip()
        m = re.match(r'(byte|word|dword)\b(\s+ptr\b)?\s*', pre + ' ' if pre else inner)
        if m:
            size = SIZES[m.group(1)]
            if not pre: inner = inner[m.end():]
        m = re.search(r'\(\s*(\w+)\s+(\w+)\s*\)\s*\.\s*(\w+)', inner)
        if m:
            st, r, f = m.groups(); size = size or s.fields[(st, f)]
            inner = inner[:m.start()] + f'{r}+{st}_{f}' + inner[m.end():]
        def name(m):
            nonlocal size
            n = m.group(0)
            for t in (s.args, s.locals):
                if n in t:
                    off, sz = t[n]; size = size or sz
                    return f'ebp{off:+d}'
            if n in s.types and not s.proc_label(n): size = size or s.types[n]
            return n
        inner = re.sub(r'(?<![\w?])[a-z_][\w]*', name, s.expr(inner))
        return size, '[' + s.lab(inner) + ']'

    def proc_label(s, n): return False

    def ops(s, t):
        r = []; d = 0; c = ''
        for ch in t:
            if ch == '[': d += 1
            if ch == ']': d -= 1
            if ch == ',' and d == 0: r.append(c.strip()); c = ''
            else: c += ch
        if c.strip(): r.append(c.strip())
        return r

    def instr(s, l):
        m = re.match(r'(rep\w*\s+)?(\w+)\s*(.*)$', l); rep, mn, rest = (m.group(1) or ''), m.group(2), m.group(3)
        if mn == 'retn': return ['ret']
        if mn == 'ret':
            return [f'pop {r}' for r in reversed(s.uses)] + (['mov esp,ebp', 'pop ebp'] if s.frame else []) + ['ret']
        if mn in ('xlat', 'xlatb'): return ['xlatb']
        if mn == 'jcxz': rest = rest.replace('short ', '')  # NASM would take it for a size
        m = re.match(r'call\s+(\w+)\s+c\s*,\s*(.+)$', l)
        if m:
            args = s.ops(m.group(2))
            return [x for a in reversed(args) for x in s.instr(f'push {a}')] + [f'call {m.group(1)}', f'add esp,{4 * len(args)}']
        ops = s.ops(rest); o = []
        regs = [x for x in ops if x in REG]
        for x in ops:
            if '[' in x:
                size, t = s.mem(x)
                need = not regs or mn in ('movzx', 'movsx') or mn in ('shl', 'shr', 'sar', 'rol', 'ror')
                if mn == 'lea': need = False
                o.append((NAMES[size] + ' ' if need and size else '') + t)
            else: o.append(s.lab(s.expr(x)))
        return [f'{rep}{mn} ' + ','.join(o)]

    def data(s, name, kind, val):
        if name: s.types[name] = {'d': {'b': 1, 'w': 2, 'd': 4}[kind[1]]}['d']; s.defd.add(name); s.out.append(f'{name}:')
        m = re.match(r'(\w+)\s+dup\s*\(\s*\?\s*\)', val)
        s.out.append(f' times {m.group(1)} {kind} 0' if m else f' {kind} ' + s.lab(s.expr(val.replace('?', '0') if val.strip() == '?' else val)))

    def flush(s):
        if not s.pending: return
        s.pending = False
        s.defd.add(s.proc); s.out.append(f'{s.proc}:')
        s.frame = bool(s.args or s.locals)
        if s.frame: s.out += [' push ebp', ' mov ebp,esp']
        if s.lsize: s.out.append(f' sub esp,{s.lsize}')
        s.out += [f' push {r}' for r in s.uses]

    def run(s, path):
        for l in s.expand(s.read(path)): s.line(l)
        s.out = [f' {"global" if g in s.defd else "extern"} {g}' for g in sorted(s.glob)] + s.out
        text = '\n'.join(s.out) + '\n section .note.GNU-stack noalloc noexec nowrite progbits\n'
        return re.sub(r'[a-z_]\w*', lambda m: s.spelling.get(m.group(0), m.group(0)) if m.group(0) in s.glob else m.group(0), text)

    def line(s, l):
        # conditions
        m = re.match(r'(ifdef|ifndef|if|else|endif)\b\s*(.*)$', l)
        if m:
            k, c = m.groups()
            if k == 'endif': s.skip.pop()
            elif k == 'else': s.skip[-1] = not s.skip[-1]
            else: s.skip.append({'ifdef': lambda: c not in s.eq, 'ifndef': lambda: c in s.eq, 'if': lambda: not s.ev(c)}[k]())
            return
        if any(s.skip): return
        if s.struc:
            if l.startswith('ends'):
                s.out.append(f'{s.struc}__size equ {s.off}'); s.struc = None; return
            m = re.match(r'(\w+)\s+(d[bwd])\s', l + ' ')
            if m:
                f, k = m.groups(); z = {'db': 1, 'dw': 2, 'dd': 4}[k]
                s.fields[(s.struc, f)] = z; s.out.append(f'{s.struc}_{f} equ {s.off}'); s.off += z
            return
        m = re.match(r'struc\s+(\w+)', l)
        if m: s.struc = m.group(1); s.off = 0; return
        if re.match(r'(ideal|masm|display|p386\w*|p486\w*|p586\w*|model|jumps|locals|end|even|prologue|epilogue|assume|name|want|ends|warn|nowarn)\b', l):
            if l.startswith('ends'): s.out.append(' section .text')
            return
        if l == 'codeseg' or l.startswith('segment'): s.out.append(' section .text'); return
        if l == 'dataseg': s.out.append(' section .data'); return
        m = re.match(r'use\s+(\w+)(?:\s*,\s*(\w+))?', l)
        if m and s.proc is None: s.data(m.group(2), 'dd', m.group(1)); return
        m = re.match(r'(global|extrn|public)\s+(.*)$', l)
        if m:
            for g in m.group(2).split(','):
                g = re.sub(r'^\s*c\s+', '', g.strip()); p = [x.strip() for x in g.split(':')]
                s.glob.add(p[0])
                if len(p) > 1 and p[1] in SIZES: s.types[p[0]] = SIZES[p[1]]
            return
        m = re.match(r'proc\s+(\w+)(.*)$', l) or re.match(r'(\w+)\s+proc\b(.*)$', l)
        if m:
            s.proc = m.group(1); s.args = {}; s.locals = {}; s.lsize = 0; s.pending = True; s.argn = 0; s.frame = False
            u = re.search(r'\buses\b(.*)', m.group(2)); s.uses = re.findall(r'\w+', u.group(1)) if u else []
            s.glob.add(s.proc); return
        if s.pending:
            m = re.match(r'uses\s+(.*)$', l)
            if m: s.uses = re.findall(r'\w+', m.group(1)); return
            m = re.match(r'(arg|local)\s+(\w+)\s*:\s*(\w+)', l)
            if m:
                k, n, t = m.groups()
                if k == 'arg': s.args[n] = (8 + 4 * s.argn, SIZES.get(t, 4)); s.argn += 1  # near ptr is an address
                else: s.lsize += 4; s.locals[n] = (-s.lsize, SIZES[t])
                return
            s.flush()
        if re.match(r'(\w+\s+)?endp\b', l): s.proc = None; s.args = {}; s.locals = {}; s.uses = []; return
        m = re.match(r'(\w+)\s*(?:=|\bequ\b)\s*(.*)$', l)
        if m and not l.startswith('mov'):
            s.eq[m.group(1)] = s.expr(m.group(2))
            if ' ptr ' not in m.group(2): s.out.append(f'{m.group(1)} equ {s.expr(m.group(2))}')  # a name for a variable of the stack is none for NASM
            return
        m = re.match(r'label\s+(\w+)\s+(\w+)', l)
        if m: s.out.append(f'{m.group(1)}:'); s.defd.add(m.group(1)); return
        m = re.match(r'align\s+(\d+)', l)
        if m: s.out.append(f' align {m.group(1)}'); return
        m = re.match(r'(?:([\w?]+)\s+)?(d[bwd])\s+(.*)$', l)
        if m:
            n = m.group(1)
            if n and n.startswith('??'): n = s.lab(n)
            s.data(n, m.group(2), m.group(3)); return
        m = re.match(r'([\w?@]+)\s*:\s*(.*)$', l)
        if m and not re.match(r'(es|cs|ds)$', m.group(1)):
            s.out.append(s.lab(m.group(1)) + ':'); s.defd.add(m.group(1))
            if m.group(2): s.line(m.group(2))
            return
        s.out += [' ' + x for x in s.instr(l)]

if __name__ == '__main__':
    defined = [a[2:] for a in sys.argv[1:] if a.startswith('-d')]
    src, dst, *incs = [a for a in sys.argv[1:] if not a.startswith('-d')]
    t = Conv(incs, defined).run(src)
    open(dst, 'w').write(' bits 32\n' + t)

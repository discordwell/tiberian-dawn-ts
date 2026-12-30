// Holds the drawing in src/browser against the original's own assembly, by chance: the same call on the same page of random pixels, and every byte
// of it has to be the same afterwards, also outside of the view port.
//
//   node tools/original/picture/drawing.ts build/original/drawing/drawing
//     --cases 20000        of each function
//     --seed 1
//     --only frame,text    these functions
//
// build.sh builds the program (its variant `drawing`).

import { spawnSync } from 'node:child_process'
import { parseArgs } from 'node:util'
import { Interpolate_2X_Scale, Linear_Blit_To_Linear, Linear_Scale_To_Linear } from '../../../src/browser/blit.ts'
import { Buffer_Frame_To_Page, SHAPE_CENTER, SHAPE_FADING, SHAPE_GHOST, SHAPE_PREDATOR, SHAPE_TRANS, Shapes } from '../../../src/browser/blit-keyfbuf.ts'
import {
  Buffer_Clear, Buffer_Draw_Line, Buffer_Fill_Rect, Buffer_Get_Pixel, Buffer_Put_Pixel, Buffer_Remap, Buffer_To_Buffer, Buffer_To_Page, Clip_Rect, Confine_Rect, Fat_Put_Pixel,
} from '../../../src/browser/drawbuff.ts'
import { Buffer_Print, Font, Set_Font_Palette_Range } from '../../../src/browser/drawbuff-font.ts'
import { Buffer_Draw_Stamp_Clip } from '../../../src/browser/drawbuff-stamp.ts'
import { Build_Fading_Table, Conquer_Build_Fading_Table } from '../../../src/browser/remap.ts'
import { GraphicBufferClass, GraphicViewPortClass } from '../../../src/browser/screen.ts'

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { cases: { type: 'string', default: '20000' }, seed: { type: 'string', default: '1' }, only: { type: 'string' } },
})
const program = positionals[0]
if (!program) throw new Error('which program? build.sh makes it')

let state = Number(values.seed) >>> 0
/** A number from low to high, both included. */
function Pick(low: number, high: number): number {
  state = (Math.imul(state, 1664525) + 1013904223) >>> 0
  return low + Math.floor((state / 2 ** 32) * (high - low + 1))
}
const Chance = (part: number) => Pick(1, 100) <= part
function Bytes(count: number, high = 255): Uint8Array {
  if (high !== 255) return Uint8Array.from({ length: count }, () => Pick(0, high))
  const words = new Int32Array((count + 3) >> 2)
  let word = Pick(1, 2 ** 32 - 1) | 1
  for (let i = 0; i < words.length; i++) {
    word ^= word << 13
    word ^= word >>> 17
    word ^= word << 5
    words[i] = word
  }
  return new Uint8Array(words.buffer, 0, count)
}
/** Pixels as shapes have them: runs of nothing, and of a few colors. */
function Pixels(count: number): Uint8Array {
  const pixels = new Uint8Array(count)
  const colors = Bytes(Pick(1, 6))
  const holes = Pick(0, 100)
  for (let at = 0; at < count; ) {
    const color = Chance(holes) ? 0 : Chance(20) ? Pick(0, 255) : colors[Pick(0, colors.length - 1)]
    for (let run = Pick(1, Chance(30) ? 40 : 4); run > 0 && at < count; run--) pixels[at++] = color
  }
  return pixels
}

interface Case {
  numbers: number[]
  buffers: Uint8Array[]
  /** Does the same in TypeScript, on copies of the buffers. Returns what the original returns. */
  ours: (buffers: Uint8Array[]) => number | void
}

/** Around a page are some lines more, so that whoever draws outside of it is caught. */
const MARGIN = 8

class Page {
  readonly pixels: Uint8Array
  readonly port: number[]
  readonly width: number
  readonly height: number

  constructor(width = Pick(5, 90), height = Pick(1, 60)) {
    this.width = width
    this.height = height
    const xadd = Chance(30) ? 0 : Pick(1, 30)
    const bpr = width + xadd
    this.pixels = Bytes(bpr * (height + 2 * MARGIN))
    this.port = [bpr * MARGIN, width, height, xadd]
  }

  View(pixels: Uint8Array): GraphicViewPortClass {
    const [offset, width, height, xadd] = this.port
    const view = new GraphicViewPortClass()
    view.Buffer = pixels
    view.Offset = offset
    view.Width = width
    view.Height = height
    view.XAdd = xadd
    return view
  }

  /** A place in or around the page, often just at an edge. */
  X = () => Place(this.width)
  Y = () => Place(this.height)
}

function Place(size: number): number {
  if (Chance(25)) return [-1, 0, 1, size - 1, size, size + 1][Pick(0, 5)]
  return Chance(60) ? Pick(0, size - 1) : Pick(-size - 5, 2 * size + 5)
}
const Size = (size: number) => (Chance(20) ? [1, size, size + 1][Pick(0, 2)] : Pick(1, Math.ceil(size * 1.4)))
const Rect = (page: Page): [number, number, number, number] => [page.X(), page.Y(), Size(page.width), Size(page.height)]

/** A function of the page, with some numbers. */
const Simple = (draw: (view: GraphicViewPortClass, numbers: number[]) => number | void, choose: (page: Page) => number[]) => (): Case => {
  const page = new Page()
  const numbers = choose(page)
  return { numbers: [...page.port, ...numbers], buffers: [page.pixels], ours: ([pixels]) => draw(page.View(pixels), numbers) }
}

function TwoPages(scale: boolean): () => Case {
  return () => {
    const from = new Page()
    const same = Chance(40)
    const to = same ? from : new Page()
    const rect = Rect(from)
    const place = [to.X(), to.Y()] as const
    const size = [Size(to.width), Size(to.height)] as const
    const trans = Pick(0, 1)
    const remap = Chance(50) ? Bytes(256) : new Uint8Array(0)
    return {
      numbers: [...from.port, ...to.port, rect[0], rect[1], ...place, rect[2], rect[3], ...(scale ? size : []), trans],
      buffers: [from.pixels, same ? new Uint8Array(0) : to.pixels, ...(scale ? [remap] : [])],
      ours: ([source, dest, table]) => {
        const src = from.View(source)
        const dst = to.View(same ? source : dest)
        if (scale) Linear_Scale_To_Linear(src, dst, rect[0], rect[1], ...place, rect[2], rect[3], ...size, trans !== 0, table.length > 0 ? table : null)
        else Linear_Blit_To_Linear(src, dst, rect[0], rect[1], ...place, rect[2], rect[3], trans !== 0)
      },
    }
  }
}

function Rectangle(change: (rect: { x: number; y: number; w: number; h: number }, width: number, height: number) => number): () => Case {
  return () => {
    const [width, height] = [Pick(1, 60), Pick(1, 60)]
    const rect = Int32Array.of(Place(width), Place(height), Size(width), Size(height))
    return {
      numbers: [width, height],
      buffers: [new Uint8Array(rect.buffer)],
      ours: ([bytes]) => {
        const at = new Int32Array(bytes.buffer)
        const changed = { x: at[0], y: at[1], w: at[2], h: at[3] }
        const result = change(changed, width, height)
        // What lies wholly outside is not drawn, so what is left of it does not matter
        at.set([changed.x, changed.y, changed.w, changed.h])
        return result
      },
    }
  }
}

/** An icon set with a header, icons, the list of those that have holes, and a map. */
function Stamp(): Case {
  const page = new Page()
  const [size, count, places] = [Chance(80) ? 24 : 4 * Pick(1, 8), Pick(1, 6), Pick(1, 12)]
  const [icons, trans, map] = [32, 32 + size * size * count, 32 + size * size * count + count]
  const set = new Uint8Array(map + places)
  const header = new DataView(set.buffer)
  header.setUint16(0, size, true)
  header.setUint16(2, size, true)
  header.setUint16(4, count, true)
  header.setUint32(12, icons, true)
  header.setUint32(24, trans, true)
  header.setUint32(28, map, true)
  set.set(Pixels(size * size * count), icons)
  set.set(Bytes(count, 1), trans)
  for (let place = 0; place < places; place++) set[map + place] = Chance(90) ? Pick(0, count - 1) : Pick(count, 255)
  const [x, y] = [Pick(0, page.width - 1), Pick(0, page.height - 1)]
  const window = [x, y, Pick(1, page.width - x), Pick(1, page.height - y)] as const
  const place = [Pick(0, places - 1), Place(window[2]), Place(window[3])] as const
  const remap = Chance(40) ? Bytes(256) : new Uint8Array(0)
  if (remap.length > 0) for (let hole = Pick(0, 100); hole > 0; hole--) remap[Pick(0, 255)] = 0
  return {
    numbers: [...page.port, ...place, ...window],
    buffers: [page.pixels, set, remap],
    ours: ([pixels, data, table]) => Buffer_Draw_Stamp_Clip(page.View(pixels), data, ...place, table.length > 0 ? table : null, ...window),
  }
}

/** A font with a few characters, and a text of them. */
function Text(): Case {
  const page = new Page(Pick(10, 200), Pick(4, 60))
  const maxheight = Pick(1, 12)
  const font = new Uint8Array(8000)
  const view = new DataView(font.buffer)
  const [info, offsets, widths, heights] = [16, 32, 32 + 512, 32 + 512 + 256]
  view.setUint16(4, info, true)
  view.setUint16(6, offsets, true)
  view.setUint16(8, widths, true)
  view.setUint16(12, heights, true)
  font[info + 4] = maxheight
  let data = heights + 512
  for (let char = 1; char < 256; char += char < 8 ? 1 : Pick(1, 60)) {
    const width = Pick(1, 12)
    const top = Pick(0, maxheight)
    const height = Pick(0, maxheight - top)
    font[widths + char] = width
    font[heights + char * 2] = top
    font[heights + char * 2 + 1] = height
    view.setUint16(offsets + char * 2, data, true)
    for (let count = ((width + 1) >> 1) * height; count > 0; count--) font[data++] = Chance(30) ? 0 : Pick(0, 255)
  }
  // The assembly counts down a width in a byte, so a character without one would never end
  const chars = [...Array(255).keys()].map((char) => char + 1).filter((char) => font[widths + char] > 0)
  const text = Uint8Array.from({ length: Pick(0, 30) }, () => (Chance(8) ? [10, 13][Pick(0, 1)] : chars[Pick(0, chars.length - 1)]))
  const place = [Pick(-3, page.width), Pick(-3, page.height), Pick(0, 255), Chance(50) ? 0 : Pick(0, 255)] as const
  const [xspacing, yspacing, start, end] = [Pick(-1, 2), Pick(maxheight > 1 ? -1 : 0, 2), Pick(0, 15), Pick(0, 15)]
  const colors = Bytes(16)
  return {
    numbers: [...page.port, ...place, xspacing, yspacing, start, end],
    buffers: [page.pixels, font, Uint8Array.of(...text, 0), colors],
    ours: ([pixels, face, string, palette]) => {
      Font.FontPtr = face
      Font.FontXSpacing = xspacing
      Font.FontYSpacing = yspacing
      Set_Font_Palette_Range([...Array(16).keys()], 0, 15)
      Set_Font_Palette_Range(palette, start, end)
      return Buffer_Print(page.View(pixels), String.fromCharCode(...string), ...place)
    },
  }
}

/** All that the game asks for, and the same without holes. The original has more, which nobody calls, and some of that crashes. */
const EFFECTS = [0, SHAPE_GHOST, SHAPE_FADING, SHAPE_GHOST | SHAPE_FADING, SHAPE_PREDATOR]

function Frame(): Case {
  const page = new Page()
  const [w, h] = [Size(page.width), Size(page.height)]
  const flags = EFFECTS[Pick(0, EFFECTS.length - 1)] | (Chance(85) ? SHAPE_TRANS : 0) | (Chance(50) ? SHAPE_CENTER : 0)
  const place = [page.X(), page.Y()] as const
  // The predator looks at the line below, and what lies behind the page is not the same for both
  const predoffset = Pick(-300, 300)
  const [count, big] = [Pick(1, 3), Pick(0, 1)]
  // What it was drawn with before: another drawing keeps its notes for the same effects, and does not use them for others
  const before = big && Chance(50) ? EFFECTS[Pick(0, 3)] | SHAPE_TRANS : -1
  const tables = Pick(1, 5)
  const ghost = new Uint8Array(256 + 256 * tables).fill(255, 0, 256)
  ghost.set(Bytes(256 * tables), 256)
  for (let colors = Pick(0, 200); colors > 0; colors--) ghost[Pick(0, 255)] = Pick(0, tables - 1)
  return {
    numbers: [...page.port, ...place, w, h, flags, count, predoffset, big, before],
    buffers: [page.pixels, Pixels(w * h), ghost, Bytes(256)],
    ours: ([pixels, source, translucent, fading]) => {
      Shapes.UseBigShapeBuffer = big !== 0
      if (before >= 0) Buffer_Frame_To_Page(...place, w, h, source, page.View(pixels.slice()), before, translucent, fading, 1, 0)
      Buffer_Frame_To_Page(...place, w, h, source, page.View(pixels), flags, translucent, fading, count, predoffset)
    },
  }
}

function Table(build: (palette: Uint8Array, dest: Uint8Array, color: number, frac: number) => void): () => Case {
  return () => {
    const numbers = [Pick(0, 255), Pick(0, 300)] as const
    return { numbers: [...numbers], buffers: [Bytes(768, Chance(80) ? 63 : 8), new Uint8Array(256)], ours: ([palette, dest]) => build(palette, dest, ...numbers) }
  }
}

function Double(): Case {
  const [width, height] = [2 * Pick(2, 40), Pick(1, 20)]
  const pitch = 2 * width + Pick(0, 20)
  const page = Bytes(pitch * 2 * height)
  return {
    numbers: [height, width, pitch * 2],
    // It reads two pixels behind the last one, and does not use them
    buffers: [Bytes(width * height + 2), page, Bytes(65536)],
    ours: ([source, dest, table]) => {
      const to = new GraphicViewPortClass(new GraphicBufferClass(pitch, height * 2, dest), 0, 0, 2 * width, height * 2)
      Interpolate_2X_Scale(new GraphicBufferClass(width, height, source), to, table)
    },
  }
}

const Color = () => Pick(0, 255)

/** In the order of the numbers in drawing.cpp. */
const FUNCTIONS: Record<string, () => Case> = {
  putpixel: Simple((view, [x, y, color]) => Buffer_Put_Pixel(view, x, y, color), (page) => [page.X(), page.Y(), Color()]),
  getpixel: Simple((view, [x, y]) => Buffer_Get_Pixel(view, x, y), (page) => [page.X(), page.Y()]),
  clear: Simple((view, [color]) => Buffer_Clear(view, color), () => [Color()]),
  fill: Simple((view, [x1, y1, x2, y2, color]) => Buffer_Fill_Rect(view, x1, y1, x2, y2, color), (page) => [page.X(), page.Y(), page.X(), page.Y(), Color()]),
  line: Simple((view, [x1, y1, x2, y2, color]) => Buffer_Draw_Line(view, x1, y1, x2, y2, color), (page) => [page.X(), page.Y(), page.X(), page.Y(), Color()]),
  remap: () => {
    const page = new Page()
    const rect = Rect(page)
    const buffers = [page.pixels, Chance(95) ? Bytes(256) : new Uint8Array(0)]
    return { numbers: [...page.port, ...rect], buffers, ours: ([pixels, table]) => Buffer_Remap(page.View(pixels), ...rect, table.length > 0 ? table : null) }
  },
  tobuffer: () => {
    const page = new Page()
    const rect = Rect(page)
    const size = rect[2] * rect[3]
    const told = Chance(90) ? size : Pick(0, size)
    return { numbers: [...page.port, ...rect, told], buffers: [page.pixels, Bytes(size)], ours: ([pixels, buff]) => Buffer_To_Buffer(page.View(pixels), ...rect, buff, told) }
  },
  topage: () => {
    const page = new Page()
    const rect = Rect(page)
    return { numbers: [...page.port, ...rect], buffers: [page.pixels, Bytes(rect[2] * rect[3])], ours: ([pixels, buff]) => Buffer_To_Page(...rect, buff, page.View(pixels)) }
  },
  blit: TwoPages(false),
  scale: TwoPages(true),
  clip: Rectangle(Clip_Rect),
  confine: Rectangle(Confine_Rect),
  stamp: Stamp,
  text: Text,
  frame: Frame,
  fading: Table(Build_Fading_Table),
  shadow: Table(Conquer_Build_Fading_Table),
  fatpixel: Simple(
    (view, [x, y, color, size]) => Fat_Put_Pixel(x, y, color, size, view),
    (page) => [page.X(), page.Y(), Color(), Pick(0, MARGIN)],
  ),
  double: Double,
}

/** How many calls the program gets at once. */
const BATCH = 1000

function Run(number: number, cases: Case[]): Buffer {
  const parts: Uint8Array[] = []
  for (const { numbers, buffers } of cases) {
    parts.push(new Uint8Array(Int32Array.of(number, numbers.length, buffers.length, ...numbers).buffer))
    for (const buffer of buffers) parts.push(new Uint8Array(Int32Array.of(buffer.length).buffer), buffer)
  }
  const { stdout, status, signal } = spawnSync(program, { input: Buffer.concat(parts), maxBuffer: 2 ** 30 })
  if (status !== 0) throw new Error(`the original's program ended with ${signal ?? status}`)
  return stdout
}

let failed = 0
const only = values.only?.split(',')
for (const [number, [name, make]] of Object.entries(FUNCTIONS).entries()) {
  if (only && !only.includes(name)) continue
  // A table takes as long as many pictures
  const count = Math.ceil(Number(values.cases) / (name === 'fading' || name === 'shadow' ? 10 : 1))
  let wrong = 0
  let changed = 0
  let first = ''
  for (let done = 0; done < count; done += BATCH) {
    const cases = Array.from({ length: Math.min(BATCH, count - done) }, make)
    const theirs = Run(number, cases)
    let at = 0
    for (const { numbers, buffers, ours } of cases) {
      const copies = buffers.map((buffer) => buffer.slice())
      const result = ours(copies) ?? 0
      const wanted = theirs.readInt32LE(at)
      at += 4
      let same = result === wanted
      let how = same ? '' : `it returns ${result} and not ${wanted}`
      for (const [index, copy] of copies.entries()) {
        const bytes = theirs.subarray(at, (at += copy.length))
        if (!bytes.equals(buffers[index])) changed++
        if (bytes.equals(copy)) continue
        same = false
        const place = copy.findIndex((byte, i) => byte !== bytes[i])
        how ||= `byte ${place} of buffer ${index} is ${copy[place]} and not ${bytes[place]}`
      }
      if (!same && wrong++ === 0) first = `numbers ${numbers.join(' ')}: ${how}`
    }
  }
  if (wrong > 0) failed++
  console.log(`${name}: ${wrong} of ${count} differ, ${changed} buffers changed${first && `\n  ${first}`}`)
}
process.exitCode = failed > 0 ? 1 : 0

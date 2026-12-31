/*
**	Command & Conquer(tm)
**	Copyright 2025 Electronic Arts Inc.
**
**	This program is free software: you can redistribute it and/or modify
**	it under the terms of the GNU General Public License as published by
**	the Free Software Foundation, either version 3 of the License, or
**	(at your option) any later version.
**
**	This program is distributed in the hope that it will be useful,
**	but WITHOUT ANY WARRANTY; without even the implied warranty of
**	MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
**	GNU General Public License for more details.
**
**	You should have received a copy of the GNU General Public License
**	along with this program.  If not, see <http://www.gnu.org/licenses/>.
*/

// Translated to TypeScript and changed: SAVELOAD.CPP. The original writes its memory, object by object. This has the same effect in another way.
//
// Everything that all.ts exports is walked: heaps, single objects, tables, static fields of classes, and what they refer to. So a new field, class or
// global is in a saved game without a line here. What the walk cannot write is an error of Save_Game, and test/engine/saveload.test.ts finds what it
// cannot see: variables that a file keeps to itself.
//
// Some objects are always there: what exists before the first game, and the places of the heaps. A reference to one is written as its place, and
// loading fills it where it is. All others are written where the first reference to them stands, and loading makes them anew.

import { MixFileClass } from '../formats/mixfile.ts'
import * as Engine from './all.ts'
import {
  Clear_Scenario, DoList, FootClass, Frame, G, GAME_NORMAL, HOUSE_BAD, HOUSE_GOOD, HOUSE_JP, HOUSE_NONE, HouseTriggers, MAP_CELL_TOTAL, Map as TheMap,
  OVERLAY_NONE, Options, OutList, SCEN_PLAYER_GDI, SCEN_PLAYER_JP, SCEN_PLAYER_NOD, SDLG_NONE, SMUDGE_NONE, Seed_Random, Set_Frame, Set_Scenario_Name,
  Set_System_Ticks, SoundQueue, TEMPLATE_NONE, TFixedIHeapClass, THEATER_NONE, Triggers, type CellClass,
} from './all.ts'

/** What does not belong to a game, by its place. Loading leaves it as it is. */
export const LEFT_OUT: Readonly<Record<string, string>> = {
  SystemStrings: 'CONQUER.ENG, which Init_Game loads',
  FrameTimer: 'how long the last tick is shown',
  Options: 'what the player has set, which CONQUER.INI keeps',
  Theme: 'the song that plays',
  'ThemeClass._themes': 'the songs, and which of them the player has',
  SoundQueue: 'sounds and films that are about to start',
  'Keyboard.MouseX': 'the mouse now',
  'Keyboard.MouseY': 'the mouse now',
  'Keyboard.Held': 'the keys now',
  'Keyboard.Written': 'the keys now',
  'Keyboard.Buffer': 'the keys now',
  'Keyboard.Head': 'the keys now',
  'Keyboard.Tail': 'the keys now',
  'GadgetClass.ColorScheme': 'the colours of the buttons, which the drawing sets',
  'GadgetClass.LastList': 'the dialog in which the player saves or loads',
  'GadgetClass.StuckOn': 'the dialog in which the player saves or loads',
  'GadgetClass.Focused': 'the dialog in which the player saves or loads',
  'G.TheaterData': 'the MIX file of the theater, which Init_Theater opens',
  'G.TheaterIcons': 'the MIX file of the theater, which Init_Theater opens',
  'G.ScreenWidth': 'the screen',
  'G.ScreenHeight': 'the screen',
  'G.SampleType': 'whether there is sound',
  'G.GameInFocus': 'the window',
  'G.SpecialDialog': 'the dialog in which the player saves or loads',
  MPlayerScore: 'the battles since the program started',
  'G.MPlayerNumScores': 'the battles since the program started',
  'G.MPlayerCurGame': 'the battles since the program started',
}

const Is_In = (list: Readonly<Record<string, string>>, path: string): boolean => Object.keys(list).some((name) => path === name || path.startsWith(`${name}.`))

/** Another version of the program may still have saved it. */
const Is_Left_Out = (path: string): boolean => Is_In(LEFT_OUT, path)

/**
 * What the original does not write. When the player loads a game there, all this stays as it is in the game that he leaves, and so it does here. The numbers
 * of the teams are 0 then, since Clear_Scenario comes first, although the teams come back.
 */
const LOST: Readonly<Record<string, string>> = {
  RandomState: 'the random numbers go on, so a battle that is fought again may end otherwise',
  'TeamClass.Number': 'how many teams of each type there are: the computer sends more than it should, and when one of the old ones is gone none of its type any more',
  'TeamClass.Success': 'nobody asks for it',
  'G.SabotagedType': 'what the sixth mission of GDI leaves to the seventh',
  'G.TempleIoned': 'how the temple fell, which decides the last film',
  CrateTimer: 'crates that come by themselves, which no mission has',
  'G.CrateCount': 'the same',
  'G.CrateMaker': 'the same',
  AnimTypeClass: 'how many pictures a fire has, which the game counts when it makes the first of its type',
  OutList: 'orders that were just given',
  DoList: 'orders that were just given',
  SystemTicks: 'the clock',
  'ScrollClass.Counter': 'counts by the clock',
  'MouseClass.Timer': 'counts by the clock',
  HelpClass: 'the text beside the pointer, and the cells under it',
  'DisplayClass.CellRedraw': 'the cells that are to be drawn',
  'RadarClass.FullRedraw': 'whether the radar is to be drawn',
  ScrollStatics: 'where the view last scrolled to',
  MouseCursor: 'the pointer on the screen',
  'DisplayClass.TacButton': 'a button',
  'PowerClass.PowerButton': 'a button',
  'RadarClass.RadarButton': 'a button',
  'SidebarClass.Repair': 'a button',
  'SidebarClass.Upgrade': 'a button',
  'SidebarClass.Zoom': 'a button',
  'SidebarClass.Background': 'a button',
  'StripClass.UpButton': 'a button',
  'StripClass.DownButton': 'a button',
  'StripClass.SelectButton': 'a button',
}

/** The variables that a file exports: another one cannot assign to them. Any that is not here or in LEFT_OUT is an error once it has changed. */
export const VARIABLES: Readonly<Record<string, (value: number) => void>> = { Frame: Set_Frame, SystemTicks: Set_System_Ticks }

/** A list starts with a word that says what it is: see Writer.Value and Reader.Value. */
type Stored = null | boolean | number | string | Stored[] | { [key: string]: Stored }
type Named = { [key: string]: Stored }

interface SavedGame {
  Variables: Record<string, number>
  /** The only setting of the player that is a rule of the game. The original does not save it, and then goes on at the speed that is set now. */
  GameSpeed: number
  Theater: number
  /** The MIX files that hold pictures to which the game refers, and their size. */
  Files: Record<string, number>
  /** The fields of each class, in the order in which its objects are written. */
  Classes: Record<string, string[]>
  /** What was there before the first game and has changed since: the elements of a list, or the fields of an object. */
  Fixed: [path: string, content: Stored[] | Named][]
  Heaps: [path: string, active: number[], places: [place: number, fields: Stored[]][]][]
}

type Heap = TFixedIHeapClass<object>
type Fields = Record<string, unknown>
type View = Uint8Array | Int32Array
const Views = { Int8Array, Uint8Array, Int16Array, Uint16Array, Int32Array, Uint32Array } as unknown as Readonly<Record<string, new (buffer: ArrayBuffer, offset: number, length: number) => View>>

/** What the engine exports, as it was before the first game. */
let Exports: Readonly<Fields> | null = null
/** The objects that are always there, by the names that lead to them, and the reverse. Those in a heap are not among them. */
const At = new Map<string, object>()
const Places = new Map<object, string>()
/** What was in them before the first game. Only those of which something is saved are here. */
const Start = new Map<string, string>()
const Heaps = new Map<string, Heap>()
/** The name of a class by its prototype, and the reverse. A bundler may change `constructor.name`, but not the name of an export. */
const Names = new Map<object, string>()
const Classes = new Map<string, new () => object>()

/** Init_Game calls this before all else. */
export function Remember_Start(): void {
  if (Exports !== null) return
  Exports = { ...Engine }
  for (const [name, value] of Object.entries(Exports)) {
    if (typeof value !== 'function' || !value.prototype) continue
    Names.set(value.prototype, name)
    Classes.set(name, value as new () => object)
  }
  // Broad before deep, so that an export is always known by its own name.
  const found = Object.entries(Exports)
  for (const [path, value] of found) found.push(...Find(value, path))
  const writer = new Writer(Known_Places(), new Map())
  for (const path of Start.keys()) Start.set(path, writer.Fixed(At.get(path)!, path))
}

const Known_Places = (): Map<object, string> => new Map(Array.from(Places, ([object, path]) => [object, `["at",${JSON.stringify(path)}]`]))

/** Notes an object that is always there. Returns what it holds. */
function Find(value: unknown, path: string): [path: string, value: unknown][] {
  if (value === null || (typeof value !== 'object' && typeof value !== 'function') || Places.has(value)) return []
  // A function without fields is no state.
  if (typeof value === 'function' && Keys_Of(value, path).length === 0) return []
  Places.set(value, path)
  At.set(path, value)
  if (path in LEFT_OUT) return []
  if (value instanceof TFixedIHeapClass) {
    Heaps.set(path, value)
    return []
  }
  Start.set(path, '')
  // A Map, a Set or an object of a class that is not exported keeps something that its fields do not show.
  const prototype: object | null = typeof value === 'function' || Array.isArray(value) || ArrayBuffer.isView(value) ? null : Object.getPrototypeOf(value)
  if (prototype !== null && prototype !== Object.prototype && !Names.has(prototype)) throw new Error(`A saved game cannot hold ${path}: all.ts does not export its class. If it is no state of a game, say so in LEFT_OUT of saveload.ts`)
  if (ArrayBuffer.isView(value)) {
    Places.set(value.buffer, `${path}.buffer`)
    At.set(`${path}.buffer`, value.buffer)
    return []
  }
  return Keys_Of(value, path).map((key) => [`${path}.${key}`, (value as Fields)[key]])
}

/** The fields of an object that is always there. A class has its functions among them, which are no state. */
const Keys_Of = (object: object, path: string): string[] =>
  Object.keys(object).filter((key) => !(`${path}.${key}` in LEFT_OUT) && (typeof object !== 'function' || typeof (object as unknown as Fields)[key] !== 'function'))

// Page: test/engine/saveload.test.ts
class Writer {
  readonly Classes: SavedGame['Classes'] = {}
  readonly Files: SavedGame['Files'] = {}
  /** What is written of the objects that are always there. */
  private readonly Known: ReadonlyMap<object, string>
  private readonly InFile: ReadonlyMap<ArrayBufferLike, { Name: string; Size: number; Offset: number }>
  /** The objects that are written, by the order in which that began. */
  private readonly Written = new Map<object, number>()
  /** The names that lead to what is being written. */
  private readonly Path: (string | number)[] = []

  constructor(known: Writer['Known'], in_file: Writer['InFile']) {
    this.Known = known
    this.InFile = in_file
  }

  private Refuse(why: string): never {
    throw new Error(`A saved game cannot hold ${this.Path.join('.')}: ${why}. If it is no state of a game, say so in LEFT_OUT of saveload.ts`)
  }

  private Value(value: unknown, key: string | number): string {
    if (value === null) return 'null'
    if (typeof value === 'boolean' || (typeof value === 'number' && Number.isFinite(value))) return String(value)
    if (typeof value === 'string') return JSON.stringify(value)
    if (value === undefined) return '["undefined"]'
    this.Path.push(key)
    if (typeof value !== 'object') this.Refuse(`it is ${String(value).slice(0, 80)}`)
    const text = this.Reference(value)
    this.Path.pop()
    return text
  }

  private Reference(object: object): string {
    const place = this.Known.get(object)
    if (place !== undefined) return place
    const number = this.Written.get(object)
    if (number !== undefined) return `["again",${number}]`
    this.Written.set(object, this.Written.size)

    if (Array.isArray(object)) return `["list"${After(this.List(object))}]`
    if (object instanceof ArrayBuffer) return `["bytes"${After(new Uint8Array(object).join())}]`
    if (ArrayBuffer.isView(object)) {
      const file = this.InFile.get(object.buffer)
      if (file !== undefined) {
        this.Files[file.Name] = file.Size
        return `["file","${file.Name}",${object.byteOffset - file.Offset},${object.byteLength}]`
      }
      const view = object as View
      if (!(view[Symbol.toStringTag] in Views)) this.Refuse('Views does not have its type')
      return `["view","${view[Symbol.toStringTag]}",${this.Value(view.buffer, 'buffer')},${view.byteOffset},${view.length}]`
    }
    const prototype: object = Object.getPrototypeOf(object)
    if (prototype === Object.prototype) return this.Named(object, Object.keys(object))
    const name = Names.get(prototype) ?? this.Refuse('all.ts does not export its class')
    return `["new","${name}"${After(this.Instance(object, name))}]`
  }

  private List(list: readonly unknown[]): string {
    // The names of fields come behind the numbers.
    const last = Object.keys(list).at(-1)
    if (last !== undefined && !(Number(last) < list.length)) this.Refuse(`it is a list with the field ${last}`)
    let text = ''
    for (let index = 0; index < list.length; index++) text += (index === 0 ? '' : ',') + this.Value(list[index], index)
    return text
  }

  private Named(object: object, keys: readonly string[]): string {
    return `{${keys.map((key) => `${JSON.stringify(key)}:${this.Value((object as Fields)[key], key)}`).join()}}`
  }

  private Instance(object: object, name: string): string {
    const keys = Object.keys(object)
    const fields = (this.Classes[name] ??= keys)
    let text = ''
    for (let index = 0; index < Math.max(keys.length, fields.length); index++) {
      const key = keys[index]
      if (key !== fields[index]) this.Refuse(`not every ${name} has the field ${fields[index] ?? key}`)
      text += (index === 0 ? '' : ',') + this.Value((object as Fields)[key], key)
    }
    return text
  }

  /** What is in an object that is always there. */
  Fixed(object: object, path: string): string {
    this.Path.splice(0, Infinity, path)
    if (ArrayBuffer.isView(object)) return `[${(object as View).join()}]`
    return Array.isArray(object) ? `[${this.List(object)}]` : this.Named(object, Keys_Of(object, path))
  }

  Place(object: object, path: string, id: number): string {
    this.Path.splice(0, Infinity, path, id)
    return `[${this.Instance(object, Names.get(Object.getPrototypeOf(object))!)}]`
  }
}

/** The rest of a list that has begun. */
const After = (values: string): string => (values === '' ? '' : `,${values}`)

/** The whole game as text. Load_Game takes it, in this program or in another run of it with the same data. */
export function Save_Game(): string {
  if (Exports === null) throw new Error('Init_Game has not run')
  for (const [name, value] of Object.entries(Engine)) {
    if (value !== Exports[name] && !(name in VARIABLES) && !(name in LEFT_OUT)) throw new Error(`A saved game does not hold the variable ${name}. It belongs into VARIABLES or LEFT_OUT of saveload.ts`)
  }

  const known = Known_Places()
  for (const [path, heap] of Heaps) for (let id = 0; id < heap.Length(); id++) known.set(heap.Raw_Ptr(id), `["at","${path}",${id}]`)
  const in_file = new Map(MixFileClass.MixList.map((mixfile) => {
    const data = mixfile.Content({ CRC: 0, Offset: 0, Size: mixfile.DataSize })
    return [data.buffer, { Name: mixfile.Filename, Size: mixfile.DataSize, Offset: data.byteOffset }]
  }))
  const Text_Of = (object: object) => new Writer(known, in_file).Place(object, '', 0)

  const writer = new Writer(known, in_file)
  const fixed: string[] = []
  for (const [path, start] of Start) {
    const content = writer.Fixed(At.get(path)!, path)
    if (content !== start) fixed.push(`[${JSON.stringify(path)},${content}]`)
  }
  const heaps = Array.from(Heaps, ([path, heap]) => {
    const active = heap.ActivePointers.map((object) => heap.ID(object))
    const blank = Text_Of(Make_Blank(heap))
    const places: string[] = []
    for (let id = 0; id < heap.Length(); id++) {
      const object = heap.Raw_Ptr(id)
      // An object that is gone stays in its place until the next one comes, and somebody may still look at it.
      if (heap['FreeFlag'][id] !== 0 || Text_Of(object) !== blank) places.push(`[${id},${writer.Place(object, path, id)}]`)
    }
    return `["${path}",[${active}],[${places}]]`
  })
  const variables = Object.fromEntries(Object.keys(VARIABLES).map((name) => [name, (Engine as Fields)[name] as number]))
  const game: Omit<SavedGame, 'Fixed' | 'Heaps'> = {
    Variables: variables, GameSpeed: Options.GameSpeed, Theater: TheMap.Theater, Files: writer.Files, Classes: writer.Classes,
  }
  return `${JSON.stringify(game).slice(0, -1)},"Fixed":[${fixed}],"Heaps":[${heaps}]}`
}

/**
 * What the player saves. SAVELOAD.CPP writes a pointer as a target and makes a pointer of it again, also in the game that goes on. A soldier, vehicle or
 * aircraft that is gone answers with no target, and the cells that still remember it forget it by that. Then it sets the side of the player anew.
 */
export function Player_Saves(): string {
  for (let index = 0; index < MAP_CELL_TOTAL; index++) {
    const cell = TheMap.Cell(index)
    cell.Cell_Occupier() // It looks for one who is still there, and forgets the others.
    cell.Overlapper.forEach((object, place) => {
      if (object instanceof FootClass && !object.IsActive) cell.Overlapper[place] = null
    })
  }
  const side = G.PlayerPtr!.Class.House
  G.Whom = side
  G.ScenPlayer = { [HOUSE_GOOD]: SCEN_PLAYER_GDI, [HOUSE_BAD]: SCEN_PLAYER_NOD, [HOUSE_JP]: SCEN_PLAYER_JP }[side] ?? G.ScenPlayer
  G.ScenarioName = Set_Scenario_Name(G.Scenario, G.ScenPlayer, G.ScenDir, G.ScenVar)
  return Save_Game()
}

/** CellClass::Should_Save: a cell of which only something else is known, as that it is a waypoint, begins anew. */
const Should_Save = (cell: CellClass): boolean =>
  cell.Smudge !== SMUDGE_NONE || cell.TType !== TEMPLATE_NONE || cell.Overlay !== OVERLAY_NONE || cell.IsMapped || cell.IsVisible || cell.IsTrigger || cell.Flag !== 0 ||
  cell.OccupierPtr !== null || cell.Overlapper.some((object) => object !== null)

/** What is in a place that was never used. The heaps were made in tick 0, and a timer notes the tick in which it is made. */
function Make_Blank(heap: Heap): object {
  const frame = Frame
  Set_Frame(0)
  const blank = heap['Blank']()
  Set_Frame(frame)
  return blank
}

/** Stands for something in a saved game that this program does not have. */
const Gone = Symbol('gone')

/** Whether a field that holds `now` may take `then`: not if another version of the program kept something else in it. */
function Fits(now: unknown, then: unknown): boolean {
  if (then === Gone) return false
  if (now === null || now === undefined) return true
  if (typeof now !== typeof then || Array.isArray(now) !== Array.isArray(then ?? now)) return false
  return !ArrayBuffer.isView(now) || then === null || now.constructor === (then as object).constructor
}

// Page: test/engine/saveload.test.ts
class Reader {
  /** What did not fit, by class and field. */
  readonly Odd = new Set<string>()
  private readonly Classes: SavedGame['Classes']
  /** Whether a list that is too short keeps its end. */
  private readonly KeepEnd: boolean
  private readonly Read: unknown[] = []

  constructor(classes: SavedGame['Classes'], keep_end: boolean) {
    this.Classes = classes
    this.KeepEnd = keep_end
  }

  private Note<T>(object: T): T {
    this.Read.push(object)
    return object
  }

  private Value(stored: Stored): unknown {
    if (stored === null || typeof stored !== 'object') return stored
    if (!Array.isArray(stored)) {
      const object: Fields = this.Note({})
      for (const [key, value] of Object.entries(stored)) object[key] = this.Value(value)
      return object
    }
    const [kind, first, second, third, fourth] = stored
    switch (kind) {
      case 'undefined':
        return undefined
      case 'at':
        return (second === undefined ? Resolve(first as string) : Heaps.get(first as string)?.Raw_Ptr(second as number)) ?? Gone
      case 'again':
        return this.Read[first as number]
      case 'list':
        return this.List(this.Note([]), stored.slice(1))
      case 'bytes':
        return this.Note(Uint8Array.from(stored.slice(1) as number[]).buffer)
      case 'file': {
        const mixfile = Mix_File(first as string)!
        return this.Note(mixfile.Content({ CRC: 0, Offset: second as number, Size: third as number }))
      }
      case 'view': {
        // It was numbered before its buffer.
        const number = this.Read.push(stored) - 1
        return (this.Read[number] = new Views[first as string](this.Value(second!) as ArrayBuffer, third as number, fourth as number))
      }
      case 'new': {
        const made = Classes.get(first as string)
        const object = this.Note(made ? new made() : Gone)
        this.Instance(object === Gone ? {} : object, first as string, stored.slice(2))
        return object
      }
      default:
        throw new Error(`This is no saved game: ${JSON.stringify(stored).slice(0, 80)}`)
    }
  }

  private List(list: unknown[], content: readonly Stored[]): unknown[] {
    const end = this.KeepEnd ? list.slice(content.length) : []
    list.length = 0
    for (const stored of content) {
      const value = this.Value(stored)
      if (value !== Gone) list.push(value)
    }
    list.push(...end)
    return list
  }

  /** What this program does not have is read all the same, since others may refer to what is in it. */
  private Field(object: object, name: string, key: string, stored: Stored, is_known: boolean): void {
    const value = this.Value(stored)
    const now = (object as Fields)[key]
    if (!is_known || !Fits(now, value)) this.Odd.add(`${name}.${key}`)
    else if (this.KeepEnd && ArrayBuffer.isView(now) && value !== null && (value as View).length < (now as View).length) (now as View).set(value as View)
    else (object as Fields)[key] = value
    if (this.KeepEnd && Array.isArray(now) && Array.isArray(value)) value.push(...now.slice(value.length))
  }

  /** Reads what nobody wants, since others may refer to what is in it. */
  Skip(content: readonly Stored[]): void {
    for (const stored of content) this.Value(stored)
  }

  Instance(object: object, name: string, content: readonly Stored[]): void {
    const keys = this.Classes[name] ?? []
    content.forEach((stored, index) => this.Field(object, name, keys[index] ?? '', stored, keys[index] in object))
  }

  /** `Is_Taken` says by the path which of it is wanted. */
  Fixed(path: string, content: Stored[] | Named, Is_Taken: (path: string) => boolean = () => true): void {
    const object = Resolve(path)
    if (object === undefined || !Start.has(Places.get(object)!)) {
      this.Odd.add(path)
      this.Skip(Object.values(content))
    } else if (Array.isArray(content) && !Is_Taken(path)) this.Skip(content)
    else if (ArrayBuffer.isView(object)) (object as View).set((content as number[]).slice(0, (object as View).length))
    else if (Array.isArray(object)) this.List(object, content as Stored[])
    else {
      const known = Keys_Of(object, Places.get(object)!)
      for (const [key, stored] of Object.entries(content)) {
        if (Is_Taken(`${path}.${key}`)) this.Field(object, path, key, stored, known.includes(key))
        else this.Skip([stored])
      }
    }
  }
}

const Mix_File = (name: string): MixFileClass | undefined => MixFileClass.MixList.find(({ Filename }) => Filename === name)

/** What is always there under this name. In another version of the program the first name that leads to it may have been another one. */
// Page: test/engine/saveload.test.ts
function Resolve(path: string): object | undefined {
  const known = At.get(path)
  if (known !== undefined) return known
  const dot = path.lastIndexOf('.')
  const found = (dot < 0 ? Exports! : (Resolve(path.slice(0, dot)) as Fields | undefined))?.[path.slice(dot + 1)]
  return Places.has(found as object) ? (found as object) : undefined
}

/** In what a saved game has other fields than this program. */
// Page: test/engine/saveload.test.ts
function Differences(game: SavedGame): string[] {
  const Odd = (name: string, now: readonly string[], then: readonly string[]): string[] =>
    [...now.filter((field) => !then.includes(field)), ...then.filter((field) => !now.includes(field))].map((field) => `${name}.${field}`)
  return [
    ...Object.entries(game.Classes).flatMap(([name, fields]) => {
      const made = Classes.get(name)
      return Odd(name, made ? Object.keys(new made()) : [], fields)
    }),
    ...Odd('all.ts', Object.keys(VARIABLES), Object.keys(game.Variables)),
    ...Odd('all.ts', [...Heaps.keys()], game.Heaps.map(([path]) => path)),
    ...game.Fixed.flatMap(([path, content]) => {
      const object = Resolve(path) ?? {}
      if (!Array.isArray(content)) return Odd(path, Start.has(Places.get(object) ?? '') ? Keys_Of(object, Places.get(object)!) : [], Object.keys(content))
      return (ArrayBuffer.isView(object) ? (object as View).length === content.length : Array.isArray(object)) ? [] : [path]
    }),
  ]
}

/** Puts a saved game over what is there. With `is_lost` only what is in LOST, or only the rest. The memory of objects that are gone is lost too. */
// Page: test/engine/saveload.test.ts
function Put(game: SavedGame, keep_end: boolean, is_lost: boolean | null = null): Reader {
  const Is_Taken = (path: string): boolean => is_lost === null || Is_In(LOST, path) === is_lost
  const reader = new Reader(game.Classes, keep_end)
  for (const [path, content] of game.Fixed) reader.Fixed(path, content, Is_Taken)
  for (const [path, active, places] of game.Heaps) {
    const heap = Heaps.get(path)
    if (heap === undefined) reader.Odd.add(path)
    for (const [id, fields] of places) {
      if (is_lost === false && !active.includes(id)) {
        reader.Skip(fields)
        continue
      }
      const object = heap?.Raw_Ptr(id) ?? {}
      reader.Instance(object, Names.get(Object.getPrototypeOf(object)) ?? path, fields)
    }
    if (heap === undefined) continue
    const there = active.filter((id) => id < heap.Length())
    heap.ActivePointers.splice(0, Infinity, ...there.map((id) => heap.Raw_Ptr(id)))
    heap['List'].splice(0, Infinity, ...heap.ActivePointers)
    heap['FreeFlag'].fill(0)
    for (const id of there) heap['FreeFlag'][id] = 1
  }
  for (const [name, Set] of Object.entries(VARIABLES)) if (name in game.Variables && Is_Taken(name)) Set(game.Variables[name])
  return reader
}

/**
 * Goes on with a game that Save_Game wrote. It throws if the game does not fit this program or its data. Then the game that was running is lost.
 *
 * A game of another version of the program fits when `fresh` is given: what Save_Game wrote in this program before the first game. What this program does not
 * have falls away, and what the saved game lacks is taken from there. Returns the names of these fields.
 *
 * With `is_player` a mission goes on as in the original: see LOST. When it is loaded in the menu the random numbers begin anew.
 */
// Page: test/engine/saveload.test.ts
export function Load_Game(text: string, fresh?: string, is_player = false): string[] {
  if (Exports === null) throw new Error('Init_Game has not run')
  const game = JSON.parse(text) as SavedGame
  if (!Array.isArray(game?.Heaps)) throw new Error('This is no saved game')
  const odd = Differences(game).filter((path) => !Is_Left_Out(path))
  if (odd.length > 0 && fresh === undefined) throw new Error(`This game was saved by another version of the program, which differs in ${odd.join(', ')}`)

  /*
  **	The state that these leave is overwritten below. But the drawing clears its page and takes its colours with them, and the MIX file of the theater
  **	holds pictures to which the game refers.
  */
  const is_menu = !G.GameActive
  if (is_menu) {
    Set_Frame(0)
    G.SpecialDialog = SDLG_NONE // The mission before may have ended with a key for the options.
  }
  Clear_Scenario()
  G.LastTheater = THEATER_NONE
  TheMap.Init_Theater(game.Theater)
  for (const [name, size] of Object.entries(game.Files)) {
    if (Mix_File(name)?.DataSize !== size) throw new Error(`This game was saved with another ${name}`)
  }

  // The original saves nothing but missions, and none between two of them.
  const { GameToPlay, Waits } = (game.Fixed.find(([path]) => path === 'G')?.[1] ?? {}) as Named
  const running = is_player && GameToPlay === GAME_NORMAL && Waits === '' ? (JSON.parse(Save_Game()) as SavedGame) : null
  const start = new Reader({}, false)
  for (const [path, content] of Start) start.Fixed(path, JSON.parse(content) as Stored[] | Named)
  for (const heap of Heaps.values()) for (let id = 0; id < heap.Length(); id++) Object.assign(heap.Raw_Ptr(id), Make_Blank(heap))
  if (odd.length > 0) Put(JSON.parse(fresh!) as SavedGame, false)
  if (running !== null) Put(running, false, true)
  odd.push(...[...Put(game, odd.length > 0, running === null ? null : false).Odd].filter((path) => !Is_Left_Out(path)))
  if (odd.length > 0 && fresh === undefined) throw new Error(`This game does not fit the program in ${odd.join(', ')}`)
  if (running === null) Options.GameSpeed = game.GameSpeed
  else {
    for (let index = 0; index < MAP_CELL_TOTAL; index++) if (!Should_Save(TheMap.Cell(index))) TheMap.Cell(index).Construct_Cell()
    TheMap.TotalValue = 0
    for (const list of HouseTriggers) list.length = 0
    for (const trigger of Triggers.ActivePointers) if (trigger.House !== HOUSE_NONE) HouseTriggers[trigger.House].push(trigger)
    TheMap.Init_IO()
    if (is_menu) {
      DoList.Init()
      OutList.Init()
      Seed_Random()
    }
  }

  SoundQueue.length = 0
  TheMap.Flag_To_Redraw(true)
  return [...new Set(odd)]
}

// Plays a mission in the port and writes its record. It is the other side of tools/original/judge.cpp and takes the same options:
//
//   node judge/port.ts SCG01EA -seed 1 -difficulty 1 -ticks 5000 [-orders file] [-skirmish "nine numbers"] -data folder -record file
//
// With -impossible FILE it writes there which orders no person could have given: see possible.ts.
// With -saved "300 1000" the game is saved before these ticks. Another mission is played for a while, and then the saved game goes on.
// With -clicks it is played with mouse and keyboard: see clicks-port.ts, and with -dialogs the options open: see dialogs-port.ts. With -pages, -every or -pixel it also draws: see picture-port.ts.

import { closeSync, openSync, writeFileSync, writeSync } from 'node:fs'
import { HOUSE_NONE, MAP_CELL_TOTAL, SDLG_NONE, TARGET_MANTISSA } from '../src/engine/defines.ts'
import { FIELDS, KINDS, RecordWriter, type Kind, type Order } from './format.ts'
import { parseRun } from './options.ts'

interface Heap {
  /** Makes an object as it lies in a place that was never used. */
  Blank(): object
  readonly ActivePointers: readonly object[]
  ID(object: object): number
  Raw_Ptr(id: number): object
}
interface Layer {
  readonly Objects: readonly object[]
}
interface Strip {
  readonly BuildableCount: number
  readonly Buildables: readonly { BuildableType: number; BuildableID: number }[]
}

/** What `src/engine/index.ts` has to export so that a mission can be played and judged. */
export interface Engine {
  /** Reads the MIX files of the folder with the game's data, or of several with `:` between them. */
  Open_Folder(data: string): void
  /**
   * Select_Game() without its menu, and without its draw for the variation, since the name holds it. The mission is loaded and stands before its first Main_Loop().
   * With `skirmish` the name is that of a map for several players, and these are the settings that SKIRMISH in format.ts lists.
   */
  Start_Mission(name: string, seed: number, difficulty: number, skirmish?: readonly number[]): void
  /** Main_Loop(). It calls `input` where the original reads its input, and `judge` after Queue_AI(). */
  Main_Loop(input: () => void, judge: () => void): void
  /** OutList.Add(EventClass(...)), with the values in the order that parseOrders() lists, or SELECT, UNSELECT, TEAM, WIN and LEAVES at once. */
  Give_Order(type: string, values: readonly number[]): void
  /** The whole game as text, and back. */
  Save_Game(): string
  Load_Game(text: string): void
  /** TriggerClass::Spring() adds `<ID> <Name>` before it runs the action. The judge empties it. */
  readonly Sprung: string[]

  // And the state of the game, by the names of the C++, as judge.cpp reads the original
  readonly Frame: number
  readonly RandomState: { Next: number; Draws: number; RandNumb: number; SimRandIndex: number }
  readonly G: {
    PlayerPtr: object | null; PlayerWins: boolean; PlayerLoses: boolean; PlayerRestarts: boolean; GameActive: boolean; BuildLevel: number; ScenarioInit: number; EndCountDown: number
    CrateCount: number; CrateMaker: boolean; SabotagedType: number; TempleIoned: boolean; ScenarioName: string; Waits: string; MPlayerBlitz: number; MPlayerCount: number; MPlayerMaxAhead: number; MPlayerObiWan: number; SpecialDialog: number
    MPlayerNumScores: number; MPlayerCurGame: number
  }
  readonly MPlayerScore: readonly { Wins: number; readonly Kills: Int32Array }[]
  readonly Options: { GameSpeed: number }
  readonly Keyboard: { MouseY: number }
  readonly Special: object
  readonly CrateTimer: { Time(): number }
  readonly Score: Record<'NKilled' | 'GKilled' | 'CKilled' | 'NBKilled' | 'GBKilled' | 'CBKilled' | 'NHarvested' | 'GHarvested' | 'CHarvested' | 'ElapsedTime', number>
  readonly Messages: { readonly List: object[] }
  readonly Map: {
    IsToRedraw: boolean
    Cell(cell: number): object; readonly Column: readonly Strip[]; TotalValue: number; TiberiumScan: number; IsForwardScan: boolean; TiberiumGrowth: ArrayLike<number>; TiberiumGrowthCount: number
    TiberiumSpread: ArrayLike<number>; TiberiumSpreadCount: number; TacticalCoord: number
  }
  readonly DisplayClass: { readonly Layer: readonly Layer[] }
  readonly Logic: Layer
  readonly CurrentObject: readonly object[]
  readonly Base: { readonly Nodes: readonly object[] }
  readonly HouseTriggers: readonly (readonly object[])[]
  readonly TeamClass: { readonly Number: ArrayLike<number>; readonly Success: ArrayLike<number> }
  readonly Houses: Heap
  readonly TeamTypes: Heap
  readonly Triggers: Heap
  readonly Teams: Heap
  readonly Factories: Heap
  readonly Buildings: Heap
  readonly Units: Heap
  readonly Infantry: Heap
  readonly Aircraft: Heap
  readonly Bullets: Heap
  readonly Anims: Heap
  readonly Terrains: Heap
  readonly Overlays: Heap
  readonly Smudges: Heap
  readonly Templates: Heap
}

const { run, data, rest } = parseRun(process.argv.slice(2), 'record', 'impossible', 'saved', 'clicks', 'given', 'dialogs', 'games', 'pages', 'every', 'pixel')
const { record = '/dev/null', impossible: report, saved = '', clicks, given, dialogs, games = '', ...show } = rest

const index: string = '../src/engine/index.ts'
const td = (await import(index)) as Engine

const HEAPS = {
  HOUSE: td.Houses, TEAMTYPE: td.TeamTypes, TRIGGER: td.Triggers, TEAM: td.Teams, FACTORY: td.Factories, BUILDING: td.Buildings, UNIT: td.Units, INFANTRY: td.Infantry,
  AIRCRAFT: td.Aircraft, BULLET: td.Bullets, ANIM: td.Anims, TERRAIN: td.Terrains,
} satisfies Partial<Record<Kind, Heap>>
type HeapKind = keyof typeof HEAPS

/** The kinds of a TARGET. The game has none for a factory. */
const TARGET_KIND: Partial<Record<HeapKind, number>> = {
  UNIT: 2, INFANTRY: 3, BUILDING: 4, TERRAIN: 5, AIRCRAFT: 6, BULLET: 8, ANIM: 9, TRIGGER: 10, TEAM: 11, TEAMTYPE: 12, FACTORY: 15,
}

/** How a pointer or timer is written, by the class of what it points to. */
const CONVERT = new Map<unknown, (object: any) => number>()
for (const [kind, heap] of Object.entries(HEAPS) as [HeapKind, Heap][]) {
  const type = TARGET_KIND[kind]
  if (type !== undefined) CONVERT.set(heap.Blank().constructor, (object) => (type << TARGET_MANTISSA) | heap.ID(object))
  else CONVERT.set(heap.Blank().constructor, (house) => house.Class.House)
}
CONVERT.set(td.CrateTimer.constructor, (timer) => count(timer.Time()))

function value(of: any): number {
  if (typeof of === 'number') return of | 0
  if (typeof of === 'boolean') return Number(of)
  if (of === null) return 0
  if (of === undefined) return NaN
  const convert = CONVERT.get(of.constructor)
  if (convert) return convert(of)
  return of.Type ?? of.House ?? NaN // a type class
}

/** A counter that goes down each tick, as the frame at which it runs out. */
const count = (left: number): number => (left ? td.Frame + left : 0)
const COUNTERS = new Set(['Arm', 'Delay', 'Fuse.Timer', 'Fuse.Arming', 'Stage.StageTimer', 'CloakingDevice.StageTimer', 'Door.Control.StageTimer'])

/** A list as one number. */
function hash(list: ArrayLike<unknown>, length = list.length): number {
  let sum = 0
  for (let i = 0; i < length; i++) sum = (Math.imul(sum, 31) + value(list[i])) | 0
  return sum
}

/** What is not simply a member. */
const OTHERWISE: Record<string, (object: any) => number> = {
  'HOUSE.UnitsKilled': (house) => hash(house.UnitsKilled),
  'HOUSE.BuildingsKilled': (house) => hash(house.BuildingsKilled),
  'HOUSE.Regions': (house) => hash(house.Regions.map((region: { Threat: number }) => region.Threat)),
  'ANIM.Owner': (anim) => anim.OwnerHouse, // Owner is a function there
  'FACTORY.House': (factory) => factory.House?.Class.House ?? HOUSE_NONE, // it has none when there was no room for what it was to produce
  'HOUSE.HouseTriggers': (house) => hash(td.HouseTriggers[house.Class.House]),
  'TEAMTYPE.Number': (type) => td.TeamClass.Number[td.TeamTypes.ID(type)],
  'TEAMTYPE.Success': (type) => td.TeamClass.Success[td.TeamTypes.ID(type)],
}

/** The member that a field names. */
const member = (kind: Kind, field: string): string =>
  OTHERWISE[`${kind}.${field}`] ? `otherwise['${kind}.${field}'](o)` : COUNTERS.has(field) ? `count(o.${field})` : `value(o.${field})`

/** Reads the fields of an object by the names in FIELDS. It is compiled from them, since it runs for each object in each tick. */
function reader(kind: Kind): (object: object) => number[] {
  const code = FIELDS[kind].map((field) => member(kind, field))
  const read = new Function('value', 'count', 'otherwise', `return (o) => [${code.join(', ')}]`)(value, count, OTHERWISE) as (object: object) => number[]
  let first = true
  return (object) => {
    const row = read(object)
    if (first) {
      first = false
      const missing = FIELDS[kind].filter((_, i) => Number.isNaN(row[i]))
      if (missing.length > 0) throw new Error(`the engine's ${kind} has no ${missing.join(', ')}`)
    }
    return row
  }
}

// Most of the 4096 cells stand still, so they are compared without a list for each
const cells = new Int32Array(MAP_CELL_TOTAL * FIELDS.CELL.length)
const changed = new Function('value', 'count', 'otherwise', 'last', `return (o, at) => {
  let changed = false, now
  ${FIELDS.CELL.map((field, i) => `now = ${member('CELL', field)}; if (last[at + ${i}] !== now) { last[at + ${i}] = now; changed = true }`).join('\n  ')}
  return changed
}`)(value, count, OTHERWISE, cells) as (cell: object, at: number) => boolean

/** The tick of the run. Frame is another one behind a game that was loaded. */
let now = 0
const readers = new Map(KINDS.map((kind) => [kind, reader(kind)]))
const inUse = (heap: Heap) => heap.ActivePointers.length
function game(): Record<(typeof FIELDS.GAME)[number], number | boolean> {
  const { G, Options, Special, Score, Map } = td
  const { Wins, Kills } = td.MPlayerScore[0]
  return {
    PlayerPtr: value(G.PlayerPtr), GameSpeed: Options.GameSpeed, BuildLevel: G.BuildLevel, ScenarioInit: G.ScenarioInit, EndCountDown: G.EndCountDown, SabotagedType: G.SabotagedType,
    TempleIoned: G.TempleIoned, MPlayerBlitz: G.MPlayerBlitz, MPlayerCount: G.MPlayerCount, MPlayerMaxAhead: G.MPlayerMaxAhead, MPlayerObiWan: G.MPlayerObiWan, Wins, Kills: Kills[0],
    Special: Object.values(Special).reduce<number>((bits, flag, i) => bits | (Number(flag) << i), 0),
    CrateCount: G.CrateCount, CrateTimer: value(td.CrateTimer), CrateMaker: G.CrateMaker, Overlays: inUse(td.Overlays), Smudges: inUse(td.Smudges), Templates: inUse(td.Templates),
    TotalValue: Map.TotalValue, TiberiumScan: Map.TiberiumScan, IsForwardScan: Map.IsForwardScan, TiberiumGrowth: hash(Map.TiberiumGrowth, Map.TiberiumGrowthCount),
    TiberiumGrowthCount: Map.TiberiumGrowthCount, TiberiumSpread: hash(Map.TiberiumSpread, Map.TiberiumSpreadCount), TiberiumSpreadCount: Map.TiberiumSpreadCount, TacticalCoord: Map.TacticalCoord,
    NKilled: Score.NKilled, GKilled: Score.GKilled, CKilled: Score.CKilled, NBKilled: Score.NBKilled, GBKilled: Score.GBKilled, CBKilled: Score.CBKilled, NHarvested: Score.NHarvested,
    GHarvested: Score.GHarvested, CHarvested: Score.CHarvested, Began: td.Frame - Score.ElapsedTime / 4, Frame: td.Frame - now,
  }
}
/** One row for each of these, by its number. */
const ROWS: Partial<Record<Kind, () => (number | boolean)[][]>> = {
  GAME: () => {
    const now = game()
    return [FIELDS.GAME.map((field) => now[field])]
  },
  NODE: () => td.Base.Nodes.map(readers.get('NODE')!),
}
const strip = (column: number) => {
  const { Buildables, BuildableCount } = td.Map.Column[column]
  return Buildables.slice(0, BuildableCount).map(({ BuildableType, BuildableID }) => BuildableType * 256 + BuildableID)
}
const LISTS: Partial<Record<Kind, () => number[]>> = {
  LOGIC: () => td.Logic.Objects.map(value),
  GROUND: () => td.DisplayClass.Layer[0].Objects.map(value),
  AIR: () => td.DisplayClass.Layer[1].Objects.map(value),
  TOP: () => td.DisplayClass.Layer[2].Objects.map(value),
  SELECTED: () => td.CurrentObject.map(value),
  LEFT: () => strip(0),
  RIGHT: () => strip(1),
}

const file = openSync(record, 'w')
let text = ''
const writer = new RecordWriter((part) => void (text += part), run)

function write(tick: number, events: string[]): void {
  const { Next, Draws, RandNumb, SimRandIndex } = td.RandomState
  writer.tick(tick, [Next, Draws, RandNumb, SimRandIndex], events)
  td.RandomState.Draws = 0
  for (const kind of KINDS) {
    const heap: Heap | undefined = HEAPS[kind as HeapKind]
    if (heap) {
      const ids = heap.ActivePointers.map((object) => heap.ID(object))
      writer.order(kind, ids)
      for (const id of ids) writer.row(kind, id, readers.get(kind)!(heap.Raw_Ptr(id)))
    } else if (kind === 'CELL') {
      for (let id = 0; id < MAP_CELL_TOTAL; id++) {
        const at = id * FIELDS.CELL.length
        if (changed(td.Map.Cell(id), at) || tick < 0) writer.row(kind, id, [...cells.subarray(at, at + FIELDS.CELL.length)])
      }
    } else if (LISTS[kind]) writer.order(kind, LISTS[kind]())
    else ROWS[kind]!().forEach((row, id) => writer.row(kind, id, row))
  }
  // At once, so that the record of a run that crashes shows how far it came
  writeSync(file, text)
  text = ''
}

// The drawing is loaded when somebody wants to see it, and when there is a mouse: a text of help marks the cells under it as it goes, and only the drawing knows how
// wide it was
const shown = Object.keys(show).length > 0 || clicks !== undefined ? new (await import('./picture-port.ts')).Shown(show) : undefined
const { next: goOn } = dialogs !== undefined || run.orders.some(({ type }) => /^(NEXT|AGAIN|RESTART)$/.test(type)) ? await import('./next.ts') : {}
td.Open_Folder(data)
const asked = dialogs === undefined && run.mission !== 'menu' ? undefined : new (await import('./dialogs-port.ts')).Dialogs(games, data)
if (run.mission === 'menu') {
  const player = new (await import('./clicks-port.ts')).Clicks(clicks, given, true)
  td.Start_Mission('SCG01EA', 1, 1)
  asked!.menu(() => {
    shown?.turn(true)
    if (player.IsOver) process.exit()
    player.read()
  })
}
td.Start_Mission(run.mission, run.seed, run.difficulty, run.skirmish)
if (clicks === undefined) td.Keyboard.MouseY = 8 // without a hand the pointer rests on the bar above the map: see SDL.h
shown?.start()
const player = clicks === undefined ? undefined : new (await import('./clicks-port.ts')).Clicks(clicks, given, asked !== undefined)
const sprung = () => td.Sprung.splice(0).map((name) => `spring ${name}`)
write(-1, sprung())
const { impossible } = report === undefined ? {} : await import('./possible.ts')
const never: string[] = []
const saves = new Set(saved.split(' ').filter(Boolean).map(Number))
if (saves.size > 0 && ![...saves].some((tick) => tick >= 0 && tick < run.ticks)) throw new Error(`-saved ${saved}: the run has no such tick, so nothing would be saved`)
let next = 0
/** NEXT or AGAIN was given in this tick, with this choice. */
let choice = null as Order | null
/** What happened before the tick. */
let before: string[] = []
for (let tick = 0; tick < run.ticks; tick++) {
  now = tick
  if (saves.has(tick)) {
    // What is no part of a saved game stays as it is: the hand of the player, and the battles since the program started
    const [keys, scores] = structuredClone([{ ...td.Keyboard }, td.MPlayerScore])
    const { MPlayerNumScores, MPlayerCurGame } = td.G
    const [game, sprang, redraw] = [td.Save_Game(), [...td.Sprung], td.Map.IsToRedraw]
    const { Wins, Kills } = structuredClone(td.MPlayerScore[0]) // of all battles since the program started, so they are not saved
    td.Start_Mission(run.mission === 'SCB05EA' ? 'SCG03EA' : 'SCB05EA', 1 + tick, 2)
    for (let i = 0; i < 100; i++) td.Main_Loop(() => {}, () => {})
    td.Load_Game(game)
    td.MPlayerScore[0].Wins = Wins
    td.MPlayerScore[0].Kills.set(Kills)
    // The player sees a new page. To draw a vehicle at the door of a building asks both by radio, which only LastMessage tells
    if (!shown) td.Map.IsToRedraw = redraw
    td.Sprung.splice(0, Infinity, ...sprang)
    Object.assign(td.Keyboard, keys)
    Object.assign(td.G, { MPlayerNumScores, MPlayerCurGame })
    td.MPlayerScore.forEach((score, i) => Object.assign(score, scores[i]))
    shown?.start()
  }
  td.Main_Loop(
    () => {
      player?.begin()
      if (tick === 0) asked?.begin()
      for (; run.orders[next]?.tick === tick; next++) {
        const { type, values } = run.orders[next]
        if (type === 'NEXT' || type === 'AGAIN') {
          choice = run.orders[next]
          continue
        }
        const why = impossible?.(type, values)
        if (why) never.push(`${tick} ${type} ${values.join(' ')}: ${why}\n`)
        td.Give_Order(type, values)
        if (type === 'LOAD') shown?.start() // The dialog does it: the game may be of another theater.
      }
    },
    () => {
      player?.tick()
      shown?.behind(tick)
      if (player === undefined) td.Messages.List.length = 0 // see Judge_Tick() in judge.cpp
      const events = [...before, ...sprung()]
      before = []
      if (td.G.PlayerWins) events.push('won')
      if (td.G.PlayerLoses) events.push('lost')
      if (td.G.PlayerRestarts) events.push('restarted')
      write(tick, events)
      if (choice !== null) return
      // Or else the game would go on to the next mission here, or ask whether to play again. Nobody answers, so the mission goes on until the last tick, as in the original.
      td.G.PlayerWins = td.G.PlayerLoses = false
      if (asked === undefined) td.G.SpecialDialog = SDLG_NONE // the options, which nobody can close
    },
  )
  if (choice !== null || td.G.Waits !== '') {
    if (td.G.Waits !== (choice === null ? 'restarted' : choice.type === 'NEXT' ? 'won' : 'lost')) throw new Error(`${choice?.type}, but the mission is not over like that in tick ${tick}`)
    goOn!(choice?.values[0] ?? 0, (pointing) => shown?.turn(pointing))
    choice = null
    shown?.cycle()
    if (td.G.GameActive) before = [...sprung(), `mission ${td.G.ScenarioName}`]
    else if (tick + 1 < run.ticks) throw new Error('no mission follows, but the run is longer')
    else break
  } else if (tick + 1 < run.ticks) player?.wait(() => shown?.cycle())
  if (!td.G.GameActive && asked === undefined) throw new Error(`the game was left in tick ${tick}`)
  if (tick + 1 < run.ticks) {
    asked?.[td.G.GameActive ? 'open' : 'leave'](() => {
      shown?.turn(true)
      player?.read()
    })
  }
}
player?.end()
writer.end(run.ticks - 1)
writeSync(file, text)
closeSync(file)
if (report !== undefined) writeFileSync(report, never.join(''))

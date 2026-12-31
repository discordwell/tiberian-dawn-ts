// The record of a mission: what the original (tools/original/judge.cpp) and the port write, tick by tick, and compare.ts holds against each other.
//
//   record 1
//   mission SCG01EA
//   seed 1
//   difficulty 1              0 easy, 1 normal, 2 hard
//   ticks 5000
//   orders 0                  how many orders the run was given
//   skirmish 0 1 3000 ...     only in a skirmish: its settings, see SKIRMISH
//   fields UNIT Class Coord   for each kind, the fields that the writer knows. Only fields that both know are compared
//   tick -1 1234 95 1 0       the state after loading: tick, state of rand(), how many steps it made since the last tick, RandNumb, SimRandIndex
//   tick 0 5678 2 1 0         the state in Main_Loop after Queue_AI(), before Frame goes on
//   event spring 57 los1      a trigger sprang (its place in the heap, its name). Also "event won" and "event lost": the mission goes on after them
//                             "event mission SCG02EA": the first tick of the next mission, behind the order NEXT
//   UNIT order 5 1 12 13      the list of objects changed: at position 5, one id went and 12 and 13 came
//   UNIT 3 Coord=5 Speed=64   fields that changed. The first time, all of them
//   end 4999                  the last tick. Without this line the run broke off
//
// Every value is a signed 32-bit number in decimal. An id is the object's place in its heap. What it means:
// - A timer and a counter that goes down each tick (Arm, Stage.StageTimer) hold the frame at which they run out and 0 when they have, so that they stand
//   still while they count.
// - Frame is how far the game's own count of ticks is ahead of that of the run: 0 until an older game is loaded.
// - Began is the tick from which the score counts the time of the mission (Score.ElapsedTime goes on by 4 in each).
// - A pointer to an object, trigger, team or team type is written as a TARGET, 0 for none, a pointer to a factory as if there were a kind 15 for it.
//   A pointer to a type or a house is the number of the type or house.
// - Regions, UnitsKilled, BuildingsKilled, HouseTriggers, TiberiumGrowth and TiberiumSpread are lists, and written as one number: see hash() in port.ts.
// - LOGIC and the kinds behind it are lists without fields, of TARGETs. LEFT and RIGHT are the sidebar: BuildableType * 256 + BuildableID.

import * as defines from '../src/engine/defines.ts'

const STAGE = ['Stage.Stage', 'Stage.StageTimer', 'Stage.Rate'] as const
const OBJECT = [
  'Class', 'Coord', 'Strength', 'IsInLimbo', 'IsDown', 'IsToDisplay', 'IsToDamage', 'IsSelected', 'IsAnimAttached', 'Next', 'Trigger',
] as const
const TECHNO = [
  ...OBJECT, 'House', 'Mission', 'SuspendedMission', 'MissionQueue', 'Status', 'Timer', 'LastMessage', 'Radio', 'IsTickedOff', 'IsCloakable',
  'IsLeader', 'IsALoaner', 'IsLocked', 'IsInRecoilState', 'IsTethered', 'IsOwnedByPlayer', 'IsDiscoveredByPlayer', 'IsDiscoveredByComputer',
  'IsALemon', 'IsSecondShot', 'Cloak', 'CloakingDevice.Stage', 'CloakingDevice.StageTimer', 'CloakingDevice.Rate', 'TarCom', 'SuspendedTarCom',
  'PrimaryFacing.CurrentFacing', 'PrimaryFacing.DesiredFacing', 'Arm', 'Ammo', 'PurchasePrice', 'Flasher.FlashCount', 'Cargo.Quantity',
  'Cargo.CargoHold', 'Crew.Kills', 'Door.State', 'Door.Stages', 'Door.Control.Stage', 'Door.Control.StageTimer', 'Door.Control.Rate', ...STAGE,
] as const
const FOOT = [
  ...TECHNO, 'IsInitiated', 'IsNewNavCom', 'IsPlanningToLook', 'IsDeploying', 'IsFiring', 'IsRotating', 'IsDriving', 'IsUnloading', 'Speed',
  'ArchiveTarget', 'NavCom', 'SuspendedNavCom', 'Team', 'Group', 'Member', 'Path[0]', 'Path[1]', 'Path[2]', 'Path[3]', 'Path[4]', 'Path[5]',
  'Path[6]', 'Path[7]', 'Path[8]', 'PathDelay', 'TryTryAgain', 'BaseAttackTimer', 'HeadToCoord',
] as const
const SUPER = (weapon: string) => ['IsPresent', 'IsOneTime', 'IsReady', 'IsSuspended', 'Control', 'OldStage', 'SuspendTime', 'RechargeTime'].map((field) => `${weapon}.${field}`)

/** The kinds in the order in which a tick lists them, each with its fields: the members of the C++ by their names, those of a second base class with the class in front. */
export const FIELDS = {
  GAME: [
    'PlayerPtr', 'GameSpeed', 'Special', 'BuildLevel', 'ScenarioInit', 'EndCountDown', 'CrateCount', 'CrateTimer', 'CrateMaker',
    'SabotagedType', 'TempleIoned', 'MPlayerBlitz', 'MPlayerCount', 'MPlayerMaxAhead', 'MPlayerObiWan', 'Wins', 'Kills', 'Overlays', 'Smudges', 'Templates', 'TotalValue', 'TiberiumScan', 'IsForwardScan',
    'TiberiumGrowth', 'TiberiumGrowthCount', 'TiberiumSpread', 'TiberiumSpreadCount', 'TacticalCoord', 'NKilled', 'GKilled', 'CKilled', 'NBKilled',
    'GBKilled', 'CBKilled', 'NHarvested', 'GHarvested', 'CHarvested', 'Began', 'Frame',
  ],
  NODE: ['Type', 'Coord'],
  HOUSE: [
    'Class', 'ActLike', 'IsActive', 'IsHuman', 'IsStarted', 'IsAlerted', 'IsDiscovered', 'IsMaxedOut', 'IsDefeated', 'IsToDie', 'IsToWin', 'IsToLose',
    'IsCivEvacuated', 'IsRecalcNeeded', 'IsVisionary', 'IsAirstrikePending', 'NukePieces', 'IsFreeHarvester', 'FreeHarvester', ...SUPER('IonCannon'),
    ...SUPER('AirStrike'), ...SUPER('NukeStrike'), 'JustBuilt', 'Blockage', 'AlertTime', 'BorrowedTime', 'BScan', 'ActiveBScan', 'NewBScan',
    'NewActiveBScan', 'UScan', 'ActiveUScan', 'NewUScan', 'NewActiveUScan', 'IScan', 'ActiveIScan', 'NewIScan', 'NewActiveIScan', 'AScan',
    'ActiveAScan', 'NewAScan', 'NewActiveAScan', 'CreditsSpent', 'HarvestedCredits', 'CurUnits', 'CurBuildings', 'MaxUnit', 'MaxBuilding', 'Tiberium',
    'Credits', 'InitialCredits', 'Capacity', 'Resigned', 'IGaveUp', 'AircraftFactories', 'InfantryFactories', 'UnitFactories', 'BuildingFactories',
    'SpecialFactories', 'Power', 'Drain', 'Edge', 'AircraftFactory', 'InfantryFactory', 'UnitFactory', 'BuildingFactory', 'SpecialFactory',
    'FlagLocation', 'FlagHome', 'RemapColor', 'UnitsKilled', 'UnitsLost', 'BuildingsKilled', 'BuildingsLost', 'WhoLastHurtMe', 'Regions', 'BlitzTime',
    'NukeDest', 'Allies', 'DamageTime', 'TeamTime', 'TriggerTime', 'SpeakAttackDelay', 'SpeakPowerDelay', 'SpeakMoneyDelay', 'SpeakMaxedDelay',
    'HouseTriggers',
  ],
  TEAMTYPE: [
    'IsRoundAbout', 'IsLearning', 'IsSuicide', 'IsAutocreate', 'IsMercenary', 'IsPrebuilt', 'IsReinforcable', 'IsTransient', 'RecruitPriority',
    'InitNum', 'MaxAllowed', 'Fear', 'House', 'MissionCount', 'ClassCount', 'Number', 'Success',
  ],
  TRIGGER: ['Team', 'IsPersistant', 'AttachCount', 'Event', 'Action', 'House', 'Data', 'DataCopy'],
  TEAM: [
    'Class', 'House', 'IsForcedActive', 'IsHasBeen', 'IsFullStrength', 'IsUnderStrength', 'IsReforming', 'IsLagging', 'IsAltered', 'IsMoving',
    'IsNextMission', 'Suspended', 'Center', 'ObjectiveCenter', 'MissionTarget', 'Target', 'Total', 'Risk', 'SuspendTimer', 'CurrentMission',
    'TimeOut', 'Member', 'Quantity[0]', 'Quantity[1]', 'Quantity[2]', 'Quantity[3]', 'Quantity[4]',
  ],
  FACTORY: [...STAGE, 'House', 'Object', 'SpecialItem', 'IsSuspended', 'IsDifferent', 'Balance', 'OriginalBalance'],
  BUILDING: [
    ...TECHNO, 'Factory', 'ActLike', 'IsReadyToCommence', 'IsRepairing', 'IsWrenchVisible', 'IsGoingToBlow', 'IsSurvivorless', 'IsCharging',
    'IsCharged', 'IsCaptured', 'CountDown', 'BState', 'QueueBState', 'WhoLastHurtMe', 'WhomToRepay', 'LastStrength', 'PlacementDelay',
  ],
  UNIT: [
    ...FOOT, 'Tiberium', 'IsHarvesting', 'IsReturning', 'IsTurretLockedDown', 'IsOnShortTrack', 'SpeedAccum', 'TrackNumber', 'TrackIndex', 'Reload',
    'SecondaryFacing.CurrentFacing', 'SecondaryFacing.DesiredFacing', 'Flagged',
  ],
  INFANTRY: [...FOOT, 'Doing', 'Comment', 'IsTechnician', 'IsStoked', 'IsProne', 'IsBoxing', 'Fear'],
  AIRCRAFT: [
    ...FOOT, 'SecondaryFacing.CurrentFacing', 'SecondaryFacing.DesiredFacing', 'IsLanding', 'IsTakingOff', 'IsHoming', 'IsHovering',
    'Altitude', 'SightTimer', 'AttacksRemaining', 'Fly.SpeedAccum', 'Fly.SpeedAdd',
  ],
  BULLET: [
    ...OBJECT, 'Payback', 'PrimaryFacing.CurrentFacing', 'PrimaryFacing.DesiredFacing', 'IsInaccurate', 'IsToAnimate', 'Altitude', 'Riser', 'TarCom',
    'IsLocked', 'Fly.SpeedAccum', 'Fly.SpeedAdd', 'Fuse.Timer', 'Fuse.Arming', 'Fuse.HeadTo', 'Fuse.Proximity',
  ],
  ANIM: [...OBJECT, ...STAGE, 'Object', 'Owner', 'Loops', 'IsToDelete', 'IsBrandNew', 'IsAlternate', 'IsInvisible', 'Delay', 'Accum'],
  TERRAIN: [...OBJECT, ...STAGE, 'IsOnFire', 'IsCrumbling', 'IsBlossoming', 'IsBarnacled', 'IsSporing'],
  CELL: [
    'TType', 'TIcon', 'Overlay', 'OverlayData', 'Smudge', 'SmudgeData', 'Land', 'Owner', 'InfType', 'IsMapped', 'IsVisible', 'IsTrigger',
    'IsWaypoint', 'IsFlagged', 'Flag', 'OccupierPtr', 'Overlapper[0]', 'Overlapper[1]', 'Overlapper[2]',
  ],
  LOGIC: [],
  GROUND: [],
  AIR: [],
  TOP: [],
  SELECTED: [],
  LEFT: [],
  RIGHT: [],
} as const satisfies Record<string, readonly string[]>
export type Kind = keyof typeof FIELDS
export const KINDS = Object.keys(FIELDS) as Kind[]

export interface Run {
  mission: string
  seed: number
  difficulty: number
  ticks: number
  orders: Order[]
  /** The mission is a map for several players, and these are the settings of the skirmish on it: one number for each name in SKIRMISH. */
  skirmish?: readonly number[]
}

/** The settings of a skirmish, in the order in which the command line has them. Behind them there may be a 1 for capture the flag, which no dialog offers together with computers. */
export const SKIRMISH = ['Side', 'Color', 'Credits', 'Bases', 'Tiberium', 'Crates', 'Units', 'Level', 'Computers'] as const

/**
 * One order of the player: the values of an EventClass, given to OutList at the start of the tick. SELECT, UNSELECT and TEAM take effect at once.
 *
 * NEXT stands in the tick that wins the mission: the player goes on to the next one. Behind the last mission of a campaign it leads to the end of the game, and
 * of the run. AGAIN stands in the tick that loses it, and answers whether he plays it once more. RESTART, SAVE and LOAD are what he does in the options.
 *
 * WIN, LOSE and LEAVES are no orders of a player. The first two end the mission at once, and LEAVES does what a player can do for the next one: destroy a building in the
 * sixth mission of GDI, and the temple with the ion cannon in the last one.
 */
export interface Order {
  tick: number
  type: string
  values: number[]
}

const ORDER_VALUES: Record<string, string> = {
  ALLY: 'house',
  MEGAMISSION: 'whom mission target destination',
  IDLE: 'whom',
  SCATTER: 'whom',
  DESTRUCT: '',
  DEPLOY: '',
  PLACE: 'rtti cell',
  OPTIONS: '',
  GAMESPEED: 'speed',
  PRODUCE: 'rtti id',
  SUSPEND: 'rtti',
  ABANDON: 'rtti',
  PRIMARY: 'whom',
  SPECIAL_PLACE: 'weapon cell',
  EXIT: '',
  ANIMATION: 'anim house coord',
  REPAIR: 'whom',
  SELL: 'whom',
  SPECIAL: 'bits', // of the SpecialClass
  SELECT: 'whom',
  UNSELECT: '',
  TEAM: 'number action', // the keys 1 to 0, as numbers 0 to 9, for Handle_Team(): 2 makes a group of what is selected, 0 selects it
  CLICK: 'coord keys', // the left button on the map, with 1 ctrl, 2 alt and 4 shift held down: gives those who are selected the orders that the game makes of it
  WIN: '',
  LOSE: '',
  RESTART: '',
  SAVE: 'place', // the game, under a number
  LOAD: 'place',
  LEAVES: 'building ioned', // SabotagedType and TempleIoned
  NEXT: 'choice', // on the map, from 0. Where nothing is to be chosen it is 0
  AGAIN: 'yes', // 1 or 0
}

/**
 * A file of orders: one per line, sorted by tick, as `120 MEGAMISSION UNIT:3 2 0 CELL:1234`. A target is its number or KIND:id. `#` starts a
 * comment. The original reads the same file.
 */
export function parseOrders(text: string): Order[] {
  const orders: Order[] = []
  for (const line of text.split('\n')) {
    const [tick, type, ...words] = line.replace(/#.*/, '').trim().split(/\s+/)
    if (!tick) continue
    const names = ORDER_VALUES[type ?? '']
    if (names === undefined || words.length !== names.split(' ').filter(Boolean).length) {
      throw new Error(`not an order: ${line} (${type} takes: ${names ?? 'unknown'})`)
    }
    const values = words.map((word) => {
      const [kind, id] = word.split(':')
      return id === undefined ? Number(word) : (numberOf(`KIND_${kind}`) << defines.TARGET_MANTISSA) | Number(id)
    })
    if (values.some((value) => !Number.isInteger(value))) throw new Error(`not a number in: ${line}`)
    if (Number(tick) < (orders.at(-1)?.tick ?? 0)) throw new Error(`the orders are not sorted by tick: ${line}`)
    orders.push({ tick: Number(tick), type, values })
  }
  return orders
}

function numberOf(name: string): number {
  const value = (defines as Record<string, unknown>)[name]
  if (typeof value !== 'number') throw new Error(`no ${name} in src/engine/defines.ts`)
  return value
}

/** Writes a record. For each tick call `tick`, then for each kind `order` and one `row` for each of its objects, then at the end `end`. */
export class RecordWriter {
  private readonly out: (text: string) => void
  private readonly fields: Partial<Record<Kind, readonly string[]>>
  private readonly last = new Map<Kind, Map<number, readonly number[]>>()
  private readonly orders = new Map<Kind, readonly number[]>()

  /** `fields` holds the kinds and fields that the writer knows. A row holds the values in that order. */
  constructor(out: (text: string) => void, run: Run, fields: Partial<Record<Kind, readonly string[]>> = FIELDS) {
    this.out = out
    this.fields = fields
    out(`record 1\nmission ${run.mission}\nseed ${run.seed}\ndifficulty ${run.difficulty}\nticks ${run.ticks}\norders ${run.orders.length}\n`)
    if (run.skirmish) out(`skirmish ${run.skirmish.join(' ')}\n`)
    for (const kind of KINDS) if (fields[kind]) out(`${['fields', kind, ...fields[kind]].join(' ')}\n`)
  }

  /** `random` holds the state of rand(), its steps since the last tick, RandNumb and SimRandIndex. */
  tick(tick: number, random: readonly number[], events: readonly string[]): void {
    this.out(`tick ${[tick, ...random.map((value) => value | 0)].join(' ')}\n${events.map((event) => `event ${event}\n`).join('')}`)
  }

  /** The ids of all objects of a kind in the order of ActivePointers, or what a list holds. GAME, NODE and CELL have none. */
  order(kind: Kind, ids: readonly number[]): void {
    const old = this.orders.get(kind) ?? []
    let from = 0
    while (from < ids.length && from < old.length && ids[from] === old[from]) from++
    let same = 0
    while (same < ids.length - from && same < old.length - from && ids.at(-1 - same) === old.at(-1 - same)) same++
    if (from + same < ids.length || from + same < old.length) {
      this.out([kind, 'order', from, old.length - from - same, ...ids.slice(from, ids.length - same)].join(' ') + '\n')
      this.orders.set(kind, [...ids])
    }
  }

  row(kind: Kind, id: number, values: readonly (number | boolean)[]): void {
    const rows = inside(this.last, kind, () => new Map())
    const old = rows.get(id)
    if (old && values.every((value, i) => (Number(value) | 0) === old[i])) return
    const now = values.map((value) => Number(value) | 0)
    const changed = this.fields[kind]!.flatMap((field, i) => (old && old[i] === now[i] ? [] : [`${field}=${now[i]}`]))
    rows.set(id, now)
    this.out(`${kind} ${id} ${changed.join(' ')}\n`)
  }

  end(tick: number): void {
    this.out(`end ${tick}\n`)
  }
}

/** A record while it is read: the state of the game at one tick. It takes the bytes, since that of a whole campaign is longer than a string can be. */
export class RecordReader {
  readonly header = new Map<string, string>()
  readonly fields = new Map<string, string[]>()
  tick = -2
  /** The state of rand(), its steps since the last tick, RandNumb and SimRandIndex. */
  random: number[] = []
  events: string[] = []
  readonly orders = new Map<string, number[]>()
  readonly rows = new Map<string, Map<number, Map<string, number>>>()
  /** What this tick changed: the kinds with a new order, and for each kind the ids of its changed rows. */
  readonly reordered = new Set<string>()
  readonly touched = new Map<string, Set<number>>()
  /** The line that ends the record, or null as long as none was read. */
  ended: string | null = null
  private readonly record: Buffer
  private at = 0
  /** The line at `at`, or null behind the last one. */
  private line: string | null = null

  constructor(record: Buffer) {
    this.record = record
    this.read()
    if (this.line !== 'record 1') throw new Error('not a record')
    for (this.read(); this.line !== null && !/^(tick|end) /.test(this.line); this.read()) {
      const [word, ...rest] = this.line.split(' ')
      if (word === 'fields') this.fields.set(rest[0], rest.slice(1))
      else if (word) this.header.set(word, rest.join(' '))
    }
  }

  private read(): void {
    const end = this.record.indexOf(10, this.at)
    this.line = end < 0 ? null : this.record.toString('latin1', this.at, end)
    this.at = end + 1
  }

  /** Reads the next tick. False at the end, or where the record breaks off: a tick counts only when the next one or the end follows. */
  next(): boolean {
    const line = this.line ?? ''
    if (line.startsWith('end ')) this.ended = line
    if (!line.startsWith('tick ')) return false
    const [, tick, ...random] = line.split(' ').map(Number)
    this.tick = tick
    this.random = random
    this.events = []
    this.reordered.clear()
    this.touched.clear()
    for (this.read(); this.line !== null; this.read()) {
      const words: string[] = this.line.split(' ')
      const kind = words[0]
      if (kind === 'tick' || kind === 'end') return true
      if (kind === 'event') this.events.push(words.slice(1).join(' '))
      else if (words[1] === 'order') {
        inside(this.orders, kind, () => []).splice(Number(words[2]), Number(words[3]), ...words.slice(4).map(Number))
        this.reordered.add(kind)
      } else {
        const id = Number(words[1])
        const row = inside(inside(this.rows, kind, () => new Map()), id, () => new Map())
        for (const word of words.slice(2)) {
          const equals = word.indexOf('=')
          row.set(word.slice(0, equals), Number(word.slice(equals + 1)))
        }
        inside(this.touched, kind, () => new Set()).add(id)
      }
    }
    return false
  }
}

/** What the map holds for a key, made first if there is nothing. */
function inside<K, V>(map: Map<K, V>, key: K, make: () => V): V {
  let value = map.get(key)
  if (value === undefined) map.set(key, (value = make()))
  return value
}

const CLASS: Record<string, string> = {
  HOUSE: 'HOUSE_', BUILDING: 'STRUCT_', UNIT: 'UNIT_', INFANTRY: 'INFANTRY_', AIRCRAFT: 'AIRCRAFT_', BULLET: 'BULLET_', ANIM: 'ANIM_', TERRAIN: 'TERRAIN_',
}
const ENUM: Record<string, string> = {
  Mission: 'MISSION_', SuspendedMission: 'MISSION_', MissionQueue: 'MISSION_', LastMessage: 'RADIO_', House: 'HOUSE_', Owner: 'HOUSE_', ActLike: 'HOUSE_', WhoLastHurtMe: 'HOUSE_', PlayerPtr: 'HOUSE_',
  Doing: 'DO_', BState: 'BSTATE_', QueueBState: 'BSTATE_', JustBuilt: 'STRUCT_', SabotagedType: 'STRUCT_', Type: 'STRUCT_', TType: 'TEMPLATE_', Overlay: 'OVERLAY_', Smudge: 'SMUDGE_', Land: 'LAND_',
  Event: 'EVENT_', Action: 'TriggerClass_ACTION_',
}
const TARGETS = /^(Next|Trigger|Radio|Member|Team|Object|Payback|OccupierPtr|Cargo\.CargoHold|Factory|TarCom|NavCom|SuspendedTarCom|SuspendedNavCom|ArchiveTarget|WhomToRepay|MissionTarget|Target|FlagLocation|Overlapper.*)$/

function nameOf(prefix: string, value: number): string {
  for (const [name, number] of Object.entries(defines)) {
    if (number === value && name.startsWith(prefix) && !/_(COUNT|FIRST|LAST)$/.test(name)) return name
  }
  return String(value)
}

/** A value for people: `5 (MISSION_GUARD)`, `UNIT 3`, `cell 12,30 + 128,64`. */
export function show(kind: string, field: string, value: number): string {
  const prefix = field === 'Class' ? CLASS[kind] : ENUM[field]
  if (prefix) {
    const name = nameOf(prefix, value)
    return name === String(value) ? name : `${value} (${name})`
  }
  if (value !== 0 && (TARGETS.test(field) || (kind === 'TEAM' && field === 'Class'))) return `${value} (${target(value)})`
  if (/(Coord|HeadTo)$/.test(field)) return `${value} (cell ${(value >>> 8) & 0xff},${value >>> 24} + ${value & 0xff},${(value >>> 16) & 0xff})`
  return String(value)
}

/** What a TARGET names: `UNIT 3`, `cell 12,30`. */
export function target(value: number): string {
  const [kind, id] = [value >> defines.TARGET_MANTISSA, value & ((1 << defines.TARGET_MANTISSA) - 1)]
  if (kind === defines.KIND_CELL) return `cell ${id & 63},${id >> 6}`
  return `${kind === 15 ? 'FACTORY' : nameOf('KIND_', kind).replace('KIND_', '')} ${id}`
}

// The engine as the judge and other programs in Node use it: the game's data from the disk, and a mission from its name, without sound.

import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import {
  As_Object, Choose_Skirmish, Coord_Cell, CurrentObject, EventClass_Anim, EventClass_Int, EventClass_Int_Cell, EventClass_Mission, EventClass_Rtti_Cell,
  EventClass_Rtti_Int, EventClass_Special, EventClass_Target, EventClass_Type, G, Handle_Team, Init_Game, KN_LALT, KN_LCTRL, KN_LSHIFT, Keyboard,
  Load_Game, MPlayerFilenum, Main_Game, Map as TheMap, OutList, Player_Saves, SAMPLE_NONE, STRUCT_WEAP, Special, SpecialClass, Unselect_All, type EventClass, type FolderType,
} from './all.ts'
import * as defines from './defines.ts'

export * from './all.ts'

/**
 * The MIX files of a folder, or of several with `:` between them. Of two files with one name the first counts. Only of GENERAL.MIX each disc has its own, with
 * the missions of its side: the second one gets a name with which Init_Game finds it too. The films and the music, 800 MB, are left out.
 */
function Read_Folder(path: string): FolderType {
  const files = new Map<string, string>()
  for (const folder of path.split(':')) {
    for (const name of readdirSync(folder).sort()) {
      const upper = name.toUpperCase()
      if (!upper.endsWith('.MIX') || upper === 'MOVIES.MIX' || upper === 'SCORES.MIX') continue
      if (!files.has(upper)) files.set(upper, join(folder, name))
      else if (upper === 'GENERAL.MIX') files.set('SC-GENERAL.MIX', join(folder, name))
    }
  }
  return {
    Names: [...files.keys()],
    Read: (name) => {
      const file = files.get(name.toUpperCase())
      return file === undefined ? null : new Uint8Array(readFileSync(file))
    },
  }
}

let Folder: FolderType | null = null

/** Takes the game's data from a folder, or from several with `:` between them. */
export function Open_Folder(data: string): void {
  Folder = Read_Folder(data)
}

/**
 * Loads a mission, up to its first tick. The difficulty is 0 for easy, 1 for normal and 2 for hard. With `skirmish` it is a map for several players, and these are
 * the settings of the battle on it, in the order of SKIRMISH in judge/format.ts.
 */
export function Start_Mission(name: string, seed: number, difficulty: number, skirmish?: readonly number[]): void {
  if (Folder === null) throw new Error('no folder with the data is open')
  G.SampleType = SAMPLE_NONE
  if (!Init_Game(Folder)) throw new Error('CCLOCAL.MIX or CONQUER.MIX is missing')
  // The middle of the map, where the pointer does not scroll it. The original has it there too when it is judged.
  Keyboard.MouseX = 240
  Keyboard.MouseY = 200
  G.CustomSeed = seed
  if (skirmish) {
    const [Side, Color, Credits, Bases, Tiberium, Crates, Units, Level, Computers, Flags] = skirmish
    Choose_Skirmish({
      Map: MPlayerFilenum.indexOf(Number(name.slice(3, 5))), Name: 'Player', Side, Color, Credits, Bases: Bases === 1, Tiberium: Tiberium === 1, Crates: Crates === 1,
      Units, Level, Computers, Flags: Flags === 1,
    })
  }
  if (!Main_Game(skirmish ? null : name, difficulty)) throw new Error(`the mission ${name} does not load`)
  // Here judge.cpp leaves the original in another state than its menus and its command line do: nothing was won yet, and the hard game keeps the health bars.
  G.SabotagedType = STRUCT_WEAP
  Special.IsHealthBar = true
}

type Make = (type: number, values: readonly number[]) => EventClass
const type_only: Make = (type) => EventClass_Type(type)
const target: Make = (type, [whom]) => EventClass_Target(type, whom)
const int: Make = (type, [value]) => EventClass_Int(type, value)
const rtti_int: Make = (type, [rtti, id = 0]) => EventClass_Rtti_Int(type, rtti, id)

/** How the values of an order, in the order of parseOrders() in judge/format.ts, go into its event. tools/original/judge.cpp does the same. */
const EVENTS: Record<string, Make> = {
  MEGAMISSION: (_, [whom, mission, tarcom, navcom]) => EventClass_Mission(whom, mission, tarcom, navcom),
  IDLE: target,
  SCATTER: target,
  PRIMARY: target,
  REPAIR: target,
  SELL: target,
  ALLY: int,
  GAMESPEED: int,
  PRODUCE: rtti_int,
  SUSPEND: rtti_int,
  ABANDON: rtti_int,
  PLACE: (type, [rtti, cell]) => EventClass_Rtti_Cell(type, rtti, cell),
  SPECIAL_PLACE: (type, [weapon, cell]) => EventClass_Int_Cell(type, weapon, cell),
  ANIMATION: (_, [anim, house, coord]) => EventClass_Anim(anim, house, coord | 0),
  DESTRUCT: type_only,
  DEPLOY: type_only,
  OPTIONS: type_only,
  EXIT: type_only,
  SPECIAL: (_, [bits]) => {
    const special = new SpecialClass()
    const flags = Object.keys(special) as (keyof SpecialClass)[]
    return EventClass_Special(Object.assign(special, Object.fromEntries(flags.map((flag, i) => [flag, ((bits >> i) & 1) !== 0]))))
  },
}

/** TacticalClass::Action when the left button goes up over this place on the map, with the keys 1 ctrl, 2 alt and 4 shift held down and no others. */
function Click(coord: number, keys: number): void {
  const first = CurrentObject[0]
  if (first === undefined) return
  // Somebody else can be at the keyboard at the same time
  const before = Keyboard.Held
  Keyboard.Held = new Set([KN_LCTRL, KN_LALT, KN_LSHIFT].filter((_, bit) => (keys >> bit) & 1).map((key) => key & 0xff))
  const cell = Coord_Cell(coord)
  const object = TheMap.Cell(cell).IsVisible ? TheMap.Close_Object(coord) : null
  TheMap.Mouse_Left_Release(cell, 0, 0, object, object ? first.What_Action_Object(object) : first.What_Action_Cell(cell))
  Keyboard.Held = before
}

/** What the player does without an event: it takes effect at once. */
/** The games of the orders SAVE and LOAD, by their numbers. */
const Saved: string[] = []

const AT_ONCE: Record<string, (values: readonly number[]) => void> = {
  SELECT: ([whom]) => {
    const object = As_Object(whom)
    if (object?.IsActive) object.Select()
  },
  UNSELECT: () => Unselect_All(),
  TEAM: ([team, action]) => Handle_Team(team, action),
  CLICK: ([coord, keys]) => Click(coord, keys),
  // Not the player: the judge wants to see the next mission.
  WIN: () => void (G.PlayerWins = true),
  LOSE: () => void (G.PlayerLoses = true),
  // In the options, which the judge does not always open.
  RESTART: () => void (G.PlayerRestarts = true),
  // The player's own dialog does it: see saveload.ts.
  SAVE: ([place]) => void (Saved[place] = Player_Saves()),
  LOAD: ([place]) => void Load_Game(Saved[place], undefined, true),
  LEAVES: ([building, ioned]) => void ([G.SabotagedType, G.TempleIoned] = [building, ioned !== 0]),
}

/** An order of the player, as the game would queue it after a click. */
export function Give_Order(type: string, values: readonly number[]): void {
  const at_once = AT_ONCE[type]
  if (at_once !== undefined) return at_once(values)
  const make = EVENTS[type]
  const number = (defines as Record<string, number>)[`EventClass_${type}`]
  if (make === undefined || number === undefined) throw new Error(`an order of an unknown type: ${type}`)
  if (!OutList.Add(make(number, values))) throw new Error('the queue of orders is full')
}

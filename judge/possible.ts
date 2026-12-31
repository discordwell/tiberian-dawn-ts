// Whether a person could give an order at this moment in the original, with the mouse (see mouse.ts), the keys and the sidebar. The players ask it before each order, and
// port.ts for a whole play with -impossible FILE. How fast a hand is does not count: twenty clicks may fall into one tick.

import * as td from '../src/engine/all.ts'
import { ask, clicks, clicksOn, inReach, press, selectable, type Click } from './mouse.ts'

const { CurrentObject, G, Keyboard, Map: map, OutList } = td

/** The keys that change what a click means. */
const HELD: readonly (readonly number[])[] = [[], [td.KN_LCTRL], [td.KN_LALT], [td.KN_LCTRL, td.KN_LALT], [td.KN_LSHIFT]]

export const nameOf = (o: td.ObjectClass): string => o.Class_Of().IniName
const show = (o: td.ObjectClass | null): string => {
  if (!o?.IsActive) return 'something that is gone'
  const cell = td.Coord_Cell(o.Center_Coord())
  return `${nameOf(o)} at ${td.Cell_X(cell)},${td.Cell_Y(cell)}`
}

/** Runs it with these keys held down and no others. Somebody else can be at the keyboard at the same time. */
export function holding(keys: readonly number[], click: () => void): void {
  const before = Keyboard.Held
  Keyboard.Held = new Set(keys.map((key) => key & 0xff))
  click()
  Keyboard.Held = before
}

/** What the secret words in the section [Options] of CONQUER.INI change: see OptionsClass.Load_Settings. */
export const WORDS: Readonly<Record<string, Partial<td.SpecialClass>>> = {
  Rotation: { IsThreePoint: true }, Helipad: { IsSeparate: true }, MCV: { IsMCVDeploy: true }, Bibs: { IsRoad: true }, TreeTarget: { IsTreeTarget: true }, Combat: { IsDefenderAdvantage: false },
  CombatIQ: { IsSmartDefense: true, IsScatter: true }, Overrun: { IsGross: true }, Sounds: { IsJuvenile: true }, Scrolling: { IsScrollMod: true }, TrueNames: { IsNamed: true }, Scores: { IsVariation: true },
}
/** The value of the order SPECIAL with these words: the rules as they are and what the words change. */
export function rulesBy(words: readonly string[]): number {
  const rules = Object.assign({}, td.Special, ...words.map((word) => WORDS[word]))
  return Object.values(rules).reduce<number>((bits, flag, i) => bits | (Number(flag) << i), 0)
}

/** What clicks on an object or a cell order those who are selected, each as `Type Whom Mission Target Destination`. Nothing changes within a tick but the selection. */
const known = { for: '', orders: new Map<number, Set<string>>() }
const wordOf = (type: number, ...values: readonly number[]): string => [type, ...values.map((value) => value >>> 0)].join(' ')
function ordered(at: number): Set<string> {
  const now = [td.Frame, ...CurrentObject.map((o) => o.As_Target())].join(' ')
  if (known.for !== now) known.orders.clear()
  known.for = now
  let orders = known.orders.get(at)
  if (orders === undefined) {
    known.orders.set(at, (orders = new Set()))
    const object = td.As_Object(at)
    const where: Iterable<Click> = td.Is_Target_Cell(at) ? clicks(td.As_Cell(at)) : object === null ? [] : clicksOn(object)
    const seen = new Set<string>()
    for (const click of where) {
      // Every pixel on the same thing says the same
      const what = `${click.radar} ${click.object?.As_Target()}`
      if (seen.has(what)) continue
      seen.add(what)
      for (const keys of HELD) {
        const from = OutList.Array.length
        holding(keys, () => press(click))
        for (const { Type, Data: d } of OutList.Array.splice(from)) orders.add(Type === td.EventClass_MEGAMISSION ? wordOf(Type, d.Whom, d.Mission, d.Target, d.Destination) : wordOf(Type, d.Whom))
      }
    }
  }
  return orders
}

/** SelectClass::Action: a click on an icon of the sidebar. */
function sidebar(type: string, [rtti, id]: readonly number[]): string | null {
  const icons = map.Column.flatMap((strip) => strip.Buildables.slice(0, strip.BuildableCount)).filter((icon) => icon.BuildableType === rtti)
  const icon = type === 'PRODUCE' ? icons.find((one) => one.BuildableID === id) : icons.find((one) => one.Factory !== -1)
  if (!map.IsSidebarActive || icon === undefined) return 'the sidebar does not offer it'
  const factory = icon.Factory === -1 ? null : td.Factories.Raw_Ptr(icon.Factory)
  switch (type) {
    case 'PRODUCE': return factory === null ? (factoryOf(rtti) === null ? null : 'the factory is busy') : factory.Is_Building() || factory.Has_Completed() ? 'it is at work' : null
    case 'SUSPEND': return factory!.Is_Building() ? null : 'nothing is being built'
    case 'ABANDON': return factory!.Is_Building() ? 'it is not on hold' : null
    default: return !factory!.Has_Completed() ? 'nothing is finished' : factory!.Get_Object()?.Who_Can_Build_Me(false, false) ? null : 'without a free door the click calls it off instead'
  }
}

/** What the player builds of this kind, or null. */
export function factoryOf(rtti: number): td.FactoryClass | null {
  const { BuildingFactory, InfantryFactory, UnitFactory, AircraftFactory } = G.PlayerPtr!
  const place = { [td.RTTI_BUILDINGTYPE]: BuildingFactory, [td.RTTI_INFANTRYTYPE]: InfantryFactory, [td.RTTI_UNITTYPE]: UnitFactory, [td.RTTI_AIRCRAFTTYPE]: AircraftFactory }[rtti] ?? -1
  return place === -1 ? null : td.Factories.Raw_Ptr(place)
}

/** The special weapon that the sidebar shows by this number. */
export const weapon = (id: number): td.SuperClass | undefined => {
  const { IonCannon, NukeStrike, AirStrike } = G.PlayerPtr!
  return { [td.SPC_ION_CANNON]: IonCannon, [td.SPC_NUCLEAR_BOMB]: NukeStrike, [td.SPC_AIR_STRIKE]: AirStrike }[id]
}

function check(type: string, values: readonly number[]): string | null {
  const [first = 0, second = 0, third = 0, fourth = 0] = values
  const object = /^(MEGAMISSION|IDLE|SCATTER|SELECT|PRIMARY|SELL|REPAIR)$/.test(type) ? td.As_Object(first) : null
  if (/^(MEGAMISSION|IDLE|SCATTER|PRIMARY)$/.test(type) && !object?.IsSelected) return `${show(object)} is not selected`
  // These buttons take the selection away
  if (/^(SELL|REPAIR|SPECIAL_PLACE)$/.test(type) || (type === 'PLACE' && second !== -1)) if (CurrentObject.length > 0) return 'somebody is still selected'
  switch (type) {
    case 'MEGAMISSION': {
      if (second === td.MISSION_GUARD_AREA && !third && !fourth && object!.Can_Player_Move() && object!.Can_Player_Fire()) return null // the key G
      return ordered(third || fourth || first).has(wordOf(td.EventClass_MEGAMISSION, ...values)) ? null : `no click orders ${show(object)} to do ${second} to ${third || fourth}`
    }
    case 'PRIMARY': return ordered(first).has(wordOf(td.EventClass_PRIMARY, first)) ? null : 'no click makes it the first'
    // The keys S and X
    case 'IDLE': return object!.Can_Player_Move() || (object!.Can_Player_Fire() && object!.What_Am_I() !== td.RTTI_BUILDING) ? null : `the key does nothing for ${show(object)}`
    case 'SCATTER': return object!.Can_Player_Move() ? null : `the key does nothing for ${show(object)}`
    case 'SELECT': return object !== null && selectable(object) ? null : `nobody can select ${show(object)}`
    case 'TEAM': return first >= 0 && first < 9 ? null : 'there is no key for this group'
    case 'SELL': case 'REPAIR': {
      if (!G.PlayerPtr!.BScan) return 'who has no building has no such button'
      if (type === 'SELL' && td.Is_Target_Cell(first)) {
        const cell = td.As_Cell(first)
        const { Overlay, Owner } = map.Cell(cell)
        const wall = Overlay !== td.OVERLAY_NONE && td.OverlayTypeClass.As_Reference(Overlay).IsWall && Owner === G.PlayerPtr!.Class.House
        return wall && [...clicks(cell)].some((click) => click.object === null && !click.radar) ? null : 'no wall of his'
      }
      if (!object?.IsActive || object.Owner() !== G.PlayerPtr!.Class.House) return 'it is not his'
      if (!(type === 'SELL' ? object.Can_Demolish() : object.Can_Repair())) return `${show(object)} is not for that`
      return inReach(object) ? null : `the pointer does not find ${show(object)}`
    }
    case 'PRODUCE': case 'SUSPEND': case 'ABANDON': return sidebar(type, values)
    case 'PLACE': {
      const no = sidebar('PLACE', [first === td.RTTI_BUILDING ? td.RTTI_BUILDINGTYPE : first])
      if (no !== null || second === -1) return no ?? (first === td.RTTI_BUILDINGTYPE ? 'a building needs a place' : null)
      // Where the marks are red the click is possible too, but not too far from the base
      return first === td.RTTI_BUILDING && (factoryOf(td.RTTI_BUILDINGTYPE)!.Get_Object() as td.BuildingClass).Passes_Proximity_Check(second) ? null : 'it is too far from the base'
    }
    case 'SPECIAL_PLACE': {
      if (sidebar('PRODUCE', [td.RTTI_SPECIAL, first]) === 'the sidebar does not offer it') return 'the sidebar does not offer the weapon'
      if (!weapon(first)?.Is_Ready()) return 'the weapon is not ready'
      return map.In_Radar(second) ? null : 'the target is outside the map'
    }
    case 'ANIMATION': return first === td.ANIM_MOVE_FLASH && second === G.PlayerPtr!.Class.House && CurrentObject.length > 0 ? null : 'no click makes this mark'
    case 'GAMESPEED': return first >= 0 && first < 7 ? null : 'the slider does not go there'
    case 'CLICK': return map.In_Radar(td.Coord_Cell(first)) ? null : 'the place is beside the map'
    case 'UNSELECT': case 'DESTRUCT': case 'RESTART': case 'SAVE': case 'LOAD': return null // the right button, the key R, and the options
    case 'ALLY': return G.GameToPlay !== td.GAME_NORMAL ? null : 'a mission has no key for it'
    // It stands for the secret words in CONQUER.INI, which are read before a mission begins
    case 'SPECIAL': return td.Frame === 0 && ((first ^ rulesBy([])) & ~(rulesBy(Object.keys(WORDS)) ^ rulesBy([]))) === 0 ? null : 'only secret words in CONQUER.INI change the rules, before the mission'
    case 'WIN': case 'LOSE': return 'no player can order how it ends'
    default: return `${type} is not looked at`
  }
}

/** Why nobody could give this order now, or null. The game stays as it was. */
export function impossible(type: string, values: readonly number[]): string | null {
  return ask(() => check(type, values))
}

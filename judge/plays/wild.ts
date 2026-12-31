// A player who looks for trouble. He does what players rarely do, often several things to the same object in one tick: special weapons at anybody, selling what is
// being built, attacked, entered or repaired, getting in and out under fire, engineers and the commando in every door, shots at his own.

import * as td from '../../src/engine/all.ts'
import { weapon } from '../possible.ts'
import { General } from './general.ts'
import type { Hands, Mine } from './hands.ts'
import { alive, cellOf, isAircraft, isBuilding, isInfantry, nameOf } from './player.ts'
import { RandomPlayer, TYPES } from './random.ts'

const { Map: map } = td

const TABLES: Record<number, (id: number) => { IniName: string }> = {
  [td.RTTI_INFANTRYTYPE]: (id) => td.InfantryTypeClass.As_Reference(id), [td.RTTI_UNITTYPE]: (id) => td.UnitTypeClass.As_Reference(id),
  [td.RTTI_AIRCRAFTTYPE]: (id) => td.AircraftTypeClass.As_Reference(id),
}
const RARE = /^(E4|E5|E6|RMBO|APC|TRAN|MCV|HARV|STNK|FTNK|MSAM|MLRS|ARTY|HELI|ORCA)$/
/** What he sells seldom, or he would never fire what it takes long to load. */
const DEAR = /^(FACT|EYE|TMPL|HQ|HPAD|AFLD|WEAP)$/
const CARRIERS = /^(APC|TRAN)$/

export class WildPlayer extends RandomPlayer {
  private readonly wild: readonly (readonly [number, () => void])[]
  /** What he has his eye on: he does the next things to it too. */
  private victim: Mine | undefined

  constructor(hands: Hands, seed: number) {
    super(hands, seed)
    const often = (most: number): number => Math.ceil(this.dice.pick([0, most / 4, most, most, 2 * most]))
    this.wild = [
      [often(16), () => this.aim()], [often(14), () => this.trade()], [often(20), () => this.carry()], [often(16), () => this.enter()], [often(8), () => this.betray()],
      [often(14), () => this.recruit()], [often(4), () => this.crowd()], [often(10), () => this.pile()], [1, () => this.explore()],
    ]
  }

  override think(): void {
    super.think()
    // First he needs something to play with
    const { buildings } = this
    const founding = buildings.length < 10 && td.Frame < 6000 && (buildings.some((b) => nameOf(b) === 'FACT') || this.men.some((o) => nameOf(o) === 'MCV'))
    if (this.dice.below(founding ? 40 : 5) > 0) return
    if (this.victim !== undefined && (!alive(this.victim) || this.dice.chance(20))) this.victim = undefined
    for (let deeds = this.dice.pick([1, 1, 2, 3]); deeds > 0 && this.hands.room > 30; deeds--) this.one_of(this.wild)
  }

  private get own(): Mine[] {
    return [...this.buildings, ...this.men]
  }
  /** Something in the middle of something else: being built or sold, docked, burdened, aimed at. */
  private busy(list: Mine[]): Mine[] {
    const hunted = new Set(this.everybody.flatMap((o) => [o.TarCom, isBuilding(o) ? 0 : (o as td.FootClass).NavCom]))
    const missions: readonly number[] = [td.MISSION_CONSTRUCTION, td.MISSION_DECONSTRUCTION, td.MISSION_ENTER, td.MISSION_UNLOAD, td.MISSION_MISSILE]
    return list.filter((o) => hunted.has(o.As_Target()) || o.In_Radio_Contact() || o.Cargo.How_Many() > 0 || missions.includes(o.Mission) || (isBuilding(o) && o.IsRepairing))
  }
  private one(list: Mine[]): Mine | undefined {
    const { dice } = this
    if (this.buildings.length < 5) list = list.filter((o) => nameOf(o) !== 'MCV')
    if (this.victim !== undefined && list.includes(this.victim) && dice.chance(60)) return this.victim
    const some = dice.chance(60) ? this.busy(list) : []
    const from = some.length > 0 ? some : list
    return from.length === 0 ? undefined : (this.victim = dice.pick(from))
  }

  private aim(): void {
    const { dice, hands } = this
    for (const id of dice.some([td.SPC_ION_CANNON, td.SPC_NUCLEAR_BOMB, td.SPC_AIR_STRIKE], 3)) {
      if (!weapon(id)!.Is_Ready()) continue
      const target = this.one(dice.chance(50) ? this.own : this.everybody)
      hands.give('SPECIAL_PLACE', id, target !== undefined && dice.chance(90) ? cellOf(target) : this.anywhere())
      // A second click before the first shot has begun
      if (dice.chance(30)) hands.give('SPECIAL_PLACE', id, this.anywhere())
    }
  }

  private trade(): void {
    const { dice, hands } = this
    const object = this.one(this.own.filter((o) => o.Can_Demolish() && (!DEAR.test(nameOf(o)) || dice.chance(4))))
    if (object === undefined) return
    if (isBuilding(object) && dice.chance(30)) hands.give('REPAIR', object.As_Target())
    if (isBuilding(object) && this.buildings.length < Math.max(10, this.keeps) && (this.keeps > 0 || !dice.chance(5))) return
    for (let i = dice.pick([1, 1, 1, 2, 3]); i > 0; i--) hands.give('SELL', object.As_Target())
    if (dice.chance(30)) for (const man of dice.some(this.men, 3)) hands.click([man], object, { alt: dice.chance(50) })
  }

  private carry(): void {
    const { dice, hands, foes } = this
    const carriers = this.men.filter((o) => CARRIERS.test(nameOf(o)))
    if (carriers.length === 0) return this.recruit(CARRIERS)
    const ship = this.victim !== undefined && carriers.includes(this.victim) ? this.victim : (this.victim = dice.pick(carriers))
    const men = this.men.filter(isInfantry)
    const near = men.filter((o) => ship.Distance_Abstract(o) < 0x1000)
    const deed = dice.below(ship.Cargo.How_Many() > 0 ? 100 : 50)
    if (deed < 40 && men.length > 0) return hands.click(dice.some(near.length > 0 ? near : men, 1 + dice.below(7)), ship)
    if (deed < 50) return hands.click([ship], this.near(cellOf(ship), 6))
    if (deed < 70) return hands.click([ship], ship)
    if (deed < 85 && foes.length > 0) return hands.click([ship], this.near(cellOf(dice.pick(foes)), 3))
    if (deed < 90) return hands.click(dice.some(men, 3), ship, { ctrl: true })
    hands.click([ship], ship)
    hands.click([ship], this.near(cellOf(ship), 3))
  }

  /** Whoever can go into a building goes into any, together, and one that is being sold too. */
  private enter(): void {
    const { dice, hands } = this
    const men = this.men.filter((o) => /^(E6|RMBO)$/.test(nameOf(o)))
    if (men.length === 0) return this.recruit(/^(E6|RMBO)$/)
    const group = dice.some(men, 1 + dice.below(4))
    const doors = this.everybody.filter((o) => isBuilding(o) && map.Cell(cellOf(o)).IsVisible)
    const foreign = doors.filter((o) => !this.mine(o))
    const door = this.one(foreign.length > 0 && dice.chance(75) ? foreign : doors)
    if (door === undefined) return this.explore(group)
    hands.click(group, door, { ctrl: this.mine(door) && dice.chance(50) })
    if (this.mine(door) && this.buildings.length > Math.max(10, this.keeps) && dice.chance(10)) hands.give('SELL', door.As_Target())
  }

  /** Shots at his own. */
  private betray(): void {
    const { dice, hands } = this
    const target = this.one(this.own.filter((o) => !isBuilding(o) || dice.chance(20)))
    if (target === undefined) return
    const men = this.men.filter((o) => o !== target && o.Is_Weapon_Equipped()).sort((a, b) => target.Distance_Abstract(a) - target.Distance_Abstract(b)).slice(0, 12)
    if (men.length > 0) hands.click(dice.some(men, 1 + dice.below(6)), target, { ctrl: true })
  }

  private recruit(what: RegExp = RARE): void {
    for (const rtti of this.dice.some(TYPES.slice(1), 3)) {
      const choice = this.offers(rtti).filter((id) => what.test(TABLES[rtti]!(id).IniName))
      if (choice.length > 0 && this.house.Available_Money() >= this.saves && this.hands.give('PRODUCE', rtti, this.dice.pick(choice))) return
    }
  }

  /** As many soldiers and vehicles as the factories give, until the heaps are full. */
  private crowd(): void {
    for (const rtti of TYPES.slice(1)) {
      const choice = this.offers(rtti)
      if (!this.hands.give('PLACE', rtti, -1) && choice.length > 0 && this.house.Available_Money() >= this.saves) this.hands.give('PRODUCE', rtti, choice[0]!)
    }
  }

  /** Orders to the same one, one after the other in the same tick. */
  private pile(): void {
    const { dice, hands, men } = this
    if (men.length === 0) return
    const man = this.victim !== undefined && men.includes(this.victim) ? this.victim : (this.victim = dice.pick(men))
    for (let i = 2 + dice.below(5); i > 0 && hands.room > 30; i--) {
      const target = this.one(this.everybody)
      const deed = dice.below(8)
      if (deed < 2) hands.key([man], dice.pick(['IDLE', 'SCATTER', 'GUARD']))
      else if (deed === 2) hands.click([man], man)
      else if (deed === 3) hands.click([man], this.anywhere(), { shift: dice.chance(50) })
      else if (deed === 4) hands.click([man], this.near(cellOf(man), 5), { ctrl: true, alt: dice.chance(50) })
      else if (target !== undefined) hands.click([man], target, { ctrl: dice.chance(20), alt: dice.chance(20) })
    }
    if (!isAircraft(man) && dice.chance(30)) hands.give('SELL', man.As_Target())
  }
}

/** A general with a good base, who also does whatever comes to his mind. So he lives long enough for everything that a rich base can make. */
export class Tinkerer extends General {
  private readonly moods: WildPlayer

  constructor(hands: Hands, seed: number) {
    super(hands, seed, '') // a mission's script counts on more order than he keeps
    hands.marks = true
    this.moods = new WildPlayer(hands, seed + 1000)
    Object.assign(this.moods, { keeps: 16, saves: 1500 })
    Object.assign(this.plan, { wave: 25, guns: 6, infantry: 20, everything: true, thrift: 1500 })
  }

  override think(): void {
    this.plan.attack = td.Frame > 20000 // the game is over when the last enemy is gone
    super.think()
    if (this.dice.below(td.Frame < 12000 ? 15 : 5) === 0) this.moods.think()
  }
}

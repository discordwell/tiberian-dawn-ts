// A player who wants to win. He builds a base, harvests, gathers an army, and leads it from one enemy to the next until none is left. Missions that ask for
// something else have a script in missions/, which takes the people it needs out of the general's hands. He knows where everybody is, as somebody who plays the
// mission for the tenth time, but he only clicks on what the game lets a player click on.

import * as td from '../../src/engine/all.ts'
import { inReach } from '../mouse.ts'
import { factoryOf, weapon } from '../possible.ts'
import type { Hands, Mine } from './hands.ts'
import { SCRIPTS, type Script } from './missions.ts'
import { beside, cellsTo, danger, passable, ways, weaponsOf, type Ways } from './paths.ts'
import { alive, apart, cellOf, HARMLESS, isAircraft, isBuilding, isInfantry, nameOf, onMap, Player } from './player.ts'

export type { Script }
const { Map: map } = td
export type Foot = Mine & td.FootClass

interface Walk {
  /** How near is there. */
  near?: number
  fear?: number
  shoot?: boolean
  /** Stops him. */
  until?: () => boolean
}

/** From the best to the worst. */
const TANKS = ['HTNK', 'MTNK', 'FTNK', 'LTNK', 'STNK', 'BGGY', 'JEEP', 'BIKE', 'APC']
const PLANTS = [td.STRUCT_ADVANCED_POWER, td.STRUCT_POWER]
const BARRACKS = [td.STRUCT_BARRACKS, td.STRUCT_HAND]
const FACTORIES = [td.STRUCT_WEAP, td.STRUCT_AIRSTRIP]
const GUNS = [td.STRUCT_OBELISK, td.STRUCT_ATOWER, td.STRUCT_TURRET, td.STRUCT_GTOWER]
const idle = (man: Foot): boolean => !td.Target_Legal(man.NavCom) && !td.Target_Legal(man.TarCom)

export class General extends Player {
  /** Whom a script leads. The general leaves them alone. */
  readonly led = new Set<Mine>()
  /** How the general goes about it. A script may change it. */
  readonly plan = {
    /** The script does everything by itself, and the general nothing. */
    alone: false,
    /** So many fighters go out together. */
    wave: 14,
    harvesters: 3,
    refineries: 2,
    guns: 3,
    /** How many soldiers he keeps when he can make vehicles, and when he cannot. */
    infantry: 12,
    crowd: 30,
    /** Whom he trains, by chance. Who stands here twice comes twice as often. */
    soldiers: ['E1', 'E2', 'E3', 'E4', 'E5'] as readonly string[],
    /** Which part of the army shoots from afar. */
    artillery: 0.2,
    build: true,
    /** Buildings that are enough for a script, in this order, in place of a whole base. */
    order: null as readonly number[] | null,
    /** Where he may build. A mission with two bases has another place later. */
    place: (_cell: number): boolean => true,
    /** Whether he also builds one of each kind that he does not need. */
    everything: false,
    /** The money that has to be left before he makes fighters. It goes into buildings first. */
    thrift: 0,
    /** By the type of a building, the cell near which it goes. The construction vehicle too unfolds near its place. */
    near: {} as Record<number, number>,
    train: true,
    /** Whether damaged buildings are repaired. */
    repair: true,
    /** The vehicles that he makes, the best one first. */
    tanks: TANKS as readonly string[],
    /** Whether tanks run over soldiers. */
    crush: true,
    /** Which Tiberium the harvesters may fetch. */
    ore: (_cell: number): boolean => true,
    /** Whether damaged vehicles go back to the workshop. */
    heal: true,
    attack: true,
    /** The cell where those wait who are not on their way against the enemy, or null when each one waits where he is. */
    rally: null as number | null,
    /** Which enemies are worth going for. Civilians are not. */
    goal: (foe: Mine): boolean => !HARMLESS.test(nameOf(foe)) && !/^(C\d+|CHAN|DELPHI|MOEBIUS)$/.test(nameOf(foe)),
    /** Whom nobody shoots at, whatever weapon he has. */
    spare: (_foe: Mine): boolean => false,
    /** Whom somebody shoots at: the one with the least. `_others` is how much the others hurt him in 50 ticks already. */
    price: (man: Foot, foe: Mine, _others: number): number => man.Distance_Abstract(foe) / 256 + (foe.Is_Weapon_Equipped() ? 0 : 5),
  }
  private readonly script: Script | null
  /** The script did everything alone, and is through. */
  over = false
  private readonly wave = new Set<Mine>()
  private readonly told = new Map<Mine, number>()
  /** Whom each one was sent against last, and when. */
  private readonly shown = new Map<Mine, readonly [number, number]>()
  /** Whom each one could not get at by himself, and until when he does not try it again. */
  private readonly barred = new Map<Mine, readonly [number, number]>()
  private readonly resting = new Set<Foot>()
  /** Where each harvester stands, and since when. */
  private readonly stood = new Map<Mine, readonly [number, number]>()
  private home = -1
  private tries = 0

  constructor(hands: Hands, seed: number, mission: string) {
    super(hands, seed)
    hands.marks = false
    // No plan is the best for every mission, so another seed is another general
    if (seed !== 1) {
      const { dice } = this
      Object.assign(this.plan, {
        wave: dice.pick([6, 10, 14, 20, 28]), guns: dice.pick([0, 1, 3, 6]), infantry: dice.pick([4, 12, 20]), crowd: dice.pick([20, 30, 45]), refineries: dice.pick([1, 2, 2, 3]),
        harvesters: dice.pick([1, 2, 3, 4]), artillery: dice.pick([0, 0.1, 0.2, 0.4]), heal: dice.chance(70),
      })
    }
    this.script = SCRIPTS[mission]?.(this) ?? null
  }

  override think(): void {
    // The place of somebody who died goes to somebody new, whom no script leads
    for (const man of this.led) if (!man.IsActive) this.led.delete(man)
    const through = this.script?.next().done === true
    if (this.plan.alone) {
      this.over = through
      return
    }
    if (td.Frame % 10 === 3) this.keep()
    if (td.Frame % 15 === 7) this.lead()
  }

  // ---- For the scripts: each of these goes on for many ticks

  *wait(ticks: number): Script {
    for (let i = 0; i < ticks; i++) yield
  }

  /** Several things side by side, until all of them are done. */
  *together(...scripts: Generator<void, unknown, void>[]): Script {
    for (let going = scripts; ; ) {
      going = going.filter((script) => script.next().done !== true)
      if (going.length === 0) return
      yield
    }
  }

  /** The people of these types, whom the script leads from now on. */
  take(names: RegExp, most = Infinity): Foot[] {
    const found = (this.men.filter((o) => names.test(nameOf(o)) && !this.led.has(o)) as Foot[]).slice(0, most)
    for (const man of found) this.led.add(man)
    return found
  }

  /** Waits for somebody of this type to appear, and takes him. */
  *meet(names: RegExp): Generator<void, Foot, void> {
    for (;;) {
      const [man] = this.take(names, 1)
      if (man !== undefined) return man
      yield
    }
  }

  /** Makes somebody of this type, or waits for him, and takes him. */
  *make(rtti: number, type: number, names: RegExp): Generator<void, Foot, void> {
    for (;;) {
      const [man] = this.take(names, 1)
      if (man !== undefined) return man
      if (td.Frame % 10 === 0 && factoryOf(rtti) === null) this.hands.give('PRODUCE', rtti, type)
      yield
    }
  }

  /** The first of this type on the map, of whatever house. */
  find(names: RegExp): Mine | undefined {
    return this.everybody.find((o) => names.test(nameOf(o)))
  }

  /**
   * Leads some people to a cell, around the enemy's guns, and lets them shoot at what comes near. True when the first is there, false when he is dead.
   * `fear` is how many cells of detour a point of danger is worth.
   */
  *walk(who: readonly Foot[], cell: number, { near = 1, fear = 0.2, shoot = true, until = () => false }: Walk = {}): Generator<void, boolean, void> {
    const first = who[0]!
    for (let next = -1; ; ) {
      if (!alive(first)) return false
      if (apart(cellOf(first), cell) <= near || until()) return true
      if (td.Frame % 5 === 0) {
        const guns = danger(this.foes, first)
        // Only who is in reach already, so that nobody is drawn into the guns
        const close = shoot ? this.foes.filter((foe) => first.In_Range_Object_Int(foe, 0)) : []
        const free = this.fight(who.filter(alive), close, 7)
        const found = ways(first, guns, fear)
        const way = found.to(this.landOf(found, cell))
        const step = way[Math.min(6, way.length - 1)]
        for (const man of free) if (step !== undefined && (idle(man) || td.Target_Legal(man.TarCom) || (step !== next && td.Frame % 15 === 0))) this.hands.click([man], step)
        if (free.length > 0) next = step ?? -1
      }
      yield
    }
  }

  /** The nearest cell to this one to which a way leads. */
  private landOf(found: Ways, cell: number): number {
    for (let far = 0; far < 6; far++) {
      const at = beside(found, cell, far)
      if (at >= 0) return at
    }
    return cell
  }

  /** Clicks on an object until it is gone, or until `until`, or until all are inside it. Who waits for its door is not disturbed. */
  *press(who: readonly Foot[], on: td.ObjectClass, until: () => boolean = () => false): Script {
    // Who has just shot somebody can forget what he was to do there, and only walks
    const forgot = (man: Foot) => man.NavCom === on.As_Target() && man.Mission === td.MISSION_MOVE && man.MissionQueue === td.MISSION_NONE
    while (alive(on) && !until() && who.some(alive)) {
      if (td.Frame % 30 === 0) for (const man of who) if (alive(man) && ((idle(man) && man.Mission !== td.MISSION_ENTER) || forgot(man))) this.hands.click([man], on)
      yield
    }
  }

  // ---- The base

  private keep(): void {
    const { hands, house, buildings } = this
    if (this.plan.repair) for (const b of buildings) if (b.Can_Repair() && !b.IsRepairing && house.Available_Money() > 300) hands.give('REPAIR', b.As_Target())
    if (td.Frame % 30 === 3) {
      this.deploy()
      this.dig()
      // Who is brought by a boat or a helicopter gets out by himself. Who sits in a car of his own does not
      for (const car of this.men) if (!this.led.has(car) && !isBuilding(car) && car.Cargo.How_Many() > 0 && idle(car as Foot)) hands.click([car], car)
      this.fire()
    }
    this.resume()
    if (this.plan.build) this.build()
    if (this.plan.train) this.train()
  }

  /** What was ordered without the money for its first step is on hold until somebody clicks on it again. Who found the door blocked waits inside for another click too. */
  private resume(): void {
    for (const rtti of [td.RTTI_BUILDINGTYPE, td.RTTI_INFANTRYTYPE, td.RTTI_UNITTYPE, td.RTTI_AIRCRAFTTYPE]) {
      const factory = factoryOf(rtti)
      if (factory === null || factory.Is_Building()) continue
      if (factory.Has_Completed()) {
        if (td.Frame % 60 === 3 && rtti !== td.RTTI_BUILDINGTYPE) this.hands.give('PLACE', rtti, -1)
      } else if (this.house.Available_Money() >= 50) this.hands.give('PRODUCE', rtti, (factory.Get_Object() as td.BuildingClass | td.InfantryClass | td.UnitClass | td.AircraftClass).Class.Type)
    }
  }

  count(...types: readonly number[]): number {
    return this.buildings.filter((b) => types.includes(b.Class.Type)).length
  }

  /** Drives the construction vehicle to a place with room for a yard, near Tiberium, and unfolds it. */
  private deploy(): void {
    if (this.count(td.STRUCT_CONST) > 0) return
    for (const mcv of this.men.filter((o) => nameOf(o) === 'MCV' && !this.led.has(o)) as Foot[]) {
      if (mcv.Mission === td.MISSION_UNLOAD) {
        // When somebody comes into the way while it turns, it stands still for ever, until it is sent somewhere
        if (mcv.Status === 2 && !mcv.IsDeploying && !mcv.IsRotating) {
          const away = [1, -1, td.MAP_CELL_W, -td.MAP_CELL_W].map((step) => cellOf(mcv) + step).find((cell) => passable(mcv, cell) && map.Cell(cell).Cell_Occupier() === null)
          if (away !== undefined) this.hands.click([mcv], away)
        }
        continue
      }
      if (!idle(mcv) || mcv.IsDriving) continue
      if (this.home === cellOf(mcv) && this.tries++ < 5) {
        this.hands.click([mcv], mcv)
        // Somebody may stand where the yard is to be
        const near = this.men.filter((o) => o !== mcv && !this.led.has(o) && apart(cellOf(o), this.home) < 3)
        if (near.length > 0 && this.tries > 1) this.hands.key(near, 'SCATTER')
        continue
      }
      ;[this.tries, this.home] = [0, -1]
      const yard = td.BuildingTypeClass.As_Reference(td.STRUCT_CONST)
      const { cost } = ways(mcv, danger(this.foes, mcv), 1)
      const ore = this.ore.filter((_, i) => i % 5 === 0)
      const near = this.plan.near[td.STRUCT_CONST]
      // A place that a script names counts more than the way there
      const way = near === undefined ? 1 : 0.01
      let least = Infinity
      for (let cell = td.MAP_CELL_W + 1; cell < td.MAP_CELL_TOTAL; cell++) {
        if (cost[cell]! * way >= least || !yard.Legal_Placement(cell - td.MAP_CELL_W - 1)) continue
        // Room for the rest of the base
        let tight = 0
        for (let y = -4; y <= 4; y += 2) for (let x = -4; x <= 4; x += 2) if (!passable(mcv, cell + td.MAP_CELL_W * y + x)) tight++
        const price = cost[cell]! * way + (near === undefined ? tight + ore.reduce((min, other) => Math.min(min, apart(cell, other)), 20) / 2 : apart(cell, near))
        if (price < least) [least, this.home] = [price, cell]
      }
      if (this.home >= 0 && this.home !== cellOf(mcv)) this.hands.click([mcv], this.home)
    }
  }

  /** Harvesters that stand about go to the nearest Tiberium. Those on the way to a place under the enemy's guns, or where the plan does not want them, go to another one or come home. */
  private dig(): void {
    const harvesters = this.men.filter((o) => nameOf(o) === 'HARV' && !this.led.has(o)) as Foot[]
    if (harvesters.length === 0) return
    // Gunboats pass by, and do a harvester little harm
    const guns = danger(this.foes.filter((foe) => nameOf(foe) !== 'BOAT'), harvesters[0]!)
    const fields = this.ore.filter((cell) => this.plan.ore(cell))
    for (const harvester of harvesters) {
      const [place, since] = this.stood.get(harvester) ?? [-1, 0]
      if (place !== harvester.Coord) this.stood.set(harvester, [harvester.Coord, td.Frame])
      if (harvester.In_Radio_Contact()) continue
      // In a dead end they block each other for ever: one wants out, the others want in
      const jammed = place === harvester.Coord && td.Frame - since > 300 && td.Target_Legal(harvester.NavCom)
      if (jammed) this.stood.delete(harvester)
      const lost = harvester.Mission === td.MISSION_GUARD && idle(harvester)
      const goal = td.Is_Target_Cell(harvester.NavCom) ? td.As_Cell(harvester.NavCom) : cellOf(harvester)
      const astray = harvester.Mission === td.MISSION_HARVEST && (guns[goal]! > 0 || (goal !== cellOf(harvester) && !this.plan.ore(goal)))
      if (!jammed && !lost && !astray) continue
      const { cost } = ways(harvester, guns, 1)
      // Away from the guns only to a field that is not far
      const fit = (cell: number) => cost[cell]! < Infinity && !(jammed && apart(cell, cellOf(harvester)) < 5) && (!astray || (guns[cell] === 0 && cost[cell]! < 50))
      const [ore] = fields.filter(fit).sort((a, b) => cost[a]! - cost[b]!)
      const refinery = this.buildings.find((b) => b.Class.Type === td.STRUCT_REFINERY)
      if (ore !== undefined) this.hands.click([harvester], ore)
      else if (astray && refinery !== undefined) this.hands.click([harvester], refinery)
    }
  }

  get ore(): number[] {
    const found: number[] = []
    for (let cell = 0; cell < td.MAP_CELL_TOTAL; cell++) if (map.In_Radar(cell) && map.Cell(cell).Land_Type() === td.LAND_TIBERIUM) found.push(cell)
    return found
  }

  /** The special weapons hit what is worth the most. */
  private fire(): void {
    for (const id of [td.SPC_ION_CANNON, td.SPC_NUCLEAR_BOMB, td.SPC_AIR_STRIKE]) {
      if (!weapon(id)!.Is_Ready()) continue
      const goals = this.foes.filter((foe) => this.plan.goal(foe) && !this.plan.spare(foe) && (id !== td.SPC_AIR_STRIKE || !this.foes.some((o) => nameOf(o) === 'SAM' && apart(cellOf(o), cellOf(foe)) < 6)))
      if (goals.length > 0) this.hands.give('SPECIAL_PLACE', id, cellOf(goals.reduce((best, foe) => (foe.Techno_Type_Class().Cost > best.Techno_Type_Class().Cost ? foe : best))))
    }
  }

  /** What to build next, or -1. */
  private wish(can: readonly number[]): number {
    const { house, plan } = this
    if (plan.order !== null) {
      const have = this.buildings.map((b) => b.Class.Type)
      const next = plan.order.find((type) => !have.includes(type) || have.splice(have.indexOf(type), 1).length === 0) ?? -1
      return can.includes(next) ? next : -1
    }
    const flies = this.foes.some(isAircraft)
    const wants: [readonly number[], number][] = [
      [PLANTS, 1], [[td.STRUCT_REFINERY], 1], [BARRACKS, 1], [FACTORIES, 1], [GUNS, Math.min(1, plan.guns)], [[td.STRUCT_REFINERY], Math.min(2, plan.refineries)], [[td.STRUCT_RADAR], 1],
      [GUNS, plan.guns], [[td.STRUCT_REPAIR], plan.heal ? 1 : 0], [[td.STRUCT_REFINERY], plan.refineries], [[td.STRUCT_SAM, td.STRUCT_ATOWER], flies ? 2 : 0],
      [[td.STRUCT_EYE, td.STRUCT_TEMPLE], 1], [[td.STRUCT_HELIPAD], 1],
    ]
    const plant = PLANTS.find((type) => can.includes(type)) ?? -1
    if (house.Power < house.Drain && plant >= 0) return plant
    if (house.Capacity > 0 && house.Tiberium > house.Capacity * 0.8 && can.includes(td.STRUCT_STORAGE)) return td.STRUCT_STORAGE
    for (const [types, number] of wants) {
      const type = types.find((one) => can.includes(one))
      if (type === undefined || this.count(...types) >= number) continue
      return house.Power < house.Drain + td.BuildingTypeClass.As_Reference(type).Drain && plant >= 0 ? plant : type
    }
    return plan.everything ? (can.find((type) => this.count(type) === 0) ?? -1) : -1
  }

  private build(): void {
    const factory = factoryOf(td.RTTI_BUILDINGTYPE)
    if (factory === null) {
      const type = this.wish(this.offers(td.RTTI_BUILDINGTYPE))
      if (type >= 0 && this.house.Available_Money() > 100) this.hands.give('PRODUCE', td.RTTI_BUILDINGTYPE, type)
    } else if (factory.Has_Completed()) {
      const cell = this.site(factory.Get_Object() as td.BuildingClass)
      if (cell >= 0) this.hands.give('PLACE', td.RTTI_BUILDING, cell)
      else if (td.Frame % 500 === 3) this.hands.give('ABANDON', td.RTTI_BUILDINGTYPE)
    }
  }

  /** The best place for a finished building. */
  site(building: td.BuildingClass): number {
    const own = this.buildings.filter((b) => this.plan.place(cellOf(b)))
    if (own.length === 0) return -1
    const { Type } = building.Class
    const middle = cellOf(own.find((b) => b.Class.Type === td.STRUCT_CONST) ?? own[0]!)
    const cells = new Set(own.flatMap((b) => Array.from({ length: 121 }, (_, i) => cellOf(b) + td.MAP_CELL_W * (Math.floor(i / 11) - 5) + (i % 11) - 5)))
    const near = this.plan.near[Type]
    const goals = near !== undefined ? [near] : Type === td.STRUCT_REFINERY ? this.ore : GUNS.includes(Type as never) ? this.foes.filter((foe) => this.plan.goal(foe)).map(cellOf) : []
    const [w, h] = [building.Class.Width(), building.Class.Height()]
    const guns = danger(this.foes.filter(isBuilding), building)
    let [best, least] = [-1, Infinity]
    for (const cell of cells) {
      if (!map.In_Radar(cell) || !this.plan.place(cell) || !building.Passes_Proximity_Check(cell) || building.Can_Enter_Cell(cell) !== td.MOVE_OK) continue
      // A lane of one cell around each building, and of two below it, keeps the base open
      let tight = 0
      for (let y = -1; y <= h + 1; y++) for (let x = -1; x <= w; x++) {
        const at = cell + td.MAP_CELL_W * y + x
        // Not under the enemy's guns
        if (guns[at]! > 0) tight += 5
        if (!map.In_Radar(at) || map.Cell(at).Cell_Building() !== null) tight += 2
        else if (td.Ground[map.Cell(at).Land_Type()]!.Cost[td.SPEED_TRACK] === 0) tight++
      }
      const score = tight * 2 + (goals.length > 0 ? 2 * goals.reduce((min, other) => Math.min(min, apart(cell, other)), 60) : apart(cell, middle))
      if (score < least) [best, least] = [cell, score]
    }
    return best
  }

  private train(): void {
    const { men, plan } = this
    const money = this.house.Available_Money()
    const start = (rtti: number, type: number | undefined) => {
      if (factoryOf(rtti) === null && type !== undefined) this.hands.give('PRODUCE', rtti, type)
    }
    const units = this.offers(td.RTTI_UNITTYPE)
    const named = (name: string) => units.find((type) => td.UnitTypeClass.As_Reference(type).IniName === name)
    const refineries = this.count(td.STRUCT_REFINERY)
    // Also those that are in the refinery at the moment
    const harvesters = td.Units.ActivePointers.filter((o) => this.mine(o) && nameOf(o) === 'HARV').length
    if (refineries > 0 && harvesters < Math.min(plan.harvesters, refineries + 1) && named('HARV') !== undefined) start(td.RTTI_UNITTYPE, named('HARV'))
    else if (money > Math.max(400, plan.thrift)) {
      const guns = men.filter((o) => /^(ARTY|MSAM|MLRS)$/.test(nameOf(o))).length
      const tank = plan.tanks.map(named).find((type) => type !== undefined)
      start(td.RTTI_UNITTYPE, guns < plan.artillery * (men.length - 8) ? (named('MLRS') ?? named('MSAM') ?? named('ARTY') ?? tank) : tank)
    }
    const infantry = men.filter(isInfantry).length
    if (money > Math.max(units.length > 0 ? 1000 : 100, plan.thrift) && infantry < (units.length > 0 ? plan.infantry : plan.crowd)) {
      const offers = this.offers(td.RTTI_INFANTRYTYPE)
      const types = plan.soldiers.map((name) => offers.find((type) => td.InfantryTypeClass.As_Reference(type).IniName === name)).filter((type) => type !== undefined)
      if (types.length > 0) start(td.RTTI_INFANTRYTYPE, this.dice.pick(types))
    }
  }

  // ---- The army

  /** Sends a few damaged vehicles to the workshop, and leaves them alone until they are whole. */
  private heal(): void {
    const shop = this.buildings.find((b) => b.Class.Type === td.STRUCT_REPAIR)
    const health = (man: Foot) => man.Strength / man.Class_Of().MaxStrength
    for (const man of this.resting) if (shop === undefined || !alive(man) || health(man) > 0.9) this.resting.delete(man)
    if (shop === undefined) return
    for (const man of this.men as Foot[]) {
      if (this.resting.size < 3 && man.What_Am_I() === td.RTTI_UNIT && man.Is_Weapon_Equipped() && !this.led.has(man) && health(man) < 0.45) this.resting.add(man)
    }
    for (const man of this.resting) if (idle(man) && !man.In_Radio_Contact()) this.hands.click([man], shop)
  }

  private lead(): void {
    const { foes, plan, wave } = this
    if (plan.heal) this.heal()
    const fighters = this.men.filter((o) => o.Is_Weapon_Equipped() && !this.led.has(o) && !this.resting.has(o as Foot) && !/^(E6|RMBO|BOAT)$/.test(nameOf(o))) as Foot[]
    const goals = foes.filter((foe) => !isAircraft(foe) && plan.goal(foe))
    const own = this.buildings.map(cellOf)
    const threats = foes.filter((foe) => !isBuilding(foe) && plan.goal(foe) && own.some((cell) => apart(cell, cellOf(foe)) < 9))
    for (const man of wave) if (!alive(man) || this.led.has(man)) wave.delete(man)
    const reserve = fighters.filter((o) => !wave.has(o))
    // Without anybody who makes new soldiers, or will, there is nothing to wait for
    const hope = this.count(...BARRACKS, ...FACTORIES) > 0 || (this.house.Available_Money() > 300 && (this.count(td.STRUCT_CONST) > 0 || this.men.some((o) => nameOf(o) === 'MCV')))
    if (plan.attack && (reserve.length >= plan.wave || !hope)) for (const man of reserve) wave.add(man)
    const { rally } = plan
    for (const man of this.fight(fighters.filter((o) => !wave.has(o)), threats, 40)) {
      if (rally !== null && idle(man) && apart(cellOf(man), rally) > 5 && this.hands.room > 10) this.hands.click([man], onMap(td.Cell_X(rally) + this.dice.below(7) - 3, td.Cell_Y(rally) + this.dice.below(5) - 2))
    }
    this.march(fighters.filter((o) => wave.has(o)), foes, goals)
  }

  /** Gives each one an enemy to shoot at, the nearest armed one first. Says who has none. */
  fight(group: readonly Foot[], foes: readonly Mine[], far: number): Foot[] {
    const free: Foot[] = []
    const aimed = new Map<Mine, number>()
    const seen = foes.filter((foe) => foe.Cloak !== td.CLOAKED && !this.plan.spare(foe) && (this.plan.goal(foe) || foe.Is_Weapon_Equipped()) && group.some((man) => apart(cellOf(man), cellOf(foe)) <= far) && inReach(foe))
    for (const man of group) {
      // Who aims at somebody out of his reach and does not move finds no way, behind a wall for example. He has to be led there
      const aim = td.As_Object(man.TarCom) as Mine | null
      if (aim !== null && td.Frame - (this.shown.get(man)?.[1] ?? 0) > 60 && !td.Target_Legal(man.NavCom) && !man.In_Range_Object_Int(aim, 0) && !man.In_Range_Object_Int(aim, 1)) this.barred.set(man, [man.TarCom, td.Frame + 300])
      const [bar, until] = this.barred.get(man) ?? [0, 0]
      const near = seen.filter((foe) => apart(cellOf(man), cellOf(foe)) <= far && weaponsOf(man, foe).hurt > 1 && !(foe.As_Target() === bar && td.Frame < until && !man.In_Range_Object_Int(foe, 0)))
      if (near.length === 0) {
        free.push(man)
        continue
      }
      const price = (foe: Mine) => this.plan.price(man, foe, aimed.get(foe) ?? 0) + (foe.As_Target() === man.TarCom ? -2 : 0)
      const foe = near.reduce((best, other) => (price(other) < price(best) ? other : best))
      // Who still walks there does less
      aimed.set(foe, (aimed.get(foe) ?? 0) + weaponsOf(man, foe).hurt * (cellsTo(man, foe) < 1 ? 0.5 : 0.15))
      // The shells of a tank hardly hurt a soldier, but its tracks kill him
      if (this.plan.crush && isInfantry(foe) && !isInfantry(man) && (man as td.UnitClass).Class.IsCrusher && apart(cellOf(man), cellOf(foe)) <= 4 && passable(man, cellOf(foe))) {
        if (man.NavCom !== td.As_Target_Cell(cellOf(foe)) && this.hands.room >= 10) this.hands.click([man], cellOf(foe))
        continue
      }
      const target = foe.As_Target()
      const [last, when] = this.shown.get(man) ?? [0, 0]
      if (man.TarCom === target || (last === target && td.Frame - when < 120) || this.hands.room < 10) continue
      this.shown.set(man, [target, td.Frame])
      this.hands.click([man], foe)
    }
    return free
  }

  /** The tanks of the computer drive over soldiers who shoot at them from near by. These step aside, away from where the tank goes. */
  dodge(group: readonly Foot[]): void {
    const tanks = this.foes.filter((foe) => foe.What_Am_I() === td.RTTI_UNIT && (foe as td.UnitClass).Class.IsCrusher) as td.UnitClass[]
    for (const man of group.filter(isInfantry) as Foot[]) {
      const tank = tanks.find((one) => td.Distance(one.Center_Coord(), man.Center_Coord()) < 0x1a0)
      if (tank === undefined || this.hands.room < 10) continue
      const ahead = td.Coord_Move(tank.Center_Coord(), tank.PrimaryFacing.Current(), 0x180)
      const far = (cell: number) => Math.min(td.Distance(td.Cell_Coord(cell), ahead), td.Distance(td.Cell_Coord(cell), tank.Center_Coord()))
      const cells = [[2, 0], [-2, 0], [0, 2], [0, -2], [2, 2], [2, -2], [-2, 2], [-2, -2]].map(([x, y]) => cellOf(man) + td.MAP_CELL_W * y! + x!).filter((cell) => passable(man, cell))
      if (cells.length === 0) continue
      const best = cells.reduce((one, other) => (far(other) > far(one) ? other : one))
      if (!td.Target_Legal(man.NavCom) || apart(td.As_Cell(man.NavCom), best) >= 2) this.hands.click([man], best)
    }
  }

  /**
   * Drives vehicles on tracks over the soldiers that are near, each over another one, the nearest first. Says who has none. Soldiers of the computer run away from
   * them only on the hard difficulty and after the eighth mission.
   */
  crush(group: readonly Foot[], foes: readonly Mine[], far: number): Foot[] {
    const taken = new Set<number>()
    return group.filter((car) => {
      const { cost } = ways(car)
      const cells = foes.filter(isInfantry).map(cellOf).filter((cell) => cost[cell]! <= far && !taken.has(cell))
      if (cells.length === 0) return true
      const cell = cells.reduce((best, other) => (cost[other]! < cost[best]! ? other : best))
      taken.add(cell)
      if (cell !== this.told.get(car) || !td.Target_Legal(car.NavCom)) this.hands.click([car], cell)
      this.told.set(car, cell)
      return false
    })
  }

  /** Leads a group together to the nearest goal, and lets it fight whatever comes near. False when there is nothing that it can get at. */
  march(group: readonly Foot[], foes: readonly Mine[], goals: readonly Mine[]): boolean {
    const free = this.fight(group, foes, 7)
    if (free.length === 0) return true
    // The one with the most others around him is the middle
    const around = (man: Foot) => group.filter((other) => apart(cellOf(man), cellOf(other)) < 7).length
    const middle = group.reduce((best, man) => (around(man) > around(best) ? man : best))
    const found = ways(middle, danger(foes, middle), 0.02)
    let goal = -1
    for (const foe of goals) {
      // So near that he sees it
      const { hurt, range } = weaponsOf(middle, foe)
      const cell = hurt > 1 ? beside(found, cellOf(foe), Math.max(1, Math.min(4, Math.floor(range) - 1))) : -1
      if (cell >= 0 && (goal < 0 || found.cost[cell]! < found.cost[goal]!)) goal = cell
    }
    if (goal < 0) return false
    const way = found.to(goal)
    const next = way[Math.min(way.length - 1, around(middle) >= group.length * 0.7 ? 9 : 2)] ?? goal
    const go = free.filter((man) => apart(cellOf(man), next) > 2 && !(td.Target_Legal(man.NavCom) && apart(this.told.get(man) ?? 0, next) <= 3) && this.hands.room > 10)
    for (const man of go) {
      this.told.set(man, next)
      this.hands.click([man], onMap(td.Cell_X(next) + this.dice.below(3) - 1, td.Cell_Y(next) + this.dice.below(3) - 1))
    }
    return true
  }
}


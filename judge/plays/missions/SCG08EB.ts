import * as td from '../../../src/engine/all.ts'
import { factoryOf } from '../../possible.ts'
import type { Foot, General } from '../general.ts'
import type { Script } from '../missions.ts'
import { beside, ways } from '../paths.ts'
import { alive, apart, cellOf, isBuilding, isInfantry, nameOf } from '../player.ts'

const { Map: map, XY_Cell: at } = td

/** The construction yard: in the south, where the Tiberium of the southeast begins. */
const YARD = at(40, 57)
/** The refinery on the other side of the fence. */
const WEST = at(11, 51)
/** Where somebody gets through the fence, and where he waits for that. */
const [GATE, WAIT] = [at(13, 55), at(13, 59)]
/** Where the tanks north of the village wait, and those of the base. */
const [FORD, HILL] = [at(9, 45), at(37, 50)]
/** Every 11700 ticks a helicopter brings soldiers to the first of these, south of the fence, and every 15300 ticks to the second, north of it. */
const LANDINGS = [at(21, 60), at(5, 54)] as const
/** How an army gets to the south gate of the enemy's base in the west, and from how far it lets itself be drawn into a fight on the way. */
const ROUTE = [[36, 35, 5], [34, 27, 5], [16, 23, 5], [9, 22, 6], [9, 15, 7]] as const

type Step = readonly [type: number, ...cells: readonly number[]]
const bags = (...cells: readonly (readonly [number, number])[]): Step => [td.STRUCT_SANDBAG_WALL, ...cells.map(([x, y]) => at(x, y))]
/**
 * What is built, in this order, and on which cells. What is lost is built again. The villagers walk about, and those who get into the Tiberium north of
 * the village die there. So a fence shuts them in. It begins at the hospital, and joins a refinery on its other side to the base.
 */
const STEPS: readonly Step[] = [
  [td.STRUCT_POWER, at(37, 56)],
  [td.STRUCT_REFINERY, at(40, 59)],
  bags([5, 59], [6, 58], [7, 57], [8, 56], [8, 55], [9, 54], [10, 55]),
  [td.STRUCT_REFINERY, WEST],
  bags([11, 55], [12, 55], [13, 55], [4, 58], [3, 57], [2, 56]),
  [td.STRUCT_REFINERY, at(36, 59)],
  [td.STRUCT_WEAP],
  [td.STRUCT_POWER],
]

const isTank = (o: td.ObjectClass): boolean => nameOf(o) === 'MTNK'
const isRefinery = (b: td.BuildingClass): boolean => b.Class.Type === td.STRUCT_REFINERY
const inSouth = (o: td.ObjectClass): boolean => td.Cell_Y(cellOf(o)) > 38
const inWest = (o: td.ObjectClass): boolean => inSouth(o) && td.Cell_X(cellOf(o)) < 28
const pastFence = (o: td.ObjectClass): boolean => inWest(o) && td.Cell_Y(cellOf(o)) < 55

class Defence {
  private readonly g: General
  private readonly teams: Set<Foot>[] = []
  /** Who guards the ford north of the village, the place where the helicopters land, and the base. */
  private readonly ford = this.team()
  private readonly strip = this.team()
  private readonly hill = this.team()
  /** Who is on his way through the gate. It is open meanwhile. */
  private readonly party = this.team()
  private open = false
  /** The Tiberium of the southeast is gone, and everybody harvests in the west. */
  private moved = false

  constructor(g: General) {
    this.g = g
    Object.assign(g.plan, { attack: false, build: false, train: false })
  }

  run(): Script {
    return this.g.together(this.count(), this.attack(), this.settle(), this.build(), this.train(), this.steer(), this.gate(), this.guard(), this.watch())
  }

  private team(men: readonly Foot[] = []): Set<Foot> {
    const team = new Set(men)
    this.teams.push(team)
    return team
  }

  private mine(name: string): Foot[] {
    return this.g.men.filter((o) => nameOf(o) === name) as Foot[]
  }

  /** The place of somebody who died goes to somebody new, perhaps an enemy. */
  private *count(): Script {
    for (; ; yield) for (const team of this.teams) for (const man of team) if (!alive(man) || !this.g.mine(man)) team.delete(man)
  }

  // ---- The base

  private *settle(): Script {
    const { g } = this
    const [mcv] = g.take(/^MCV$/, 1) as [Foot]
    for (; alive(mcv); yield) {
      if (td.Frame % 15 === 0 && mcv.Mission !== td.MISSION_UNLOAD && !td.Target_Legal(mcv.NavCom) && !mcv.IsDriving) g.hands.click([mcv], cellOf(mcv) === YARD ? mcv : YARD)
    }
  }

  /** The first step that is not done. */
  private missing(): Step | undefined {
    const need = new Map<number, number>()
    for (const [type, ...cells] of STEPS) {
      if (type === td.STRUCT_SANDBAG_WALL) {
        // None goes where Tiberium has grown
        const gaps = cells.filter((cell) => map.Cell(cell).Overlay === td.OVERLAY_NONE && !(this.open && cell === GATE))
        if (gaps.length > 0) return [type, ...gaps]
        continue
      }
      if (this.moved && type === td.STRUCT_REFINERY && cells[0] !== WEST) continue
      need.set(type, (need.get(type) ?? 0) + 1)
      if (this.g.count(type) < need.get(type)!) return [type, ...cells]
    }
    return undefined
  }

  private *build(): Script {
    const { g } = this
    while (g.count(td.STRUCT_CONST) === 0) yield
    for (let since = 0; ; yield) {
      const factory = factoryOf(td.RTTI_BUILDINGTYPE)
      if (!factory?.Has_Completed()) since = td.Frame
      const [type, ...cells] = this.missing() ?? [-1]
      if (factory === null) {
        if (type >= 0 && g.house.Available_Money() > 20) g.hands.give('PRODUCE', td.RTTI_BUILDINGTYPE, type)
      } else if (factory.Has_Completed()) {
        const building = factory.Get_Object() as td.BuildingClass
        const isBag = building.Class.Type === td.STRUCT_SANDBAG_WALL
        let cell = building.Class.Type === type ? cells.find((one) => building.Passes_Proximity_Check(one) && building.Can_Enter_Cell(one) === td.MOVE_OK) : undefined
        // Whoever stands in the way has some time to go
        if (!isBag && (cells.length === 0 || td.Frame - since >= 900)) cell ??= g.site(building)
        if (cell !== undefined && cell >= 0) {
          g.hands.give('PLACE', td.RTTI_BUILDING, cell)
          yield* g.wait(3)
        } else if (isBag && type !== td.STRUCT_SANDBAG_WALL) g.hands.give('ABANDON', td.RTTI_BUILDINGTYPE)
      }
    }
  }

  /** A harvester for each refinery, and tanks. */
  private *train(): Script {
    const { g } = this
    for (; ; yield) {
      if (td.Frame % 10 !== 0 || g.count(td.STRUCT_WEAP) === 0 || factoryOf(td.RTTI_UNITTYPE) !== null || g.house.Available_Money() < 100) continue
      g.hands.give('PRODUCE', td.RTTI_UNITTYPE, this.mine('HARV').length < Math.min(3, g.count(td.STRUCT_REFINERY)) ? td.UNIT_HARVESTER : td.UNIT_MTANK)
    }
  }

  /**
   * A harvester does not see the fence. He chooses a refinery behind it and stands still in front of the fence, and nobody else can unload there. So he is
   * sent to one that he can reach, or if that is busy to some Tiberium, from where he looks for a refinery again.
   */
  private *steer(): Script {
    const { g } = this
    for (; ; yield) {
      if (td.Frame % 30 !== 0) continue
      for (const harvester of this.mine('HARV')) {
        if (g.led.has(harvester) || !td.Target_Legal(harvester.NavCom)) continue
        const found = ways(harvester)
        // The way around by the north, past the enemy, is none for him
        const near = (cell: number) => (found.cost[beside(found, cell, 2)] ?? Infinity) < 70
        if (near(td.As_Cell(harvester.NavCom))) continue
        const home = g.buildings.find((b) => isRefinery(b) && !b.In_Radio_Contact() && near(cellOf(b)))
        const [ore] = g.ore.filter((cell) => found.cost[cell]! < 70).sort((a, b) => found.cost[a]! - found.cost[b]!)
        if (home !== undefined && (harvester as td.UnitClass).Tiberium > 14) g.hands.click([harvester], home)
        else g.hands.click([harvester], ore ?? cellOf(harvester) + 1)
      }
    }
  }

  /** Lets the harvesters through the fence when they find nothing in the southeast any more, and tanks when the ford has lost its own. */
  private *gate(): Script {
    const { g, ford, hill, party } = this
    const go = (cell: number) => {
      for (const man of party) if (!pastFence(man) && !td.Target_Legal(man.NavCom) && apart(cellOf(man), cell) > 2) g.hands.click([man], cell)
    }
    for (; ; yield) {
      if (map.Cell(GATE).Overlay !== td.OVERLAY_SANDBAG_WALL || td.Frame % 30 !== 0) continue
      if (td.Frame > 6000 && g.ore.filter((cell) => td.Cell_X(cell) > 40 && td.Cell_Y(cell) > 45).length < 8) this.moved = true
      const harvesters = this.mine('HARV').filter((man) => !pastFence(man)) as (Foot & td.UnitClass)[]
      if (this.moved && harvesters.every((man) => man.Tiberium === 0)) for (const b of g.buildings) if (isRefinery(b) && !inWest(b)) g.hands.give('SELL', b.As_Target())
      const tanks = ford.size < 2 ? [...hill].filter(isTank).slice(0, 2) : []
      const empty = this.moved ? harvesters.filter((man) => man.Tiberium === 0 && !man.In_Radio_Contact()) : []
      if (empty.length === 0 && tanks.length < 2) continue
      for (const man of [...empty, ...tanks]) {
        party.add(man)
        hill.delete(man)
        g.led.add(man)
      }
      for (const since = td.Frame; td.Frame - since < 1200 && [...party].some((man) => !inWest(man) || apart(cellOf(man), WAIT) > 5); yield) if (td.Frame % 15 === 0) go(WAIT)
      this.open = true
      g.hands.give('SELL', td.As_Target_Cell(GATE))
      yield* g.wait(5)
      for (const since = td.Frame; td.Frame - since < 900 && [...party].some((man) => !pastFence(man)); yield) if (td.Frame % 15 === 0) go(at(12, 50))
      this.open = false
      for (const man of party) {
        if (isTank(man)) ford.add(man)
        else g.led.delete(man)
      }
      party.clear()
    }
  }

  // ---- The guards

  /** Whoever has wheels and a gun belongs to one of three places, and kills what comes there. */
  private *guard(): Script {
    const { g, ford, strip, hill } = this
    const places = [
      { men: ford, post: FORD, here: pastFence },
      { men: strip, post: LANDINGS[0], here: (o: td.ObjectClass) => inWest(o) && !pastFence(o) },
      { men: hill, post: HILL, here: (o: td.ObjectClass) => inSouth(o) && !inWest(o) },
    ]
    for (const man of g.take(/^MTNK$/, 2)) ford.add(man)
    // The rockets reach a helicopter in the air
    for (const man of g.take(/^(MSAM|JEEP)$/)) strip.add(man)
    for (; ; yield) {
      for (const man of g.take(/^MTNK$/)) (strip.size < 2 && td.Frame > 1000 ? strip : hill).add(man)
      if (td.Frame % 15 !== 0) continue
      for (const { men, post, here } of places) {
        const free = g.fight(this.crush([...men]), g.foes.filter((foe) => !isBuilding(foe) && here(foe)), 30)
        for (const man of free) if (apart(cellOf(man), post) > 3 && !td.Target_Legal(man.NavCom)) g.hands.click([man], post)
      }
    }
  }

  /** The soldiers of the beginning wait where the helicopters land. */
  private *watch(): Script {
    const { g } = this
    const squads = [this.team(g.take(/^E[13]$/, 6)), this.team(g.take(/^E2$/, 4))]
    for (; ; yield) {
      if (td.Frame % 15 !== 0) continue
      for (const [i, men] of squads.entries()) {
        const free = g.fight([...men], g.foes.filter((foe) => !isBuilding(foe) && inWest(foe) && pastFence(foe) === (i === 1)), 7)
        for (const man of free) if (apart(cellOf(man), LANDINGS[i]!) > 2 && !td.Target_Legal(man.NavCom)) g.hands.click([man], LANDINGS[i]!)
      }
    }
  }

  /** Tanks run over the soldiers near them, who do not jump aside in this mission, and everybody shoots at the rest. Says who has nobody near him. */
  private crush(men: readonly Foot[], far = 7): Foot[] {
    const { g } = this
    const soldiers = g.foes.filter(isInfantry)
    const rest = men.filter((man) => {
      const near = isTank(man) ? soldiers.filter((foe) => apart(cellOf(foe), cellOf(man)) <= 3).sort((a, b) => man.Distance_Abstract(a) - man.Distance_Abstract(b))[0] : undefined
      if (near !== undefined && man.NavCom !== td.As_Target_Cell(cellOf(near))) g.hands.click([man], cellOf(near))
      return near === undefined
    })
    return g.fight(rest, g.foes.filter((foe) => !isInfantry(foe)), far)
  }

  // ---- The attack

  /** When there are enough tanks in the base they go out: 14 at first, and fewer when the enemy has not many left. */
  private *attack(): Script {
    const { g, hill } = this
    const armies = new Set<Script>()
    for (; ; yield) {
      for (const army of armies) if (army.next().done) armies.delete(army)
      const tanks = [...hill].filter(isTank)
      const guards = g.foes.filter((foe) => !isBuilding(foe) && foe.Is_Weapon_Equipped()).length
      if (tanks.length < Math.min(15, Math.max(7, guards / 3 + 2))) continue
      const army = this.team(tanks.slice(1))
      for (const man of army) hill.delete(man)
      armies.add(this.strike(army))
    }
  }

  /** The construction yard in the west goes first, so that nothing is built again, and then one building after the other. */
  private *strike(army: Set<Foot>): Script {
    const { g } = this
    const yards = () => g.foes.filter((foe) => nameOf(foe) === 'FACT')
    if (yards().length > 0) for (const [x, y, far] of ROUTE) yield* this.advance(army, at(x, y), far)
    for (; army.size > 0; yield) {
      if (td.Frame % 15 !== 7) continue
      const free = this.crush([...army])
      if (free.length > 0) g.march(free, g.foes.filter((foe) => !isInfantry(foe)), yards().length > 0 ? yards() : g.foes.filter(g.plan.goal))
    }
  }

  /** Goes there, and waits until most of them have come. */
  private *advance(army: ReadonlySet<Foot>, cell: number, far: number): Script {
    for (const since = td.Frame; army.size > 0 && td.Frame - since < 3000; yield) {
      if ([...army].filter((man) => apart(cellOf(man), cell) <= 5).length >= army.size * 0.8) return
      if (td.Frame % 15 !== 7) continue
      for (const man of this.crush([...army], far)) if (apart(cellOf(man), cell) > 3 && (!td.Target_Legal(man.NavCom) || apart(td.As_Cell(man.NavCom), cell) > 1)) this.g.hands.click([man], cell)
    }
  }
}

/**
 * Doctor Moebius, the hospital and most of the villagers have to live. A few guard them from the helicopters and behind a fence, while tanks are made in the
 * south, 14 of which then go around by the north to the enemy's construction yard.
 */
export default function (g: General): Script {
  return new Defence(g).run()
}

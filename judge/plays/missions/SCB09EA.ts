import * as td from '../../../src/engine/all.ts'
import type { Foot, General } from '../general.ts'
import type { Script } from '../missions.ts'
import { ways } from '../paths.ts'
import { alive, apart, cellOf, isBuilding, isInfantry, nameOf } from '../player.ts'

const { Map: map } = td
type Techno = td.TechnoClass

const at = (x: number, y: number): number => td.XY_Cell(x, y)
const civil = (o: Techno): boolean => /^C\d+$/.test(nameOf(o))
const soldier = (o: Techno): boolean => isInfantry(o) && !civil(o) && o.Is_Weapon_Equipped()
const car = (o: Techno): boolean => /^(JEEP|MTNK|MSAM)$/.test(nameOf(o))
const plane = (o: Techno): boolean => /^(A10|ORCA)$/.test(nameOf(o))
const tower = (o: Techno): boolean => /^[AG]TWR$/.test(nameOf(o))
const cells = (a: td.ObjectClass, b: td.ObjectClass): number => a.Distance_Abstract(b) / 256
const range = (o: Techno): number => td.Weapons[o.Techno_Type_Class().Primary]!.Range / 256
const near = (x: number, y: number, far: number, kind = /./) => (o: Techno): boolean => !isBuilding(o) && !civil(o) && kind.test(nameOf(o)) && apart(cellOf(o), at(x, y)) <= far
const goesTo = (man: Foot, cell: number, far: number): boolean => td.Target_Legal(man.NavCom) && apart(td.As_Cell(man.NavCom), cell) <= far

/**
 * The commando opens the way for four soldiers with rockets and two engineers, who land in the north, and finds the construction yard in the south. The engineers take GDI's refinery beside it
 * at the moment when the harvester unloads there, which gets both. Then the base stands off GDI's attacks behind its turrets until there are tanks enough to end it.
 */
export default function* (g: General): Script {
  g.plan.build = g.plan.train = g.plan.attack = false
  const [commando] = g.take(/^RMBO$/, 1) as [Foot]
  yield* opening(g, commando)
  yield* war(g, commando)
}

function* opening(g: General, commando: Foot): Script {
  const { plan, hands } = g
  const rockets: Foot[] = []
  const engineers: Foot[] = []
  const rifles: Foot[] = []
  let [ford, yard, free, ready, done] = [false, false, false, false, false]
  // Who shoots at one of these calls the whole garrison
  plan.spare = (foe) => /^(HARV|PROC|NUKE)$/.test(nameOf(foe))
  const guard = g.foes.find(near(14, 37, 2, /MTNK/))!
  const refinery = g.find(/^PROC$/) as td.BuildingClass
  const plant = g.foes.find((o) => nameOf(o) === 'NUKE' && apart(cellOf(o), cellOf(refinery)) < 5)!
  const harvester = () => g.foes.find((o) => nameOf(o) === 'HARV') as Foot | undefined

  /** The first of them leads the others from one of these to the next. */
  function* clear(who: () => readonly Foot[], which: (foe: Techno) => boolean, fear = 0.3): Script {
    for (;;) {
      const men = who().filter(alive)
      const [foe] = g.foes.filter(which).sort((a, b) => (men[0] === undefined ? 0 : cells(men[0], a) - cells(men[0], b)))
      if (men.length === 0 || foe === undefined) return
      const till = td.Frame + 100
      yield* g.walk(men, cellOf(foe), { near: 1, fear, until: () => !alive(foe) || td.Frame > till })
      yield
    }
  }

  /** The commando shoots the soldiers at the ford and south of it, and finds the yard. */
  function* south(): Script {
    yield* g.walk([commando], at(27, 27), { near: 2, fear: 1 })
    yield* clear(() => [commando], near(21, 17, 3, /E2/), 1)
    ford = true
    yield* clear(() => [commando], near(32, 40, 5, /E1/))
    yield* clear(() => [commando], near(19, 38, 4, /E1/))
    yield* g.walk([commando], at(18, 48), { near: 1, fear: 0.05, shoot: false, until: () => g.buildings.length > 0 })
    plan.order = [td.STRUCT_POWER, td.STRUCT_HAND]
    plan.build = true
    yard = true
  }

  function* north(): Script {
    for (; rockets.length < 4 || engineers.length < 2; yield) {
      rockets.push(...g.take(/^E3$/))
      engineers.push(...g.take(/^E6$/))
    }
    while (!ford) yield
    yield* g.walk(rockets, at(24, 33), { near: 2, until: () => apart(cellOf(rockets[0]!), cellOf(guard)) < 6 })
    // The tank comes after the commando, who runs to the rockets
    for (; alive(guard); yield) {
      if (td.Frame % 10 !== 0) continue
      const [first] = rockets.filter(alive)
      for (const man of rockets) if (alive(man) && man.TarCom !== guard.As_Target() && apart(cellOf(man), cellOf(guard)) < 9) hands.click([man], guard)
      if (!yard || !alive(commando) || first === undefined) continue
      const far = apart(cellOf(commando), cellOf(guard))
      if (apart(cellOf(first), cellOf(guard)) < 5 || far > 9) {
        if (commando.TarCom !== guard.As_Target()) hands.click([commando], guard)
      } else if (apart(cellOf(commando), cellOf(first)) > 3) hands.click([commando], cellOf(first))
    }
    // All together against the jeep and the soldiers who stand between the engineers and the yard
    const men = () => [...rockets, ...rifles.slice(1)].filter(alive)
    for (const till = td.Frame + 1200; td.Frame < till; yield) {
      const group = [...men(), commando].filter(alive)
      const away = group.filter((man) => apart(cellOf(man), at(14, 27)) > 2)
      if (away.length === 0 && group.length >= 4 + rockets.filter(alive).length) break
      if (td.Frame % 15 === 0) for (const man of away) if (!td.Target_Legal(man.NavCom)) hands.click([man], at(14, 27))
    }
    let over = false
    yield* g.together(
      (function* () {
        yield* clear(men, near(10, 17, 6))
        over = true
      })(),
      // The commando's gun is for soldiers, and reaches farther than theirs
      (function* () {
        for (; !over && alive(commando); yield) {
          if (td.Frame % 10 !== 0) continue
          const [first] = men()
          const jeep = g.foes.some(near(11, 18, 6, /JEEP/))
          const [foe] = g.foes.filter((o) => soldier(o) && (commando.In_Range_Object_Int(o, 0) || (!jeep && apart(cellOf(commando), cellOf(o)) < 12))).sort((a, b) => cells(commando, a) - cells(commando, b))
          if (foe !== undefined) {
            if (commando.TarCom !== foe.As_Target()) hands.click([commando], foe)
          } else if (first !== undefined && apart(cellOf(first), cellOf(commando)) > 2) hands.click([commando], cellOf(first))
        }
      })(),
    )
    yield* clear(() => [commando, ...men()], near(10, 17, 6))
    yield* clear(() => [commando, ...men()], near(11, 14, 8, /^E\d$/))
    free = true
    // Out of the way of the harvester: it runs over whom it finds shooting at it
    yield* g.walk([...men(), commando].filter(alive), at(14, 36), { near: 2 })
  }

  function* capture(): Script {
    while (!free) yield
    yield* g.walk(engineers, at(14, 52), { near: 0, fear: 1, shoot: false })
    ready = true
    while (harvester() !== undefined) yield
    for (const [i, on] of [refinery, plant].entries()) if (alive(engineers[i]!)) hands.click([engineers[i]!], on)
    yield* g.wait(100)
    done = true
  }

  /** Four riflemen. When one of them shoots at the harvester, it chases him in place of going home, and so it comes when the engineers are there. */
  function* tease(): Script {
    while (g.count(td.STRUCT_HAND) === 0) yield
    for (; rifles.length < 4; yield) {
      rifles.push(...g.take(/^E1$/))
      if (td.Frame % 10 === 0) hands.give('PRODUCE', td.RTTI_INFANTRYTYPE, td.INFANTRY_E1)
    }
    for (; !done; yield) {
      const [on, man] = [harvester(), rifles.find(alive)]
      if (on === undefined || man === undefined || ready || td.Frame < 4500 || td.Frame % 15 !== 0) continue
      if (on.Mission === td.MISSION_ENTER && apart(cellOf(on), cellOf(refinery)) < 12) hands.click([man], on)
    }
  }

  yield* g.together(south(), north(), capture(), tease())
}

/** Where the rockets stand. Bombs hit all who stand together. */
const PLACES = [[17, 45], [21, 46], [12, 46], [23, 49], [19, 42], [13, 42], [25, 45], [22, 52], [16, 39], [10, 49], [27, 48], [20, 39]] as const
/** Where two riflemen stand far in the north: the bombers go for whoever is the northernmost. */
const DECOYS = [[28, 22], [24, 20]] as const
const BOMBERS = 13500

function* war(g: General, commando: Foot): Script {
  const { plan, hands } = g
  let assault = false
  const goal = plan.goal
  plan.goal = (foe) => goal(foe) && nameOf(foe) !== 'BOAT'
  plan.spare = () => false
  plan.build = true
  plan.order = [
    td.STRUCT_POWER, td.STRUCT_POWER, td.STRUCT_REFINERY, td.STRUCT_HAND, td.STRUCT_REFINERY, td.STRUCT_TURRET, td.STRUCT_TURRET, td.STRUCT_REFINERY, td.STRUCT_TURRET, td.STRUCT_AIRSTRIP, td.STRUCT_POWER, td.STRUCT_TURRET,
  ]
  Object.assign(plan, { harvesters: 4, infantry: 10 })
  g.led.clear()
  g.led.add(commando)

  /** The nearest cell to this one where nobody stands: a click on somebody is no order to go there. */
  function room(cell: number, man: Foot): number {
    const taken = new Set(g.everybody.filter((o) => o !== man).map(cellOf))
    const { cost } = ways(man)
    let [best, least] = [cell, Infinity]
    for (let y = -2; y <= 2; y++) {
      for (let x = -2; x <= 2; x++) {
        const here = cell + td.MAP_CELL_W * y + x
        if (!taken.has(here) && cost[here]! < Infinity && Math.hypot(x, y) < least) [best, least] = [here, Math.hypot(x, y)]
      }
    }
    return best
  }

  /** The middle of the army that is out. */
  function front(): Foot | undefined {
    const army = g.men.filter((o) => /^(LTNK|ARTY|E3)$/.test(nameOf(o)) && !g.led.has(o)) as Foot[]
    const around = (man: Foot) => army.filter((o) => apart(cellOf(man), cellOf(o)) < 7).length
    return army.reduce<Foot | undefined>((best, man) => (best === undefined || around(man) > around(best) ? man : best), undefined)
  }

  /** The commando shoots soldiers from where they cannot reach him, and steps back while he loads. With the army he blows up what it has come to. */
  function* snipe(): Script {
    for (; alive(commando); yield) {
      if (td.Frame % 4 !== 0) continue
      const go = (cell: number, far = 0) => {
        // The same click again and again would only hold him up
        if (cellOf(commando) !== cell && !goesTo(commando, cell, far)) hands.click([commando], cell)
      }
      const middle = assault ? front() : undefined
      const post = middle === undefined ? at(17, 42) : cellOf(middle)
      const refuge = middle === undefined ? at(20, 51) : post
      const { cost } = ways(commando)
      const foes = g.foes.filter((o) => (soldier(o) || car(o) || tower(o)) && cells(commando, o) < 16)
      if (middle === undefined && td.Frame > BOMBERS && td.Frame % BOMBERS < 600 && !foes.some((o) => soldier(o) && cost[cellOf(o)]! < 12)) {
        if (apart(cellOf(commando), at(20, 53)) > 2) go(at(20, 53), 1)
        continue
      }
      // Cars are too much for him: others have to be between him and them
      if (foes.some((o) => car(o) && cost[cellOf(o)]! < 14) && apart(cellOf(commando), refuge) > 2) {
        go(room(refuge, commando), 2)
        continue
      }
      if (commando.Arm > 4 && foes.some((o) => cells(commando, o) < range(o) + 1.2)) {
        let [best, most] = [-1, -Infinity]
        for (let y = -3; y <= 3; y++) {
          for (let x = -3; x <= 3; x++) {
            const cell = cellOf(commando) + td.MAP_CELL_W * y + x
            if (!(cost[cell]! < 4.5)) continue
            const free = Math.min(...foes.map((o) => Math.min(9, Math.hypot(td.Cell_X(cellOf(o)) - td.Cell_X(cell), td.Cell_Y(cellOf(o)) - td.Cell_Y(cell)) - range(o))))
            const worth = free - apart(cell, post) * 0.2
            if (worth > most) [best, most] = [cell, worth]
          }
        }
        if (best >= 0) go(best)
        continue
      }
      const [foe] = foes.filter((o) => soldier(o) && (commando.In_Range_Object_Int(o, 0) || (cost[cellOf(o)]! < 30 && apart(cellOf(o), post) < 22))).sort((a, b) => cells(commando, a) - cells(commando, b))
      if (foe !== undefined) {
        if (commando.TarCom !== foe.As_Target()) hands.click([commando], foe)
        continue
      }
      const [building] = middle === undefined ? [] : g.foes.filter((o) => isBuilding(o) && plan.goal(o) && !tower(o) && apart(cellOf(o), post) < 14 && !foes.some((t) => tower(t) && cells(t, o) < 5)).sort((a, b) => cells(commando, a) - cells(commando, b))
      if (building !== undefined) {
        if (commando.NavCom !== building.As_Target() && td.Frame % 20 === 0) hands.click([commando], building)
      } else if (apart(cellOf(commando), post) > (middle === undefined ? 1 : 3) && !td.Target_Legal(commando.NavCom)) go(room(post, commando))
    }
  }

  /** At home the rockets go all at once for what drives and flies. */
  function* rockets(): Script {
    const places = new globalThis.Map<Foot, number>()
    for (;; yield) {
      if (td.Frame % 10 !== 0) continue
      const [common] = g.foes.filter((o) => car(o) && map.Cell(cellOf(o)).IsVisible && apart(cellOf(o), at(17, 46)) < 13).sort((a, b) => apart(cellOf(a), at(17, 46)) - apart(cellOf(b), at(17, 46)))
      for (const man of g.men.filter((o) => nameOf(o) === 'E3') as Foot[]) {
        if (assault) {
          g.led.delete(man)
          continue
        }
        g.led.add(man)
        if (!places.has(man)) places.set(man, PLACES.findIndex((_, i) => ![...places].some(([one, place]) => alive(one) && place === i)))
        const [x, y] = PLACES[places.get(man)!] ?? [18, 47]
        const spot = at(x, y)
        const foe = g.foes.filter((o) => map.Cell(cellOf(o)).IsVisible && cells(man, o) < (car(o) ? 5 : plane(o) ? 11 : 0)).sort((a, b) => cells(man, a) - cells(man, b))[0] ?? common
        if (foe !== undefined) {
          if (man.TarCom !== foe.As_Target()) hands.click([man], foe)
        } else if (apart(cellOf(man), spot) > 1 && !td.Target_Legal(man.NavCom)) hands.click([man], room(spot, man))
      }
    }
  }

  function* decoys(): Script {
    const men: Foot[] = []
    for (;; yield) {
      if (td.Frame % 30 !== 0) continue
      for (const [i, [x, y]] of DECOYS.entries()) {
        const place = at(x, y)
        const man = men[i] !== undefined && alive(men[i]) ? men[i] : (g.men.find((o) => nameOf(o) === 'E1' && !men.includes(o as Foot)) as Foot | undefined)
        if (man === undefined) continue
        men[i] = man
        g.led.add(man)
        if (apart(cellOf(man), place) > 1 && !td.Target_Legal(man.NavCom)) hands.click([man], room(place, man))
      }
    }
  }

  /** The harvesters go to the field beside the refinery, as long as it has something. */
  function* harvest(): Script {
    for (;; yield) {
      const home = g.buildings.find((o) => o.Class.Type === td.STRUCT_REFINERY)
      if (td.Frame % 20 !== 0 || home === undefined) continue
      for (const man of g.men.filter((o) => nameOf(o) === 'HARV') as Foot[]) {
        if (man.In_Radio_Contact() || (man.Mission !== td.MISSION_HARVEST && man.Mission !== td.MISSION_GUARD) || !td.Target_Legal(man.NavCom)) continue
        const { cost } = ways(man)
        let [best, least] = [-1, 20]
        for (let cell = 0; cell < td.MAP_CELL_TOTAL; cell++) {
          const far = apart(cell, cellOf(home))
          if (far < least && cost[cell]! < Infinity && map.In_Radar(cell) && map.Cell(cell).Land_Type() === td.LAND_TIBERIUM && !map.Cell(cell).Cell_Unit()) [best, least] = [cell, far]
        }
        if (best >= 0 && apart(td.As_Cell(man.NavCom), cellOf(home)) > least + 6) hands.click([man], best)
      }
    }
  }

  function* recruit(): Script {
    const count = (name: string) => g.men.filter((o) => nameOf(o) === name).length
    for (;; yield) {
      if (td.Frame % 20 !== 0) continue
      plan.train = g.count(td.STRUCT_AIRSTRIP) > 0
      if (g.count(td.STRUCT_REFINERY) < 2 || g.house.Available_Money() <= 300) continue
      if (count('E3') < 8) hands.give('PRODUCE', td.RTTI_INFANTRYTYPE, td.INFANTRY_E3)
      else if (count('E1') < 2) hands.give('PRODUCE', td.RTTI_INFANTRYTYPE, td.INFANTRY_E1)
    }
  }

  /** The army goes out when it is worth more than all that GDI has. */
  function* decide(): Script {
    const worth = (list: readonly Techno[]) =>
      list.filter((o) => o.Is_Weapon_Equipped() && !/^(BOAT|RMBO|SAM|GUN)$/.test(nameOf(o))).reduce((sum, o) => sum + (o.Techno_Type_Class().Cost * o.Strength) / o.Class_Of().MaxStrength, 0)
    for (;; yield) {
      if (td.Frame % 100 !== 0) continue
      assault = plan.train && worth(g.men) > worth(g.foes) * (assault ? 0.6 : 1)
      plan.attack = assault
      plan.wave = assault ? 1 : 99
    }
  }

  yield* g.together(snipe(), rockets(), decoys(), harvest(), recruit(), decide())
}

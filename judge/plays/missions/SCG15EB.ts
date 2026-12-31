import * as td from '../../../src/engine/all.ts'
import { factoryOf } from '../../possible.ts'
import type { Foot, General } from '../general.ts'
import type { Script } from '../missions.ts'
import { alive, apart, cellOf, isBuilding, isInfantry, nameOf } from '../player.ts'

const at = td.XY_Cell
const X = (o: td.ObjectClass) => td.Cell_X(cellOf(o))
const Y = (o: td.ObjectClass) => td.Cell_Y(cellOf(o))

/** Somebody drives from corner to corner of the landing place, away from who comes near him. */
function flee(g: General, who: Foot, from: td.ObjectClass): void {
  if (apart(cellOf(who), cellOf(from)) > 4 || td.Frame % 15 !== 0) return
  const corners = [at(2, 57), at(9, 51), at(10, 54), at(2, 53)]
  const far = (cell: number) => apart(cell, cellOf(from)) - apart(cell, cellOf(who)) / 2
  const corner = corners.reduce((best, cell) => (far(cell) > far(best) ? cell : best))
  if (who.NavCom !== td.As_Target_Cell(corner)) g.hands.click([who], corner)
}

/** Runs over the soldiers for whom `which` holds, until none is left. */
function* crush(g: General, who: Foot, which: (foe: td.ObjectClass) => boolean): Script {
  for (; alive(who); yield) {
    if (td.Frame % 3 !== 0) continue
    const [prey] = g.foes.filter((o) => isInfantry(o) && which(o)).sort((a, b) => who.Distance_Abstract(a) - who.Distance_Abstract(b))
    if (prey === undefined) return
    if (who.NavCom !== td.As_Target_Cell(cellOf(prey))) g.hands.click([who], cellOf(prey))
  }
}

/**
 * The enemy sends soldiers again and again, for whom two triggers count the time. Who gets to the cells in front of his eastern base takes these triggers away. Then his works have nobody to
 * make: he makes only those who are missing in a team.
 */
function* raid(g: General, tank: Foot): Script {
  const there = (name: string) => td.Triggers.ActivePointers.some((trigger) => trigger.Name.toUpperCase() === name)
  yield* g.walk([tank], at(37, 51), { near: 2, shoot: false })
  yield* g.walk([tank], at(36, 45), { near: 0, fear: 0, shoot: false, until: () => !there('YYYY') })
  yield* g.walk([tank], at(39, 42), { near: 0, fear: 0, shoot: false, until: () => !there('XXXX') })
  yield* g.walk([tank], at(18, 45), { shoot: false })
}

/**
 * Nod is rich and has every weapon, but he sleeps: he makes only those who are missing in a team, and builds only the first thing that is missing in his plan. So the base grows in peace once a tank
 * has taken his two alarm clocks, sixteen heavy tanks gather before the gate of his eastern base, and somebody stands on the site where he wants to build next. Then they break through to his
 * works in one go, and what falls stays down.
 *
 * Much hangs on chance. It is won with `-player 5`.
 */
export default function* (g: General): Script {
  const { plan } = g
  Object.assign(plan, { attack: false, harvesters: 3, infantry: 0, tanks: ['HTNK', 'MTNK'], artillery: 0, heal: true })
  plan.ore = (cell) => td.Cell_Y(cell) > 34 && td.Cell_Y(cell) < 45
  plan.order = [td.STRUCT_POWER, td.STRUCT_REFINERY, td.STRUCT_REFINERY, td.STRUCT_POWER, td.STRUCT_WEAP]
  const near = (foe: td.ObjectClass) => apart(cellOf(foe), at(8, 52)) < 8
  // The landing place is too small for a base. The tank that comes behind frees the way out, and the construction vehicle unfolds on the plain, beside the Tiberium
  const mcv = yield* g.meet(/^MCV$/)
  const flames = g.foes.find((foe) => nameOf(foe) === 'FTNK' && near(foe))!
  yield* g.walk([mcv], at(5, 55), { near: 0 })
  const tank = yield* g.meet(/^MTNK$/)
  for (; alive(flames); yield) {
    flee(g, mcv, flames)
    if (td.Frame % 30 === 0 && tank.TarCom !== flames.As_Target()) g.hands.click([tank], flames)
  }
  // His gun does little to the soldiers with rockets
  g.hands.click([mcv], at(2, 57))
  yield* crush(g, tank, near)
  const settle = function* (): Script {
    yield* g.walk([mcv], at(12, 44), { shoot: false })
    g.led.delete(mcv)
  }
  yield* g.together(settle(), raid(g, tank))
  const until = function* (done: () => boolean): Script {
    while (!done()) yield
  }
  const tanks = () => g.men.filter((o) => /^[HM]TNK$/.test(nameOf(o))) as Foot[]
  type Part = readonly [x0: number, y0: number, x1: number, y1: number]
  const within = (foe: td.ObjectClass, [x0, y0, x1, y1]: Part) => X(foe) >= x0 && X(foe) <= x1 && Y(foe) >= y0 && Y(foe) <= y1
  /** The buildings of the enemy in a part of the map, and his harvesters. */
  const there = (part: Part) => g.foes.filter((foe) => (isBuilding(foe) || nameOf(foe) === 'HARV') && within(foe, part))
  /** A few tanks come together, and then all shoot at one building. */
  const strike = function* (men: Foot[], from: number, name: string, cell: number): Script {
    for (const man of men) g.led.add(man)
    for (let i = 0; i < 40 && men.some((man) => alive(man) && apart(cellOf(man), from) > 2); i++) {
      for (const man of men) if (alive(man) && !td.Target_Legal(man.NavCom) && apart(cellOf(man), from) > 2) g.hands.click([man], from)
      yield* g.wait(15)
    }
    const goal = g.foes.find((foe) => nameOf(foe) === name && apart(cellOf(foe), cell) < 2)
    if (goal !== undefined) yield* g.press(men, goal)
    for (const man of men) g.led.delete(man)
  }

  // The gun on the hill keeps everybody from the field in the middle
  yield* until(() => tanks().length >= 3)
  yield* strike(tanks(), at(16, 40), 'GUN', at(17, 33))
  // Not the fields in the north and in the south, before the ways there are safe
  const near_field = (cell: number) => (td.Cell_Y(cell) > 34 && td.Cell_Y(cell) < 45) || (td.Cell_Y(cell) > 26 && td.Cell_X(cell) > 18 && td.Cell_X(cell) < 35 && td.Cell_Y(cell) < 45)
  let [north, south, south_east, blocked] = [false, false, false, false]
  plan.ore = (cell) => {
    const [x, y] = [td.Cell_X(cell), td.Cell_Y(cell)]
    // While Tiberium lies in the west of the southern field, the enemy cannot build there. Later somebody stands on the place
    if (y > 52 && x < (blocked ? 22 : 29)) return false
    if (south_east) return y > 52
    return near_field(cell) || (north && x < 18 && y > 20) || (south && y > 52 && x < 36)
  }
  const army = new Set<Foot>()
  /** A helicopter brings engineers to the landing place. A tank waits for it there. */
  const guard = function* (): Script {
    yield* until(() => g.now > 26500)
    const man = tanks().filter((one) => nameOf(one) === 'HTNK').sort((a, b) => b.Strength - a.Strength)[0]
    if (man === undefined) return
    army.delete(man)
    g.led.add(man)
    const come = (foe: td.ObjectClass) => nameOf(foe) === 'E6' && X(foe) < 20 && Y(foe) > 33
    const helicopter = () => g.foes.find((foe) => nameOf(foe) === 'TRAN' && X(foe) < 14)
    yield* g.walk([man], at(7, 53), { shoot: false })
    yield* until(() => helicopter() !== undefined || g.foes.some(come) || g.now > 29500)
    for (let it = helicopter(); it !== undefined && alive(it) && X(it) < 14; yield) if (man.TarCom !== it.As_Target() && td.Frame % 5 === 0) g.hands.click([man], it)
    yield* crush(g, man, come)
    g.led.delete(man)
  }
  const { goal } = plan
  // What is left when his yards are gone: first the base in the east, through which every tank has to go that comes back whole, and the temple last
  const parts: readonly Part[] = [[46, 36, 49, 38], [40, 34, 56, 47], [41, 10, 61, 33], [40, 47, 61, 61], [16, 10, 40, 25], [18, 1, 40, 10], [41, 1, 61, 9], [12, 6, 13, 7], [1, 2, 16, 12], [1, 2, 61, 61]]
  let part = -1
  let inside = false
  const health = (man: Foot) => man.Strength / man.Class_Of().MaxStrength
  const strong = () => [...army].filter((man) => health(man) > 0.6).length
  /** Whole tanks join the army, damaged ones leave it for the workshop, and one stays at home. */
  const enlist = function* (): Script {
    for (; ; yield) {
      if (td.Frame % 30 !== 0) continue
      // Who gets out of a burning tank would run through the gate, and then the enemy sends team after team
      for (const man of g.take(/^(E1|C\d+)$/)) g.hands.click([man], at(18, 45))
      for (const man of army) {
        if (alive(man) && health(man) > 0.4) continue
        army.delete(man)
        g.led.delete(man)
      }
      const free = tanks().filter((man) => !g.led.has(man) && health(man) > 0.85).sort((a, b) => b.Class_Of().MaxStrength - a.Class_Of().MaxStrength)
      for (const man of free.slice(0, tanks().filter((other) => !g.led.has(other)).length - 1)) {
        army.add(man)
        g.led.add(man)
      }
    }
  }
  /** The army stands at a place and shoots at who comes. Nobody runs after anybody. */
  const hold = function* (place: number, done: () => boolean): Script {
    for (; !done(); yield) {
      if (td.Frame % 15 !== 4) continue
      const men = [...army].filter(alive)
      const near = g.foes.filter((foe) => !isBuilding(foe) && men.some((man) => man.In_Range_Object_Int(foe, 0) || man.In_Range_Object_Int(foe, 1)))
      for (const man of men) {
        if (g.fight([man], near.filter((foe) => man.In_Range_Object_Int(foe, 0) || man.In_Range_Object_Int(foe, 1)), 99).length === 0) continue
        const to = td.Target_Legal(man.NavCom) ? td.As_Cell(man.NavCom) : cellOf(man)
        if (apart(to, place) > 2) g.hands.click([man], place + g.dice.below(5) - 2 + td.MAP_CELL_W * (g.dice.below(5) - 2))
      }
    }
  }
  /** All of them at once against one building. */
  const storm = function* (from: number | null, name: string, cell: number): Script {
    const goal = g.foes.find((foe) => nameOf(foe) === name && apart(cellOf(foe), cell) < 2)
    if (goal === undefined) return
    const since = td.Frame
    if (from !== null) yield* hold(from, () => [...army].every((man) => apart(cellOf(man), from) <= 4) || td.Frame > since + 900)
    for (; alive(goal); yield) if (td.Frame % 15 === 4) for (const man of army) if (alive(man) && man.TarCom !== goal.As_Target()) g.hands.click([man], goal)
  }
  /** Builds one thing at a place, or, when somebody stands there for long, as near to it as can be. A wall comes to its cell and nowhere else. Returns false when there is no place for it. */
  let busy = false
  const raise = function* (type: number, place: number): Generator<void, boolean, void> {
    yield* until(() => !busy)
    busy = true
    plan.build = false
    const wall = type === td.STRUCT_SANDBAG_WALL
    const before = g.count(type)
    const around = Array.from({ length: wall ? 1 : 81 }, (_, i) => place + (wall ? 0 : td.MAP_CELL_W * (Math.floor(i / 9) - 4) + (i % 9) - 4)).sort((a, b) => apart(a, place) - apart(b, place))
    let waited = 0
    while (wall ? td.Map.Cell(place).Overlay !== td.OVERLAY_SANDBAG_WALL : g.count(type) <= before) {
      const factory = factoryOf(td.RTTI_BUILDINGTYPE)
      const building = factory?.Get_Object() as td.BuildingClass | undefined
      if (factory === null) g.hands.give('PRODUCE', td.RTTI_BUILDINGTYPE, type)
      else if (factory.Has_Completed()) {
        const guns = g.foes.filter((foe) => nameOf(foe) === 'GUN')
        const safe = (one: number) => wall || guns.every((gun) => Math.hypot(X(gun) - td.Cell_X(one) - 1, Y(gun) - td.Cell_Y(one) - 1) > 7.6)
        const cell = (waited < 600 ? [place] : around).find((one) => building!.Passes_Proximity_Check(one) && building!.Can_Enter_Cell(one) === td.MOVE_OK && safe(one))
        if (cell !== undefined) g.hands.give('PLACE', td.RTTI_BUILDING, cell)
        waited += 5
        if (wall && waited > 60) break
        if (waited > 2000) {
          g.hands.give('ABANDON', td.RTTI_BUILDINGTYPE)
          break
        }
      }
      yield* g.wait(5)
    }
    plan.build = true
    busy = false
    return waited <= 2000
  }
  /** A row of sandbags to this cell, from what is nearest to it. Whoever stands in the way is gone around. */
  const row = function* (to: number): Generator<void, boolean, void> {
    const mine = (cell: number) => td.Map.Cell(cell).Cell_Building()?.House === g.house || (td.Map.Cell(cell).Overlay === td.OVERLAY_SANDBAG_WALL && td.Map.Cell(cell).Owner === g.house.Class.House)
    const beside = (cell: number) => [-65, -64, -63, -1, 1, 63, 64, 65].map((step) => cell + step)
    for (let i = 0; i < 40; i++) {
      if (mine(to)) return true
      const seen = [to]
      for (const cell of seen) seen.push(...beside(cell).filter((one) => !seen.includes(one) && apart(one, to) < 14 && td.Map.Cell(one).Is_Generally_Clear()))
      const next = seen.find((cell) => beside(cell).some(mine))
      if (next === undefined) yield* g.wait(30)
      else yield* raise(td.STRUCT_SANDBAG_WALL, next)
    }
    g.hands.give('ABANDON', td.RTTI_BUILDINGTYPE)
    return false
  }
  /** The way to the field in the south is long. Everybody may build beside his own sandbags, so a row of them leads through the pass to a place for a refinery. */
  const forward = function* (): Script {
    yield* until(() => g.now > 11000 && !g.foes.some((foe) => nameOf(foe) === 'LTNK' && X(foe) < 24))
    plan.train = false
    yield* raise(td.STRUCT_POWER, at(16, 45))
    south = (yield* row(at(26, 48))) && (yield* raise(td.STRUCT_REFINERY, at(26, 49)))
    yield* raise(td.STRUCT_REPAIR, at(18, 42))
    plan.order = [...plan.order!, td.STRUCT_POWER, td.STRUCT_REFINERY, td.STRUCT_REPAIR]
    plan.train = true
    plan.harvesters = 5
    if (!south) return
    // The harvesters are to use the new one
    yield* until(() => g.now > 20000)
    const old = g.buildings.find((b) => b.Class.Type === td.STRUCT_REFINERY && apart(cellOf(b), at(7, 43)) < 2)
    if (old !== undefined) g.hands.give('SELL', old.As_Target())
    plan.order = plan.order.filter((type, i) => i !== plan.order!.indexOf(td.STRUCT_REFINERY))
    // And one more, nearer to the fields in the south, when no gun reaches there
    yield* until(() => !g.foes.some((foe) => nameOf(foe) === 'GUN' && apart(cellOf(foe), at(32, 44)) < 2))
    if (!south || !(yield* row(at(35, 50)))) return
    plan.train = false
    yield* raise(td.STRUCT_REFINERY, at(36, 50))
    plan.order = [...plan.order, td.STRUCT_REFINERY]
    plan.train = true
    yield* raise(td.STRUCT_REPAIR, at(32, 47))
  }
  const conquer = function* (): Script {
    yield* until(() => g.now > 11000 && tanks().length >= 4 && !g.foes.some((foe) => nameOf(foe) === 'LTNK' && X(foe) < 24))
    yield* strike(tanks(), at(4, 36), 'GUN', at(7, 28))
    // There is another field behind this gun
    north = true
    plan.crush = false
    const war = function* (): Script {
      /** Waits until so many whole tanks are there, but not for ever: without money nobody is repaired. */
      const rest = (place: number, whole: number, most = 2500) => {
        const since = td.Frame
        return hold(place, () => strong() >= whole || td.Frame > since + most)
      }
      yield* rest(at(24, 30), 5, 7000)
      yield* storm(at(24, 30), 'GUN', at(30, 37))
      yield* storm(at(33, 40), 'GUN', at(32, 44))
      yield* rest(at(35, 50), 4)
      yield* storm(at(35, 51), 'GUN', at(44, 54))
      const paused = td.Frame
      yield* hold(at(33, 48), () => g.count(td.STRUCT_REFINERY) > 2 || td.Frame > paused + 6000)
      // From the refinery in the west the harvesters would drive through the enemy's gate to this field
      south_east = true
      plan.order = plan.order!.filter((type) => type !== td.STRUCT_REFINERY)
      for (const b of g.buildings) if (b.Class.Type === td.STRUCT_REFINERY && X(b) < 14) g.hands.give('SELL', b.As_Target())
      const front = at(35, 41)
      yield* rest(at(32, 41), 5)
      yield* storm(at(32, 41), 'GUN', at(41, 39))
      yield* rest(at(32, 41), 5)
      yield* storm(at(32, 41), 'GUN', at(41, 44))
      yield* rest(front, 8, 6000)
      yield* storm(front, 'OBLI', at(44, 37))
      // As long as nobody goes through the gate, the enemy only sits and saves. So the army grows until the fields are empty
      yield* hold(front, () => strong() >= 16 || (strong() >= 12 && g.now > 62000) || g.now > 70000)
      plan.crush = true
      yield* storm(at(39, 41), 'AFLD', at(47, 43))
      inside = true
      const entered = td.Frame
      yield* hold(at(45, 40), () => taken || td.Frame > entered + 2500)
      // A yard that holds a finished barracks would put it where another one has fallen. So these stand until both yards are gone. And if the last of four buildings falls, a missile comes
      const yards = () => g.foes.some((foe) => nameOf(foe) === 'FACT')
      plan.spare = (foe) => (nameOf(foe) === 'HAND' && yards()) || (nameOf(foe) === 'NUK2' && apart(cellOf(foe), at(50, 43)) < 2 && part < parts.length - 1)
      // At once around the plain to the great base, before many new ones are made: to its obelisks, and to the works
      const together = (place: number) => [...army].filter((man) => apart(cellOf(man), place) <= 5).length >= army.size * 0.7
      for (const [x, y] of [[57, 41], [56, 32], [43, 31]] as const) {
        const since = td.Frame
        yield* hold(at(x, y), () => together(at(x, y)) || td.Frame > since + 1500)
      }
      for (const [name, x, y] of [['OBLI', 33, 18], ['GUN', 35, 18], ['OBLI', 33, 11], ['GUN', 35, 13], ['AFLD', 23, 18], ['FACT', 27, 18]] as const) yield* storm(null, name, at(x, y))
      yield* storm(at(36, 7), 'GUN', at(53, 7))
      yield* storm(null, 'FACT', at(58, 4))
      // Nothing is built anew from now on. The harvesters may go everywhere, and the two barracks are next
      plan.ore = () => true
      yield* storm(at(36, 7), 'HAND', at(29, 13))
      for (part = 0; ; yield) {
        const goals = there(parts[part]!).filter((foe) => goal(foe) && !plan.spare(foe))
        if (goals.length === 0 && part < parts.length - 1) part++
        else if (td.Frame % 15 === 4) g.march([...army].filter(alive), g.foes, goals)
      }
    }
    yield* g.together(enlist(), war())
  }
  /**
   * From the start the enemy lacks a barracks in the south. While somebody stands on its site, both his yards hold it finished and wait, and build nothing else: no obelisk beside the southern
   * field, and nothing that he loses comes back.
   */
  const block = function* (): Script {
    const price = (man: Foot) => man.Class_Of().MaxStrength / 40 + apart(cellOf(man), at(36, 51))
    const on = (man: Foot) => X(man) >= 25 && X(man) <= 26 && Y(man) >= 56 && Y(man) <= 58
    yield* until(() => !g.foes.some((foe) => nameOf(foe) === 'GUN' && apart(cellOf(foe), at(32, 44)) < 2))
    for (;;) {
      yield* until(() => tanks().length > 3)
      const man = tanks().filter((one) => !g.led.has(one) || army.has(one)).reduce((best, one) => (price(one) < price(best) ? one : best))
      army.delete(man)
      g.led.add(man)
      for (const cell of [at(35, 51), at(36, 58), at(27, 58)]) yield* g.walk([man], cell, { near: 2, shoot: false })
      blocked = true
      for (; alive(man); yield) if (td.Frame % 30 === 0 && !on(man) && !td.Target_Legal(man.NavCom)) g.hands.click([man], at(26, 57))
      blocked = false
    }
  }
  /** Engineers take the barracks in the east: there it stands behind the army, and nobody is to come out of it. */
  let taken = false
  const capture = function* (): Script {
    yield* until(() => strong() >= 10)
    yield* raise(td.STRUCT_BARRACKS, at(18, 45))
    const men: Foot[] = []
    while (men.length < 3) men.push(yield* g.make(td.RTTI_INFANTRYTYPE, td.INFANTRY_E7, /^E6$/))
    yield* g.together(...men.map((man) => g.walk([man], at(30, 47), { near: 3, shoot: false })))
    yield* until(() => inside)
    const works = g.foes.find((foe) => nameOf(foe) === 'HAND' && apart(cellOf(foe), at(47, 37)) < 3)!
    for (const man of men) {
      if (g.mine(works)) break
      yield* g.walk([man], at(44, 40), { near: 2, shoot: false })
      yield* g.press([man], works, () => g.mine(works))
    }
    taken = true
  }
  yield* g.together(guard(), conquer(), forward(), block(), capture())
}

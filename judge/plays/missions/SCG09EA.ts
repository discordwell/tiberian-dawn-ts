import * as td from '../../../src/engine/all.ts'
import { inReach } from '../../mouse.ts'
import { factoryOf } from '../../possible.ts'
import type { Foot, General } from '../general.ts'
import type { Mine } from '../hands.ts'
import type { Script } from '../missions.ts'
import { beside, ways, type Ways } from '../paths.ts'
import { alive, apart, cellOf, HARMLESS, isAircraft, isBuilding, nameOf } from '../player.ts'

const at = td.XY_Cell

/**
 * Nod makes nobody before tick 7200, and most of its people carry rockets, which do little to a man. So the whole starting money goes into riflemen, who are at the gate by 3500, before Nod is ready.
 * Everything of Nod has to fall, also its guns on the shores, which nobody reaches later. If the blow at the gate fails there is not enough money for a second one: with the seeds 1, 2, 4 and 7 of the
 * game he wins, with 3, 5, 6 and 8 not.
 */
export default function* (g: General): Script {
  // The special weapon is for what nobody can get at: a gun that is left in the south
  Object.assign(g.plan, { train: false, attack: false, repair: false, goal: (foe: Mine) => !isBuilding(foe) || td.Cell_Y(cellOf(foe)) > 40 })
  yield* g.together(coast(g), base(g), recruit(g), storm(g))
}

/** Who is not led any more is dead, and somebody else may have his place in the heap, even one of Nod's. */
const living = (g: General, men: Iterable<Foot>): Foot[] => [...men].filter((man) => g.led.has(man) && alive(man))
const foeAt = (g: General, name: string, x: number, y: number): Mine | undefined => g.foes.find((foe) => nameOf(foe) === name && cellOf(foe) === at(x, y))

function* go(g: General, man: Foot, x: number, y: number, near = 0): Script {
  yield* g.walk([man], at(x, y), { near, shoot: false })
}

/** Whom each one was sent against last, and when. */
const shown = new Map<Foot, readonly [target: number, when: number]>()

/** Clicks on a target, but not again and again: with each click a man begins anew to aim. */
function aim(g: General, man: Foot, foe: Mine): void {
  const target = foe.As_Target()
  const [last, when] = shown.get(man) ?? [0, 0]
  if (man.TarCom === target || (last === target && td.Frame - when < 60)) return
  shown.set(man, [target, td.Frame])
  g.hands.click([man], foe)
}

/** All of them on one, until it is gone. */
function* shoot(g: General, men: Iterable<Foot>, foe: Mine | undefined): Script {
  for (; foe !== undefined && alive(foe) && living(g, men).length > 0; yield) {
    if (td.Frame % 15 === 0) for (const man of living(g, men)) aim(g, man, foe)
  }
}

// ---- The guns on the shores

/**
 * A man near the northern guns calls a gunboat. One that comes as a reinforcement never fires, but it uncovers the guns and draws their fire. Nobody sees far enough to shoot at them without it: a click on a gun
 * under the shroud only sends him there. Those who landed in the south take the guns there. Then a Chinook comes for them.
 */
function* coast(g: General): Script {
  const men = g.take(/^E[23]$/)
  yield* g.together(north(g, men), south(g))
}

function* north(g: General, men: readonly Foot[]): Script {
  const [scout, ...rest] = men.toSorted((a, b) => nameOf(a).localeCompare(nameOf(b))) as [Foot, ...Foot[]]
  yield* g.together(call(g, scout), ...rest.map((man) => go(g, man, 39, 28, 2)))
  for (const x of [32, 34]) {
    while (!td.Map.Cell(at(x, 33)).IsVisible) yield
    yield* shoot(g, men, foeAt(g, 'GUN', x, 33))
  }
  for (const man of men) g.led.delete(man)
}

function* call(g: General, scout: Foot): Script {
  yield* go(g, scout, 38, 30)
  yield* go(g, scout, 39, 28)
}

function* south(g: General): Script {
  const men: Foot[] = []
  for (; men.length < 5; yield) men.push(...g.take(/^E[23]$/).filter((man) => td.Cell_Y(cellOf(man)) > 40))
  yield* g.together(...men.map((man) => go(g, man, nameOf(man) === 'E3' ? 36 : 37, 43)))
  for (const x of [29, 27]) {
    while (!td.Map.Cell(at(x, 42)).IsVisible) yield
    yield* shoot(g, men, foeAt(g, 'GUN', x, 42))
  }
  yield* g.together(...men.map((man) => go(g, man, 39, 44, 1)))
  const chinook = (yield* g.meet(/^TRAN$/)) as Foot & td.AircraftClass
  for (; living(g, men).length > 0 && alive(chinook); yield) if (td.Frame % 20 === 0) for (const man of living(g, men)) if (!td.Target_Legal(man.NavCom)) g.hands.click([man], chinook)
  const there = () => apart(cellOf(chinook), at(42, 11)) < 3 && chinook.Altitude === 0
  for (; alive(chinook) && !there(); yield) if (td.Frame % 20 === 0 && !td.Target_Legal(chinook.NavCom)) g.hands.click([chinook], at(42, 11))
  for (; alive(chinook) && chinook.Cargo.How_Many() > 0; yield) if (td.Frame % 20 === 0 && chinook.Mission !== td.MISSION_UNLOAD) g.hands.click([chinook], chinook)
  for (const man of men) g.led.delete(man)
}

// ---- The base

/** Three barracks make riflemen three times as fast. After them the yard is worth more as money. */
function* base(g: General): Script {
  const { STRUCT_CONST, STRUCT_POWER, STRUCT_REFINERY, STRUCT_BARRACKS } = td
  g.plan.near = { [STRUCT_CONST]: at(50, 10), [STRUCT_REFINERY]: at(47, 13), [STRUCT_BARRACKS]: at(45, 14) }
  g.plan.order = [STRUCT_POWER, STRUCT_REFINERY, STRUCT_BARRACKS, STRUCT_BARRACKS, STRUCT_BARRACKS]
  while (g.count(STRUCT_BARRACKS) < 3) yield
  for (; g.count(STRUCT_CONST) > 0; yield) if (td.Frame % 10 === 0) g.hands.give('SELL', g.buildings.find((b) => b.Class.Type === STRUCT_CONST)!.As_Target())
}

/** Riflemen, and later a few with rockets, who see one cell farther. Nobody else sees the SAM site between the rocks at 2,22, and nobody can shoot at what he does not see. */
function* recruit(g: General): Script {
  for (; ; yield) {
    const factory = factoryOf(td.RTTI_INFANTRYTYPE)
    const rockets = td.Frame > 6000 && g.men.filter((man) => nameOf(man) === 'E3').length < 4
    if (factory === null && g.house.Available_Money() >= 100) g.hands.give('PRODUCE', td.RTTI_INFANTRYTYPE, rockets ? td.INFANTRY_E3 : td.INFANTRY_E1)
    else if (td.Frame % 60 === 0 && factory?.Has_Completed()) g.hands.give('PLACE', td.RTTI_INFANTRYTYPE, -1)
  }
}

// ---- The attack

function* storm(g: General): Script {
  const army = new Set<Foot>()
  const join = (names: RegExp) => {
    for (const man of g.take(names)) army.add(man)
  }
  while (g.men.filter((man) => /^E[13]$/.test(nameOf(man)) && !g.led.has(man)).length < 40 && td.Frame < 3800) yield
  join(/^E[13]$/)
  for (const [x, y] of [[36, 17], [30, 17], [27, 21]] as const) yield* gather(g, army, at(x, y))
  yield* shoot(g, army, foeAt(g, 'GUN', 22, 25))
  yield* gather(g, army, at(25, 25))
  // It needs 90 ticks for each shot. All of them together need less than that
  yield* shoot(g, army, g.find(/^OBLI$/))
  let goal = foeAt(g, 'GUN', 22, 31)
  let way: number[] = []
  for (; ; yield) {
    if (td.Frame % 300 === 0) join(/^E[123]$/)
    const men = living(g, army)
    if (td.Frame % 5 === 0) g.dodge(men)
    if (td.Frame % 15 !== 0 || men.length === 0) continue
    const middle = men[men.length >> 1]!
    if (goal === undefined || !alive(goal) || g.mine(goal)) [goal, way] = [next(g, middle), []]
    if (goal === undefined) continue
    // The game's own way to a target stops at the first wall
    const found = ways(middle)
    if (td.Frame % 150 === 0 || way.length === 0) {
      way = found.to([1, 2, 3].map((far) => beside(found, cellOf(goal!), far)).find((cell) => cell >= 0) ?? cellOf(goal))
    }
    strike(g, men, goal, way, found)
  }
}

/** Waits for most of them at a place, and shoots at who comes near it, but does not run after anybody. */
function* gather(g: General, army: Iterable<Foot>, cell: number): Script {
  for (let men = living(g, army); men.filter((man) => apart(cellOf(man), cell) < 6).length < men.length * 0.75; men = living(g, army), yield) {
    if (td.Frame % 15 !== 0) continue
    const spare = g.fight(men, g.foes.filter((foe) => g.plan.goal(foe) && apart(cellOf(foe), cell) <= 7), 7)
    for (const man of spare) if (apart(cellOf(man), cell) > 2 && (!td.Target_Legal(man.NavCom) || td.Target_Legal(man.TarCom))) g.hands.click([man], cell)
  }
}

/** First what makes new people and buildings, and of each kind the nearest. */
function next(g: General, from: Foot): Mine | undefined {
  const order = ['HAND', 'FACT', 'AFLD', 'NUKE', 'PROC', 'GUN', 'SAM', 'SILO']
  const rank = (foe: Mine) => from.Distance_Abstract(foe) / 256 + 100 * ((order.indexOf(nameOf(foe)) + 99) % 99)
  // A gun that is left in the south falls to the airplanes that come when the last SAM site is gone
  return g.foes.filter((foe) => !HARMLESS.test(nameOf(foe)) && !isAircraft(foe) && td.Cell_Y(cellOf(foe)) < 40).sort((a, b) => rank(a) - rank(b))[0]
}

/** Each one shoots at the nearest man or vehicle who is close, at a tank before others, for it runs him over. Who has nobody near goes for `goal`. */
function strike(g: General, men: readonly Foot[], goal: Mine, way: readonly number[], found: Ways): void {
  // Not who stands behind a building where the way around it is long
  const near = (foe: Mine) => (found.cost[beside(found, cellOf(foe), 1)] ?? Infinity) < 12
  const people = g.foes.filter((foe) => !isBuilding(foe) && !isAircraft(foe) && nameOf(foe) !== 'HARV' && inReach(foe) && near(foe))
  const seen = inReach(goal)
  // Behind a wall only those with rockets see it, and the others leave them the place
  const alone = !seen && apart(way.at(-1) ?? 0, cellOf(goal)) > 1
  const tanks = people.filter((foe) => nameOf(foe) === 'LTNK')
  for (const man of men) {
    if (g.hands.room < 10) return
    // He steps aside at the moment
    if (tanks.some((tank) => td.Distance(tank.Center_Coord(), man.Center_Coord()) < 0x1a0)) continue
    const worth = (foe: Mine) => man.Distance_Abstract(foe) / 256 - (nameOf(foe) === 'LTNK' ? 3 : 0) - (foe.As_Target() === man.TarCom ? 1 : 0)
    const foe = people.filter((one) => apart(cellOf(man), cellOf(one)) <= 5).sort((a, b) => worth(a) - worth(b))[0] ?? goal
    if (foe === goal && (!seen || apart(cellOf(man), cellOf(goal)) > 4)) {
      const cell = (alone && nameOf(man) !== 'E3' ? way.at(-5) : way.at(-1)) ?? cellOf(man)
      if (apart(cellOf(man), cell) > 0 && (!td.Target_Legal(man.NavCom) || apart(td.As_Cell(man.NavCom), cell) > 2)) g.hands.click([man], cell)
      continue
    }
    aim(g, man, foe)
  }
}

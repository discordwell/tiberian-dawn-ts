import * as td from '../../../src/engine/all.ts'
import { factoryOf } from '../../possible.ts'
import type { Foot, General } from '../general.ts'
import type { Script } from '../missions.ts'
import { alive, apart, cellOf, isBuilding, nameOf } from '../player.ts'

const at = td.XY_Cell
/** The four SAMs that reach the helicopter's way (15 cells), in the order in which they go, and from where tanks and soldiers get at them, over water and walls. */
const SAMS = [
  { sam: at(31, 53), tanks: [at(35, 55), at(36, 55), at(36, 54), at(35, 56)], men: at(36, 50) },
  { sam: at(37, 49), tanks: [at(38, 54), at(38, 55), at(39, 54), at(39, 53)], men: at(36, 50) },
  { sam: at(41, 45), tanks: [at(38, 47), at(37, 47), at(38, 48), at(37, 46)], men: at(40, 45) },
  { sam: at(51, 44), tanks: [at(49, 43), at(48, 43), at(49, 42), at(48, 42)], men: at(50, 43) },
] as const
const GATE = at(37, 54)
const MEETING = at(40, 53)

/**
 * MOEBIUS has to leave by helicopter. It comes at tick 1270, before the SAMs beside its way can be gone, and another one only when all seven SAMs of the map are. But it flies by 37,54, and while
 * somebody stands there it finds no place to land, keeps its heading and waits outside the map. That saves it if it came from the east. So a grenadier stands there until the four SAMs are gone.
 */
export default function* (g: General): Script {
  const { hands, plan } = g
  Object.assign(plan, { attack: false, build: false, train: false, artillery: 0, soldiers: ['E1'], infantry: 40 })
  yield
  const sams = SAMS.map(({ sam }) => g.everybody.find((o) => nameOf(o) === 'SAM' && apart(cellOf(o), sam) < 2)!)
  const [doctor] = g.take(/^MOEBIUS$/)
  const go = (man: Foot, cell: number) => {
    if (cellOf(man) !== cell && man.NavCom !== td.As_Target_Cell(cell)) hands.click([man], cell)
  }

  // Nobody has seen the base yet. Who enters its gate calls the first tank
  const apc = yield* g.meet(/^APC$/)
  for (const cell of [at(41, 56), at(44, 54), MEETING]) for (; alive(apc) && cellOf(apc) !== cell; yield) if (td.Frame % 3 === 0) go(apc, cell)
  plan.train = true

  const tanks: Foot[] = []
  const men: Foot[] = []
  let guard: Foot | undefined
  let hurry = false
  let ready = false
  for (;; yield) {
    if (td.Frame % 10 !== 0) continue
    if (alive(apc) && apc.Cargo.How_Many() > 0) hands.click([apc], apc)
    tanks.push(...g.take(/^(MTNK|MSAM|HTNK)$/))
    men.push(...g.take(/^(E1|E2|C1)$/))
    const left = sams.filter(alive)
    const seen = g.foes.filter((foe) => !isBuilding(foe) && foe.Is_Weapon_Equipped() && td.Map.Cell(cellOf(foe)).IsVisible)

    // The base has too little power for its factories. What they make keeps the pace at which it began, unless it is put on hold once
    const spare = g.buildings.find((b) => /^(HQ|HOSP|FIX)$/.test(nameOf(b)) && b.Can_Demolish())
    if (spare !== undefined) hands.give('SELL', spare.As_Target())
    else if (!hurry && g.house.Power >= g.house.Drain && g.count(td.STRUCT_RADAR, td.STRUCT_HOSPITAL, td.STRUCT_REPAIR) === 0) {
      hurry = true
      for (const rtti of [td.RTTI_INFANTRYTYPE, td.RTTI_UNITTYPE]) if (factoryOf(rtti) !== null) hands.give('SUSPEND', rtti)
    }

    if (guard === undefined || !alive(guard)) {
      guard = men.filter(alive).sort((a, b) => apart(cellOf(a), GATE) - apart(cellOf(b), GATE))[0]
      if (guard !== undefined) men.splice(men.indexOf(guard), 1)
    }
    if (guard !== undefined) go(guard, left.length > 0 || seen.some((foe) => apart(cellOf(foe), GATE) < 9) ? GATE : at(39, 58))

    /** Shoots at the SAM as soon as it is in reach. */
    const siege = (man: Foot, n: number, place: number) => {
      const sam = sams[n]!
      if (!td.Map.Cell(cellOf(sam)).IsVisible || !man.In_Range_Object_Int(sam, 0)) go(man, place)
      else if (man.TarCom !== sam.As_Target()) hands.click([man], sam)
    }
    const next = sams.findIndex(alive)
    tanks.filter(alive).forEach((tank, i) => {
      // The first SAM has to fall in time, and Nod repairs it: nothing else counts for the tanks until then
      const free = next === 0 ? [tank] : g.fight([tank], seen.filter((foe) => tank.In_Range_Object_Int(foe, 0)), 7)
      if (free.length > 0 && next >= 0) siege(tank, next, SAMS[next]!.tanks[i % 4]!)
    })

    // The soldiers go up all together: one by one the flame tank there burns them
    const all = men.filter(alive)
    ready ||= td.Frame > 800 || all.filter((man) => apart(cellOf(man), MEETING) <= 3).length >= 14
    const free = g.fight(all, seen, ready ? 5 : 3)
    const aim = next === 0 && alive(sams[1]!) ? 1 : next
    for (const man of free) {
      if (!ready) { if (apart(cellOf(man), MEETING) > 1) go(man, MEETING) }
      else if (aim >= 0) siege(man, aim, SAMS[aim]!.men)
    }

    const [bird] = [...g.led].filter((o) => nameOf(o) === 'TRAN').concat(g.take(/^TRAN$/))
    if (doctor !== undefined && alive(doctor) && bird !== undefined && (bird as td.AircraftClass).Altitude === 0 && !td.Target_Legal(doctor.NavCom)) hands.click([doctor], bird)
  }
}

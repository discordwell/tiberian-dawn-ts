import * as td from '../../../src/engine/all.ts'
import type { Foot, General } from '../general.ts'
import type { Mine } from '../hands.ts'
import type { Script } from '../missions.ts'
import { alive, apart, cellOf, isBuilding, isInfantry, nameOf } from '../player.ts'

const at = td.XY_Cell
const heavy = (man: Mine) => /^[HM]TNK$/.test(nameOf(man))

/**
 * Doctor Moebius has to fly out, and the helicopter only comes when all seven SAM sites are gone. There is neither a yard nor a harvester, so what is of no use is sold for tanks. Nod's obelisks
 * have too little power as long as nothing else of his is destroyed: the tanks leave the southern SAM sites alone at first, and go straight for a power plant and the obelisks.
 */
export default function* (g: General): Script {
  const { plan } = g
  Object.assign(plan, { attack: false, build: false, artillery: 0, infantry: 0 })
  plan.spare = (foe) => nameOf(foe) === 'SAM'
  yield
  const [doctor] = g.take(/^MOEBIUS$/)
  const army = /^(MTNK|HTNK|MSAM|APC|E\d)$/
  const all = () => (g.take(army), g.men.filter((man) => g.led.has(man) && army.test(nameOf(man))) as Foot[])

  /** Brings nearly all of them together at a place, each by himself. */
  const gather = function* (cell: number): Script {
    const there = (man: Mine) => apart(cellOf(man), cell) <= 6
    const going = new Map<Mine, Generator<void, boolean, void>>()
    for (const from = td.Frame; all().filter(there).length < 0.9 * all().length && td.Frame - from < 3000; yield) {
      for (const man of all()) {
        if (!going.has(man)) going.set(man, g.walk([man], cell, { near: 3, fear: 1 }))
        if (going.get(man)!.next().done === true && !there(man)) going.delete(man)
      }
    }
  }
  const near = (far: number) => g.foes.filter((foe) => !isBuilding(foe) && foe.Is_Weapon_Equipped() && all().some((man) => apart(cellOf(man), cellOf(foe)) <= far))
  /** Everybody shoots at whoever comes, until nobody does. */
  const clear = function* (): Script {
    for (let i = 0; i < 600 && near(8).length > 0; i++, yield) if (td.Frame % 15 === 0) g.fight(all(), near(8), 9)
  }
  /** The tanks shoot at one building after the other, as long as no vehicle comes near, and the others at the soldiers. */
  const siege = function* (which: (foe: Mine) => boolean): Script {
    const told = new Map<Mine, number>()
    for (;;) {
      const [first] = all().filter(heavy)
      const [goal] = first === undefined ? [] : g.foes.filter(which).sort((a, b) => first.Distance_Abstract(a) - first.Distance_Abstract(b))
      if (goal === undefined) return
      for (; alive(goal) && all().some(heavy); yield) {
        if (td.Frame % 15 !== 0) continue
        const free = [...g.fight(all().filter((man) => !heavy(man)), near(7), 7), ...g.fight(all().filter(heavy), near(6).filter((foe) => !isInfantry(foe)), 6)]
        for (const man of free) {
          if (man.TarCom === goal.As_Target() || td.Frame - (told.get(man) ?? -100) < 60 || g.hands.room < 10) continue
          told.set(man, td.Frame)
          g.hands.click([man], goal)
        }
      }
      yield* clear()
    }
  }
  const named = (names: RegExp) => (foe: Mine) => names.test(nameOf(foe))
  const sam = (x: number, y: number) => (foe: Mine) => nameOf(foe) === 'SAM' && td.Cell_X(cellOf(foe)) >= x && td.Cell_Y(cellOf(foe)) >= y

  const attack = function* (): Script {
    const start = at(46, 55)
    while (all().filter(heavy).length < 9 && td.Frame < 9000) {
      for (const man of all()) if (td.Frame % 60 === 0 && apart(cellOf(man), start) > 4 && !td.Target_Legal(man.NavCom) && !td.Target_Legal(man.TarCom)) g.hands.click([man], start + g.dice.below(5) - 2)
      yield
    }
    yield* gather(start)
    yield* gather(at(53, 39))
    yield* clear()
    // With this plant gone the obelisks have no power, whatever else falls
    yield* siege((foe) => nameOf(foe) === 'NUK2' && td.Cell_X(cellOf(foe)) > 52)
    yield* siege(named(/^OBLI$/))
    // Without his yard, his barracks and his airstrip Nod makes nobody new. The two turrets reach whoever shoots at the barracks
    for (const names of [/^FACT$/, /^GUN$/, /^HAND$/, /^AFLD$/]) yield* siege((foe) => names.test(nameOf(foe)) && td.Cell_X(cellOf(foe)) > 30)
    yield* siege(sam(39, 25))
    yield* gather(at(30, 24))
    yield* siege(named(/^GUN$/))
    yield* siege((foe) => sam(0, 0)(foe) && !sam(0, 40)(foe))
    yield* gather(at(16, 42))
    yield* siege(sam(0, 0))
  }
  const evacuate = function* (): Script {
    // Beside the place where the helicopter lands
    yield* g.walk([doctor!], at(9, 53), { shoot: false })
    for (;;) {
      const heli = (yield* g.meet(/^TRAN$/)) as td.FootClass as td.AircraftClass
      while (alive(heli) && heli.Altitude > 0) yield
      yield* g.press([doctor!], heli)
    }
  }
  const sell = function* (): Script {
    for (;;) {
      for (const b of g.buildings) if (/^(MISS|HOSP|HQ|FIX)$/.test(nameOf(b))) g.hands.give('SELL', b.As_Target())
      yield* g.wait(10)
    }
  }
  yield* g.together(attack(), evacuate(), sell())
}

import * as td from '../../../src/engine/all.ts'
import { factoryOf } from '../../possible.ts'
import type { Foot, General } from '../general.ts'
import type { Mine } from '../hands.ts'
import type { Script } from '../missions.ts'
import { beside, ways, weaponsOf, type Ways } from '../paths.ts'
import { alive, apart, cellOf, isAircraft, isInfantry, nameOf, onMap } from '../player.ts'

const { INFANTRY_E1: RIFLE, INFANTRY_E3: ROCKET, INFANTRY_E7: ENGINEER } = td
/** What to train, in this order, and then riflemen. */
const TRAIN = [RIFLE, RIFLE, RIFLE, ROCKET, RIFLE, RIFLE, RIFLE, ROCKET, RIFLE, RIFLE, ROCKET, RIFLE, RIFLE, ROCKET, ENGINEER, ENGINEER, ENGINEER, ENGINEER, ROCKET, ROCKET]
/** In front of the only gate of the enemy's base, just out of reach of its guns. The tanks wait there. */
const GATE = td.XY_Cell(24, 29)
/** The soldiers wait here. */
const CAMP = td.XY_Cell(26, 38)
/** Behind the gate. */
const YARD = td.XY_Cell(26, 19)
const isTank = (o: Mine): boolean => /^(MTNK|LTNK|APC)$/.test(nameOf(o))
const idle = (o: Foot): boolean => !td.Target_Legal(o.NavCom) && !td.Target_Legal(o.TarCom)
const whole = (o: Mine): boolean => o.Strength > o.Class_Of().MaxStrength * 0.95

/**
 * There is no construction yard and no factory, only a barracks, one harvester and 5000 credits. So one blow has to do: the workshop mends the vehicles, whatever is not needed is sold, and
 * then tanks and carriers drive over the guard behind the gate, since soldiers do not run away from them in this mission. Riflemen and rockets follow, and behind them engineers, who take
 * the refinery, the barracks and the airfield. If the blow fails there is no second one: with the seeds 2, 3, 4, 6, 8 and 9 of the game he wins, with 1 and 7 not.
 */
export default function* (g: General): Script {
  const { hands } = g
  Object.assign(g.plan, { build: false, train: false, attack: false, heal: false, repair: false, goal: () => false })
  const sell = (names: RegExp, but = 0) => {
    for (const b of g.buildings.filter((o) => names.test(nameOf(o))).slice(but)) hands.give('SELL', b.As_Target())
  }
  const queue = [...TRAIN]
  /** Does this in every fifth tick until something is so, and trains soldiers all the while. */
  function* during(act: () => void, until: () => boolean): Script {
    for (; !until(); yield) {
      if (td.Frame % 10 === 0 && factoryOf(td.RTTI_INFANTRYTYPE) === null && g.house.Available_Money() > 100 && hands.give('PRODUCE', td.RTTI_INFANTRYTYPE, queue[0] ?? RIFLE)) queue.shift()
      if (td.Frame % 10 === 0 && g.count(td.STRUCT_AIRSTRIP) > 0 && factoryOf(td.RTTI_UNITTYPE) === null && g.house.Available_Money() > 700) hands.give('PRODUCE', td.RTTI_UNITTYPE, td.UNIT_LTANK)
      if (td.Frame % 5 === 0) act()
    }
  }
  /** Sends those who have nothing to do to a place. */
  const post = (group: readonly Foot[], cell: number, wide: number) => {
    for (const man of group) if (idle(man) && apart(cellOf(man), cell) > wide) hands.click([man], onMap(td.Cell_X(cell) + g.dice.below(2 * wide + 1) - wide, td.Cell_Y(cell) + g.dice.below(2 * wide + 1) - wide))
  }
  const armed = () => g.foes.filter((foe) => foe.Is_Weapon_Equipped())
  const army = () => (g.take(/^(?!HARV)/), (g.men as Foot[]).filter((o) => o.Is_Weapon_Equipped() && g.led.has(o)))
  const engineers = () => (g.men as Foot[]).filter((o) => nameOf(o) === 'E6')

  const told = new Map<Foot, readonly [number, number]>()
  /** Whether he does not know it yet, or for so many ticks. */
  const news = (man: Foot, what: number, ticks: number): boolean => {
    const [last, when] = told.get(man) ?? [0, 0]
    if (hands.room < 10 || (last === what && td.Frame - when < ticks)) return false
    told.set(man, [what, td.Frame])
    return true
  }
  /** The ways from each cell where somebody stands. They change slowly. */
  const atlas = new Map<number, Ways>()
  let drawn = 0
  const from = (man: Foot): Ways => {
    if (td.Frame - drawn > 60) {
      atlas.clear()
      drawn = td.Frame
    }
    const key = 2 * cellOf(man) + Number(isInfantry(man))
    const found = atlas.get(key) ?? ways(man)
    atlas.set(key, found)
    return found
  }
  /** How far he has to go until it is no further from him than this. As the crow flies he may be near, with a cliff between them. */
  const way = (man: Foot, foe: Mine, range: number): number => from(man).cost[beside(from(man), cellOf(foe), Math.floor(range))] ?? Infinity
  /** A click on an enemy, or a part of the way to him. Under the shroud nobody can click on him, so he goes as near as he can. */
  const attack = (man: Foot, foe: Mine) => {
    const { IsVisible } = td.Map.Cell(cellOf(foe))
    let range = IsVisible ? Math.floor(weaponsOf(man, foe).range) : 0
    while (range < 7 && beside(from(man), cellOf(foe), range) < 0) range++
    const steps = from(man).to(beside(from(man), cellOf(foe), range))
    hands.click([man], steps.length > 12 ? steps[12]! : (!IsVisible && steps.at(-1)) || foe)
  }
  /** Tanks drive over soldiers. All others shoot at whom they hurt the most and who hurts them the most. Says who found nobody within so many cells. */
  const fight = (group: readonly Foot[], foes: readonly Mine[], far: number): Foot[] =>
    [...g.crush(group.filter(isTank), foes, 2 * far), ...group.filter((o) => !isTank(o))].filter((man) => {
      const near = foes.filter((foe) => apart(cellOf(man), cellOf(foe)) <= far)
      let [best, most]: [Mine | null, number] = [null, 0]
      for (const foe of near) {
        const { hurt, range } = weaponsOf(man, foe)
        if (hurt < 2) continue
        const go = man.In_Range_Object_Int(foe, 0) ? 0 : way(man, foe, range)
        if (go > 2 * far) continue
        const back = foe.Is_Weapon_Equipped() ? weaponsOf(foe, man).hurt + 10 : 4
        const worth = (Math.min(1, hurt / foe.Strength) * back * (foe.As_Target() === man.TarCom ? 1.5 : 1)) / (1 + go)
        if (worth > most) [best, most] = [foe, worth]
      }
      if (best !== null && man.TarCom !== best.As_Target() && news(man, best.As_Target(), 90)) attack(man, best)
      return best === null
    })

  /** The enemies at the gate and between it and the airfield, and the soldiers among them that stand close to the gate. */
  const guard = () => armed().filter((foe) => td.Cell_X(cellOf(foe)) >= 19 && td.Cell_X(cellOf(foe)) <= 32 && td.Cell_Y(cellOf(foe)) >= 11 && td.Cell_Y(cellOf(foe)) <= 22)
  const soldiers = () => guard().filter((o) => isInfantry(o) && td.Cell_Y(cellOf(o)) > 16)
  /** Engineers go for what makes money and men. What they have taken is worth more as money, but for the barracks and the airfield. */
  const take = () => {
    sell(/^(PROC|FACT)$/, 1)
    if (soldiers().length > 3) return
    const prizes = ['PROC', 'HAND', 'AFLD', 'FACT'].flatMap((name) => g.foes.filter((foe) => nameOf(foe) === name && (name !== 'FACT' || army().some((o) => apart(cellOf(o), cellOf(foe)) < 6))))
    for (const [i, man] of engineers().entries()) if (prizes[i] !== undefined && man.NavCom !== prizes[i].As_Target() && news(man, prizes[i].As_Target(), 30)) hands.click([man], prizes[i])
  }

  // ---- To arms

  for (const b of g.buildings) if (nameOf(b) === 'NUKE') hands.give('REPAIR', b.As_Target())
  sell(/^(HQ|SILO|GTWR)$/)
  const shop = g.find(/^FIX$/)!
  const broken = () => army().filter((o) => o.What_Am_I() === td.RTTI_UNIT && !whole(o)).sort((a, b) => b.Class_Of().MaxStrength - a.Class_Of().MaxStrength)
  yield* during(
    () => {
      // One is mended, and the next waits beside it
      const cars = broken()
      for (const car of cars.slice(0, 2)) if (idle(car) && !car.In_Radio_Contact()) hands.click([car], shop)
      post(fight(army().filter((o) => !cars.includes(o)), armed(), 7), CAMP, 3)
      post(engineers(), CAMP, 3)
    },
    () => td.Frame > 4500 || broken().length === 0,
  )
  const mended = td.Frame
  yield* during(
    () => {
      const all = army()
      post(fight(all.filter(isTank), armed(), 3), GATE, 1)
      post(fight(all.filter((o) => !isTank(o)), armed(), 7), CAMP, 3)
      post(engineers(), CAMP, 3)
    },
    () => td.Frame > mended + 2500 || (army().filter(isTank).every((o) => apart(cellOf(o), GATE) < 3) && army().filter((o) => apart(cellOf(o), CAMP) < 6).length > army().length / 2),
  )

  // ---- The blow

  yield* during(
    () => {
      const all = army()
      const free = fight(all.filter(isTank), armed(), 9)
      if (free.length > 0) g.march(free, [], guard())
      post(fight(all.filter((o) => !isTank(o)), armed(), 4), GATE, 3)
    },
    () => soldiers().length < 6 || army().filter(isTank).length < 2,
  )
  yield* during(
    () => {
      const free = fight(army(), armed(), 7)
      if (free.length > 0 && td.Frame % 15 === 0) g.march(free, [], guard())
      take()
    },
    () => guard().length === 0 && !g.foes.some((foe) => nameOf(foe) === 'HAND'),
  )

  // ---- The rest

  yield* during(
    () => {
      take()
      const goals = g.foes.filter((foe) => !isAircraft(foe))
      const all = army()
      const free = fight(all, armed(), 7)
      if (all.length < 20) return post(free, YARD, 3)
      for (const man of free) {
        // Each one goes for what is nearest, a part of the way at a time
        const reach = (foe: Mine) => (weaponsOf(man, foe).hurt < 2 ? Infinity : way(man, foe, weaponsOf(man, foe).range))
        const foe = goals.reduce((best, other) => (reach(other) < reach(best) ? other : best), goals[0]!)
        if (foe !== undefined && man.TarCom !== foe.As_Target() && news(man, foe.As_Target(), 150)) attack(man, foe)
      }
    },
    () => false,
  )
}

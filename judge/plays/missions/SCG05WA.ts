import * as td from '../../../src/engine/all.ts'
import type { Foot, General } from '../general.ts'
import type { Script } from '../missions.ts'
import { beside, cellsTo, danger, ways, weaponsOf } from '../paths.ts'
import { alive, apart, cellOf, isBuilding, isInfantry, nameOf } from '../player.ts'

const HOME = td.XY_Cell(46, 53)
/** While these stand, somebody new comes for each who falls, and the yard builds them again. */
const MAKERS = ['HAND', 'FACT', 'AFLD']

/**
 * The base stands at the other end of the map, half destroyed, and nobody can build in it. The troops go there together. The weapons factory can make no tanks,
 * so it is sold, and the money becomes a crowd of soldiers with rifles, whom the enemy's tanks, turrets and rockets hardly hurt. His base has a narrow gate between two
 * turrets, so they go there all at once, and those who come later in groups. One SAM stands between rocks, where only grenades reach it.
 */
export default function* (g: General): Script {
  const { hands, plan } = g
  Object.assign(plan, { attack: false, train: false, repair: false, crowd: Infinity })
  // Rather whom he need not walk to, who does much harm and dies soon, and whom the others do not kill anyway
  plan.price = (man, foe, others) => {
    const harm = weaponsOf(foe, man).hurt
    return cellsTo(man, foe) + (harm > 0 ? 0 : 6) - Math.log2(((harm + 1) * weaponsOf(man, foe).hurt) / foe.Strength) / 2 + (others > foe.Strength ? 3 : 0)
  }
  const men = g.take(/./)
  while (g.buildings.length === 0) {
    g.march(men.filter(alive), g.foes, g.everybody.filter((o) => g.mine(o) && isBuilding(o)))
    yield* g.wait(15)
  }
  for (const man of men) g.led.delete(man)
  yield* g.wait(5)
  for (const own of g.buildings) {
    if (/^(WEAP|SILO)$/.test(nameOf(own))) hands.give('SELL', own.As_Target())
    if (/^(NUKE|PYLE)$/.test(nameOf(own))) hands.give('REPAIR', own.As_Target())
    yield* g.wait(5)
  }
  plan.train = true

  const grenadiers = new Set<Foot>()
  let groups: Foot[][] = []
  for (let begun = false; ; ) {
    const { foes } = g
    const mobile = foes.filter((foe) => !isBuilding(foe) && foe.Is_Weapon_Equipped() && td.Cell_Y(cellOf(foe)) < 34).length
    // The SAMs only hit what flies. They have time
    plan.spare = (foe) => nameOf(foe) === 'SAM' && mobile > 2
    const maker = MAKERS.find((name) => foes.some((foe) => nameOf(foe) === name))
    plan.goal = (foe) => !plan.spare(foe) && (isBuilding(foe) ? maker === undefined || nameOf(foe) === maker || nameOf(foe) === 'GUN' : !/^C\d+$/.test(nameOf(foe)))

    const ready = g.men.filter((man) => man.Is_Weapon_Equipped() && !g.led.has(man)).length
    for (const man of g.take(/^E2$/)) grenadiers.add(man)
    if (ready >= (!begun ? 46 : groups.length > 0 ? 8 : 5 + 1.3 * mobile)) {
      groups.push(g.take(/^(E1|MTNK|APC)$/))
      begun = true
    }
    groups = groups.map((group) => group.filter((man) => alive(man) && g.led.has(man))).filter((group) => group.length > 0)
    // Who catches up with the first ones goes on with them
    const [first, second] = groups
    if (second !== undefined && first!.some((man) => second.filter((other) => apart(cellOf(man), cellOf(other)) < 5).length > 3)) groups.splice(0, 2, [...first!, ...second])
    for (const group of groups) {
      if (mobile > 4 && group.filter(isInfantry).length < 5) withdraw(g, group)
      else {
        const found = ways(group[0]!)
        const near = foes.filter((foe) => nameOf(foe) !== 'SAM' || beside(found, cellOf(foe), 1) >= 0)
        g.march(group, near, near.filter(plan.goal))
      }
    }

    const squad = [...grenadiers].filter(alive)
    const quiet = begun && mobile < 3
    plan.soldiers = [quiet && squad.length < 6 ? 'E2' : 'E1']
    if (quiet) for (const man of g.fight(squad, foes.filter((foe) => plan.goal(foe) && !isBuilding(foe)), 5)) shell(g, man)
    for (let i = 0; i < 3; i++) {
      g.dodge(groups.flat())
      yield* g.wait(5)
    }
  }
}

/** A grenadier goes where he can throw at the nearest SAM, and throws. */
function shell(g: General, man: Foot): void {
  const { cost } = ways(man, danger(g.foes, man), 0.2)
  let [goal, from]: [td.ObjectClass | null, number] = [null, -1]
  for (const foe of g.foes) {
    if (nameOf(foe) !== 'SAM') continue
    for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) {
      const cell = cellOf(foe) + td.MAP_CELL_W * y + x
      if (td.Distance(td.Cell_Coord(cell), foe.Center_Coord()) < man.Weapon_Range(0) + 100 && cost[cell]! < (from < 0 ? Infinity : cost[from]!)) [goal, from] = [foe, cell]
    }
  }
  if (goal === null || man.TarCom === goal.As_Target()) return
  if (man.In_Range_Object_Int(goal, 0)) g.hands.click([man], goal)
  else if (!td.Target_Legal(man.NavCom)) g.hands.click([man], from)
}

/** Tanks alone do not hit soldiers. They wait at home for the next group. */
function withdraw(g: General, group: readonly Foot[]): void {
  for (const man of group) {
    if (apart(cellOf(man), HOME) < 5) g.led.delete(man)
    else if (!td.Target_Legal(man.NavCom)) g.hands.click([man], HOME)
  }
}

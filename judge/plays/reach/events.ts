// Every event of a house, each with another action: built, credits, losses, no factories, found, civilians flown out, everything gone. The mission is won, but the victory waits until a trigger allows it.
//
//   node judge/plays/generate.ts SCJ04EA -plan win -ticks 20000 -script judge/plays/reach/events.ts -out judge/orders/SCJ04EA-events.txt

import * as td from '../../../src/engine/all.ts'
import type { Foot, General, Script } from '../general.ts'
import { alive } from '../player.ts'
import { alone, at, build, building, EMPTY, lines, man, ME, team, trigger, unit, until } from './stage.ts'

const FOE = 'BadGuy'
export const change = `${EMPTY}
[Waypoints] 0=${at(36, 31)}
[Waypoints] 25=${at(45, 38)}
${trigger('BLT', 'Built It', 'Airstrike', td.STRUCT_POWER, ME)}
${trigger('CRED', 'Credits', 'Ion Cannon', 5000, FOE)}
${trigger('CRE2', 'Credits', 'Lose', 90000, ME)}
${trigger('LOSS', '# Bldgs Dstr.', "Dstry Trig 'YYYY'", 1, FOE)}
${trigger('LOS2', '# Units Dstr.', 'Dstry Teams', 2, FOE, 'men')}
${trigger('NOFA', 'No Factories', 'All to Hunt', 0, FOE)}
${trigger('SEEN', 'House Discov.', "DZ at 'Z'", 0, FOE)}
${trigger('CIV', 'Civ. Evac.', "Dstry Trig 'ZZZZ'", 0, ME)}
${trigger('NOUN', 'Units Destr.', 'Nuclear Missile', 0, FOE)}
${trigger('NOBL', 'Bldgs Destr.', "Dstry Trig 'XXXX'", 0, FOE)}
${trigger('NONE', 'Time', 'None', 2, ME)}
${trigger('PROD', 'Time', 'Production', 3, FOE)}
${trigger('TEAM', 'Time', 'Create Team', 2, FOE, 'men')}
${trigger('HIT', 'Attacked', 'Reinforce.', 0, FOE, 'cars')}
${trigger('ALLO', 'Time', 'Allow Win', 40, ME)}
${trigger('WIN', 'All Destr.', 'Win', 0, FOE)}
${['XXXX', 'YYYY', 'ZZZZ'].map((name) => trigger(name, 'Time', 'Lose', 90, ME)).join('')}
${team('men', FOE, ['E1:2'], ['Guard:20'])}
${team('cars', FOE, ['BGGY:1'], ['Attack Units:20'])}
${team('air', ME, ['TRAN:1'], [])}
${trigger('AIR', 'Time', 'Reinforce.', 1, ME, 'air')}
${lines('STRUCTURES', [building(ME, 'FACT', 30, 33), building(ME, 'NUK2', 34, 33), building(FOE, 'HAND', 52, 28), building(FOE, 'SILO', 55, 28)])}
${lines('INFANTRY', [man(ME, 'E1', 33, 36), man(ME, 'C1', 40, 38), man(FOE, 'E1', 53, 32), man(FOE, 'E1', 57, 29)])}
${lines('UNITS', [0, 1, 2, 3, 4].map((i) => unit(ME, 'HTNK', 42 + i, 34)))}
`

export default function* (g: General): Script {
  alone(g)
  const { hands } = g
  yield* g.wait(20)
  const tanks = g.take(/^HTNK$/)
  const [civilian] = g.take(/^C1$/)
  yield* build(g, td.STRUCT_POWER)
  yield* until(() => g.men.some((o) => o.Class_Of().IniName === 'TRAN'), 1000)
  const [ship] = g.take(/^TRAN$/) as Foot[]
  hands.click([ship!], at(41, 40))
  yield* g.wait(20)
  yield* until(() => (ship as unknown as td.AircraftClass).Altitude === 0, 900)
  hands.click([civilian!], ship!)
  yield* until(() => !alive(ship!), 1500)
  // Then the enemy, house by house
  for (let i = 0; i < 9000; i++) {
    if (i % 40 === 0) {
      const foe = g.foes.filter((o) => o.House.Class.House === td.HOUSE_BAD).sort((a, b) => tanks[0]!.Distance_Abstract(a) - tanks[0]!.Distance_Abstract(b))[0]
      if (foe) hands.click(tanks.filter((o) => alive(o) && o.TarCom !== foe.As_Target()), foe)
    }
    yield
  }
}

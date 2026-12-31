// Everything that a trigger can do when somebody enters its cell, and when somebody it hangs on is hit. In the end an engineer goes into the building that wins the mission.
//
//   node judge/plays/generate.ts SCJ04EA -plan win -ticks 20000 -script judge/plays/reach/triggers.ts -out judge/orders/SCJ04EA-triggers.txt

import type { General, Script } from '../general.ts'
import { alive } from '../player.ts'
import { at, building, EMPTY, lines, man, ME, team, trigger, unit, until } from './stage.ts'

const FOE = 'BadGuy'
/** Each action by its name in TriggerClass, and its team. The first ones leave the enemy as he is. */
const ACTIONS: readonly (readonly [string, string?])[] = [
  ['None'], ["DZ at 'Z'"], ["Dstry Trig 'XXXX'"], ["Dstry Trig 'YYYY'"], ["Dstry Trig 'ZZZZ'"], ['Create Team', 'men'], ['Dstry Teams', 'men'], ['Reinforce.', 'cars'], ['Airstrike'], ['Autocreate'],
  ['Ion Cannon'], ['Nuclear Missile'], ['Production'], ['All to Hunt'],
]
const name = (kind: string, i: number): string => `${kind}${String(i).padStart(2, '0')}`
const EVENTS = ['Destroyed', 'Attacked', 'Any']

export const change = `${EMPTY}
[Waypoints] 25=${at(45, 38)}
[Waypoints] 0=${at(40, 24)}
${ACTIONS.map(([action, of], i) => trigger(name('C', i), 'Player Enters', action, 0, ME, of, i % 3)).join('')}
${ACTIONS.map(([action, of], i) => trigger(name('O', i), EVENTS[i % 3]!, action, 0, FOE, of, i % 2)).join('')}
${['XXXX', 'YYYY', 'ZZZZ'].map((one) => trigger(one, 'Time', 'Lose', 100, ME)).join('')}
${trigger('GOAL', 'Player Enters', 'Cap=Win/Des=Lose', 0, FOE)}
${team('men', FOE, ['E1:2', 'E4:1'], ['Move:0', 'Guard:5', 'Loop:0'])}
${team('cars', FOE, ['BGGY:1', 'E1:2'], ['Move:0', 'Attack Units:20'])}
${ACTIONS.flatMap((_, i) => [30 + 2 * i, 31 + 2 * i].map((x) => `[CellTriggers] ${at(x, 40)}=${name('C', i)}\n`)).join('')}
${lines('INFANTRY', [
  ...ACTIONS.flatMap((_, i) => [1, 2].map((spot) => man(FOE, 'E1', 28 + 2 * i, 16, spot, 'Sleep', 256, name('O', i)))), man(ME, 'E6', 30, 36), ...[34, 37, 40, 44].map((x) => man(ME, 'E1', x, 37)), man(FOE, 'E1', 60, 33),
])}
${lines('UNITS', [unit(ME, 'JEEP', 28, 40), unit(ME, 'HTNK', 28, 18), unit(ME, 'HTNK', 29, 19), unit(ME, 'MTNK', 27, 19), unit(ME, 'MTNK', 28, 20)])}
${lines('STRUCTURES', [
  building(ME, 'FACT', 30, 33), building(ME, 'NUK2', 34, 33), building(ME, 'ATWR', 38, 33), building(ME, 'GUN', 40, 36),
  building(FOE, 'FACT', 57, 24), building(FOE, 'NUKE', 53, 24), building(FOE, 'HAND', 57, 28), building(FOE, 'SILO', 32, 31, 256, 'GOAL'),
])}
`

export default function* (g: General): Script {
  g.plan.alone = true
  yield* g.wait(20)
  const [jeep] = g.take(/^JEEP$/)
  const tanks = g.take(/TNK$/)
  const [engineer] = g.take(/^E6$/)
  for (let i = 0; i < ACTIONS.length; i++) {
    // Over both cells of the trigger, and back over the first
    for (const x of [30, 31, 30]) {
      g.hands.click([jeep!], at(x + 2 * i, 40))
      yield* until(() => !alive(jeep!) || !jeep!.NavCom, 200)
    }
    for (const man of g.foes.filter((o) => o.Trigger?.Name === name('O', i))) {
      yield* until(() => {
        if (g.now % 15 === 0) g.hands.click(tanks.filter((o) => alive(o) && o.TarCom !== man.As_Target()), man)
        return !alive(man)
      }, 400)
    }
  }
  yield* g.press([engineer!], g.find(/^SILO$/)!)
  yield* g.wait(200)
}

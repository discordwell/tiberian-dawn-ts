import * as td from '../../../src/engine/all.ts'
import type { General } from '../general.ts'
import type { Script } from '../missions.ts'

/**
 * The stolen crate stands in a corner of the enemy's base, and whoever drives over it has won. The soldiers beat the first who come and get into the two carriers. Then everybody drives
 * there at once and stops for nobody: it is the fight on the way that costs the carriers, not the shots in passing.
 */
export default function* (g: General): Script {
  const [cars, men] = [g.take(/^(APC|JEEP)$/), g.take(/^E\d$/)]
  yield* g.wait(1000)
  const carriers = cars.filter((car) => car.Class_Of().IniName === 'APC')
  yield* g.together(...carriers.map((car, i) => g.press(men.filter((_, k) => k % carriers.length === i), car)))
  yield* g.together(...cars.map((car) => g.walk([car], td.XY_Cell(14, 13), { near: 0, shoot: false })))
}

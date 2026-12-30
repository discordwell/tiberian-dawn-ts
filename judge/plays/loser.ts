// A player who wants to lose: he sells his base and sends everybody against the enemy's guns. Those who cannot get there shoot at each other.

import * as td from '../../src/engine/all.ts'
import { General, type Foot } from './general.ts'
import type { Hands } from './hands.ts'
import { beside, ways, weaponsOf } from './paths.ts'
import { cellOf, HARMLESS, nameOf, Player } from './player.ts'

export class Loser extends Player {
  override think(): void {
    if (td.Frame % 30 !== 10) return
    for (const building of this.buildings) if (building.Can_Demolish() && this.hands.room > 20) this.hands.give('SELL', building.As_Target())
    const foes = this.foes.filter((foe) => !HARMLESS.test(nameOf(foe)))
    const guns = foes.filter((foe) => foe.Is_Weapon_Equipped())
    const lost: Foot[] = []
    for (const man of this.men as Foot[]) {
      if (this.hands.room < 20) return
      if (td.Target_Legal(man.TarCom) || td.Target_Legal(man.NavCom)) continue
      const found = ways(man)
      const near = [...guns, ...foes].filter((foe) => beside(found, cellOf(foe), Math.max(1, Math.min(4, Math.floor(weaponsOf(man, foe).range) - 1))) >= 0).slice(0, 30)
      const foe = near.sort((a, b) => man.Distance_Abstract(a) - man.Distance_Abstract(b))[this.dice.below(Math.min(3, near.length))]
      if (foe === undefined) lost.push(man)
      else this.hands.click([man], man.Is_Weapon_Equipped() ? foe : cellOf(foe))
    }
    for (const [i, man] of lost.entries()) {
      const other = lost[i % 2 === 0 ? i + 1 : i - 1] ?? lost[0]
      if (other !== undefined && other !== man && man.Is_Weapon_Equipped()) this.hands.click([man], other, { ctrl: true })
    }
  }
}

/** Plays well until the enemy is awake, and gives up then: some enemies come only when they were attacked. */
export class Quitter extends Player {
  private readonly general: General
  private readonly loser: Loser
  private readonly until = this.dice.pick([800, 5000, 15000])

  constructor(hands: Hands, seed: number, mission: string) {
    super(hands, seed)
    this.general = new General(hands, seed, mission)
    this.loser = new Loser(hands, seed)
  }

  override think(): void {
    if (td.Frame < this.until) this.general.think()
    else this.loser.think()
  }
}

// A player who does by chance whatever a player can do: builds, trains, sends groups about, attacks, sells, repairs, fires the special weapons. He
// is no good at winning. He is there to lead both engines into every corner.

import * as td from '../../src/engine/all.ts'
import { factoryOf, weapon } from '../possible.ts'
import type { Hands, Mine } from './hands.ts'
import { all, cellOf, isAircraft, isBuilding, isInfantry, nameOf, onMap, Player } from './player.ts'

const { G, Map: map } = td

export const TYPES = [td.RTTI_BUILDINGTYPE, td.RTTI_INFANTRYTYPE, td.RTTI_UNITTYPE, td.RTTI_AIRCRAFTTYPE]
const PLANTS: readonly number[] = [td.STRUCT_POWER, td.STRUCT_ADVANCED_POWER]

export class RandomPlayer extends Player {
  /** With so few buildings he sells none. */
  keeps = 0
  /** With so little money he starts nothing new. */
  saves = 50
  private readonly built = new Map<number, number>()
  /** What he can do, and how often in a hundred. */
  private readonly deeds: readonly (readonly [number, () => void])[] = [
    [26, () => this.produce()], [34, () => this.send()], [6, () => this.key()], [6, () => this.itself()], [5, () => this.team()], [6, () => this.repair()], [2, () => this.sell()],
    [6, () => this.special()], [2, () => this.primary()], [3, () => this.hold()], [1, () => this.settings()], [6, () => this.sneak()], [3, () => this.explore()], [5, () => this.fetch()],
  ]

  constructor(hands: Hands, seed: number) {
    super(hands, seed)
    hands.raw = true
  }

  override think(): void {
    if (this.hands.room < 30 || this.dice.below(6) > 0) return
    // Without a base there is little to do
    if (this.buildings.length === 0 && this.dice.chance(25)) this.itself()
    else this.one_of(this.deeds)
  }

  /** Does one of these, by how often each comes. */
  protected one_of(deeds: readonly (readonly [number, () => void])[]): void {
    let at = this.dice.below(deeds.reduce((sum, [often]) => sum + often, 0))
    for (const [often, deed] of deeds) {
      if (at < often) return deed()
      at -= often
    }
  }

  /** The edges more often than their size. */
  protected anywhere(): number {
    const { MapCellX, MapCellY, MapCellWidth: w, MapCellHeight: h } = map
    return onMap(MapCellX + this.dice.pick([0, w, ...Array(6).fill(this.dice.below(w))]), MapCellY + this.dice.pick([0, h, ...Array(6).fill(this.dice.below(h))]))
  }
  protected near(cell: number, far: number): number {
    return onMap(td.Cell_X(cell) + this.dice.below(2 * far + 1) - far, td.Cell_Y(cell) + this.dice.below(2 * far + 1) - far)
  }
  protected closest(list: Mine[], to: Mine): Mine {
    return this.dice.pick([...list].sort((a, b) => to.Distance_Abstract(a) - to.Distance_Abstract(b)).slice(0, 5))
  }

  /** Clicks on the sidebar: starts something, or lets out what is finished. */
  protected produce(): void {
    const { dice, hands, house } = this
    for (const rtti of dice.some(TYPES, TYPES.length)) {
      const factory = factoryOf(rtti)
      if (factory !== null) {
        const object = factory.Get_Object()
        if (!factory.Has_Completed()) hands.give('PRODUCE', rtti, (object?.Class_Of() as { Type?: number } | undefined)?.Type ?? 0) // goes on with what was on hold
        else if (rtti === td.RTTI_BUILDINGTYPE) this.place(object as td.BuildingClass)
        else if (!hands.give('PLACE', rtti, -1)) hands.give('ABANDON', rtti)
        continue
      }
      let choice = this.offers(rtti)
      if (rtti === td.RTTI_BUILDINGTYPE && dice.chance(80)) {
        // One of each first, and power when it runs short
        const plants = choice.filter((id) => PLANTS.includes(id))
        const least = Math.min(...choice.map((id) => this.built.get(id) ?? 0))
        choice = house.Drain >= house.Power && plants.length > 0 ? plants : choice.filter((id) => (this.built.get(id) ?? 0) === least)
      }
      if (choice.length === 0 || house.Available_Money() < this.saves) continue
      const id = dice.pick(choice)
      if (rtti === td.RTTI_BUILDINGTYPE) this.built.set(id, (this.built.get(id) ?? 0) + 1)
      hands.give('PRODUCE', rtti, id)
    }
  }

  private place(building: td.BuildingClass): void {
    const own = this.buildings
    for (let i = 0; i < 80 && own.length > 0; i++) {
      const cell = this.near(cellOf(this.dice.pick(own)), 5)
      if (building.Can_Enter_Cell(cell) !== td.MOVE_OK && !this.dice.chance(2)) continue
      if (this.hands.give('PLACE', td.RTTI_BUILDING, cell)) return
    }
    if (this.dice.chance(10)) this.hands.give('ABANDON', td.RTTI_BUILDINGTYPE)
  }

  /** The other button on the sidebar. */
  private hold(): void {
    const rtti = this.dice.pick(TYPES)
    if (!this.hands.give('SUSPEND', rtti)) this.hands.give('ABANDON', rtti)
  }

  /** Some who stand together, mostly those that can fight. */
  protected some(): Mine[] {
    const men = this.men.filter((o) => nameOf(o) !== 'HARV' || this.dice.chance(10))
    if (men.length === 0) return []
    const first = this.dice.pick(men)
    const same = this.dice.chance(50)
    const beside = men.filter((o) => o !== first && first.Distance_Abstract(o) < 0x0c00 && (!same || o.What_Am_I() === first.What_Am_I()))
    return [first, ...this.dice.some(beside, this.dice.below(this.dice.chance(30) ? 20 : 5))]
  }

  private send(): void {
    const group = this.some()
    const first = group[0]
    if (first === undefined) return
    const { dice, hands, foes } = this
    const here = cellOf(first)
    const deed = dice.below(100)
    if (deed < 45 && foes.length > 0) return hands.click(group, this.closest(foes, first))
    if (deed < 55 && foes.length > 0) return hands.click(group, dice.pick(foes))
    if (deed < 78) return hands.click(group, dice.chance(60) ? this.near(here, 12) : this.anywhere())
    if (deed < 84) {
      // Into a transport, a workshop, a pad or a refinery, or onto a heap of friends
      const friends = [...this.buildings, ...this.men].filter((o) => !group.includes(o))
      return friends.length > 0 ? hands.click(group, dice.chance(70) ? this.closest(friends, first) : dice.pick(friends)) : undefined
    }
    if (deed < 90) return hands.click(group, dice.chance(50) && foes.length > 0 ? this.closest(foes, first) : this.near(here, 10), { ctrl: true, alt: true })
    if (deed < 97) {
      const trees = all(td.Terrains).filter((t) => first.Distance_Abstract(t) < 0x0800)
      return hands.click(group, trees.length > 0 && dice.chance(50) ? dice.pick(trees) : this.near(here, 5), { ctrl: true })
    }
    hands.click(group, this.closest([...this.buildings, ...this.men], first), dice.chance(50) ? { ctrl: true } : { alt: true })
  }

  /** Engineers and the commando go into buildings: the enemy's, or their own. */
  private sneak(): void {
    const men = this.men.filter((o) => /^(E6|RMBO)$/.test(nameOf(o)))
    if (men.length === 0) return
    const man = this.dice.pick(men)
    const doors = this.everybody.filter((o) => isBuilding(o) && map.Cell(cellOf(o)).IsVisible && (!this.mine(o) || this.dice.chance(5)))
    if (doors.length > 0) this.hands.click([man], this.dice.pick(doors))
    else this.explore([man])
  }

  /** Somebody goes to where he was not yet, mostly to an enemy's base. */
  protected explore(men: Mine[] = this.some()): void {
    const foes = this.foes.filter(isBuilding)
    if (men.length > 0) this.hands.click(men, foes.length > 0 && this.dice.chance(70) ? cellOf(this.dice.pick(foes)) : this.anywhere())
  }

  /** Somebody goes over a crate that lies in the open. */
  private fetch(): void {
    const crates: number[] = []
    for (let cell = 0; cell < td.MAP_CELL_TOTAL; cell++) {
      const { Overlay, IsVisible } = map.Cell(cell)
      if (IsVisible && Overlay !== td.OVERLAY_NONE && td.OverlayTypeClass.As_Reference(Overlay).IsCrate && map.In_Radar(cell)) crates.push(cell)
    }
    const men = this.men.filter((o) => nameOf(o) !== 'HARV' && !isAircraft(o))
    if (crates.length === 0 || men.length === 0) return
    const crate = this.dice.pick(crates)
    this.hands.click([men.reduce((best, man) => (man.Distance_Target(td.As_Target_Cell(crate)) < best.Distance_Target(td.As_Target_Cell(crate)) ? man : best))], crate)
  }

  private key(): void {
    const group = this.some()
    if (group.length > 0) this.hands.key(group, this.dice.pick(['IDLE', 'SCATTER', 'GUARD']))
  }

  /** A click on itself: unloads or deploys. */
  private itself(): void {
    const can = this.men.filter((o) => nameOf(o) === 'MCV' || o.Cargo.How_Many() > 0)
    if (can.length === 0) return
    const object = this.dice.pick(can)
    this.hands.click([object], object)
    // Where it cannot deploy, it looks for another place
    if (nameOf(object) === 'MCV' && this.dice.chance(50)) this.hands.click([object], this.near(cellOf(object), 4))
  }

  private team(): void {
    const number = this.dice.below(9)
    if (this.dice.chance(40)) {
      this.hands.give('TEAM', number, this.dice.pick([0, 0, 1, 3]))
      const group = this.men.filter((o) => o.IsSelected)
      return group.length > 0 ? this.hands.click(group, this.near(cellOf(group[0]!), 20)) : undefined
    }
    const group = this.some()
    this.hands.select(group)
    this.hands.give('TEAM', number, 2)
  }

  private repair(): void {
    const { dice, hands } = this
    const hurt = this.buildings.filter((b) => b.Can_Repair())
    if (hurt.length > 0 && dice.chance(60)) return void hands.give('REPAIR', dice.pick(hurt).As_Target())
    const bays = this.buildings.filter((b) => nameOf(b) === 'FIX')
    const broken = this.men.filter((o) => !isInfantry(o) && (o.Strength < o.Class_Of().MaxStrength || dice.chance(5)))
    if (bays.length > 0 && broken.length > 0) hands.click([dice.pick(broken)], dice.pick(bays))
  }

  private sell(): void {
    const { dice, hands } = this
    const walls = this.buildings.map((b) => this.near(cellOf(b), 4)).filter((cell) => map.Cell(cell).Land_Type() === td.LAND_WALL)
    if (walls.length > 0 && dice.chance(50)) return void hands.give('SELL', td.As_Target_Cell(dice.pick(walls)))
    const goods = [...this.buildings.filter((b, _, all) => all.length > this.keeps && nameOf(b) !== 'FACT' && dice.chance(25)), ...this.men].filter((o) => o.Can_Demolish())
    if (goods.length > 0) hands.give('SELL', dice.pick(goods).As_Target())
  }

  private primary(): void {
    const makers = this.buildings.filter((b) => b.Class.ToBuild !== td.RTTI_NONE)
    if (makers.length === 0) return
    const maker = this.dice.pick(makers)
    this.hands.click([maker], maker)
  }

  private special(): void {
    const { dice, foes } = this
    for (const id of dice.some([td.SPC_ION_CANNON, td.SPC_NUCLEAR_BOMB, td.SPC_AIR_STRIKE], 3)) {
      if (weapon(id)!.Is_Ready()) return void this.hands.give('SPECIAL_PLACE', id, foes.length > 0 && dice.chance(80) ? cellOf(dice.pick(foes)) : this.anywhere())
    }
  }

  private settings(): void {
    if (this.dice.chance(20)) this.hands.give('GAMESPEED', this.dice.below(7))
    else if (this.dice.chance(1) && td.Frame > 9000) this.hands.give('DESTRUCT') // gives up, and everything of his blows up
    if (G.GameToPlay !== td.GAME_NORMAL && this.dice.chance(20)) this.hands.give('ALLY', td.HOUSE_MULTI1 + this.dice.below(6))
  }
}


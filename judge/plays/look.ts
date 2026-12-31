// Shows a part of the map as text, and who is on it. So the general and those who write his plans see it.

import * as td from '../../src/engine/all.ts'
import { ground as standsOn } from '../mouse.ts'
import type { Mine } from './hands.ts'
import { all, cellOf, isBuilding, nameOf, type Player } from './player.ts'

const { Map: map } = td

const where = (cell: number): string => `${td.Cell_X(cell)},${td.Cell_Y(cell)}`

function ground(cell: td.CellClass): string {
  const land = cell.Land_Type()
  if (cell.Cell_Terrain()) return '^'
  return { [td.LAND_TIBERIUM]: '$', [td.LAND_ROAD]: '=', [td.LAND_WATER]: '~', [td.LAND_WALL]: '+', [td.LAND_BEACH]: ',', [td.LAND_ROCK]: ' ' }[land] ?? '.'
}

/**
 * The player's are in capitals: B b a building, T t one that shoots, I i men, U u vehicles, A a aircraft. The ground: . free, = road, $ Tiberium, + wall, ^ tree, ~ water, `,` beach,
 * and nothing where nobody gets through. Then everybody with name, number, place and strength, and where he goes or aims behind ->.
 */
export function look(player: Player, [x0 = map.MapCellX, y0 = map.MapCellY, x1 = map.MapCellX + map.MapCellWidth - 1, y1 = map.MapCellY + map.MapCellHeight - 1]: number[] = []): void {
  const signs = new Map<number, string>()
  const lists: string[] = []
  for (const [letter, heap] of [['b', td.Buildings], ['u', td.Units], ['i', td.Infantry], ['a', td.Aircraft]] as const) {
    const found = all(heap as unknown as td.TFixedIHeapClass<Mine>)
    for (const object of found) {
      const small = isBuilding(object) && object.Is_Weapon_Equipped() ? 't' : letter
      for (const cell of isBuilding(object) ? standsOn(object) : [cellOf(object)]) signs.set(cell, player.mine(object) ? small.toUpperCase() : small)
    }
    const inside = found.filter((o) => td.Cell_X(cellOf(o)) >= x0 && td.Cell_X(cellOf(o)) <= x1 && td.Cell_Y(cellOf(o)) >= y0 && td.Cell_Y(cellOf(o)) <= y1)
    for (const house of new Set(inside.map((o) => o.House))) {
      lists.push(`${house.Class.IniName}: ${inside.filter((o) => o.House === house).map((o) => {
        const to = isBuilding(o) ? 0 : (o as td.FootClass).NavCom || o.TarCom
        return `${nameOf(o)}:${(heap as unknown as td.TFixedIHeapClass<Mine>).ID(o)}@${where(cellOf(o))} ${o.Strength}${to ? `->${where(td.As_Cell(to))}` : ''}`
      }).join(', ')}`)
    }
  }
  console.log(`    ${Array.from({ length: x1 - x0 + 1 }, (_, i) => ((x0 + i) % 10 === 0 ? String((x0 + i) / 10) : ' ')).join('')}`)
  for (let y = y0; y <= y1; y++) {
    const line = Array.from({ length: x1 - x0 + 1 }, (_, i) => signs.get(td.XY_Cell(x0 + i, y)) ?? ground(map.Cell(td.XY_Cell(x0 + i, y))))
    console.log(String(y).padStart(3), line.join(''))
  }
  console.log(lists.join('\n'))
}

/** What the mission's own rules are: its triggers, with the cells and objects that set them off, and its teams. */
export function rules(): void {
  const names = (prefix: string) => new Map(Object.entries(td).filter(([name, value]) => name.startsWith(prefix) && !/(FIRST|LAST|COUNT)$/.test(name) && typeof value === 'number').map(([name, value]) => [value as number, name.slice(prefix.length)]))
  const [events, actions, missions] = [names('EVENT_'), names('TriggerClass_ACTION_'), names('TMISSION_')]
  const house = (id: number) => (id === td.HOUSE_NONE ? '-' : td.HouseTypeClass.As_Reference(id).IniName)
  const heaps = [td.Buildings, td.Units, td.Infantry, td.Aircraft, td.Terrains] as unknown as td.TFixedIHeapClass<td.ObjectClass>[]
  for (const t of td.Triggers.ActivePointers) {
    console.log(`trigger ${t.Name}: ${events.get(t.Event)} ${t.Data || ''} of ${house(t.House)} -> ${actions.get(t.Action)} ${t.Team?.IniName ?? ''}${t.IsPersistant ? ' (again and again)' : ''}`)
    const cells = td.CellTriggers.flatMap((other, cell) => (other === t ? [cell] : []))
    const things = heaps.flatMap((heap) => all(heap).filter((o) => o.Trigger === t).map((o) => `${o.Class_Of().IniName}@${where(cellOf(o))}`))
    if (cells.length + things.length > 0) console.log(`    at ${[...cells.map(where), ...things].join(' ')}`)
  }
  for (const t of td.TeamTypes.ActivePointers) {
    const people = t.Class.slice(0, t.ClassCount).map((type, i) => `${t.DesiredNum[i]} ${type!.IniName}`).join(', ')
    console.log(`team ${t.IniName} of ${house(t.House)}: ${people}; ${t.MissionList.slice(0, t.MissionCount).map((m) => `${missions.get(m.Mission)} ${m.Argument}`).join(', ')}${t.IsAutocreate ? ' (by itself)' : ''}`)
  }
  const { Waypoint } = td
  console.log(`waypoints ${Array.from(Waypoint, (cell, i) => `${i}: ${where(cell)}`).filter((_, i) => Waypoint[i]! > 0).join('  ')}`)
}

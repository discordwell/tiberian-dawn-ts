// What crashed the original or kept it for ever, and must not do so here: see "What the original's build changes" in judge/README.md.

import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { test } from 'node:test'
import * as td from '../../src/engine/all.ts'
import { Open_Folder, Start_Mission } from '../../src/engine/index.ts'

const data = process.env.TD_DATA ?? 'data'
const needs = { skip: !existsSync(data.split(':')[0]!) && 'no data' }

function start(mission: string, skirmish?: readonly number[]): void {
  Open_Folder(data)
  Start_Mission(mission, 1, 1, skirmish)
}
function put<T extends td.TechnoClass>(object: T | null, cell: number): T {
  td.G.ScenarioInit++
  assert.ok(object!.Unlimbo(td.Cell_Coord(cell), td.DIR_N))
  td.G.ScenarioInit--
  return object!
}

test('a civilian who finds crates comes back from each, also when a vehicle lies in it that he may not own', needs, () => {
  start('SCM01EA', [0, 1, 3000, 1, 0, 1, 6, 7, 3])
  const cell = td.Map.Cell(td.XY_Cell(td.Map.MapCellX + 20, td.Map.MapCellY + 20))
  for (let i = 0; i < 100; i++) {
    const civilian = td.InfantryClass.New(td.INFANTRY_C1, td.HOUSE_NEUTRAL)!
    cell.Overlay = td.OVERLAY_WOOD_CRATE
    cell.Goodie_Check(civilian)
    assert.equal(cell.Overlay, td.OVERLAY_NONE)
    civilian.Delete()
  }
})

test('nobody gets out of a harvester when there are already as many soldiers as the game can hold', needs, () => {
  start('SCG08EA')
  while (td.InfantryClass.New(td.INFANTRY_E1, td.HOUSE_BAD) !== null);
  for (let i = 0; i < 10; i++) {
    const harvester = put(td.UnitClass.New(td.UNIT_HARVESTER, td.HOUSE_GOOD), td.XY_Cell(td.Map.MapCellX + 20, td.Map.MapCellY + 20))
    harvester.Take_Damage({ Value: 10000 }, 0, td.WARHEAD_HE)
    assert.ok(!harvester.IsActive)
  }
})

test('a base sends nobody after an attacker that is gone already', needs, () => {
  start('SCG08EA')
  const building = td.Buildings.ActivePointers.find(({ House, Class }) => House.Class.House === td.HOUSE_BAD && Class.Primary === td.WEAPON_NONE)!
  const beside = td.Coord_Cell(building.Coord) - td.MAP_CELL_W * 2
  const called = (attacker: td.TechnoClass): boolean => {
    building.Strength = building.Class.MaxStrength
    building.Take_Damage({ Value: 1 }, 0, td.WARHEAD_SA, attacker)
    return [...td.Infantry.ActivePointers, ...td.Units.ActivePointers].some((man) => man.MissionQueue === td.MISSION_RESCUE)
  }
  const [gone, alive] = [0, 1].map((x) => put(td.InfantryClass.New(td.INFANTRY_E1, td.HOUSE_GOOD), beside - x))
  gone!.Delete()
  assert.ok(!called(gone!))
  assert.ok(called(alive!))
})

test('a cell outside of the map is an empty one', needs, () => {
  start('SCG15EA')
  const above = td.Map.Cell(td.XY_Cell(48, 255)) // where a vehicle is in the middle of a curve that begins in the first row
  above.Overlay = td.OVERLAY_WOOD_CRATE
  assert.equal(td.Map.Cell(td.XY_Cell(48, 255)).Overlay, td.OVERLAY_NONE)
  assert.equal(above.Adjacent_Cell(td.FACING_S), above)
  assert.equal(td.As_Object(td.As_Target_Cell(td.XY_Cell(63, 255))), null) // as a target it runs into the bits of the kind and is soldier 4095
})

test('the search for a way ends, also when it goes round in circles, and has found none then', () => {
  const open = (cell: number): boolean => td.Cell_X(cell) >= 43 && td.Cell_X(cell) <= 62 && td.Cell_X(cell) !== 61 && td.Cell_Y(cell) >= 5 && td.Cell_Y(cell) <= 7
  const man = td.InfantryClass.prototype
  const soldier: td.FootClass = Object.assign(Object.create(man), {
    Coord: td.Cell_Coord(td.XY_Cell(59, 6)), Team: null, Can_Enter_Cell: (cell: number) => (open(cell) ? td.MOVE_OK : td.MOVE_NO), Owner: () => td.HOUSE_BAD,
  })
  const path = td.Find_Path(soldier, td.XY_Cell(63, 5), new Int32Array(200), 200, td.MOVE_DESTROYABLE)! // behind the wall and the edge
  assert.equal(path.Cost, 0)
})

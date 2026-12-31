// The dialog before a skirmish: what Net_New_Dialog of NETDLG.CPP asks before a game on the network. That game has houses that the computer plays, and here one
// person plays it alone.

import {
  Cardinal_To_Fixed, Choose_Skirmish, Fixed_To_Cardinal, HOUSE_BAD, HOUSE_GOOD, MPLAYER_BUILD_LEVEL_MAX, MPLAYER_NAME_MAX, MPlayerCountMax, MPlayerCountMin, MPlayerScenarios, type SkirmishType,
} from '../../engine/all.ts'
import { Ask, Choice, Labelled, Make, Slider } from './panel.ts'

/** The houses and colours by their numbers. */
const Houses = [[String(HOUSE_GOOD), 'GDI'], [String(HOUSE_BAD), 'Nod']] as const
const Colours = ['Yellow', 'Red', 'Blue-green', 'Orange', 'Green', 'Blue-grey']
const MOST_CREDITS = 9999
const MOST_COMPUTERS = 5

/** As the original's dialog opens for the first time, but with the most of the computer's houses that it has without a line in CONQUER.INI. */
const First: SkirmishType = {
  Map: 0, Name: 'Player', Side: HOUSE_GOOD, Color: 0, Credits: 3000, Bases: true, Tiberium: false, Crates: false, Units: (MPlayerCountMin[1]! + MPlayerCountMax[1]!) / 2,
  Level: MPLAYER_BUILD_LEVEL_MAX, Computers: 3,
}

/** Where the browser keeps the last choice, as the original keeps the player's name, side and colour in CONQUER.INI. */
const CHOICE = 'tiberian-dawn-ts skirmish'

function Read_Choice(): SkirmishType {
  try {
    return { ...First, ...(JSON.parse(localStorage.getItem(CHOICE) ?? '{}') as Partial<SkirmishType>) }
  } catch {
    return First // The player lets this page keep nothing.
  }
}

/** The computer builds nothing. So with a base and no units, which the original allows, it has nobody, and the battle is won at once. */
const Least_Units = (bases: boolean): number => Math.max(1, MPlayerCountMin[Number(bases)]!)

/** A slider with its number beside it. */
function Gauge(name: string, value: number, min: number, max: number, step = 1): { Row: HTMLElement; Slider: HTMLInputElement } {
  const number = Make('output', {}, String(value))
  const slider = Slider(value, max, (now) => void (number.textContent = String(now)), min, step)
  return { Row: Labelled(name, slider, number), Slider: slider }
}

/** As many units stay as many when the bases come or go: 6 of 12 beside a base are 26 of 50 without one. */
export function Other_Units(units: number, bases: boolean): number {
  const [now, before] = [Number(bases), Number(!bases)]
  const Room = (bases: number): number => MPlayerCountMax[bases]! - MPlayerCountMin[bases]!
  return Fixed_To_Cardinal(Room(now), Cardinal_To_Fixed(Room(before), units - MPlayerCountMin[before]!)) + MPlayerCountMin[now]!
}

/** Asks the player for the settings and leaves them in the engine. False when he goes back to the menu. */
export async function Skirmish_Dialog(): Promise<boolean> {
  const last = Read_Choice()
  const name = Make('input', { value: last.Name, maxLength: MPLAYER_NAME_MAX - 1 })
  const map = Choice(MPlayerScenarios.map((name, index) => [String(index), name]), String(last.Map))
  const side = Choice(Houses, String(last.Side))
  const colour = Choice(Colours.map((name, index) => [String(index), name]), String(last.Color))
  const computers = Gauge('Computer players', last.Computers, 1, MOST_COMPUTERS)
  const credits = Gauge('Credits', last.Credits, 0, MOST_CREDITS)
  const units = Gauge('Units', last.Units, Least_Units(last.Bases), MPlayerCountMax[Number(last.Bases)]!)
  const level = Gauge('Level', last.Level, 1, MPLAYER_BUILD_LEVEL_MAX)
  const bases = Make('input', { type: 'checkbox', checked: last.Bases })
  const tiberium = Make('input', { type: 'checkbox', checked: last.Tiberium })
  const crates = Make('input', { type: 'checkbox', checked: last.Crates })
  bases.addEventListener('change', () => {
    const now = Other_Units(units.Slider.valueAsNumber, bases.checked)
    units.Slider.min = String(Least_Units(bases.checked))
    units.Slider.max = String(MPlayerCountMax[Number(bases.checked)])
    units.Slider.value = String(now)
    units.Slider.dispatchEvent(new Event('input'))
  })

  const answer = await Ask('Skirmish', [
    Labelled('Name', name), Labelled('Map', map), Labelled('Side', side), Labelled('Colour', colour), computers.Row, credits.Row, units.Row, level.Row,
    Labelled('Bases', bases), Labelled('Tiberium grows', tiberium), Labelled('Crates', crates),
  ], [{ Value: 'play', Label: 'Play' }, { Value: 'back', Label: 'Back', IsEscape: true }])

  const choice: SkirmishType = {
    // The game's fonts have only these letters.
    Map: Math.max(0, map.selectedIndex), Name: name.value.normalize('NFD').replace(/[^ -~]/g, '').trim() || First.Name, Side: Number(side.value), Color: Number(colour.value),
    Credits: credits.Slider.valueAsNumber, Bases: bases.checked, Tiberium: tiberium.checked, Crates: crates.checked, Units: units.Slider.valueAsNumber, Level: level.Slider.valueAsNumber,
    Computers: computers.Slider.valueAsNumber,
  }
  try {
    localStorage.setItem(CHOICE, JSON.stringify(choice))
  } catch {}
  if (answer === 'back') return false
  Choose_Skirmish(choice)
  return true
}

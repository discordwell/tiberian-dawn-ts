// Plays a mission in the port with mouse and keyboard, by chance but mostly where something is, and writes down what he does for -clicks.
// It takes the options of judge/port.ts, and -player and -out as generate.ts does. With -plan look he only looks around while somebody gives the -orders: he follows those
// who are selected, scrolls, opens and shuts the sidebar and rests the pointer here and there.

import { writeFileSync } from 'node:fs'
import * as td from '../../src/engine/all.ts'
import { parseRun } from '../options.ts'
import type { Engine } from '../port.ts'
import { next as go_on } from '../next.ts'
import { Shown } from '../picture-port.ts'
import { impossible } from '../possible.ts'
import { Dice } from './dice.ts'

const { G, Keyboard, KN_LMOUSE, KN_RMOUSE, Map } = td
const { run, data, rest } = parseRun(process.argv.slice(2), 'player', 'plan', 'out')
if (rest.out === undefined) throw new Error('where shall the clicks go (-out)?')
const index: string = '../../src/engine/index.ts'
const { Give_Order, Main_Loop, Open_Folder, Start_Mission } = (await import(index)) as Engine
Open_Folder(data)
Start_Mission(run.mission, run.seed, run.difficulty, run.skirmish)
/** Its clock counts too: the flash of a nuclear explosion takes its time. */
const shown = new Shown({})
shown.start()

const dice = new Dice(Number(rest.player ?? 1))
const lines = ['0 move 240 200'] // where Start_Mission puts the pointer. The original's build has it elsewhere
/** What he does in the next steps, a thing in each. */
const plan: (() => void)[] = []
let step = -1

const [WIDTH, HEIGHT] = [640, 400]
/** The field without its edge, where the view would scroll. */
const field = (): [number, number] => [5 + dice.below(470), 20 + dice.below(370)]

const move = (x: number, y: number) => () => {
  Keyboard.MouseX = Math.max(0, Math.min(WIDTH - 1, x))
  Keyboard.MouseY = Math.max(0, Math.min(HEIGHT - 1, y))
  lines.push(`${step} move ${Keyboard.MouseX} ${Keyboard.MouseY}`)
}
const press = (key: number, down: boolean) => () => {
  if (down) Keyboard.Held.add(key)
  else Keyboard.Held.delete(key)
  if (key === KN_LMOUSE || key === KN_RMOUSE) Keyboard.Put_Mouse_Message(key, Keyboard.MouseX, Keyboard.MouseY, !down)
  else Keyboard.Put_Key_Message(key, !down)
  lines.push(`${step} ${down ? 'down' : 'up'} ${key}`)
}
const wait = (steps: number): void => {
  for (let i = 0; i < steps; i++) plan.push(() => {})
}
const holding = (keys: readonly number[], what: () => void): void => {
  for (const key of keys) plan.push(press(key, true))
  what()
  for (const key of keys) plan.push(press(key, false))
}
const click = (x: number, y: number, held: readonly number[] = [], button: number = KN_LMOUSE): void =>
  holding(held, () => {
    plan.push(move(x, y))
    wait(dice.below(4))
    plan.push(press(button, true))
    wait(dice.below(4))
    plan.push(press(button, false))
  })

/** About where something stands on the screen. */
function pixel(coord: number): [number, number] {
  const [x, y] = [{ Value: 0 }, { Value: 0 }]
  Map.Coord_To_Pixel(coord, x, y)
  return [Map.TacPixelX + x.Value + dice.below(13) - 6, Map.TacPixelY + y.Value + dice.below(13) - 6]
}
const place = (object: td.ObjectClass): [number, number] => pixel(object.Center_Coord())
/** The cells of his walls that he sees. */
const walls = (): number[] => {
  const cells: number[] = []
  for (let cell = 0; cell < td.MAP_CELL_TOTAL; cell++) {
    const { Overlay, Owner } = Map.Cell(cell)
    if (Overlay !== td.OVERLAY_NONE && td.OverlayTypeClass.As_Reference(Overlay).IsWall && Owner === G.PlayerPtr!.Class.House && Map.In_View(cell)) cells.push(cell)
  }
  return cells
}
function onScreen(mine: boolean): td.ObjectClass[] {
  return td.DisplayClass.Layer[td.LAYER_GROUND].Objects.filter((object) => {
    const [x, y] = place(object)
    return object.Is_Techno() && ((object as td.TechnoClass).House === G.PlayerPtr) === mine && x > 3 && x < 470 && y > 20 && y < 396
  })
}
interface Place {
  readonly X: number
  readonly Y: number
  readonly Width: number
  readonly Height: number
}
/** The two ends of the bar at the top are no buttons in the game. */
const BAR: readonly Place[] = [{ X: 0, Y: 0, Width: 160, Height: 16 }, { X: 480, Y: 0, Width: 160, Height: 16 }]
function buttons(): Place[] {
  const found: Place[] = [...BAR]
  for (let gadget = td.GScreenClass.Buttons; gadget; gadget = gadget.Get_Next()) if (!gadget.IsDisabled && gadget.Width < 400) found.push(gadget)
  return found
}

const KEYS = [
  td.KN_S, td.KN_G, td.KN_X, td.KN_N, td.KN_H, td.KN_HOME, td.KN_R, td.KN_A, td.KN_ESC, td.KN_SPACE, td.KN_1, td.KN_2, td.KN_3, td.KN_F7, td.KN_F8, td.KN_F9, td.KN_F10, td.KN_TAB, td.KN_UP,
  td.KN_DOWN, td.KN_0,
]
/** Shift, control, alt, or the last two together, but mostly none. */
const held = (percent: number): readonly number[] => (dice.chance(percent) ? dice.pick([[td.KN_LCTRL], [td.KN_LALT], [td.KN_LSHIFT], [td.KN_LCTRL, td.KN_LALT]]) : [])

const to_edge = (): void => {
  const [x, y] = field()
  plan.push(dice.pick([move(0, y), move(WIDTH - 1, y), move(x, 0), move(x, HEIGHT - 1)]))
  wait(5 + dice.below(50))
  plan.push(move(...field()))
}

type Act = readonly [percent: number, act: () => void]
const ACTS: readonly Act[] = [
  [28, () => { const [object] = dice.some(onScreen(true), 1); if (object) click(...place(object), held(20)) }],
  [8, () => { const [object] = dice.some(onScreen(false), 1); if (object) click(...place(object), held(20)) }],
  [16, () => click(...field(), held(25))],
  [6, () => click(...field(), [], KN_RMOUSE)],
  [9, () => { // a box around some
    const [x, y] = field()
    plan.push(move(x, y), press(KN_LMOUSE, true))
    wait(2)
    // The frame follows the pointer, also beyond the edge of the field
    for (let i = dice.pick([1, 1, 2, 3]); i > 0; i--) plan.push(move(x + dice.below(300) - 150, y + dice.below(200) - 100))
    if (dice.chance(10)) plan.push(dice.pick([move(WIDTH - 40, y), move(x, 6)]))
    wait(dice.below(8))
    plan.push(press(KN_LMOUSE, false))
  }],
  [20, () => { // sidebar, radar and the bar at the top
    const { X, Y, Width, Height } = dice.pick(buttons())
    click(X + dice.below(Width), Y + dice.below(Height), held(10), dice.chance(12) ? KN_RMOUSE : KN_LMOUSE)
  }],
  [8, () => holding(held(50), () => { const key = dice.pick(KEYS); plan.push(press(key, true)); wait(dice.below(3)); plan.push(press(key, false)) })],
  [5, to_edge], // the view scrolls
]
const LOOKS: readonly Act[] = [
  [50, () => plan.push(press(td.KN_HOME, true), press(td.KN_HOME, false))], // to those who are selected
  [8, () => plan.push(press(td.KN_H, true), press(td.KN_H, false))], // to the construction yard
  [12, to_edge],
  [10, () => { // neither the map on the radar nor what the sidebar sells
    const { X, Y, Width, Height } = dice.pick(buttons().filter((o) => !(o instanceof td.SelectClass || o instanceof td.RadarTacticalClass)))
    click(X + dice.below(Width), Y + dice.below(Height))
  }],
  [20, () => plan.push(move(dice.below(WIDTH), 20 + dice.below(370)))],
]

function think(): void {
  // He has something in his hand: the hammer, the dollar or a bomb
  if (rest.plan !== 'look' && (Map.IsRepairMode || Map.IsSellMode || Map.IsTargettingMode) && dice.chance(40)) {
    const there = onScreen(!Map.IsTargettingMode)
    const fit = Map.IsTargettingMode ? there : there.filter((object) => (Map.IsSellMode ? object.Can_Demolish() : object.Can_Repair()))
    const [wall] = dice.some(Map.IsSellMode ? walls() : [], 1)
    const [object] = dice.some(fit.length > 0 ? fit : there, 1)
    if (wall !== undefined && dice.chance(30)) click(...pixel(td.Cell_Coord(wall)))
    else if (object) click(...place(object))
  }
  let chance = dice.below(100)
  for (const [percent, act] of rest.plan === 'look' ? LOOKS : ACTS) if ((chance -= percent) < 0) { act(); break }
  wait(dice.below(dice.chance(33) ? 60 : 12))
}

/** The next sixtieth of a second. */
function next(): void {
  td.Set_System_Ticks(td.SystemTicks + 1)
  step++
  if (plan.length === 0) think()
  plan.shift()?.()
}

let failure: unknown = null
try {
  for (let tick = 0; tick < run.ticks; tick++) {
    let ends = 0
    let choice: number | null = null
    Main_Loop(
      () => {
        ends = td.SystemTicks + td.FrameTimer
        next()
        for (; run.orders[0]?.tick === tick; run.orders.shift()) {
          const { type, values } = run.orders[0]
          if (type === 'NEXT' || type === 'AGAIN') choice = values[0]
          else if (type === 'WIN' || type === 'LOSE' || impossible(type, values) === null) Give_Order(type, values)
        }
      },
      () => {
        shown.behind(tick)
        if (choice !== null || G.PlayerRestarts) return
        G.PlayerWins = G.PlayerLoses = false
        G.SpecialDialog = td.SDLG_NONE
      },
    )
    if (G.Waits !== '') {
      go_on(choice ?? 0)
      shown.cycle()
      continue
    }
    shown.cycle()
    while (td.SystemTicks < ends) {
      next()
      td.Process_Input()
      G.SpecialDialog = td.SDLG_NONE
      shown.cycle()
    }
  }
} catch (error) {
  // The clicks up to here still lead both sides to the place
  failure = error
}
writeFileSync(rest.out, lines.map((line) => `${line}\n`).join(''))
if (failure !== null) {
  console.error(`the port stopped at tick ${td.Frame}:`, failure)
  process.exitCode = 1
}

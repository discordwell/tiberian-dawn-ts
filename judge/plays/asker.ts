// Plays a mission in the port and opens the options over and over, or whether he gives up. There he uses every button, slider, list and key by chance, and writes
// down what he does for -clicks. It takes the options of judge/port.ts, and -player and -out as clicker.ts does. In place of a mission it may be the main menu:
//
//   node judge/plays/asker.ts SCG01EA -ticks 40 -player 7 -games "one|two" -out clicks
//   node judge/plays/asker.ts menu -ticks 3000 -player 7 -out clicks        3000 sixtieths of a second
//
// He leaves a mission only when a game is saved with which he can go on from the main menu, and does nothing else there. In the run that is only the menu no game can be loaded.

import { writeFileSync } from 'node:fs'
import { ListClass, Said, SliderClass } from '../../src/browser/draw/dialog.ts'
import * as td from '../../src/engine/all.ts'
import { Dialogs } from '../dialogs-port.ts'
import { next as go_on } from '../next.ts'
import { parseRun } from '../options.ts'
import { Shown } from '../picture-port.ts'
import type { Engine } from '../port.ts'
import { Dice } from './dice.ts'

const { G, GadgetClass, KN_LMOUSE, KN_RMOUSE, Keyboard } = td
const { run, data, rest } = parseRun(process.argv.slice(2), 'player', 'out', 'dialogs', 'games')
if (rest.out === undefined) throw new Error('where shall the clicks go (-out)?')

const dice = new Dice([...run.mission].reduce((sum, letter) => sum * 31 + letter.charCodeAt(0), Number(rest.player ?? 1)))
const lines = ['0 move 240 200']
/** What he does in the next steps, a thing in each. */
const plan: (() => void)[] = []
let step = -1

const move = (x: number, y: number) => () => {
  Keyboard.MouseX = Math.max(0, Math.min(639, x))
  Keyboard.MouseY = Math.max(0, Math.min(399, y))
  lines.push(`${step} move ${Keyboard.MouseX} ${Keyboard.MouseY}`)
}
const press = (key: number, down: boolean) => () => {
  if (down ? isForbidden(key) : !Keyboard.Held.has(key)) return
  if (down) Keyboard.Held.add(key)
  else Keyboard.Held.delete(key)
  if (key === KN_LMOUSE || key === KN_RMOUSE) Keyboard.Put_Mouse_Message(key, Keyboard.MouseX, Keyboard.MouseY, !down)
  else Keyboard.Put_Key_Message(key, !down)
  lines.push(`${step} ${down ? 'down' : 'up'} ${key}`)
}
const wait = (steps: number): void => {
  for (let i = 0; i < steps; i++) plan.push(() => {})
}
const tap = (key: number): void => {
  plan.push(press(key, true))
  wait(dice.below(4))
  plan.push(press(key, false))
}

/** The controls of the dialog that is open. */
function controls(): td.GadgetClass[] {
  const found: td.GadgetClass[] = []
  for (let gadget = GadgetClass.LastList; gadget !== null; gadget = gadget.Get_Next()) if (gadget.Width < 640) found.push(gadget)
  return found
}

function isForbidden(key: number): boolean {
  const buttons = controls().filter((gadget) => gadget instanceof td.TextButtonClass)
  const loads = run.mission === 'menu' && Said.Caption === td.Text_String(td.TXT_LOAD_MISSION) && Said.Text === ''
  const leaves = Said.Text === td.Text_String(td.TXT_CONFIRM_EXIT) && !dialogs.HasGames
  // The main menu behind a mission
  const load = G.GameActive ? undefined : buttons.find((button) => button.String === td.Text_String(td.TXT_LOAD_MISSION))
  if (key === td.KN_RETURN) return loads || leaves || load?.IsOn === false
  if (key !== KN_LMOUSE) return false
  const button = buttons.find(({ X, Y, Width, Height }) => Keyboard.MouseX >= X && Keyboard.MouseX < X + Width && Keyboard.MouseY >= Y && Keyboard.MouseY < Y + Height)
  if (button === undefined) return false
  if (load !== undefined) return button !== load
  return (loads && button.String === td.Text_String(td.TXT_LOAD_BUTTON)) || (leaves && [td.TXT_ABORT, td.TXT_YES].some((text) => button.String === td.Text_String(text)))
}

const inside = ({ X, Y, Width, Height }: td.GadgetClass): [number, number] => [X + dice.below(Math.max(Width, 1)), Y + dice.below(Math.max(Height, 1))]
const ARROWS = [td.KN_UP, td.KN_DOWN, td.KN_LEFT, td.KN_RIGHT]
const LETTERS = Array.from({ length: 26 }, (_, letter) => td.KN_A + letter)

/** What he does in a dialog. */
function ask(): void {
  const all = controls()
  const named = all.filter((gadget) => gadget instanceof td.ControlClass)
  const chance = dice.below(100)
  if (all.length === 0) wait(5)
  else if (chance < 45) {
    const gadget = dice.pick(named.length > 0 ? named : all)
    const times = gadget instanceof ListClass || gadget instanceof td.ShapeButtonClass ? 1 + dice.below(4) : 1 // through a list
    for (let i = 0; i < times; i++) {
      plan.push(move(...inside(gadget)))
      tap(KN_LMOUSE)
    }
  } else if (chance < 60) { // drags a slider, or slips off a button
    const sliders = all.filter((gadget) => gadget instanceof SliderClass)
    const gadget = dice.pick(sliders.length > 0 && dice.chance(80) ? sliders : all)
    const [x, y] = gadget instanceof SliderClass && dice.chance(70) ? [gadget.X + gadget.ThumbStart + 2, gadget.Y + 3] : inside(gadget)
    plan.push(move(x, y), press(KN_LMOUSE, true))
    for (let i = dice.below(8); i > 0; i--) plan.push(move(x + dice.below(301) - 150, y + dice.below(31) - 15))
    wait(dice.below(3))
    plan.push(press(KN_LMOUSE, false))
  } else if (chance < 82) for (let i = 1 + dice.below(5); i > 0; i--) tap(dice.pick(ARROWS))
  else if (chance < 88) for (let i = 1 + dice.below(12); i > 0; i--) tap(dice.pick(dice.chance(80) ? LETTERS : [td.KN_SPACE, td.KN_BACKSPACE, td.KN_1, td.KN_0]))
  else if (chance < 92) {
    wait(3) // the dialog behind a click is there, and he sees which one it is
    tap(td.KN_RETURN)
  }
  else if (chance < 95) tap(td.KN_ESC)
  else if (chance < 96) {
    plan.push(move(dice.below(640), dice.below(400)))
    tap(dice.pick([KN_LMOUSE, KN_RMOUSE]))
  } else plan.push(move(dice.below(640), dice.below(400)))
  wait(dice.below(dice.chance(20) ? 40 : 6))
}

/** What he does on the map: he looks somewhere else, and asks for the options again. */
function play(): void {
  if (dice.chance(40)) {
    const [x, y] = [dice.below(640), dice.below(400)]
    plan.push(dice.pick([move(0, y), move(639, y), move(x, 0), move(x, 399)]))
    wait(5 + dice.below(40))
    plan.push(move(320, 200))
  }
  if (dice.chance(20)) tap(td.KN_H)
  tap(dice.pick([td.KN_ESC, td.KN_ESC, td.KN_SPACE, td.KN_R]))
}

/** The next sixtieth of a second. */
function next(): void {
  td.Set_System_Ticks(td.SystemTicks + 1)
  step++
  if (plan.length === 0) (is_open ? ask : play)()
  plan.shift()?.()
}

let is_open = false
const dialogs = new Dialogs(rest.games ?? '', data)
const index: string = '../../src/engine/index.ts'
const { Main_Loop, Open_Folder, Start_Mission } = (await import(index)) as Engine
class Over extends Error {}
let failure: unknown = null
try {
  Open_Folder(data)
  if (run.mission === 'menu') {
    Start_Mission('SCG01EA', 1, 1)
    is_open = true
    dialogs.menu(() => {
      if (step >= run.ticks) throw new Over()
      next()
    })
  }
  Start_Mission(run.mission, run.seed, run.difficulty, run.skirmish)
  const shown = new Shown({})
  shown.start()
  for (let tick = 0; tick < run.ticks; tick++) {
    let ends = 0
    Main_Loop(
      () => {
        ends = td.SystemTicks + td.FrameTimer
        next()
        if (tick === 0) dialogs.begin()
      },
      () => {
        shown.behind(tick)
        G.PlayerWins = G.PlayerLoses = false
      },
    )
    if (tick + 1 === run.ticks) break
    if (G.Waits === 'restarted') go_on(0)
    shown.cycle()
    while (td.SystemTicks < ends) {
      next()
      td.Process_Input()
      shown.cycle()
    }
    if (G.GameActive && G.SpecialDialog === td.SDLG_NONE) continue
    is_open = true
    plan.length = 0
    dialogs[G.GameActive ? 'open' : 'leave'](next)
    is_open = false
    plan.splice(0, Infinity, ...[...Keyboard.Held].map((key) => press(key, false)))
    Said.Caption = Said.Text = ''
    GadgetClass.LastList = null
  }
} catch (error) {
  // The clicks up to here still lead both sides to the place
  if (!(error instanceof Over)) failure = error
}
for (const key of Keyboard.Held) lines.push(`${step + 1} up ${key}`)
writeFileSync(rest.out, lines.map((line) => `${line}\n`).join(''))
if (failure !== null) {
  console.error(`the port stopped at tick ${td.Frame}, step ${step}:`, failure)
  process.exitCode = 1
}

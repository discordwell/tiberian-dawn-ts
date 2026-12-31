// What judge/port.ts loads for the order NEXT: all that the player sees between two missions, as the page shows it, and the hand of tools/original/judge.cpp, which
// gets through it. The screens draw random numbers of the game, so they are run also when nobody looks.

import {
  FADE_PALETTE_FAST, Frame, G, HOUSE_BAD, KN_BACKSPACE, KN_D, KN_E, KN_G, KN_J, KN_LMOUSE, KN_RETURN, KN_U, Keyboard, NUMFAMENAMES, Next_Mission, RESFACTOR, Set_System_Ticks,
  Skip_Sabotaged_Mission, Special, SystemTicks, Country_Choices, Country_Row, type Fame,
} from '../src/engine/all.ts'
import { Victory } from '../src/browser/draw/ending.ts'
import { Load_Picture } from '../src/browser/draw/interpal.ts'
import type { ScreenStage } from '../src/browser/draw/intro.ts'
import { CountryArray, Map_Selection } from '../src/browser/draw/mapsel.ts'
import { Fade_To, Score_Screen, type Screen } from '../src/browser/draw/score.ts'
import { GamePalette, GraphicBufferClass } from '../src/browser/draw/shared.ts'

/** The best scores. */
export const fame: Fame[] = Array.from({ length: NUMFAMENAMES }, () => ({ name: '', score: 0, level: 0 }))

/** There is no film and no sound, as in the build of the original. */
const stage: ScreenStage = {
  Play_Sample() {},
  Is_Sample_Playing: () => false,
  Stop_Sample() {},
  Has_Movie: () => true,
  *Play_Movie() {},
  Score_Screen: () => Score_Screen(fame, () => {}),
}

/** Where the hand clicks to choose the n-th country, or behind Nod's last mission the n-th target. */
function place(n: number): [x: number, y: number] {
  const nod = G.PlayerPtr!.Class.House === HOUSE_BAD
  if (nod && G.Scenario === 13) return [n === 0 || n === 3 ? 240 : 80, n < 2 ? 60 : 140]
  if (G.Scenario >= 15 || Special.IsJurassic) return [0, 0]
  const scenario = G.Scenario
  Skip_Sabotaged_Mission()
  const [choices, row] = [Country_Choices(), Country_Row()]
  G.Scenario = scenario
  if (n >= choices) throw new Error(`the map has no country ${n} behind ${G.ScenarioName}`)
  const color = CountryArray[row]![2][G.ScenDir as 0 | 1][n as 0 | 1 | 2]
  const page = new GraphicBufferClass(320, 200)
  Load_Picture(nod ? (scenario === 12 ? 'CLICK_SA.CPS' : 'CLICK_A.CPS') : scenario === 14 ? 'CLICK_EB.CPS' : 'CLICK_E.CPS', page)
  const at = page.Buffer.findIndex((pixel) => pixel === color || (color === 0xa0 && (pixel === 0x80 || pixel === 0x81)))
  return [at % 320, Math.floor(at / 320)]
}

/** Goes on to the next mission, if there is one. `turn` comes in each sixtieth of a second, when its page is there, and hears whether the player has the pointer. */
export function next(n: number, turn: (pointing: boolean) => void = () => {}): void {
  const [x, y] = place(n)
  const press = (key: number, release: boolean) =>
    key === KN_LMOUSE ? Keyboard.Put_Mouse_Message(key, Keyboard.MouseX, Keyboard.MouseY, release) : Keyboard.Put_Key_Message(key, release)
  const point = (x: number, y: number) => ([Keyboard.MouseX, Keyboard.MouseY] = [x, y])
  const { MouseX, MouseY } = Keyboard
  const hand = [
    () => point(x * RESFACTOR, y * RESFACTOR),
    ...[KN_J, KN_U, KN_D, KN_G, KN_E, KN_BACKSPACE, KN_RETURN, KN_LMOUSE].flatMap((key) => [() => press(key, false), () => press(key, true)]),
  ]
  let turns = -(Frame % 1500)
  let done = 0
  const show = (screen: Screen) => {
    for (const pointing of screen) {
      turn(pointing === true)
      Set_System_Ticks(SystemTicks + 1)
      if (done < Math.floor(++turns / 3)) hand[done++ % hand.length]!()
    }
  }
  show(Victory(stage, () => false))
  if (G.Waits === 'scored') show(Map_Selection(stage.Play_Sample))
  Next_Mission()
  if (G.GameActive) show(Fade_To(GamePalette, FADE_PALETTE_FAST))
  point(MouseX, MouseY)
  Keyboard.Held.clear()
  Keyboard.Clear()
}

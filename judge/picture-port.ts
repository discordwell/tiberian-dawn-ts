// What judge/port.ts loads to show the game: the other side of tools/original/picture/picture.cpp, with the same options.
//
//   -pages file         for each tick: its number (32 bits), the palette (768 bytes, 0 to 63) and the page (640 x 400 bytes), with the pointer on it, as the player
//                       sees them behind the game's logic
//   -every 10           only each tenth tick
//   -pixel "77 100 50"  a fault to plant: this pixel of this tick has another colour

import { openSync, writeSync } from 'node:fs'
import '../src/browser/draw/all.ts'
import { Fades } from '../src/browser/draw/anim.ts'
import { Manage_Messages } from '../src/browser/draw/msglist.ts'
import { Draw_Mouse } from '../src/browser/draw/mouse.ts'
import { ColorCycle, CurrentPalette, Fade_Palette_To, GamePalette, GraphicBufferClass, SeenBuff, Set_Palette } from '../src/browser/draw/shared.ts'
import { Set_System_Ticks, SystemTicks } from '../src/engine/all.ts'

const WIDTH = 640
const HEIGHT = 400
const COLORS = 768

export class Shown {
  private readonly file: number | null
  private readonly every: number
  private readonly pixel: number[]
  private readonly record = Buffer.alloc(4 + COLORS + WIDTH * HEIGHT)
  private readonly page = new GraphicBufferClass(WIDTH, HEIGHT, this.record.subarray(4 + COLORS))
  private readonly colors = new ColorCycle()
  private turns = 0

  constructor(options: Record<string, string>) {
    this.file = options.pages === undefined ? null : openSync(options.pages, 'w')
    this.every = Number(options.every ?? 1)
    this.pixel = options.pixel?.split(' ').map(Number) ?? []
  }

  /** The mission is loaded. The original fades to its colours here. */
  start(): void {
    Set_Palette(GamePalette)
  }

  private write(tick: number, pointing = true): void {
    const { file, record } = this
    if (file === null || (tick >= 0 && tick % this.every !== 0)) return
    record.writeInt32LE(tick)
    record.set(CurrentPalette, 4)
    SeenBuff.Blit(this.page)
    if (pointing) Draw_Mouse(this.page)
    const [at, x, y] = this.pixel
    if (tick === at) record[4 + COLORS + y! * WIDTH + x!]! ^= 1
    writeSync(file, record)
  }

  /** Behind the game's logic. The original stands still in there while a nuclear explosion turns the screen white and back. */
  behind(tick: number): void {
    for (const { Palette, Delay } of Fades.splice(0)) {
      let last = 0
      for (last of Fade_Palette_To(Palette, Delay));
      Set_System_Ticks(SystemTicks + 1 + last) // the clock of the original's build goes on whenever it is looked at
    }
    Manage_Messages(SystemTicks)
    this.write(tick)
  }

  /** What comes between two missions, and lasts a sixtieth of a second. These pages count down from -1. */
  turn(pointing: boolean): void {
    this.write(--this.turns, pointing)
  }

  /** A sixtieth of a second is over. */
  cycle(): void {
    this.colors.Cycle(GamePalette, SystemTicks)
  }
}

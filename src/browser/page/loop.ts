// The time of the game. The engine never sees the clock: it is told when a sixtieth of a second has gone by.

import { FrameTimer, G, Process_Input, SDLG_NONE, Set_System_Ticks, SystemTicks, Tick } from '../../engine/all.ts'
import { Scroll_By_Arrows } from '../comfort.ts'
import { Fades } from '../draw/anim.ts'
import { Fade_To, type Screen } from '../draw/score.ts'
import { VisiblePage } from '../draw/shared.ts'

/** Why the game stands still: the original waits here for the player, inside Main_Game, Do_Win, Do_Lose and Do_Restart. */
export type StopType = 'dialog' | 'won' | 'scored' | 'lost' | 'restarted' | 'over'

/** Later than this the game does not catch up, but goes on from now, as the original does on a slow machine. */
const MOST_AT_ONCE = 6
/** By so much of a sixtieth a picture may come early or late. */
const CLOSE = 0.05

function* Flashes(): Screen {
  for (let fade = Fades.shift(); fade !== undefined; fade = Fades.shift()) yield* Fade_To(fade.Palette, fade.Delay)
}

/** A dialog waits for the browser. The game stands still, and time goes by. */
export function* Wait<T>(promise: Promise<T>): Screen<T> {
  let state: { readonly Value: T } | { readonly Error: unknown } | null = null
  promise.then((value) => (state = { Value: value }), (error: unknown) => (state = { Error: error }))
  while (state === null) yield true
  if ('Error' in state) throw (state as { Error: unknown }).Error
  return (state as { Value: T }).Value
}

export class LoopClass {
  /** Counts sixtieths of a second, also while the game stands still. */
  TickCount = 0
  /** How a skirmish ended, or that the player left it. A mission says so by itself, with G.Waits. */
  IsWon = false
  IsLeft = false
  /** No time goes by. */
  IsPaused = false

  private readonly After: () => void
  private Stopped: ((why: StopType) => void) | null = null
  private Failed: ((error: unknown) => void) | null = null
  private Screen: (() => void) | null = null
  private IsScreenPointing = false
  /** The flash of a nuclear explosion. The original stands still for it. */
  private Flash: Screen | null = null
  /** Why the game stands still as soon as the flash is over. */
  private Why: StopType | null = null
  /** How many sixtieths the tick is still to be shown. */
  private Left = 0
  private Last: number | null = null

  /** `after` runs behind each sixtieth of a second: sound, and colours that move. */
  constructor(after: () => void) {
    this.After = after
  }

  get IsRunning(): boolean {
    return this.Stopped !== null
  }

  /** The colours are those of a flash, and nobody else may change them. */
  get IsFlashing(): boolean {
    return this.Flash !== null
  }

  /** The player has the pointer, in the game or on the map between two missions. */
  get IsPointing(): boolean {
    return this.Stopped !== null || this.IsScreenPointing
  }

  /** Lets the game go on, until it has to wait for the player. */
  Run(): Promise<StopType> {
    this.Left = 0
    return new Promise((resolve, reject) => {
      this.Stopped = resolve
      this.Failed = reject
    })
  }

  /** Shows a screen that goes on by a step in each sixtieth of a second, until it is over. A step yields true while the player has the pointer. */
  Show<T>(screen: Screen<T>): Promise<T> {
    return new Promise((resolve, reject) => {
      this.Failed = reject
      this.Screen = () => {
        const step = screen.next()
        this.IsScreenPointing = !step.done && step.value === true
        if (!step.done) return
        this.Screen = null
        resolve(step.value)
      }
    })
  }

  /** An error ends the game or the screen. Returns whether anybody waited for that, and heard of it. */
  Fail(error: unknown): boolean {
    const is_heard = this.Stopped !== null || this.Screen !== null
    this.Stopped = this.Screen = this.Flash = null
    if (is_heard) this.Failed?.(error)
    return is_heard
  }

  /**
   * Comes with each picture of the browser. Returns whether any time has gone by. The clock of the screen is not quite this one, and browsers round it. So a
   * picture that comes almost on time is on time, or a screen of 60 pictures a second shows two steps in one of them and none in the next.
   */
  Advance(now: number): boolean {
    if (this.IsPaused) this.Last = now
    this.Last ??= now
    const passed = ((now - this.Last) * 60) / 1000
    const near = Math.round(passed)
    const is_close = Math.abs(passed - near) < CLOSE
    let due = is_close ? near : Math.floor(passed)
    if (due <= 0) return false
    this.Last = is_close ? now : this.Last + (due * 1000) / 60
    for (due = Math.min(due, MOST_AT_ONCE); due > 0; due--) this.Step()
    return true
  }

  /**
   * One sixtieth of a second. The first one of a tick is Main_Loop itself. In the others the original waits in Sync_Delay, where it goes on asking for keys and
   * clicks and scrolls the view. At the highest speed it waits for nothing, and here a tick then takes a single sixtieth.
   */
  Step(): void {
    this.TickCount++
    Set_System_Ticks(SystemTicks + 1)
    if (this.Flash?.next().done) this.Flash = null
    if (this.IsRunning && this.Flash === null) {
      Scroll_By_Arrows()
      if (this.Why !== null) this.Stop(this.Why)
      else if (--this.Left > 0) Process_Input()
      else this.Play()
    }
    this.Screen?.()
    this.After()
  }

  private Play(): void {
    /** What was there when a mission begins anew. The engine draws its map at once, but its films come first. */
    let seen: Uint8Array | null = null
    const over = Tick(undefined, () => {
      this.IsWon = G.PlayerWins
      this.IsLeft = !G.PlayerWins && !G.PlayerLoses
      if (this.IsLeft && G.PlayerRestarts) seen = VisiblePage.Buffer.slice()
    })
    if (seen !== null) VisiblePage.Buffer.set(seen)
    this.Left = FrameTimer
    this.Why = G.Waits !== '' ? G.Waits : over ? 'over' : seen !== null ? 'restarted' : G.SpecialDialog !== SDLG_NONE ? 'dialog' : null
    if (Fades.length > 0) this.Flash = Flashes()
    else if (this.Why !== null) this.Stop(this.Why)
  }

  private Stop(why: StopType): void {
    this.Why = null
    this.Stopped?.(why)
    this.Stopped = null
  }
}

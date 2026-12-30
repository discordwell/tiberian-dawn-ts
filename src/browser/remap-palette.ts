/*
**	Command & Conquer(tm)
**	Copyright 2025 Electronic Arts Inc.
**
**	This program is free software: you can redistribute it and/or modify
**	it under the terms of the GNU General Public License as published by
**	the Free Software Foundation, either version 3 of the License, or
**	(at your option) any later version.
**
**	This program is distributed in the hope that it will be useful,
**	but WITHOUT ANY WARRANTY; without even the implied warranty of
**	MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
**	GNU General Public License for more details.
**
**	You should have received a copy of the GNU General Public License
**	along with this program.  If not, see <http://www.gnu.org/licenses/>.
*/

// Translated to TypeScript and changed: the palette, from WIN32LIB/PALETTE/PALETTE.CPP, the hues from WIN32LIB/MISC/LIB.CPP, and what the
// game does with its colors: Color_Cycle from TD/conquer.cpp, Adjust_Palette from TD/options.cpp, Increase_Palette_Luminance from TD/interpal.cpp.
//
// A palette is 256 times red, green and blue, each from 0 to 63, as a .PAL file has them.

export const COLOR_COUNT = 256
export const PALETTE_BYTES = COLOR_COUNT * 3

/** The palette on the screen. */
export const CurrentPalette = new Uint8Array(PALETTE_BYTES).fill(255)

export function Set_Palette(palette: Uint8Array): void {
  CurrentPalette.set(palette.subarray(0, PALETTE_BYTES))
}

/**
 * Fades the palette on the screen to another one, in delay ticks of 1/60 second. The original waits in here. This does one step at a time, and
 * yields the tick, counted from the beginning, up to which that step stays on the screen.
 */
export function* Fade_Palette_To(palette: Uint8Array, delay: number): Generator<number, void> {
  const [ticks, rate] = Determine_Bump_Rate(palette, delay)
  let tickaccum = 0
  let timer = 0
  for (;;) {
    tickaccum += ticks
    timer += tickaccum >> 8
    tickaccum &= 0xff
    if (!Bump_Palette(palette, rate)) return
    yield timer
  }
}

/** The ticks from one step to the next, in 1/256, and how far a gun moves in one step. */
function Determine_Bump_Rate(palette: Uint8Array, delay: number): [ticks: number, rate: number] {
  let diff = 0
  for (let index = 0; index < PALETTE_BYTES; index++) diff = Math.max(diff, Math.abs(palette[index] - CurrentPalette[index]))
  const time = diff ? Math.min(Math.trunc((delay << 8) / diff), 0x7fff) : 0
  let ticks = time
  let rate = 1
  while (rate <= diff && ticks < 256) {
    ticks += time
    rate++
  }
  return [ticks, rate]
}

/** Moves each gun by at most step. Returns whether there was anything to move. */
function Bump_Palette(palette: Uint8Array, step: number): boolean {
  let changed = false
  for (let index = 0; index < PALETTE_BYTES; index++) {
    const gun = CurrentPalette[index]
    if (gun === palette[index]) continue
    CurrentPalette[index] = gun < palette[index] ? Math.min(gun + step, palette[index]) : Math.max(gun - step, palette[index])
    changed = true
  }
  return changed
}

const Divide_With_Round = (num: number, den: number) => Math.floor(num / den) + (num % den >= (den + 1) >> 1 ? 1 : 0)

const HSV_BASE = 255
const RGB_BASE = 63

type Three = [number, number, number]

/** Guns from 0 to 63 to hue, saturation and value, each from 0 to 255. */
export function Convert_RGB_To_HSV(r: number, g: number, b: number): Three {
  r = Divide_With_Round(r * HSV_BASE, RGB_BASE)
  g = Divide_With_Round(g * HSV_BASE, RGB_BASE)
  b = Divide_With_Round(b * HSV_BASE, RGB_BASE)
  const v = Math.max(r, g, b)
  const m = Math.min(r, g, b)
  const s = v ? Divide_With_Round((v - m) * HSV_BASE, v) : 0
  if (s === 0) return [0, s, v]

  // In which part of the hexagon of colors does this one lie?
  const r1 = Divide_With_Round((v - r) * HSV_BASE, v - m)
  const g1 = Divide_With_Round((v - g) * HSV_BASE, v - m)
  const b1 = Divide_With_Round((v - b) * HSV_BASE, v - m)
  let h: number
  if (v === r) h = m === g ? 5 * HSV_BASE + b1 : 1 * HSV_BASE - g1
  else if (v === g) h = m === b ? 1 * HSV_BASE + r1 : 3 * HSV_BASE - b1
  else h = m === r ? 3 * HSV_BASE + g1 : 5 * HSV_BASE - r1
  return [Divide_With_Round(h, 6), s, v]
}

export function Convert_HSV_To_RGB(h: number, s: number, v: number): Three {
  h *= 6
  const f = h % HSV_BASE
  const low = Divide_With_Round(v * (HSV_BASE - s), HSV_BASE)
  const values = [
    0, // not used
    v,
    v,
    Divide_With_Round(v * (HSV_BASE - Divide_With_Round(s * f, HSV_BASE)), HSV_BASE),
    low,
    low,
    Divide_With_Round(v * (HSV_BASE - Divide_With_Round(s * (HSV_BASE - f), HSV_BASE)), HSV_BASE),
  ]
  let i = Math.floor(h / HSV_BASE)
  const Next = () => {
    i += i > 4 ? -4 : 2
    return Divide_With_Round(values[i] * RGB_BASE, HSV_BASE)
  }
  const r = Next()
  const b = Next()
  const g = Next()
  return [r, g, b]
}

/**
 * The palette that the player's settings make of the original one. 0x80 is the middle of each. Even then some guns change by one, since the way to
 * hues and back is not exact.
 */
export function Adjust_Palette(oldpal: Uint8Array, newpal: Uint8Array, brightness: number, color: number, tint: number, contrast: number): void {
  const Part = (value: number, part: number) => Math.min(Math.trunc((value * part) / 0x80), 0xff)
  for (let index = 0; index < COLOR_COUNT - 1; index++) {
    const at = index * 3
    const [h, s, v] = Convert_RGB_To_HSV(oldpal[at], oldpal[at + 1], oldpal[at + 2])
    const value = Math.min(Math.max(Math.trunc(((Part(v, brightness) - 0x80) * contrast) / 0x80) + 0x80, 0), 0xff)
    newpal.set(Convert_HSV_To_RGB(Part(h, tint), Part(s, color), value), at)
  }
  newpal.set(oldpal.subarray(PALETTE_BYTES - 3, PALETTE_BYTES), PALETTE_BYTES - 3)
}

/** Makes a palette lighter, each gun by so many percent and at most up to cap. */
export function Increase_Palette_Luminance(palette: Uint8Array, red_percentage: number, green_percentage: number, blue_percentage: number, cap: number): void {
  const percentages = [red_percentage, green_percentage, blue_percentage]
  for (let index = 0; index < PALETTE_BYTES; index++) palette[index] = Math.min(cap, palette[index] + Math.trunc((palette[index] * percentages[index % 3]) / 100))
}

const TIMER_SECOND = 60
const CYCLE_COLOR_START = 32
const CYCLE_COLOR_COUNT = 7
const MIN_CYCLE_COLOR = 16
const MAX_CYCLE_COLOR = 63
const STEP_RATE = 5

/** The colors that move by themselves: water, and the white that glows, as the box on the radar does. */
export class ColorCycle {
  private timer = 0
  private ftimer = 0
  private up = false

  /** Color_Cycle, at a time in ticks of 1/60 second. Changes the palette and sets it. Returns whether it did. */
  Cycle(palette: Uint8Array, tick: number): boolean {
    let changed = false
    if (tick >= this.ftimer) {
      this.ftimer = tick + Math.trunc(TIMER_SECOND / 8)
      const glow = palette.subarray(PALETTE_BYTES - 3, PALETTE_BYTES)
      for (let gun = 0; gun < 3; gun++) glow[gun] += this.up ? STEP_RATE : -STEP_RATE
      // The last gun decides for all three
      if (this.up && glow[2] > MAX_CYCLE_COLOR) {
        glow.fill(MAX_CYCLE_COLOR)
        this.up = false
      } else if (!this.up && glow[2] < MIN_CYCLE_COLOR) {
        glow.fill(MIN_CYCLE_COLOR)
        this.up = true
      }
      changed = true
    }
    if (tick >= this.timer) {
      this.timer = tick + Math.trunc(TIMER_SECOND / 4)
      const water = palette.subarray(CYCLE_COLOR_START * 3, (CYCLE_COLOR_START + CYCLE_COLOR_COUNT) * 3)
      const last = [...water.subarray(-3)]
      water.copyWithin(3, 0, water.length - 3)
      water.set(last)
      changed = true
    }
    if (changed) Set_Palette(palette)
    return changed
  }
}

/*
**	Command & Conquer Red Alert(tm)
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

// Translated to TypeScript and changed: a page and its palette on a canvas, in place of what WIN32LIB/MISC/DDRAW.CPP does with the
// screen. This is the only file here that needs a browser.

import { COLOR_COUNT, CurrentPalette, Fade_Palette_To } from './remap-palette.ts'
import type { GraphicViewPortClass } from './screen.ts'

/** The palette as pixels of a canvas. The guns go from 0..63 to 0..255. DirectDraw got them times 4, so its white was 252. */
export function Palette_Pixels(palette: Uint8Array, pixels = new Uint32Array(COLOR_COUNT)): Uint32Array {
  const gun = (at: number) => ((palette[at] << 2) | (palette[at] >> 4)) & 0xff
  for (let index = 0; index < COLOR_COUNT; index++) {
    pixels[index] = 0xff000000 | (gun(index * 3 + 2) << 16) | (gun(index * 3 + 1) << 8) | gun(index * 3)
  }
  return pixels
}

/**
 * How many pixels of the screen one pixel of the page takes on each side. A whole number, so that all are the same size, unless the page would then stay much
 * smaller than its room, or not fit: that of a small laptop holds 640 by 400 pixels nearly twice.
 */
export function Scale(width: number, height: number, room_width: number, room_height: number): number {
  const most = Math.min(room_width / width, room_height / height)
  const whole = Math.floor(most)
  return most > whole * 1.25 ? most : whole
}

export class ScreenClass {
  private readonly canvas: HTMLCanvasElement
  private readonly over: HTMLElement | undefined
  private readonly context: CanvasRenderingContext2D
  private readonly image: ImageData
  private readonly bits: Uint32Array
  private readonly colors = new Uint32Array(COLOR_COUNT)
  private Ratio = 0

  /**
   * The canvas takes the size of the page. It is shown in the middle of its parent, as large as there is room for. The parent needs a position of its own. `over` is
   * an element that lies exactly over the canvas.
   */
  constructor(canvas: HTMLCanvasElement, width: number, height: number, over?: HTMLElement) {
    this.canvas = canvas
    this.over = over
    canvas.width = width
    canvas.height = height
    canvas.style.cssText = 'position: absolute; left: 0; top: 0; transform-origin: 0 0'
    if (over) over.style.cssText = `${canvas.style.cssText}; width: ${width}px; height: ${height}px`
    // Whole pictures come from memory, and nothing is drawn by the graphics card. Without that word WebKit takes ten milliseconds for each, and the others twice as long.
    this.context = canvas.getContext('2d', { alpha: false, willReadFrequently: true })!
    this.image = this.context.createImageData(width, height)
    this.bits = new Uint32Array(this.image.data.buffer)
    new ResizeObserver(() => this.Fit()).observe(canvas.parentElement!)
    this.Fit()
  }

  /**
   * Counted in pixels of the screen, not of the web page, which can be a fraction of one. By a transform, since
   * widths and places are rounded to 1/64 pixel of the web page, and then some lines come out thicker.
   */
  Fit(): void {
    const { width, height, parentElement, style } = this.canvas
    const ratio = (this.Ratio = devicePixelRatio)
    const room_width = parentElement!.clientWidth * ratio
    const room_height = parentElement!.clientHeight * ratio
    const step = Scale(width, height, room_width, room_height)
    const x = Math.max(0, Math.floor((room_width - width * step) / 2))
    const y = Math.max(0, Math.floor((room_height - height * step) / 2))
    // Where some pixels come out larger than others, that shows less than a blur if all are large.
    style.imageRendering = Number.isInteger(step) || step > 3 ? 'pixelated' : 'auto'
    style.transform = `translate(${x / ratio}px, ${y / ratio}px) scale(${step / ratio})`
    if (this.over) this.over.style.transform = style.transform
  }

  /** Shows a page, in the colors of the palette that is set. */
  Present(page: GraphicViewPortClass): void {
    // On a second screen the pixels may have another size. The window that is dragged there keeps its own, so no event tells.
    if (devicePixelRatio !== this.Ratio) this.Fit()
    const colors = Palette_Pixels(CurrentPalette, this.colors)
    const { bits } = this
    const { width, height } = this.canvas
    const bpr = page.Width + page.XAdd
    for (let y = 0, to = 0; y < height; y++) {
      for (let from = page.Offset + y * bpr, end = from + width; from < end; from++, to++) bits[to] = colors[page.Buffer[from]]
    }
    this.context.putImageData(this.image, 0, 0)
  }
}

/** Fade_Palette_To, with its waiting: delay is in ticks of 1/60 second. callback runs at every step, and shows the page. */
export async function Fade_Palette(palette: Uint8Array, delay: number, callback: () => void): Promise<void> {
  const start = performance.now()
  for (const until of Fade_Palette_To(palette, delay)) {
    do {
      callback()
      await new Promise(requestAnimationFrame)
    } while (((performance.now() - start) * 60) / 1000 < until)
  }
  callback()
}

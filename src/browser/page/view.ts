// Puts what the game has drawn on the page, with the pointer on top.

import '../draw/all.ts'
import { Keyboard } from '../../engine/all.ts'
import { Draw_Mouse } from '../draw/mouse.ts'
import { VisiblePage } from '../draw/shared.ts'
import { ScreenClass } from '../present.ts'
import { GraphicBufferClass } from '../screen.ts'

const WIDTH = 640
const HEIGHT = 400

export class ViewClass {
  private readonly Screen: ScreenClass
  private readonly Page = new GraphicBufferClass(WIDTH, HEIGHT)
  private X = 0
  private Y = 0

  /** `over` lies over the canvas, in the same pixels. */
  constructor(canvas: HTMLCanvasElement, over: HTMLElement) {
    canvas.after(over)
    this.Screen = new ScreenClass(canvas, WIDTH, HEIGHT, over)
  }

  /** Whether the mouse is no longer where the pointer was drawn. */
  get HasMoved(): boolean {
    return Keyboard.MouseX !== this.X || Keyboard.MouseY !== this.Y
  }

  Show(pointer: boolean): void {
    this.Page.Buffer.set(VisiblePage.Buffer)
    this.X = Keyboard.MouseX
    this.Y = Keyboard.MouseY
    if (pointer) Draw_Mouse(this.Page)
    this.Screen.Present(this.Page)
  }
}

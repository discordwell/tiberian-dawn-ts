// The output and the input in real browsers. Needs Playwright and its browsers; without them the tests are skipped.

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import type { Browser, Page, Route } from 'playwright'
import { Start_Browsers, Test } from './browsers.ts'

const Root = new URL('../../', import.meta.url)

Start_Browsers({ chromium: { args: ['--autoplay-policy=document-user-activation-required'] }, firefox: { firefoxUserPrefs: { 'media.autoplay.default': 1 } } })

/** A page with a screen of 640 by 400 pixels, shown larger. It gets the sources as they are, without their types. */
async function Open(browser: Browser, script = ''): Promise<Page> {
  const page = await browser.newPage({ viewport: { width: 1000, height: 700 } })
  await page.route('http://game.test/**', (route: Route) => {
    const path = new URL(route.request().url()).pathname.slice(1)
    if (path !== '') return route.fulfill({ contentType: 'text/javascript', body: stripTypeScriptTypes(readFileSync(new URL(path, Root), 'utf8')) })
    const canvas = '<canvas width="640" height="400" style="position:absolute;left:100px;top:50px;width:800px;height:500px"></canvas>'
    return route.fulfill({ contentType: 'text/html', body: `<body style="margin:0">${canvas}<input style="position:absolute;top:650px"><script type="module">${script}</script>` })
  })
  await page.goto('http://game.test/')
  return page
}

Test('a sample comes out whole, at its volume and from its side', false, async (browser, name, context) => {
  if (name === 'firefox') return context.skip('Firefox cannot stop an OfflineAudioContext on its way')
  const page = await Open(browser)
  const errors: number[] = await page.evaluate(async () => {
    const { WebAudioOutput, SAMPLE_RATE } = await import('/src/browser/sound-output.ts' as string)
    const samples = new Int16Array(SAMPLE_RATE * 3).map(() => Math.random() * 65536 - 32768)

    /** Plays through an output, with a Sound_Callback every quarter second, and returns the largest error of each channel. */
    const Render = async (play: (output: any) => void, expected: (at: number, channel: number) => number) => {
      const context = new OfflineAudioContext(2, SAMPLE_RATE * 4, SAMPLE_RATE)
      const output = new WebAudioOutput(context)
      let start = 0
      for (let time = 0.25; time < 4; time += 0.25) {
        void context.suspend(time).then(() => {
          if (start === 0) {
            start = Math.ceil((context.currentTime + 0.02) * SAMPLE_RATE - 1e-6)
            play(output)
          } else output.Callback()
          void context.resume()
        })
      }
      const buffer = await context.startRendering()
      return [0, 1].map((channel) => buffer.getChannelData(channel).reduce((worst: number, value: number, at: number) => Math.max(worst, Math.abs(value - expected(at - start, channel))), 0))
    }

    const Pieces = function* (size: number) { for (let at = 0; at < samples.length; at += size) yield samples.subarray(at, at + size) }
    const sample = { Rate: SAMPLE_RATE, Length: samples.length, Blocks: () => Pieces(1019) }
    const both = await Render((output) => output.Play(4, sample, 0.5, 0), (at) => (samples[at] ?? 0) / 65536)
    const side = await Render((output) => output.Play(4, sample, 1, 1), (at, channel) => (channel === 0 ? 0 : (samples[at] ?? 0) / 32768))
    const replaced = await Render((output) => (output.Play(4, sample, 1, 0), output.Play(3, sample, 1, 0), output.Stop(4), output.Play(3, sample, 0, 0)), () => 0)
    const eight = { ...sample, Blocks: () => [Uint8Array.from(samples, (value) => (value >> 8) + 128)] }
    const old = await Render((output) => output.Play(0, eight, 1, 0), (at) => (at in samples ? samples[at] >> 8 : 0) / 128)
    return [Math.max(...both), Math.max(...side), Math.max(...replaced), Math.max(...old)]
  })
  for (const error of errors) assert.ok(error < 1e-4, `off by ${error}`)
})

Test('the sound waits for the first click, and a song then stands where it would be', false, async (browser) => {
  // In a script of the page, since what Playwright evaluates counts as a click.
  const page = await Open(browser, `
    import { Audio_Init, SAMPLE_RATE } from '/src/browser/sound-output.ts'
    const { Context, Output } = Audio_Init()
    const starts = []
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (when) {
      starts.push(this.buffer.getChannelData(0)[0])
      start.call(this, when)
    }
    // Each hundredth of a second of this song has its own level.
    const song = Int16Array.from({ length: SAMPLE_RATE * 60 }, (_, at) => Math.floor((at / SAMPLE_RATE) * 100))
    Output.Play(0, { Rate: SAMPLE_RATE, Length: song.length, Blocks: () => [song] }, 1, 0)
    Object.assign(window, { Context, Output, starts, asked: performance.now(), before: [Context.state === 'running', starts.length] })`)
  assert.deepEqual(await page.evaluate('before'), [false, 0])

  await page.waitForTimeout(1000)
  await page.mouse.click(5, 5)
  await page.waitForFunction('Context.currentTime > 0')
  // The song's place is reckoned somewhere in Callback, which takes a while on a busy machine
  const [least, level, most] = await page.evaluate<[number, number, number]>(`(() => {
    const late = () => (performance.now() - asked) / 10
    const least = late()
    Output.Callback()
    return [least, starts[0] * 32768, late()]
  })()`)
  assert.ok(least > 100 && level > least - 5 && level < most + 5, `the song began at ${level} hundredths of a second, asked for ${least} to ${most} ago`)
})

Test('keys and clicks arrive with the codes of the original', false, async (browser, name) => {
  const page = await Open(browser)
  await page.evaluate(async () => {
    const { WWKeyboardClass } = await import('/src/engine/keyboard.ts' as string)
    const { Attach_Input } = await import('/src/browser/input.ts' as string)
    const keyboard = new WWKeyboardClass()
    Object.assign(window, { keyboard, detach: Attach_Input(document.querySelector('canvas'), keyboard) })
  })
  // The mouse is where it was last seen, and in the middle before that. At 0, 0 the view scrolled away at the start of every mission.
  const Attach = (): Promise<unknown> => page.evaluate(`(async () => {
    detach()
    const { Attach_Input } = await import('/src/browser/input.ts')
    detach = Attach_Input(document.querySelector('canvas'), keyboard)
    return [keyboard.MouseX, keyboard.MouseY]
  })()`)
  assert.deepEqual(await Attach(), [320, 200])
  await page.evaluate('detach()')
  await page.mouse.move(110, 60)
  assert.deepEqual(await Attach(), [8, 8])

  /** What Main_Loop would find now: each code, with the place of a click and the character of a key. */
  const Read = (): Promise<unknown[]> =>
    page.evaluate(`(() => { const found = []; for (let key; (key = keyboard.Get()) !== 0; ) found.push(keyboard.Is_Mouse_Key(key) ? [key, keyboard.MouseQX, keyboard.MouseQY] : [key, String.fromCharCode(keyboard.To_ASCII(key))]); return found })()`)

  await page.keyboard.press('KeyS')
  await page.keyboard.press('Shift+Digit1')
  assert.deepEqual(await Read(), [[22, 's'], [0x816, '\0'], [0x1e1, '\0'], [0x11e, '!'], [0x91e, '\0'], [0x8e1, '\0']])

  await page.keyboard.down('ControlRight')
  await page.mouse.move(500, 300)
  await page.mouse.down()
  assert.deepEqual(await page.evaluate('[keyboard.Down(1), keyboard.Down(224), keyboard.Down(2)]'), [true, true, false])
  await page.mouse.move(990, 690) // Beside the canvas.
  await page.mouse.up()
  await page.keyboard.up('ControlRight')
  await page.mouse.click(110, 60, { button: 'right' })
  assert.deepEqual(await Read(), [[0x2e0, '\0'], [1, 320, 200], [0x801, 639, 399], [0x8e0, '\0'], [2, 8, 8], [0x802, 8, 8]])

  // Ctrl and click in Firefox on a Mac.
  await page.evaluate(`for (const [type, buttons] of [['mousedown', 1], ['mouseup', 0]]) dispatchEvent(new MouseEvent(type, { button: 2, buttons, ctrlKey: true, clientX: 500, clientY: 300, cancelable: true }))`)
  assert.deepEqual(await page.evaluate('[...keyboard.Held]'), [224])
  assert.deepEqual(await Read(), [[1, 320, 200], [0x801, 320, 200]])
  await page.mouse.move(500, 300)

  await page.keyboard.down('KeyA')
  await page.evaluate(`dispatchEvent(new Event('blur'))`)
  assert.deepEqual(await Read(), [[4, 'a'], [0x804, '\0']])

  await page.focus('input')
  await page.keyboard.type('text')
  assert.deepEqual(await Read(), [])
  await page.evaluate('document.activeElement.blur()')

  // Beside the picture a click is one at its edge.
  await page.mouse.click(50, 300)
  assert.deepEqual(await Read(), [[1, 0, 200], [0x801, 0, 200]])
  // The mouse leaves the window, and was last seen inside the picture. The view has to scroll. In a window that lost the keys it must not.
  const Where = (): Promise<unknown> => page.evaluate('[keyboard.MouseX, keyboard.MouseY]')
  await page.mouse.move(500, 60)
  // Firefox tells the place too, but not when Playwright moves the mouse.
  if (name === 'firefox') await page.evaluate(`document.documentElement.dispatchEvent(new MouseEvent('mouseleave', { clientX: 500, clientY: -20 }))`)
  else await page.mouse.move(500, -20)
  assert.deepEqual(await Where(), [320, 0])
  await page.evaluate(`document.hasFocus = () => false; dispatchEvent(new Event('blur'))`)
  assert.deepEqual(await Where(), [320, 1])

  // On a Mac cmd+S is no S, and nobody says when it was let go. On a French keyboard the A lies where others have the Q.
  const Key = (type: string, key: string, code: string, keyCode: number, modifiers = {}): Promise<void> =>
    page.evaluate(([type, init]) => void dispatchEvent(new KeyboardEvent(type, init)), [type, { key, code, keyCode, ...modifiers }] as const)
  await Key('keydown', 'Meta', 'MetaLeft', 91, { metaKey: true })
  await Key('keydown', 's', 'KeyS', 83, { metaKey: true })
  await Key('keyup', 'Meta', 'MetaLeft', 91)
  await Key('keydown', 'a', 'KeyQ', 65)
  assert.deepEqual(await Read(), [[4, 'a']])
  assert.deepEqual(await page.evaluate('[...keyboard.Held]'), [4])
  // On Linux a key says of itself that it is held when it is let go.
  await Key('keyup', 'a', 'KeyQ', 65)
  await Key('keydown', 'Control', 'ControlLeft', 17, { ctrlKey: true })
  await Key('keyup', 'Control', 'ControlLeft', 17, { ctrlKey: true })
  assert.deepEqual(await page.evaluate('[...keyboard.Held]'), [])
})

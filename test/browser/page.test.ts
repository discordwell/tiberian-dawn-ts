// The page in real browsers, with the game's files out of the folder TD_DATA. The images of the two discs, GDI95.ISO and NOD95.ISO, are in the folder TD_DISCS.
// Needs Playwright's browsers too. What is missing is skipped.

import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { after, before } from 'node:test'
import type { Browser, Page } from 'playwright'
import { Serve } from '../../tools/page.ts'
import { Start_Browsers, Test } from './browsers.ts'

const data = process.env.TD_DATA
const skip = data === undefined && 'TD_DATA names no folder with the game’s files'
const discs = ['GDI95.ISO', 'NOD95.ISO'].map((name) => join(process.env.TD_DISCS ?? '', name))
const no_discs = !discs.every((disc) => existsSync(disc)) && 'TD_DISCS names no folder with the images of the discs'

if (!skip || !no_discs) Start_Browsers()
let server: Awaited<ReturnType<typeof Serve>>
before(async () => {
  if (data !== undefined) server = await Serve(0, data)
})
after(() => void server?.close())

const Address = (own = server): string => `http://localhost:${(own.address() as AddressInfo).port}/`

/** Whether this stands in the dialog that is open: one of the page, or one of the game, whose words and controls lie unseen over the canvas. */
const Dialog = (text: string): string => `(document.querySelector('dialog') ?? document.querySelector('#controls'))?.textContent.includes(${JSON.stringify(text)})`
const MENU = 'Start New Game'

/** Clicks on a button where it is seen. With the time of the page standing still, the game shows it and takes the click all the same. */
async function Click(page: Page, name: string): Promise<void> {
  const Go_On = (): Promise<unknown> => page.evaluate('for (let i = 0; i < 3; i++) loop.Step()')
  await Go_On()
  const box = (await page.getByRole('button', { name, exact: true }).boundingBox())!
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
  await Go_On()
}

/** Chooses a line of a list. */
async function Choose(page: Page, list: string, line: string): Promise<void> {
  await page.getByRole('listbox', { name: list }).selectOption({ label: line })
  await page.evaluate('loop.Step()')
}

/** Goes to the mission in the list of all of them, but does not start it. */
async function Choose_Mission(page: Page, mission: string): Promise<void> {
  await Click(page, 'Choose a Mission')
  await page.waitForFunction(Dialog('Hard'))
  await Choose(page, 'Choose a Mission', mission)
}

/** Lets the time of the page go by, until `done` is true. Whoever waits for it gets a turn now and then. */
async function Pass(page: Page, done: string): Promise<void> {
  const reached = await page.evaluate(`(async () => {
    for (let i = 0; i < 20000; i++) {
      if (${done}) return true
      loop.Step()
      if (i % 5 === 0) await new Promise((resolve) => setTimeout(resolve))
    }
  })()`)
  assert.ok(reached, `never came: ${done}`)
}

/** Until a dialog is there, or a film. */
const Something = `window.loop && document.body.classList.contains('playing')`

/** Ends the film with the logo, and whatever else comes before the menu. */
async function To_Menu(page: Page): Promise<void> {
  while (!(await page.evaluate(Dialog(MENU)))) {
    await page.keyboard.press('Escape')
    await page.waitForTimeout(200)
  }
}

/** Opens the menu. */
async function Open(page: Page): Promise<void> {
  page.on('pageerror', (error) => assert.fail(error))
  await page.goto(Address())
  await page.waitForFunction(Something)
  await To_Menu(page)
}

/** Starts a mission without its films, with the smallest seed. From then on the time of the game goes by only in Pass. */
async function Start(browser: Browser, mission: string, page?: Page): Promise<Page> {
  page ??= await browser.newPage({ viewport: { width: 1300, height: 860 } })
  await Open(page)
  await Choose_Mission(page, mission)
  await page.evaluate('Math.random = () => 0; window.film = folder.Film; folder.Film = () => null; loop.Advance = () => true')
  await Click(page, 'OK')
  await Pass(page, Dialog('Mission Objective'))
  await Click(page, 'OK')
  await Pass(page, 'loop.IsRunning')
  return page
}

/** Opens the options in a mission. */
async function Options(page: Page): Promise<void> {
  await page.keyboard.press('Escape')
  await Pass(page, Dialog('Game Controls'))
}

/** Wins, and writes a name behind the score. */
async function Win(page: Page): Promise<void> {
  await page.evaluate('Engine.G.PlayerWins = true')
  await Pass(page, 'Engine.G.Waits === "won"')
  await page.evaluate('window.since = loop.TickCount')
  await Pass(page, 'loop.TickCount > since + 2000') // The announcement, and the score counts up.
  await page.keyboard.type('Me')
  await page.keyboard.press('Enter')
}

/** Clicks behind the first mission of GDI, on Estonia as soon as the map is there, until `done` is true. */
async function To_Estonia(page: Page, done: string): Promise<void> {
  const box = (await page.locator('canvas').boundingBox())!
  for (let tries = 0; !(await page.evaluate(done)); tries++) {
    assert.ok(tries < 200, `never came: ${done}`)
    await page.mouse.click(box.x + (box.width * (380 + 12 * (tries % 6))) / 640, box.y + (box.height * (20 + 8 * (Math.floor(tries / 6) % 5))) / 400)
    await page.evaluate('(async () => { for (let i = 0; i < 100; i++) { loop.Step(); if (i % 10 === 0) await new Promise((resolve) => setTimeout(resolve)) } })()')
  }
}

/** Closes the tab as a player does, whom the browser asks whether he means it. */
async function Close(page: Page): Promise<void> {
  page.on('dialog', (dialog) => dialog.accept())
  const closed = page.waitForEvent('close')
  await page.close({ runBeforeUnload: true })
  await closed
}

/** Loads the only game that is there. It has saved itself. Its time goes by only in Pass. */
async function Load(page: Page): Promise<void> {
  await Open(page)
  await Click(page, 'Load Mission')
  await page.waitForFunction(Dialog('[AUTOSAVE] GDI 1'))
  assert.equal(await page.getByRole('listbox').locator('option').count(), 1)
  await page.evaluate('loop.Advance = () => true')
  await Click(page, 'Load')
}

Test('the first start shows the introduction and then lets the player choose his side, and the next one shows the logo', skip, async (browser) => {
  const page = await browser.newPage({ viewport: { width: 1300, height: 860 } })
  // Notes which films play, by the colours that each asks for. The introduction lasts two minutes. In its place comes a film of two seconds.
  await page.addInitScript(`Object.defineProperty(window, 'folder', { set(folder) {
    const Film = folder.Film.bind(folder)
    window.films = []
    folder.Film = (name) => {
      if (name.endsWith('.VQP')) films.push(name)
      return Film(name.replace('INTRO2', 'NOD1PRE'))
    }
  } })`)
  const Begin = async (): Promise<void> => {
    await page.waitForFunction(Something)
    await page.waitForFunction(`films.length > 0 || ${Dialog('before the first click')}`)
    if (await page.evaluate('films.length === 0')) await Click(page, 'Start')
    await page.waitForFunction('films.length > 0')
  }
  await page.goto(Address())
  await Begin()
  await page.waitForFunction('loop.IsPointing')
  assert.deepEqual(await page.evaluate('films'), ['INTRO2.VQP'])
  await page.reload()
  await Begin()
  assert.deepEqual(await page.evaluate('films'), ['LOGO.VQP'])
  await To_Menu(page)
  await page.close()
})

Test('behind a mission that is won come the score and the map, where the page may be closed, and then the next mission', skip, async (browser) => {
  const context = await browser.newContext({ viewport: { width: 1300, height: 860 } })
  let page = await Start(browser, 'GDI 1', await context.newPage())
  await Pass(page, 'Engine.Frame > 100')
  await Win(page)
  await To_Estonia(page, 'localStorage["tiberian-dawn-ts fame"]')
  const Names = (): Promise<string[]> => page.evaluate('JSON.parse(localStorage["tiberian-dawn-ts fame"]).map((fame) => fame.name.trim())')
  const names = await Names()
  assert.equal(names[0], 'ME')
  await Pass(page, 'Engine.G.Waits === "scored" && loop.IsPointing')
  await page.waitForTimeout(1000) // It saves once a second at most.
  await Close(page)

  // Its score came once more, and stood twice in the list.
  page = await context.newPage()
  await Load(page)
  await page.evaluate('folder.Film = () => null')
  await Pass(page, 'Engine.G.Waits === "scored" && loop.IsPointing')
  await To_Estonia(page, Dialog('Mission Objective'))
  assert.equal(await page.evaluate('Engine.G.ScenarioName'), 'SCG02EA')
  assert.deepEqual(await Names(), names)
  await context.close()
})

Test('a mission that is lost starts again', skip, async (browser) => {
  const page = await Start(browser, 'Nod 1')
  await page.evaluate('Engine.G.PlayerLoses = true')
  await Pass(page, Dialog('replay this mission'))
  await Click(page, 'Yes')
  await Pass(page, 'loop.IsRunning && Engine.Frame > 20')
  assert.deepEqual(await page.evaluate('[Engine.G.ScenarioName, Engine.G.Waits]'), ['SCB01EA', ''])
  await page.close()
})

Test('before the dinosaurs the player chooses the side, and the scientists are those of that side', skip, async (browser) => {
  const page = await browser.newPage({ viewport: { width: 1300, height: 860 } })
  await Open(page)
  await Choose_Mission(page, 'Dinosaurs 1')
  await page.evaluate('folder.Film = () => null; loop.Advance = () => true')
  await Click(page, 'OK')
  await Pass(page, `loop.IsPointing && !${Dialog('Choose a Mission')}`)
  const box = (await page.locator('canvas').boundingBox())!
  await page.mouse.click(box.x + box.width * 0.7, box.y + box.height / 2)
  await Pass(page, Dialog('Mission Objective'))
  assert.deepEqual(await page.evaluate('[Engine.G.ScenarioName, Engine.G.PlayerPtr.ActLike === Engine.HOUSE_BAD]'), ['SCJ01EA', true])
  await page.close()
})

Test('a mission that begins anew shows its film again', skip, async (browser) => {
  const page = await Start(browser, 'GDI 1')
  await page.evaluate('folder.Film = film')
  await Options(page)
  await Click(page, 'Abort Mission')
  await Click(page, 'Restart')
  await Pass(page, Dialog('Mission is restarting'))
  await Pass(page, '!loop.IsRunning && loop.TickCount > (window.since ??= loop.TickCount) + 120') // The map would be there after 90.
  await page.keyboard.press('Escape')
  await Pass(page, 'loop.IsRunning')
  await page.close()
})

Test('a skirmish is won and counts in the score, the next one is given up, and the third one left', skip, async (browser) => {
  const page = await browser.newPage({ viewport: { width: 1300, height: 860 } })
  await Open(page)
  await Click(page, 'Skirmish')
  const Value = (name: string): Promise<string> => page.getByRole('slider', { name }).inputValue()
  await page.waitForFunction(`document.querySelector('#controls input[aria-label^="Unit"]')`)
  await page.getByRole('textbox', { name: 'Your Name:' }).fill('Jörg')
  await Choose(page, 'Scenarios', 'LOST ARENA')
  await Click(page, 'NOD')
  await page.getByRole('slider', { name: 'AI Players:' }).fill('4')
  assert.equal(await Value('Unit Count:'), '5')
  await Click(page, 'Bases On')
  assert.equal(await Value('Unit Count:'), '25')
  await Click(page, 'Bases Off')
  await page.evaluate('Math.random = () => 0; loop.Advance = () => true')

  const Play = async (): Promise<void> => {
    await Click(page, 'OK')
    await Pass(page, 'loop.IsRunning && Engine.Frame > 20')
  }
  /** Past the announcement and the score, with a click now and then. */
  const To_Dialog = async (): Promise<void> => {
    await Pass(page, '!loop.IsRunning')
    const box = (await page.locator('canvas').boundingBox())!
    for (let tries = 0; !(await page.evaluate(`!!document.querySelector('#controls input[aria-label^="Unit"]')`)); tries++) {
      assert.ok(tries < 100, 'the dialog never came back')
      await page.evaluate('(async () => { for (let i = 0; i < 100; i++) { loop.Step(); if (i % 10 === 0) await new Promise((resolve) => setTimeout(resolve)) } })()')
      await page.mouse.click(box.x + 2, box.y + 2) // Where the dialog has nothing.
    }
  }
  const Score = (): Promise<unknown> => page.evaluate('[Engine.MPlayerScore[0].Name, Engine.MPlayerScore[0].Wins, Engine.G.MPlayerCurGame]')

  await Play()
  assert.deepEqual(await page.evaluate('[Engine.G.ScenarioName, Engine.G.PlayerPtr.ActLike, Engine.G.MPlayerMax, Engine.G.MPlayerUnitCount]'), ['SCM03EA', 1, 6, 6])
  await page.evaluate('for (const house of Engine.Houses.ActivePointers) if (house.Class.House >= Engine.HOUSE_MULTI1 && !house.IsHuman) house.Blowup_All()')
  await To_Dialog()
  assert.deepEqual(await Score(), ['Jorg', 1, 1])

  assert.equal(await Value('AI Players:'), '4')
  await Play()
  await Options(page)
  await Click(page, 'Resign Game')
  await Pass(page, Dialog('to surrender'))
  await Click(page, 'OK')
  await To_Dialog()
  assert.deepEqual(await Score(), ['Jorg', 1, 2])

  await Play()
  await Options(page)
  await Click(page, 'Abort Mission')
  await Pass(page, Dialog('abort the mission'))
  await Click(page, 'Yes')
  await To_Dialog()
  assert.deepEqual(await Score(), ['Jorg', 1, 2])
  await Click(page, 'Cancel')
  await Pass(page, Dialog(MENU))
  await page.close()
})

Test('after an error in the game it goes on from where it was saved, or back to the menu', skip, async (browser) => {
  const page = await Start(browser, 'GDI 1')
  // Until the next tick, in which the engine throws. The time goes by as when somebody plays.
  const Break = async (): Promise<void> => {
    await page.evaluate(`Engine.Logic.AI = () => { delete Engine.Logic.AI; throw new Error('made up') }; loop.Advance = () => { loop.Step(); return true }`)
    await page.waitForSelector('dialog:has-text("The game stopped")')
  }
  await Pass(page, 'Engine.Frame > 100')
  await Break()
  assert.match((await page.locator('dialog').textContent())!, /SCG01EA, seed 1, tick \d+\s+Error: made up/)
  await page.click('dialog >> text=/Go on from .* ago/')
  await page.waitForFunction('Engine.Frame > 20')
  assert.ok((await page.evaluate<number>('Engine.Frame')) < 100) // It began again where it was saved: at the start of the mission.

  await Break()
  await page.click('dialog >> text=Leave the game')
  await page.waitForFunction(Dialog(MENU))
  assert.equal(await page.evaluate('Engine.G.GameActive'), false)
  await page.close()
})

Test('sound and colours are at the next start as the player left them', skip, async (browser) => {
  const page = await Start(browser, 'GDI 1')
  await Options(page)
  await Click(page, 'Game Controls')
  await Click(page, 'Visual Controls')
  for (const name of ['BRIGHTNESS:', 'COLOR:', 'CONTRAST:', 'TINT:']) await page.getByRole('slider', { name }).fill('10')
  await Pass(page, 'Engine.Options.Get_Tint() === 10')
  await Click(page, 'Game Controls')
  await Click(page, 'Sound Controls')
  await page.getByRole('slider', { name: 'Sound volume:' }).fill('10')
  await Pass(page, 'Engine.Options.Volume === 10')
  await Click(page, 'Options Menu')
  await Click(page, 'Abort Mission')
  await Click(page, 'Abort')
  await Pass(page, Dialog(MENU))
  await page.reload()
  await page.waitForFunction('window.Engine')
  const values = ['Volume', 'Get_Brightness()', 'Get_Color()', 'Get_Contrast()', 'Get_Tint()'].map((name) => `Engine.Options.${name}`)
  assert.deepEqual(await page.evaluate(`[${values}]`), [10, 10, 10, 10, 10])
  await page.close()
})

Test('whoever has no mouse gets through the options with the arrow keys, and with Tab to what these do not reach', skip, async (browser, name) => {
  const page = await Start(browser, 'GDI 1')
  const Press = async (...keys: string[]): Promise<void> => {
    for (const key of keys) {
      await page.keyboard.press(key)
      await page.evaluate('for (let i = 0; i < 3; i++) loop.Step()')
    }
  }
  await Options(page)
  await Press('ArrowUp', 'ArrowUp', 'ArrowUp', 'Enter')
  await Pass(page, Dialog('Visual Controls'))
  await Press('ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter')
  await Pass(page, Dialog('SHUFFLE'))
  const before = await page.evaluate<number>('Engine.Options.Volume')
  for (let tries = 0; (await page.evaluate('document.activeElement.ariaLabel')) !== 'Sound volume:'; tries++) {
    assert.ok(tries < 20, 'Tab never came to the slider')
    await Press(name === 'webkit' ? 'Alt+Tab' : 'Tab') // Safari goes to all of them only with Alt, unless its settings say otherwise.
  }
  await Press('ArrowLeft')
  assert.equal(await page.evaluate('Engine.Options.Volume'), before - 1)
  await Press('Escape', 'Escape')
  await Pass(page, 'loop.IsRunning')
  await page.close()
})

// On an iPhone nothing in the menu could be touched.
Test('a finger opens a dialog, and brings up the keyboard for a line of text', skip, async (browser, name, test) => {
  if (name === 'firefox') return test.skip('Playwright’s Firefox is no phone')
  const context = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true })
  const page = await context.newPage()
  await Open(page)
  const Touch = async (role: 'button' | 'textbox', name: string): Promise<void> => {
    const box = (await page.getByRole(role, { name, exact: true }).boundingBox())!
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2)
  }
  await Touch('button', 'Skirmish')
  await page.waitForFunction(Dialog('LOST ARENA'))
  await Touch('textbox', 'Your Name:')
  await page.waitForFunction(`document.activeElement.ariaLabel === 'Your Name:'`)
  await context.close()
})

Test('a closed tab has saved its game by itself, and it goes on at the same tick', skip, async (browser) => {
  const context = await browser.newContext({ viewport: { width: 1300, height: 860 } })
  const page = await Start(browser, 'GDI 1', await context.newPage())
  await page.waitForTimeout(1000) // It saves once a second at most.
  await page.evaluate('while (Engine.Frame < 200) loop.Step()')
  await Close(page)

  const other = await context.newPage()
  await Load(other)
  await Pass(other, 'loop.IsRunning')
  assert.equal(await other.evaluate('Engine.Frame'), 200)
  await context.close()
})

Test('the images of both discs give the whole game with its films, and the browser keeps all but the films', no_discs, async (browser) => {
  const own = await Serve(0, null)
  const page = await browser.newPage()
  const Says = (text: string) => page.waitForSelector(`dialog:has-text("${text}")`, { timeout: 120_000 })
  const Add = (disc: string): Promise<void> => page.locator('dialog label:has-text("Files") input').setInputFiles(disc)
  /** The second mission of each side. */
  const Missions = async (): Promise<string[]> => {
    await Click(page, 'Choose a Mission')
    await page.waitForFunction(Dialog('Hard'))
    const all = await page.getByRole('listbox').locator('option').allTextContents()
    await Click(page, 'Cancel')
    await page.waitForFunction(Dialog(MENU))
    return all.filter((name) => /^(GDI|Nod) 2$/.test(name))
  }
  const To_Files = async (): Promise<void> => {
    await Click(page, 'Options')
    await page.waitForFunction(Dialog('Game Files'))
    await Click(page, 'Game Files')
  }
  try {
    await page.goto(Address(own))
    await Add(discs[0]!)
    await Says('those of the GDI disc')
    await Says('The game: complete')
    await page.click('text=Use these')
    await To_Menu(page)
    assert.deepEqual(await Missions(), ['GDI 2'])
    const Saved = (): Promise<number> => page.evaluate(`Engine.Main_Game('SCG02EA', 1), Engine.Save_Game().length`)
    const saved = await Saved()
    // Not the German texts that lie on the disc too.
    assert.match(await page.evaluate('Engine.Text_String(Engine.TXT_SCENARIO_WON)'), /^accomplished/i)

    await To_Files()
    await Add(discs[1]!)
    await Says('those of both discs')
    await page.click('dialog >> text=Back')
    await To_Menu(page)
    assert.deepEqual(await Missions(), ['GDI 2', 'Nod 2'])
    // It was eight times as large, with pictures of the files as they were before. For that no browser has room when the tab closes.
    assert.ok((await Saved()) < 2 * saved)

    await page.reload()
    await To_Menu(page)
    assert.deepEqual(await Missions(), ['GDI 2', 'Nod 2'])
    await To_Files()
    await Says('Films: none')
  } finally {
    await page.close()
    own.close()
  }
})

// It went on with an empty map.
Test('a campaign asks for the other disc before the first mission that is not on this one', no_discs, async (browser) => {
  const own = await Serve(0, null)
  const page = await browser.newPage({ viewport: { width: 1300, height: 860 } })
  const Add = (disc: string): Promise<void> => page.locator('dialog label:has-text("Files") input').setInputFiles(disc)
  try {
    await page.goto(Address(own))
    await Add(discs[1]!)
    await page.waitForSelector('dialog:has-text("The game: complete")', { timeout: 120_000 })
    await page.click('text=Use these')
    await To_Menu(page)
    await Choose_Mission(page, 'GDI 1')
    await page.evaluate('folder.Film = () => null; loop.Advance = () => true')
    await Click(page, 'OK')
    await Pass(page, Dialog('Mission Objective'))
    await Click(page, 'OK')
    await Pass(page, 'Engine.Frame > 20')
    await Win(page)
    await To_Estonia(page, Dialog('insert CD 1 (GDI)'))
    await Click(page, 'OK')
    await Add(discs[0]!)
    await page.waitForSelector('dialog:has-text("Nothing has to be chosen again") >> text=/The game: complete/', { timeout: 120_000 })
    await page.click('dialog >> text=Back')
    await Pass(page, Dialog('Mission Objective'))
    assert.deepEqual(await page.evaluate('[Engine.G.ScenarioName, Engine.G.Scenario, Engine.Units.Count() > 0]'), ['SCG02EA', 2, true])
  } finally {
    await page.close()
    own.close()
  }
})

// The page stood at "Loading" for half a minute.
Test('a file of which a part is missing, as while it is copied, is named and left out', skip, async (browser) => {
  const folder = mkdtempSync(join(tmpdir(), 'cut-'))
  const own = await Serve(0, folder)
  const page = await browser.newPage()
  try {
    for (const name of readdirSync(data!)) if (name !== 'MOVIES.MIX') symlinkSync(resolve(data!, name), join(folder, name))
    writeFileSync(join(folder, 'MOVIES.MIX'), Uint8Array.of(1, 0, 0, 0, 16, 0, ...new Uint8Array(1000))) // One film, and a megabyte of it.
    await page.goto(Address(own))
    await page.waitForSelector('dialog >> text=/MOVIES.MIX is not whole/', { timeout: 10_000 })
    await page.click('dialog >> text=Go on')

    unlinkSync(join(folder, 'CONQUER.MIX'))
    writeFileSync(join(folder, 'CONQUER.MIX'), readFileSync(join(data!, 'CONQUER.MIX')).subarray(0, 1 << 20))
    await page.goto(Address(own))
    await page.waitForSelector('dialog >> text=/still missing CONQUER.MIX[^]*CONQUER.MIX is not whole/', { timeout: 10_000 })
  } finally {
    await page.close()
    own.close()
    rmSync(folder, { recursive: true })
  }
})

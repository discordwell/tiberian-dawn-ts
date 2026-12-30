// The browsers that the tests of the page run in. BROWSERS=firefox,webkit names some of them; without it, it is every one that Playwright has installed:
//   npx playwright install --with-deps chromium firefox webkit

import { existsSync } from 'node:fs'
import { after, before, test, type TestContext } from 'node:test'
import type { Browser, LaunchOptions } from 'playwright'

export type BrowserName = 'chromium' | 'firefox' | 'webkit'
const All: readonly BrowserName[] = ['chromium', 'firefox', 'webkit']

const playwright = await import('playwright').catch(() => null)
const wanted = process.env.BROWSERS?.split(',')
for (const name of wanted ?? []) if (!All.some((known) => known === name)) throw new Error(`BROWSERS names ${name}, which is none of ${All.join(', ')}`)
const names = playwright === null ? [] : All.filter((name) => wanted?.includes(name) ?? existsSync(playwright[name].executablePath()))
const browsers = new Map<BrowserName, Browser>()

/** Starts each browser before the tests of a file, and ends it behind them. */
export function Start_Browsers(options: Partial<Record<BrowserName, LaunchOptions>> = {}): void {
  before(async () => {
    for (const name of names) browsers.set(name, await playwright![name].launch(options[name]))
  })
  after(async () => {
    for (const browser of browsers.values()) await browser.close()
  })
}

/** A test that runs in each browser. `skip` says why it does not run at all. */
export function Test(title: string, skip: string | false, run: (browser: Browser, name: BrowserName, context: TestContext) => Promise<void>): void {
  if (names.length === 0) test(title, { skip: 'Playwright has no browser installed' }, () => {})
  for (const name of names) test(`${name}: ${title}`, { skip }, (context) => run(browsers.get(name)!, name, context))
}

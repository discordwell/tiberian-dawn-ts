// What single missions ask of the general, beyond beating everybody: missions/SCB01EA.ts for the mission SCB01EA. judge/README.md says how to write one.

import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import type { General } from './general.ts'

/** It runs from one `yield` to the next in each tick. */
export type Script = Generator<void, void, void>

const folder = join(import.meta.dirname, 'missions')
export const SCRIPTS: Record<string, (g: General) => Script> = Object.fromEntries(
  await Promise.all(readdirSync(folder).map(async (file) => [file.slice(0, -'.ts'.length), (await import(join(folder, file))).default])),
)

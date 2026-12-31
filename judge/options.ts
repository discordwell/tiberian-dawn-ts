// The command line that the original and the port share: SCG01EA -seed 1 -difficulty 1 -ticks 5000 and so on.

import { readFileSync } from 'node:fs'
import { parseOrders, SKIRMISH, type Run } from './format.ts'
import { Dice } from './plays/dice.ts'

/** Reads it, with the options in `more` as they are. */
export function parseRun(args: readonly string[], ...more: string[]): { run: Run; data: string; rest: Record<string, string> } {
  const run: Run = { mission: 'SCG01EA', seed: 1, difficulty: 1, ticks: 5000, orders: [] }
  let data = process.env.TD_DATA ?? 'data'
  const rest: Record<string, string> = {}
  for (let i = 0; i < args.length; i++) {
    const option = args[i]!
    if (!option.startsWith('-')) run.mission = option
    else {
      const value = args[++i]
      if (value === undefined) throw new Error(`${option} has no value`)
      if (option === '-seed') run.seed = Number(value)
      else if (option === '-difficulty') run.difficulty = Number(value)
      else if (option === '-ticks') run.ticks = Number(value)
      else if (option === '-orders') run.orders = parseOrders(readFileSync(value, 'utf8'))
      else if (option === '-skirmish') run.skirmish = parseSettings(value)
      else if (option === '-data') data = value
      else if (more.includes(option.slice(1))) rest[option.slice(1)] = value
      else throw new Error(`unknown option ${option}`)
    }
  }
  return { run, data, rest }
}

function parseSettings(text: string): number[] {
  const settings = text.trim().split(/\s+/).map(Number)
  if (![SKIRMISH.length, SKIRMISH.length + 1].includes(settings.length) || !settings.every(Number.isInteger)) throw new Error(`a skirmish takes: ${SKIRMISH.join(' ')}, all numbers`)
  return settings
}

/**
 * Settings for a skirmish on this map, within what the original's dialog allows. Ten seeds in a row have 1 to 5 computers, each with bases and without. The rest
 * is chance.
 */
export function randomSettings(map: string, seed: number): string {
  const dice = new Dice(seed * 1000 + Number(map.slice(3, 5)))
  const bases = Math.floor(seed / 5) % 2
  const [least, most] = bases ? [0, 12] : [1, 50]
  const values: Record<(typeof SKIRMISH)[number], number> = {
    Side: dice.below(2),
    Color: dice.below(6),
    Credits: dice.pick([3000, 5000, 9999]),
    Bases: bases,
    Tiberium: dice.below(2),
    Crates: dice.below(2),
    Units: dice.pick([least, (least + most) >> 1, most, least + dice.below(most - least + 1)]),
    Level: dice.pick([7, 7, 1 + dice.below(7)]),
    Computers: 1 + (seed % 5),
  }
  return SKIRMISH.map((name) => values[name]).join(' ')
}

// The command line that the original and the port share: SCG01EA -seed 1 -difficulty 1 -ticks 5000 and so on.

import { readFileSync } from 'node:fs'
import { parseOrders, type Run } from './format.ts'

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
      else if (option === '-data') data = value
      else if (more.includes(option.slice(1))) rest[option.slice(1)] = value
      else throw new Error(`unknown option ${option}`)
    }
  }
  return { run, data, rest }
}

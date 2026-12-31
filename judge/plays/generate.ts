// Lets a player play a mission in the port and writes down his orders. It takes the options of judge/port.ts, and
//
//   node judge/plays/generate.ts SCG01EA -ticks 10000 -player 7 -out orders.txt
//
//   -plan chance|wild|tinker|win|lose|quit    what he is after (chance)
//   -player n                his seed. -seed is the one of the game
//   -watch n                 says every n ticks how it goes
//   -play FILE -after n      gives the orders of this play again for the first n ticks, but none that no person could give. Then the player takes over
//   -clicks FILE             somebody else's mouse and keys, at the same time: see clicks-port.ts
//   -script FILE             what the general does beside beating everybody: `export default function* (g: General): Script`, in place of the one in missions/
//   -look "x y x y"          shows this part of the map at the end, or all of it with "all", and then the triggers and teams of the mission too.
//                            -plan nothing leaves the orders of the file alone
//
//   -next n -save FILE       behind a won mission he goes on to the next one of the campaign, by the n-th country of the map (the order NEXT), and the game is saved as that begins
//   -load FILE               the next mission from there. -out then gets the whole campaign so far. `-seed` and `-difficulty` are those of its first mission
//
// When he wants to win or lose, the play ends with the mission, and -ticks is only the longest that he gets.

import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import * as td from '../../src/engine/all.ts'
import { Give_Order, Main_Loop, Open_Folder, Start_Mission } from '../../src/engine/index.ts'
import { Clicks } from '../clicks-port.ts'
import { parseOrders } from '../format.ts'
import { fame, next as go_on } from '../next.ts'
import { parseRun } from '../options.ts'
import { impossible } from '../possible.ts'
import { General } from './general.ts'
import { Hands, type Mine } from './hands.ts'
import { look, rules } from './look.ts'
import { Loser, Quitter } from './loser.ts'
import { SCRIPTS } from './missions.ts'
import { nameOf, Player } from './player.ts'
import { RandomPlayer } from './random.ts'
import { Tinkerer, WildPlayer } from './wild.ts'

const PLANS: Record<string, new (hands: Hands, seed: number, mission: string) => Player> = { chance: RandomPlayer, wild: WildPlayer, tinker: Tinkerer, win: General, lose: Loser, quit: Quitter, nothing: Player }

const { run, data, rest } = parseRun(process.argv.slice(2), 'player', 'plan', 'watch', 'out', 'play', 'after', 'clicks', 'script', 'look', 'next', 'save', 'load')
const { player: seed = '1', plan = 'chance', watch, out, script, look: box } = rest
const Plan = PLANS[plan]
if (out === undefined || Plan === undefined) throw new Error('where shall the orders go (-out), and which plan is it?')
interface Campaign {
  run: { mission: string; seed: number; difficulty: number }
  lines: string[]
  fame: typeof fame
  game: string
}
const campaign = rest.load === undefined ? null : (JSON.parse(readFileSync(rest.load, 'utf8')) as Campaign)
if (campaign !== null) Object.assign(run, campaign.run)
// With a mouse the clock counts, and the flash of a nuclear explosion takes its time
const shown = rest.clicks === undefined ? null : new (await import('../picture-port.ts')).Shown({})
Open_Folder(data)
Start_Mission(run.mission, run.seed, run.difficulty, run.skirmish)
if (rest.clicks === undefined) td.Keyboard.MouseY = 8 // as in port.ts
shown?.start()
const clicks = rest.clicks === undefined ? null : new Clicks(rest.clicks, undefined)

const text = rest.play === undefined ? '' : readFileSync(rest.play, 'utf8')
if (text !== '' && !text.startsWith(`# ${run.mission} -seed ${run.seed} -difficulty ${run.difficulty} `)) throw new Error(`that is another game: ${text.split('\n', 1)[0]}`)
const after = Number(rest.after ?? (text === '' ? 0 : run.ticks))
const given = parseOrders(text).filter((order) => order.tick < after)
const written = text.split('\n').filter((line) => /^\d/.test(line))

const { G } = td
const hands = new Hands()
let left_out = 0
let player = new Player(hands, 0)
const names = (list: readonly Mine[]) => {
  const count = new Map<string, number>()
  for (const object of list) count.set(nameOf(object), (count.get(nameOf(object)) ?? 0) + 1)
  return [...count].map(([name, number]) => (number > 1 ? `${number} ${name}` : name)).join(' ')
}
let failure: unknown = null
let end = ''
let tick = 0
if (campaign !== null) {
  td.Load_Game(campaign.game)
  hands.lines.push(...campaign.lines)
  fame.splice(0, Infinity, ...campaign.fame)
  tick = hands.began = td.Frame + 1
}
if (script !== undefined) SCRIPTS[G.ScenarioName] = (await import(resolve(script))).default
const longest = tick + run.ticks
try {
  for (; tick < longest && end === ''; tick++) {
    if (tick === Math.max(after, hands.began)) player = new Plan(hands, Number(seed), G.ScenarioName)
    let choice: number | null = null
    if (watch !== undefined && tick % Number(watch) === 0) {
      console.log(`${tick}: money ${player.house.Available_Money()} power ${player.house.Power}/${player.house.Drain} men ${names(player.men)} base ${names(player.buildings)}`)
      console.log(`    against ${names(player.foes)}`)
    }
    Main_Loop(
      () => {
        clicks?.begin()
        for (; given[0]?.tick === tick; given.shift()) {
          const line = written.shift()!
          if (given[0].type === 'NEXT') {
            hands.lines.push(line)
            choice = given[0].values[0]!
            continue
          }
          if (impossible(given[0].type, given[0].values) !== null) {
            left_out++
            continue
          }
          hands.lines.push(line)
          Give_Order(given[0].type, given[0].values)
        }
        player.think()
      },
      () => {
        clicks?.tick()
        shown?.behind(tick)
        if (choice !== null) return
        if (G.PlayerWins && rest.next !== undefined) {
          choice = Number(rest.next)
          hands.lines.push(`${tick} NEXT ${choice}`)
          end = 'over'
          return
        }
        if (!['chance', 'wild', 'tinker'].includes(plan)) end = G.PlayerWins ? 'won' : G.PlayerLoses ? 'lost' : ''
        G.PlayerWins = G.PlayerLoses = G.PlayerRestarts = false
        G.SpecialDialog = td.SDLG_NONE // the options, which nobody can close
      },
    )
    if (choice === null) {
      clicks?.wait(() => shown?.cycle())
      continue
    }
    go_on(choice)
    player = new Player(hands, 0)
    hands.began = tick + 1
    if (!G.GameActive) end = 'over'
    else if (end !== '' && rest.save !== undefined) {
      const { mission, seed, difficulty } = run
      const kept: Campaign = { run: { mission, seed, difficulty }, lines: hands.lines, fame, game: td.Save_Game() }
      writeFileSync(rest.save, JSON.stringify(kept))
    }
  }
} catch (error) {
  // The orders up to here still lead both sides to the place
  failure = error
}
const skirmish = run.skirmish ? ` -skirmish "${run.skirmish.join(' ')}"` : ''
const line = `${run.mission} -seed ${run.seed} -difficulty ${run.difficulty}${skirmish} -ticks ${tick}${end && ` ${end}`}`
writeFileSync(out, [`# ${line}`, ...hands.lines, ''].join('\n'))
console.log(line, `${hands.lines.length} orders${left_out ? `, ${left_out} left out that nobody could give` : ''}`)
if (box === 'all') rules()
if (box !== undefined) look(player, box === 'all' ? [] : box.split(' ').map(Number))
if (failure !== null) {
  console.error(`the port stopped at tick ${td.Frame}:`, failure)
  process.exitCode = 1
}

// Builds the page into dist/, or serves it while somebody works on it.
//
//   node tools/page.ts                    writes dist/, which any web server can hand out. The player chooses the game's files from their own disk
//   node tools/page.ts --serve 8000       serves it on this machine, and builds it anew at each load
//     --files ADDRESS                     takes the game's files from there: a folder with an index.json, which is a list of their names
//     --data FOLDER                       with --serve: hands them out of a folder of this machine, which may be a disc or hold the images of both

import { build, type BuildOptions } from 'esbuild'
import { execFileSync } from 'node:child_process'
import { cpSync, createReadStream, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http'
import { join, sep } from 'node:path'
import { pipeline } from 'node:stream'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'

const Root = fileURLToPath(new URL('..', import.meta.url))
const Page = join(Root, 'src/browser/page')
const NOTICE = `/* The engine of Command & Conquer (1995), Copyright 2025 Electronic Arts Inc., translated to TypeScript and changed.
   GNU General Public License v3 with additional terms: see LICENSE.md. Not made or supported by Electronic Arts. */`

const Settings = (files: string, development: boolean): BuildOptions => ({
  entryPoints: [join(Page, 'main.ts')], bundle: true, format: 'esm', target: 'es2022', legalComments: 'none', banner: { js: NOTICE },
  define: { FILES_ADDRESS: JSON.stringify(files), DEVELOPMENT: String(development), VERSION: JSON.stringify(Version()) },
})

/** The commit, with a plus when something was changed since. The menu shows it where the original has its number. */
function Version(): string {
  try {
    return execFileSync('git', ['describe', '--always', '--exclude=*', '--dirty=+'], { cwd: Root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
  } catch {
    return '?' // Somebody has it without its history.
  }
}

/** The whole file, or the part of it that the request asks for. */
function Send_File(file: string, request: IncomingMessage, response: ServerResponse): void {
  const size = statSync(file).size
  const range = /^bytes=(\d+)-(\d+)$/.exec(request.headers.range ?? '')
  const start = range === null ? 0 : Number(range[1])
  if (start > 0 && start >= size) return void response.writeHead(416).end()
  const end = range === null ? size : Math.min(Number(range[2]) + 1, size)
  const headers = { 'content-type': 'application/octet-stream', 'content-length': end - start }
  response.writeHead(range === null ? 200 : 206, range === null ? headers : { ...headers, 'content-range': `bytes ${start}-${end - 1}/${size}` })
  if (request.method !== 'HEAD' && start < end) pipeline(createReadStream(file, { start, end: end - 1 }), response, () => {}) // A browser may turn away before the end.
  else response.end()
}

/** Hands out the page, and the files of the folder `data` under /data/, on this machine alone. */
export function Serve(port: number, data: string | null, files = data === null ? '' : 'data/'): Promise<Server> {
  let names: string[] = []
  const server = createServer(async (request, response) => {
    const Send = (type: string, body: string | Uint8Array): void => void response.writeHead(200, { 'content-type': type }).end(body)
    const path = decodeURIComponent(new URL(request.url!, 'http://localhost').pathname)
    if (path === '/') return Send('text/html', readFileSync(join(Page, 'index.html')))
    if (path === '/LICENSE.md') return Send('text/plain', readFileSync(join(Root, 'LICENSE.md')))
    if (path === '/page.js') {
      // A mistake in a file is told, and the next load tries it again.
      const made = await build({ ...Settings(files, true), write: false, sourcemap: 'inline' }).catch(() => null)
      if (made !== null) return Send('text/javascript', made.outputFiles![0]!.contents)
    }
    if (path === '/data/index.json' && data !== null) {
      names = readdirSync(data, { recursive: true, encoding: 'utf8' }).map((name) => name.replaceAll(sep, '/'))
      return Send('application/json', JSON.stringify(names))
    }
    if (path.startsWith('/data/') && names.includes(path.slice(6))) return Send_File(join(data!, path.slice(6)), request, response)
    response.writeHead(404).end()
  })
  return new Promise((resolve) => server.listen(port, '127.0.0.1', () => resolve(server)))
}

async function Write_Dist(files: string): Promise<void> {
  const dist = join(Root, 'dist')
  rmSync(dist, { recursive: true, force: true })
  mkdirSync(dist)
  await build({ ...Settings(files, false), minify: true, outfile: join(dist, 'page.js') })
  writeFileSync(join(dist, 'index.html'), readFileSync(join(Page, 'index.html')))
  cpSync(join(Root, 'LICENSE.md'), join(dist, 'LICENSE.md'))
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { values } = parseArgs({ options: { serve: { type: 'string' }, files: { type: 'string', default: '' }, data: { type: 'string' } } })
  if (values.serve === undefined) await Write_Dist(values.files)
  else {
    await Serve(Number(values.serve), values.data ?? null, values.data === undefined ? values.files : undefined)
    console.log(`http://localhost:${values.serve}/`)
  }
}

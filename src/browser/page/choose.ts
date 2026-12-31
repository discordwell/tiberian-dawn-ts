// The dialog in which the player gives the game's files and films, all at once or one after the other, and sees what is there.

import type { PlayerFolder } from './files.ts'
import { Files_Of, Leads_To_Films, type ChosenFile } from './films.ts'
import { Ask, Labelled, Make, Tell, type AnswerType } from './panel.ts'

// Only Chromium has these, and only what the player has chosen with them the browser finds again.
declare global {
  interface Window {
    showOpenFilePicker?(options: { multiple: boolean }): Promise<FileSystemHandle[]>
    showDirectoryPicker?(): Promise<FileSystemHandle>
  }
}

function Game_Line(folder: PlayerFolder): string {
  const missing = folder.Missing()
  if (missing.length === 0) return 'The game: complete.'
  if (folder.Names.length > 0) return `The game: still missing ${missing.join(', ')}.`
  return 'The game: nothing yet. It needs a disc of the game, its image (GDI95.ISO, NOD95.ISO), or the folder of an installed game together with the MIX files of a disc.'
}

function Cut_Lines({ Cut, Films }: PlayerFolder): string[] {
  return [
    ...[...Cut].map((name) => `${name} is not whole, and is left out. Copy it again.`),
    ...[...Films.Cut].map((name) => `${name} is not whole: the game runs without its films. Copy it again to have them.`),
  ]
}

function Film_Line(folder: PlayerFolder): string {
  if (folder.Films.IsWaiting) return 'Films: they are on your disk, and the browser has to ask you again whether this page may read them.'
  // Each disc has the end of its own campaign.
  const isGDI = folder.Film('GDIEND1.VQA') !== null
  const isNod = folder.Film('NODFINAL.VQA') !== null
  if (isGDI && isNod) return 'Films: those of both discs.'
  if (isGDI) return 'Films: those of the GDI disc. For the others add the Nod disc, or its MOVIES.MIX.'
  if (isNod) return 'Films: those of the Nod disc. For the others add the GDI disc, or its MOVIES.MIX.'
  if (folder.Films.IsEmpty && folder.Films.IsRemembered) return 'Films: they are not where they were, or the browser does not let this page read them. Choose them again.'
  const some = folder.Films.IsEmpty ? 'none, and the game plays without them' : 'only a few'
  return `Films: ${some}. Each disc has those of its side in its MOVIES.MIX. Add one disc or both.`
}

function Kept_Line({ IsKept, Films }: PlayerFolder): string {
  const game = IsKept === null ? '' : IsKept ? 'This browser keeps the files of the game. ' : 'This browser does not keep the files of the game: choose them again the next time. '
  if (Films.Size > 0) {
    return `${game}The films stay in the files that you chose${Films.IsRemembered ? '. At the next start the browser asks whether this page may read them again.' : ', and are here until you close this page.'}`
  }
  return Films.IsCopied ? `${game}It has a copy of the films too.` : game
}

/** Asks for files until the game is complete. */
export async function Choose_Files(folder: PlayerFolder): Promise<void> {
  const text = 'This page plays with your own copy of the game. Choose the images of its discs, a disc, or its folder. Each disc has the missions and films of its side. The files stay on this machine: nothing is sent.'
  if (folder.Missing().length === 0 && Cut_Lines(folder).length > 0) await Tell('A part is missing', [Cut_Lines(folder).join('\n')], 'Go on')
  while (folder.Missing().length > 0) await Files_Dialog(folder, text, [{ Value: 'ok', Label: 'Use these' }])
}

/** The player looks at the files, or adds to them. Says whether the engine has something new to read, or the page has to start again without any. */
export async function Change_Files(folder: PlayerFolder): Promise<'new' | 'none' | null> {
  const { Answer, IsNew } = await Files_Dialog(folder, 'You can add the other disc, songs or missions. Nothing has to be chosen again.', [
    { Value: 'back', Label: 'Back', IsEscape: true }, { Value: 'forget', Label: 'Remove them all' },
  ])
  if (Answer === 'back') return IsNew ? 'new' : null
  await folder.Forget()
  return 'none'
}

/** What the player has chosen in one go. The browser finds it again if it gave a way to it. */
interface ChosenType {
  readonly Files: readonly ChosenFile[]
  readonly Way?: FileSystemHandle
}

async function Files_Dialog<T extends string>(folder: PlayerFolder, text: string, answers: readonly AnswerType<T>[]): Promise<{ Answer: T; IsNew: boolean }> {
  const { Films } = folder
  let IsNew = false
  const state = Make('p', { ariaLive: 'polite' })
  const Show = (note: string): void => {
    state.textContent = [Game_Line(folder), Film_Line(folder), ...Cut_Lines(folder), Kept_Line(folder), note].filter((line) => line !== '').join('\n')
    ask.hidden = !Films.IsWaiting
    copy.hidden = Films.Size === 0
    copy.textContent = `Keep a copy of the films in this browser (${Math.ceil(Films.Size / 1e6)} MB)`
  }

  // One thing after the other, whatever the player does meanwhile.
  let done = Promise.resolve()
  const Do = (what: string, action: () => Promise<string | void>): void => {
    done = done.then(async () => {
      state.textContent = what
      const Failed = (error: unknown): string => (console.warn(error), `That did not work: ${error instanceof Error ? error.message : error}`)
      Show((await action().catch(Failed)) ?? '')
    })
  }

  const Add = (chosen: () => Promise<ChosenType[]>): void => Do('Reading …', async () => {
    const before = Films.Size
    const all = await chosen()
    const isNew = await folder.Add(all.flatMap(({ Files }) => Files))
    IsNew ||= isNew
    const ways = all.flatMap(({ Files, Way }) => (Way !== undefined && Files.some(([path]) => Leads_To_Films(path)) ? [Way] : []))
    if (ways.length > 0) await Films.Remember(ways).catch(console.warn)
    if (!isNew && Films.Size === before) return 'Nothing new was among these files.'
  })
  const Field = (properties: Partial<HTMLInputElement>, Pick: (() => Promise<FileSystemHandle[]>) | undefined): HTMLInputElement => {
    const field = Make('input', { type: 'file', ...properties })
    field.addEventListener('change', () => {
      const files = Array.from(field.files!, (file): ChosenFile => [file.webkitRelativePath || file.name, file])
      Add(async () => [{ Files: files }])
    })
    if (Pick !== undefined) {
      field.addEventListener('click', (event) => {
        event.preventDefault()
        const Look = async (ways: FileSystemHandle[]): Promise<ChosenType[]> => {
          const chosen = await Promise.all(ways.map(async (Way) => ({ Files: await Files_Of(Way), Way })))
          const shown = new DataTransfer() // The field itself says how many files it has.
          for (const { Files } of chosen) for (const [, file] of Files) shown.items.add(file)
          field.files = shown.files
          return chosen
        }
        Pick().then((ways) => Add(() => Look(ways)), console.warn) // It fails if the player chooses nothing.
      })
    }
    return field
  }

  const ask = Make('button', { type: 'button' }, 'Read the films again')
  ask.addEventListener('click', () => Do('The browser asks …', () => Films.Ask_Browser()))
  const copy = Make('button', { type: 'button' })
  copy.addEventListener('click', () => Do('Copying the films …', () => Films.Copy().catch((error: unknown) => {
    console.warn(error)
    return 'There is no copy: this browser has no room for it, or keeps no films in a private window.'
  })))
  Show('')
  const Answer = await Ask('The game’s files', [
    Make('p', {}, text),
    Labelled('A folder', Field({ webkitdirectory: true }, window.showDirectoryPicker && (async () => [await window.showDirectoryPicker!()]))),
    Labelled('Files', Field({ multiple: true }, window.showOpenFilePicker && (() => window.showOpenFilePicker!({ multiple: true })))),
    state, ask, copy,
  ], answers)
  await done
  return { Answer, IsNew }
}

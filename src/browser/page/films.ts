// Where the player's films lie. Those of a disc have 450 MB, so they stay there, and each is read while it plays. The browser keeps a copy only if the player
// asks for it. Chromium can also keep the way to a file, and then asks the player at the next start whether this page may go it again.

import { Read_Disc } from '../../formats/disc.ts'
import { Of_Blob, type Source } from '../../formats/source.ts'
import { Open_Mix } from './sources.ts'
import { Finished, Store, Written } from './storage.ts'

/** The image of a disc. */
const Is_Disc = (path: string): boolean => /\.(ISO|CDR|IMG|TOAST)$/i.test(path)
// Whoever copies both discs into one folder has to give one of them another name, such as MOVIES2.MIX or "MOVIES (2).MIX".
const Is_Movies = (path: string): boolean => /(^|\/)MOVIES[^/]*\.MIX$/i.test(path)
export const Is_Film = (path: string): boolean => /\.VQA$/i.test(path)
/** Whether a file of this name holds films. All of them are too large to be read as a whole. */
export const Has_Films = (path: string): boolean => Is_Movies(path) || Is_Film(path)
/** The same, or a disc that has such a file on it. */
export const Leads_To_Films = (path: string): boolean => Is_Disc(path) || Has_Films(path)
export const Name_Of = (path: string): string => path.slice(path.lastIndexOf('/') + 1).toUpperCase()

// Of all browsers only Chromium has these, and TypeScript does not know them.
declare global {
  interface FileSystemHandle {
    queryPermission?(): Promise<PermissionState>
    requestPermission?(): Promise<PermissionState>
  }
  interface FileSystemDirectoryHandle {
    values(): AsyncIterable<FileSystemHandle>
  }
}

/** A file that the player has chosen, and its folders as far as the browser tells them. */
export type ChosenFile = [path: string, file: File]

/** All files of a folder and the folders in it, or the one file. */
export async function Files_Of(way: FileSystemHandle, above = ''): Promise<ChosenFile[]> {
  const path = `${above}${way.name}`
  if (way instanceof FileSystemFileHandle) return [[path, await way.getFile()]]
  const files: ChosenFile[] = []
  if (way instanceof FileSystemDirectoryHandle) for await (const inner of way.values()) files.push(...(await Files_Of(inner, `${path}/`)))
  return files
}

/** The file itself, or those on the image of a disc. */
export async function Look_Inside(path: string, source: Source): Promise<[path: string, source: Source][]> {
  return Is_Disc(path) ? [...((await Read_Disc(source)) ?? [])].map(([inner, part]) => [`${path}/${inner}`, part]) : [[path, source]]
}

/** A film, or a file with many. */
interface ReelType {
  readonly Name: string
  readonly Mark: string
  readonly Source: Source
  Find(name: string): Source | null
}
/** What the browser keeps, by the mark of the film or by a number. */
type KeptType = { readonly Name: string; readonly Film: Blob } | FileSystemHandle

export class FilmsClass {
  private Reels: ReelType[] = []
  /** The marks of those of which the browser has a copy. */
  private readonly Copied = new Set<string>()
  /** Files and folders with films to which the browser knows the way. */
  private Ways: FileSystemHandle[] = []
  /** The files of which a part is missing. Their films are left out. */
  readonly Cut = new Set<string>()
  /** Whether the browser wants a click from the player before it goes there again. */
  IsWaiting = false

  Find(name: string): Source | null {
    for (const reel of this.Reels) {
      const film = reel.Find(name)
      if (film !== null) return film
    }
    return null
  }

  /** Notes the films of a file for which Has_Films is true. */
  async Take(path: string, source: Source): Promise<void> {
    const name = Name_Of(path)
    if (Is_Film(name)) {
      const Find = (other: string): Source | null => (other.toUpperCase() === name ? source : null)
      this.Reels = [...this.Reels.filter(({ Mark }) => Mark !== name), { Name: name, Mark: name, Source: source, Find }]
      return
    }
    const mix = await Open_Mix(name, source)
    if (mix === null) return void this.Cut.add(name)
    this.Cut.delete(name)
    const { Mark, Find } = mix
    this.Reels = [...this.Reels.filter((reel) => reel.Mark !== Mark), { Name: name, Mark, Source: source, Find }]
  }

  /** Those on the player's disk, of which the browser has no copy. */
  private get Uncopied(): ReelType[] {
    return this.Reels.filter(({ Mark, Source }) => Source.Blob !== undefined && !this.Copied.has(Mark))
  }

  /** How many bytes a copy would need. */
  get Size(): number {
    return this.Uncopied.reduce((sum, { Source }) => sum + Source.Size, 0)
  }

  get IsEmpty(): boolean {
    return this.Reels.length === 0
  }

  get IsCopied(): boolean {
    return this.Copied.size > 0
  }

  get IsRemembered(): boolean {
    return this.Ways.length > 0
  }

  /** Takes in what the browser has kept. */
  async Load(): Promise<void> {
    const store = await Store('films', 'readonly')
    const [marks, all] = await Promise.all([Finished(store.getAllKeys()), Finished<KeptType[]>(store.getAll())])
    for (const [index, kept] of all.entries()) {
      if ('Film' in kept) {
        this.Copied.add(String(marks[index]))
        await this.Take(kept.Name, Of_Blob(kept.Film))
      } else this.Ways.push(kept)
    }
    this.IsWaiting = (await Promise.all(this.Ways.map((way) => way.queryPermission?.()))).includes('prompt')
    if (!this.IsWaiting) await this.Go()
  }

  /** Asks the browser for the films that it knows the way to. It allows that only behind a click, and may ask the player. */
  async Ask_Browser(): Promise<void> {
    // For both discs at once: a click counts for five seconds, and the player may think longer about the first question.
    await Promise.all(this.Ways.map((way) => way.requestPermission?.().catch(console.warn)))
    this.IsWaiting = false
    await this.Go()
  }

  private async Go(): Promise<void> {
    for (const way of this.Ways) {
      try {
        for (const [path, file] of await Files_Of(way)) {
          if (!Leads_To_Films(path)) continue
          for (const [inner, source] of await Look_Inside(path, Of_Blob(file))) if (Has_Films(inner)) await this.Take(inner, source)
        }
      } catch (error) {
        console.warn(`${way.name} is not there, or may not be read:`, error)
      }
    }
  }

  /** Keeps the way to files and folders that the player has chosen. */
  async Remember(ways: readonly FileSystemHandle[]): Promise<void> {
    const known = await Promise.all(ways.map((way) => Promise.all(this.Ways.map((other) => way.isSameEntry(other)))))
    const more = ways.filter((_, index) => !known[index].includes(true))
    const store = await Store('films', 'readwrite')
    for (const way of more) store.put(way, Math.random())
    await Written(store)
    this.Ways.push(...more)
  }

  /** Copies the films into the browser. Fails when there is no room, or the browser keeps nothing. */
  async Copy(): Promise<void> {
    for (const { Name, Mark, Source } of this.Uncopied) {
      const store = await Store('films', 'readwrite')
      store.put({ Name, Film: Source.Blob! } satisfies KeptType, Mark)
      await Written(store)
      this.Copied.add(Mark)
    }
    // Now nobody needs the way.
    const store = await Store('films', 'readwrite')
    for (const key of await Finished(store.getAllKeys())) if (typeof key === 'number') store.delete(key)
    this.Ways = []
    this.IsWaiting = false
  }

  async Forget(): Promise<void> {
    this.Cut.clear()
    this.Reels = []
    this.Copied.clear()
    this.Ways = []
    this.IsWaiting = false
    await Finished((await Store('films', 'readwrite')).clear())
  }
}

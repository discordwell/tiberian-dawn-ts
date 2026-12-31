// The game's files. The player gives them from their own disk, and the browser keeps them for the next time. Nothing is ever sent. Whoever builds the page can
// name an address that has them instead.

import { Load_Alloc_Data, type FolderType } from '../../engine/all.ts'
import { Merge_Mix } from '../../formats/disc.ts'
import { Explode, Read_Archive } from '../../formats/installer.ts'
import { Of_Blob, Of_Bytes, Read_Whole, type Source } from '../../formats/source.ts'
import { FilmsClass, Has_Films, Is_Film, Look_Inside, Name_Of, type ChosenFile } from './films.ts'
import { Get, Is_Same, Of_Address, Of_Address_In_Parts, Size_Of_Mix } from './sources.ts'
import { Finished, Store, Written } from './storage.ts'

/** These lie open on each disc. */
const OnDisc = ['CONQUER', 'GENERAL', 'SOUNDS', 'DESERT', 'TEMPERAT', 'WINTER']
/** These the installer put on the hard disk, out of the archive SETUP.Z on the disc. */
const Installed = ['CCLOCAL', 'UPDATE', 'UPDATEC', 'SPEECH', 'TRANSIT', 'DESEICNH', 'TEMPICNH', 'WINTICNH']
/** Without these the game does not run. */
const Needed = [...OnDisc, ...Installed].map((name) => `${name}.MIX`)
/** What else the engine looks for: songs, more missions, texts, settings, the film with the logo, and colours for films. */
const Wanted = /^((ZOUNDS|S[CS].*)\.MIX|SC.*\.(INI|BIN)|(CONQUER|MISSION)\.INI|LOGO\.VQA|.*\.(ENG|AUD|VQP))$/
const SETTINGS = 'CONQUER.INI'

const Is_Archive = (path: string): boolean => Name_Of(path) === 'SETUP.Z'
const Is_Game = (path: string): boolean => Needed.includes(Name_Of(path)) || Wanted.test(Name_Of(path))
const Beside = (path: string, name: string): string => path.slice(0, path.lastIndexOf('/') + 1).toUpperCase() + name

type FoundFile = readonly [path: string, source: Source]

/** The folder of the game, as the engine sees it. */
export class PlayerFolder implements FolderType {
  private readonly Files = new Map<string, Uint8Array>()
  readonly Films = new FilmsClass()
  /** The files of the game of which a part is missing, as while they are still being copied. They are left out. */
  readonly Cut = new Set<string>()
  /** Whether the browser keeps the files that the player has given, but for the films. Null while there are none. */
  IsKept: boolean | null = null

  get Names(): string[] {
    return [...this.Files.keys()]
  }

  Read(name: string): Uint8Array | null {
    return this.Files.get(name.toUpperCase()) ?? null
  }

  /** Where a film such as GDI1.VQA lies, or null when the player has not given it. */
  Film(name: string): Source | null {
    const film = this.Films.Find(name)
    if (film !== null) return film
    const small = Load_Alloc_Data(name)
    return small === null ? null : Of_Bytes(small)
  }

  /** Takes in what the browser has kept. */
  async Load(): Promise<void> {
    const store = await Store('files', 'readonly')
    const [names, files] = await Promise.all([Finished(store.getAllKeys()), Finished<Uint8Array[]>(store.getAll())])
    names.forEach((name, index) => this.Files.set(String(name), files[index]))
    if (this.Names.some((name) => name.endsWith('.MIX'))) this.IsKept = true // And not only the settings.
    await this.Films.Load()
  }

  /**
   * Takes in the files that the player has chosen, of which many may have nothing to do with the game, and keeps those of the game itself. Returns whether
   * the engine has something new to read.
   */
  async Add(files: readonly ChosenFile[]): Promise<boolean> {
    const names = new Set<string>()
    for (const [path, source] of await this.Look_Into(files.map(([path, file]) => [path, Of_Blob(file)]))) {
      const name = Name_Of(path)
      if (await this.Put(name, await Read_Whole(source))) names.add(name)
    }
    if (names.size > 0) this.IsKept = (await this.Keep([...names])) && this.IsKept !== false
    return names.size > 0
  }

  /**
   * Takes the files from an address, a folder with an index.json that lists their names. What the player has given goes before them, and the browser keeps
   * none of these. The server has to hand out parts of a file if the films of a disc or its image are among them.
   */
  async Fetch(address: string): Promise<void> {
    const base = new URL(address, location.href)
    const own = new Set(this.Files.keys())
    const isComplete = this.Missing().length === 0
    const paths = (await (await Get(new URL('index.json', base))).json()) as string[]
    const given = await Promise.all(paths.map(async (path): Promise<FoundFile[]> => {
      const url = new URL(path.split('/').map(encodeURIComponent).join('/'), base)
      return [[path, Is_Film(path) ? await Of_Address(url) : Of_Address_In_Parts(url)]]
    }).map(Or_None))
    const found = await this.Look_Into(given.flat())
    if (isComplete) return
    const wanted = found.filter(([path]) => !own.has(Name_Of(path)))
    const data = await Promise.all(wanted.map(([, source]) => Read_Whole(source).catch((error: unknown) => (console.error(error), null))))
    for (const [index, [path]] of wanted.entries()) if (data[index]) await this.Put(Name_Of(path), data[index])
  }

  /** Notes the films among these files, and gives what belongs to the game itself. An open file goes before the same one from an archive, so it comes last. */
  private async Look_Into(files: readonly FoundFile[]): Promise<FoundFile[]> {
    const all = (await Promise.all(files.map(([path, source]) => Or_None(Look_Inside(path, source))))).flat()
    for (const [path, source] of all) if (Has_Films(path)) await Or_None(this.Films.Take(path, source).then(() => []))
    const archives = all.filter(([path]) => Is_Archive(path))
    const packed = await Promise.all(archives.map(([, source]) => Or_None(Unpack(source))))
    // On the English discs the CCLOCAL.MIX beside the archive is a German one. The right one is in the archive.
    const isLeftOver = (path: string): boolean => archives.some(([archive]) => Beside(path, Name_Of(path)) === Beside(archive, 'CCLOCAL.MIX'))
    return [...packed.flat(), ...all.filter(([path]) => Is_Game(path) && !isLeftOver(path))]
  }

  /** Returns whether anything is new in it. Of a MIX file with other contents than the one that is there it takes the files of both. */
  private async Put(name: string, data: Uint8Array): Promise<boolean> {
    if (name.endsWith('.MIX') && data.length < Size_Of_Mix(name, data)) {
      this.Cut.add(name)
      return false
    }
    this.Cut.delete(name)
    const before = this.Files.get(name)
    if (before !== undefined && name === SETTINGS) return false // The player's own.
    const now = before !== undefined && name.endsWith('.MIX') ? await Read_Whole(await Merge_Mix([data, before].map(Of_Bytes))) : data
    if (before !== undefined && Is_Same(now, before)) return false
    this.Files.set(name, now)
    return true
  }

  /** Writes a file, such as CONQUER.INI with the player's settings. */
  async Write(name: string, data: Uint8Array): Promise<void> {
    this.Files.set(name, data)
    await this.Keep([name])
  }

  /** A browser that has no room, or may not keep anything, plays all the same and asks again the next time. */
  private async Keep(names: string[]): Promise<boolean> {
    try {
      const store = await Store('files', 'readwrite')
      for (const name of names) store.put(this.Files.get(name)!, name)
      await Written(store) // Whoever closed the page before that lost them all.
      return true
    } catch (error) {
      console.warn('The files are not kept:', error)
      return false
    }
  }

  async Forget(): Promise<void> {
    this.Cut.clear()
    this.Files.clear()
    this.IsKept = null
    await this.Films.Forget()
    await Finished((await Store('files', 'readwrite')).clear())
  }

  /** The names of the files without which the game cannot start. */
  Missing(): string[] {
    return Needed.filter((name) => !this.Files.has(name))
  }
}

/** One file that is damaged or does not come stops none of the others. */
const Or_None = (files: Promise<FoundFile[]>): Promise<FoundFile[]> => files.catch((error: unknown) => (console.error(error), []))

/** What of the installer's archive belongs to the game. */
async function Unpack(source: Source): Promise<FoundFile[]> {
  const files = Read_Archive(await Read_Whole(source)) ?? []
  return files.filter(({ Name }) => Is_Game(Name)).map((file) => [file.Name, { Size: file.Size, Read: async (start, end) => Explode(file).subarray(start, end) }])
}

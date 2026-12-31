// What the browser keeps for the player: the game's files, saved games, and films or the way to them.

const Stores = ['files', 'games', 'films'] as const
type StoreName = (typeof Stores)[number]

export const Finished = <T>(request: IDBRequest<T>): Promise<T> =>
  new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })

/** All that is in a store, each with the key under which it is kept. */
export async function Entries<T>(store: IDBObjectStore): Promise<[key: IDBValidKey, value: T][]> {
  const [keys, values] = await Promise.all([Finished(store.getAllKeys()), Finished<T[]>(store.getAll())])
  return keys.map((key, index) => [key, values[index]])
}

/** A request to write succeeds before anything is written. Only the end of its transaction says that the browser had room for it. */
export const Written = ({ transaction }: IDBObjectStore): Promise<void> =>
  new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve()
    transaction.onabort = () => reject(transaction.error)
  })

let database: IDBDatabase | null = null

async function Open(): Promise<IDBDatabase> {
  if (database !== null) return database
  const open = indexedDB.open('tiberian-dawn-ts', 1)
  open.onupgradeneeded = () => {
    for (const store of Stores) if (!open.result.objectStoreNames.contains(store)) open.result.createObjectStore(store)
  }
  const opened = await Finished(open)
  opened.onclose = () => void (database = null)
  // Another tab has come with a newer version of the page, and would wait for this one.
  opened.onversionchange = () => {
    opened.close()
    database = null
  }
  return (database = opened)
}

/** Without this the browser may throw everything away when the disk fills up. Firefox asks the player, with a box that would lie on top of a running game. */
export async function Keep_For_Good(): Promise<void> {
  if (!(await navigator.storage?.persisted?.())) await navigator.storage?.persist?.()
}

export async function Store(name: StoreName, mode: IDBTransactionMode): Promise<IDBObjectStore> {
  return (await Open()).transaction(name, mode).objectStore(name)
}

// Not translated: the game was installed from an archive (INSTALL/SETUP.Z on the disc) that its installer, InstallShield 3, unpacked. This reads it.

/*
**	The archive, all numbers with the lowest byte first:
**	at 0   0x8C655D13
**	at 12  the number of files (16 bits)
**	at 41  where the directory starts (32 bits)
**
**	The directory has the number of files, its own size, the length of its name (16 bits each), its name. The game has a single directory. Then for each file:
**	at 3   size when unpacked, size when packed, offset (32 bits each)
**	at 23  the size of this entry (16 bits)
**	at 29  the length of the name (8 bits), the name
**
**	Each file is packed with PKWARE's implode.
*/
const MAGIC = 0x8c655d13

export interface PackedFile {
  Name: string
  Size: number
  /** The packed data, a view into the archive. */
  Data: Uint8Array
}

/** The files in the archive, or null when it is none. */
export function Read_Archive(archive: Uint8Array): PackedFile[] | null {
  const view = new DataView(archive.buffer, archive.byteOffset, archive.byteLength)
  if (archive.length < 45 || view.getUint32(0, true) !== MAGIC) return null
  const count = view.getUint16(12, true)
  let at = view.getUint32(41, true)
  at += view.getUint16(at + 2, true)
  return Array.from({ length: count }, () => {
    const start = view.getUint32(at + 11, true)
    const name = archive.subarray(at + 30, at + 30 + archive[at + 29]!)
    const file = { Name: String.fromCharCode(...name), Size: view.getUint32(at + 3, true), Data: archive.subarray(start, start + view.getUint32(at + 7, true)) }
    at += view.getUint16(at + 23, true)
    return file
  })
}

/** Codes of 1 to 8 bits: how many there are of each length, and their symbols in order. */
interface Huffman {
  readonly Count: readonly number[]
  readonly Symbols: readonly number[]
}

/** Each pair says that the next `times` symbols have codes of `length` bits. */
function Codes(pairs: readonly (readonly [length: number, times: number])[]): Huffman {
  const lengths = pairs.flatMap(([length, times]) => new Array<number>(times).fill(length))
  const Count = new Array<number>(9).fill(0)
  for (const length of lengths) Count[length]!++
  return { Count, Symbols: lengths.map((_, symbol) => symbol).sort((a, b) => lengths[a]! - lengths[b]! || a - b) }
}

const LengthCodes = Codes([[2, 1], [3, 3], [4, 3], [5, 4], [6, 3], [7, 2]])
const DistanceCodes = Codes([[2, 1], [4, 2], [5, 4], [6, 15], [7, 26], [8, 16]])
const LengthBase = [3, 2, 4, 5, 6, 7, 8, 9, 10, 12, 16, 24, 40, 72, 136, 264]
const LengthExtra = [0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 3, 4, 5, 6, 7, 8]
const END = 519

/** Unpacks PKWARE's implode, of which the archive uses only the kind for binary files. */
export function Explode({ Name, Size, Data }: PackedFile): Uint8Array {
  const dictionary = Data[1]!
  if (Data[0] !== 0 || dictionary < 4 || dictionary > 6) throw new Error(`${Name} is packed in another way`)
  const dest = new Uint8Array(Size)
  let to = 0
  let from = 2
  let bits = 0
  let left = 0

  const Bits = (count: number): number => {
    let value = 0
    for (let i = 0; i < count; i++) {
      if (left === 0) {
        if (from >= Data.length) throw new Error(`${Name} is cut short`)
        bits = Data[from++]!
        left = 8
      }
      value |= (bits & 1) << i
      bits >>= 1
      left--
    }
    return value
  }
  // The bits of a code are inverted, and its first one is the highest.
  const Symbol = ({ Count, Symbols }: Huffman): number => {
    let code = 0
    let first = 0
    let index = 0
    for (let length = 1; length < Count.length; length++) {
      code |= Bits(1) ^ 1
      const count = Count[length]!
      if (code < first + count) return Symbols[index + code - first]!
      index += count
      first = (first + count) << 1
      code <<= 1
    }
    throw new Error(`${Name} is damaged`)
  }

  for (;;) {
    if (Bits(1) === 0) {
      dest[to++] = Bits(8)
      continue
    }
    const symbol = Symbol(LengthCodes)
    const length = LengthBase[symbol]! + Bits(LengthExtra[symbol]!)
    if (length === END) break
    const low = length === 2 ? 2 : dictionary
    const distance = (Symbol(DistanceCodes) << low) + Bits(low) + 1
    if (distance > to) throw new Error(`${Name} is damaged`)
    for (let i = 0; i < length; i++, to++) dest[to] = dest[to - distance]!
  }
  if (to !== Size) throw new Error(`${Name} has ${to} bytes and not ${Size}`)
  return dest
}

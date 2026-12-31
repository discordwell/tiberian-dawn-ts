/** The numbers in the game's files have their lowest byte first. */
export const Word = (data: Uint8Array, at: number): number => data[at]! | (data[at + 1]! << 8)
export const Long = (data: Uint8Array, at: number): number => Word(data, at) | (Word(data, at + 2) << 16)

// What the translation needs and the C++ does not have, and what the C++ takes from the C library.

/** A parameter that the C++ passes by reference and writes to. */
export type Ref<T> = { Value: T }

/**
 * The engine has no drawing. A function of the C++ that only shows something throws this here, so that its class has it, and the file of the same name in src/browser/draw puts the real
 * one in its place. Nobody calls it without the page.
 */
export class Undrawn extends Error {
  constructor(name: string) {
    super(`${name} draws, and src/browser/draw is not loaded`)
    this.name = 'Undrawn'
  }
}

const Lower = (text: string): string => text.replace(/[A-Z]/g, (letter) => letter.toLowerCase())
/** Only the letters A to Z have two cases. Returns 0 when both are the same. */
export const stricmp = (a: string, b: string): number => (Lower(a) === Lower(b) ? 0 : 1)

/** ASCII only, 0 when there is no number, and wrapped to 32 bits. */
export function atoi(text: string): number {
  return Number(BigInt.asIntN(32, BigInt(/^[ \t-\r]*([+-]?\d+)/.exec(text)?.[1] ?? 0)))
}

/** `strtok` over one text, with the delimiters of each call. It passes over empty tokens. Null when none is left. */
export function Tokens(text: string): (delimiters: string) => string | null {
  let at = 0
  return (delimiters) => {
    while (at < text.length && delimiters.includes(text[at]!)) at++
    if (at >= text.length) return null
    const start = at
    while (at < text.length && !delimiters.includes(text[at]!)) at++
    return text.slice(start, at++)
  }
}

/** What the game uses of it: %d, %i, %u, %ld, %02d, %s, %c and %%. */
export function sprintf(format: string, ...args: readonly (string | number)[]): string {
  let index = 0
  return format.replace(/%(0?)(\d*)l?([diucsxX%])/g, (_, zero: string, width: string, kind: string) => {
    if (kind === '%') return '%'
    const arg = args[index++] ?? ''
    const text = kind === 'c' ? String.fromCharCode(Number(arg)) : kind === 'x' ? Number(arg).toString(16) : kind === 'X' ? Number(arg).toString(16).toUpperCase() : String(arg)
    return text.padStart(Number(width), zero || ' ')
  })
}

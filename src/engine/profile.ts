/*
**	Command & Conquer(tm)
**	Copyright 2025 Electronic Arts Inc.
**
**	This program is free software: you can redistribute it and/or modify
**	it under the terms of the GNU General Public License as published by
**	the Free Software Foundation, either version 3 of the License, or
**	(at your option) any later version.
**
**	This program is distributed in the hope that it will be useful,
**	but WITHOUT ANY WARRANTY; without even the implied warranty of
**	MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
**	GNU General Public License for more details.
**
**	You should have received a copy of the GNU General Public License
**	along with this program.  If not, see <http://www.gnu.org/licenses/>.
*/

// Translated to TypeScript and changed: PROFILE.CPP and strtrim of SUPPORT.ASM. The settings of the sound card are left out (Read_Private_Config_Struct and
// WWGetPrivateProfileHex).

/*
**	The text of an INI file, which is searched anew for each question. Here it is a string with one character for each byte, and nothing changes it: the
**	functions that write return the new text. What this way of searching does with a file:
**
**	- A section counts where its name stands at the start of a line, in upper or lower case. Of two with one name only the first is seen. The next '[' at the
**	  start of a line ends it.
**	- An entry begins at the start of a line, and white space or '=' follows its name. Its first letter has to be in the same case, the others need not. Of two
**	  entries with one name only the first is read, but the list of names has the name twice.
**	- A name in the list goes from the start of a line to the next '=', wherever that is. So a comment without a '=' becomes part of the name behind it, and a
**	  comment with one is an entry. Such a name finds its entry again.
**	- A value goes up to the next '\r'. Without one, or when only white space follows the '=', the entry counts as missing. A comment behind the value belongs
**	  to it.
*/

const isspace = (char: string | undefined): boolean => char !== undefined && /[ \t-\r]/.test(char)

const Lower = (text: string): string => text.replace(/[A-Z]/g, (letter) => letter.toLowerCase())

/** Whether `name` stands at `at`, in upper or lower case. */
const Stands_At = (profile: string, at: number, name: string): boolean => Lower(profile.slice(at, at + name.length)) === Lower(name)

/** Strips spaces and tabs from both ends. Line ends stay, other than with the strtrim that the SDL port has from Red Alert. */
export function strtrim(text: string): string {
  return text.replace(/^[ \t]+|[ \t]+$/g, '')
}

/** The atoi of the C library: ASCII only, 0 when there is no number, and wrapped to 32 bits. */
export function atoi(text: string): number {
  return Number(BigInt.asIntN(32, BigInt(/^[ \t-\r]*([+-]?\d+)/.exec(text)?.[1] ?? 0)))
}

/** What a function here takes as `profile`, from a file that is read into a buffer. The game's own has only SHAPE_BUFFER_SIZE bytes, and cuts longer files off. */
export function Read_Profile(file: Uint8Array, size = file.length): string {
  const end = file.indexOf(0)
  let text = ''
  for (const byte of file.subarray(0, end === -1 ? size : Math.min(end, size))) text += String.fromCharCode(byte)
  return text
}

/** Where the text of a section starts, or -1. */
function Find_Section(section: string, profile: string): number {
  const sec = `[${section}]`
  let workptr = profile.indexOf('[')
  while (workptr !== -1 && !(Stands_At(profile, workptr, sec) && (workptr === 0 || profile[workptr - 1] === '\n'))) workptr = profile.indexOf('[', workptr + 1)
  if (workptr === -1) return -1

  workptr += sec.length
  while (isspace(profile[workptr])) workptr++
  return Before_Empty_Line(profile, workptr)
}

/** Where a section ends whose text starts at `workptr`, or `end` if it is the last one. */
function Find_Next(workptr: number, end: number, profile: string): number {
  let next = profile.indexOf('[', workptr)
  while (next !== -1 && profile[next - 1] !== '\n') next = profile.indexOf('[', next + 1)
  return next === -1 ? end : Before_Empty_Line(profile, next)
}

/** An empty line before a place belongs to what comes behind it. */
const Before_Empty_Line = (profile: string, at: number): number => (at > 4 && profile[at - 1] === '\n' && profile[at - 3] === '\n' ? at - 2 : at)

/** Where an entry starts, or -1. */
function Find_Entry(section: string, entry: string, profile: string): number {
  let workptr = Find_Section(section, profile)
  if (workptr === -1 || entry === '') return -1
  const next = Find_Next(workptr, profile.length - 1, profile)
  for (; ; workptr++) {
    workptr = profile.indexOf(entry[0]!, workptr)
    if (workptr === -1 || workptr >= next) return -1
    const c2 = profile[workptr + entry.length]
    if (profile[workptr - 1] === '\n' && (c2 === '=' || isspace(c2)) && Stands_At(profile, workptr, entry)) return workptr
  }
}

/**
 * The value of an entry, or `def` if there is none, both cut to retlen - 1 characters. Null when there is neither. The original then leaves the caller's buffer
 * as it was, so the caller goes on with the value it read before.
 */
export function WWGetPrivateProfileString(section: string, entry: string, def: string, retlen: number, profile: string): string
export function WWGetPrivateProfileString(section: string, entry: string, def: null, retlen: number, profile: string): string | null
export function WWGetPrivateProfileString(section: string, entry: string, def: string | null, retlen: number, profile: string): string | null {
  const missing = def === null ? null : def.slice(0, retlen - 1)
  const start = Find_Entry(section, entry, profile)
  if (start === -1) return missing
  const divider = profile.indexOf('=', start + entry.length)
  if (divider === -1) return missing
  const altworkptr = profile.indexOf('\r', divider)
  let workptr = divider + 1
  while (isspace(profile[workptr]) && workptr < altworkptr) workptr++
  if (workptr >= altworkptr) return missing
  return strtrim(profile.slice(workptr, Math.min(altworkptr, workptr + retlen - 1)))
}

/** The names of a section's entries, as WWGetPrivateProfileString gives them when it is asked for no entry. They end where they do not fit into retlen bytes. */
export function WWGetPrivateProfileEntries(section: string, retlen: number, profile: string): string[] {
  const names: string[] = []
  let workptr = Find_Section(section, profile)
  if (workptr === -1) return names
  const next = Find_Next(workptr, profile.length - 1, profile)
  for (let used = 0; workptr < next; ) {
    const divider = profile.indexOf('=', workptr)
    if (divider === -1 || divider >= next || used + divider - workptr + 3 >= retlen) break
    const name = strtrim(profile.slice(workptr, divider))
    // All callers take an empty name for the end of the list.
    if (name === '') break
    names.push(name)
    used += name.length + 1
    workptr = profile.indexOf('\n', divider) + 1
    if (workptr === 0) break
  }
  return names
}

export function WWGetPrivateProfileInt(section: string, entry: string, def: number, profile: string): number {
  return atoi(WWGetPrivateProfileString(section, entry, String(def), 15, profile))
}

/** Puts an entry at the start of its section, in place of one with this name. Without a string it is removed, and without an entry the whole section but its name. */
export function WWWritePrivateProfileString(section: string, entry: string | null, string: string | null, profile: string): string {
  const Without = (start: number, end: number) => profile.slice(0, start) + profile.slice(end)
  if (entry === null) {
    const start = Find_Section(section, profile)
    return start === -1 ? profile : Without(start, Find_Next(start, profile.length, profile))
  }
  if (Find_Section(section, profile) === -1) profile += `\r\n[${section}]\r\n`

  let offset = Find_Entry(section, entry, profile)
  if (offset !== -1) {
    const eol = profile.indexOf('\n', offset)
    profile = Without(offset, eol === -1 ? profile.length : eol + 1)
  } else {
    offset = Find_Section(section, profile)
  }
  return string === null ? profile : `${profile.slice(0, offset)}${entry}=${string}\r\n${profile.slice(offset)}`
}

export function WWWritePrivateProfileInt(section: string, entry: string, value: number, profile: string): string {
  return WWWritePrivateProfileString(section, entry, String(value), profile)
}

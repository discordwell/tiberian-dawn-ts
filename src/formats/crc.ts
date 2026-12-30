/*
**	Command & Conquer Red Alert(tm)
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

// Translated to TypeScript and changed: CRC.CPP and CRC.H.

/**
 * The checksum that names files in a MIX file and entries in an INI file. A string counts as its bytes.
 * The original's CRCEngine can also take its data in parts, which the game never does.
 */
export function Calculate_CRC(buffer: Uint8Array | string): number {
  const byte = typeof buffer === 'string' ? (index: number) => buffer.charCodeAt(index) & 0xff : (index: number) => buffer[index]!
  let crc = 0
  for (let index = 0; index < buffer.length; index += 4) {
    let composite = 0
    for (let part = Math.min(4, buffer.length - index) - 1; part >= 0; part--) composite = (composite << 8) | byte(index + part)
    crc = (((crc << 1) | (crc >>> 31)) + composite) | 0
  }
  return crc
}

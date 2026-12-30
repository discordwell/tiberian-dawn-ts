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

// Translated to TypeScript and changed: WSA.CPP and XORDELTA.ASM.

import { LCW_Uncompress } from './lcw.ts'

/*
**	An animation file (.WSA): a first frame, then for each frame the XOR difference to the one before it,
**	and at the end the difference from the last frame back to the first. All are LCW compressed.
**
**	WSA_FileHeaderType, 14 bytes:  total_frames, pixel_x, pixel_y, pixel_width, pixel_height,
**	largest_frame_size, flags (16 bits each). Then total_frames + 2 offsets of 32 bits, and a palette of
**	768 bytes if bit 0 of flags is set, which the offsets do not count.
*/
const WSA_FILE_HEADER_SIZE = 14

const DO_XOR = 0x0
const DO_COPY = 0x01

export interface SysAnimHeaderType {
  current_frame: number
  total_frames: number
  pixel_x: number
  pixel_y: number
  pixel_width: number
  pixel_height: number
  /** The first frame as a delta until it is shown, then the last delta. */
  delta_buffer: Uint8Array
  file: DataView
  /** The first frame is a difference to a picture that is on the page already. */
  frame_0_is_delta: boolean
  /** There is no difference from the last frame to the first. */
  linear_only: boolean
}

/** Opens an animation that is drawn straight to its page. Its palette, if it has one, goes to palette. */
export function Open_Animation(data: Uint8Array, palette?: Uint8Array): SysAnimHeaderType {
  const file = new DataView(data.buffer, data.byteOffset, data.byteLength)
  const total_frames = file.getUint16(0, true)
  const handle: SysAnimHeaderType = {
    current_frame: total_frames, // Nothing is shown yet.
    total_frames,
    pixel_x: file.getInt16(2, true),
    pixel_y: file.getInt16(4, true),
    pixel_width: file.getUint16(6, true),
    pixel_height: file.getUint16(8, true),
    delta_buffer: new Uint8Array(file.getUint16(10, true)),
    file,
    frame_0_is_delta: (file.getUint16(12, true) & 2) !== 0,
    linear_only: Frame_Offset(file, total_frames + 1) === 0,
  }
  if (palette && Has_Palette(file)) {
    const at = WSA_FILE_HEADER_SIZE + (total_frames + 2) * 4
    palette.set(data.subarray(at, at + 768))
  }
  if (Frame_Offset(file, 0)) Load_Delta(handle, 0)
  return handle
}

/**
 * Brings the page from the frame it shows to frame_number, by the shorter way round. The page must be as
 * the last call left it. dest starts at the upper left corner of the view and has dest_width bytes a line.
 */
export function Animate_Frame(
  handle: SysAnimHeaderType,
  dest: Uint8Array,
  dest_width: number,
  frame_number: number,
  x_pixel = 0,
  y_pixel = 0,
): boolean {
  const { total_frames, pixel_width, delta_buffer } = handle
  if (total_frames <= frame_number) return false

  const target = dest.subarray((y_pixel + handle.pixel_y) * dest_width + x_pixel + handle.pixel_x)

  if (handle.current_frame === total_frames) {
    if (Frame_Offset(handle.file, 0)) {
      const copy = handle.frame_0_is_delta ? DO_XOR : DO_COPY
      Apply_XOR_Delta_To_Page_Or_Viewport(target, delta_buffer, pixel_width, dest_width, copy)
    }
    handle.current_frame = 0
  }

  let curr_frame = handle.current_frame
  const distance = Math.abs(curr_frame - frame_number)
  let search_dir = 1
  let search_frames: number

  if (frame_number > curr_frame) {
    search_frames = total_frames - frame_number + curr_frame
    if (search_frames < distance && !handle.linear_only) search_dir = -1
    else search_frames = distance
  } else {
    search_frames = total_frames - curr_frame + frame_number
    if (search_frames >= distance || handle.linear_only) {
      search_dir = -1
      search_frames = distance
    }
  }

  for (let loop = 0; loop < search_frames; loop++) {
    if (search_dir > 0) curr_frame++
    else if (curr_frame === 0) curr_frame = total_frames

    Load_Delta(handle, curr_frame)
    Apply_XOR_Delta_To_Page_Or_Viewport(target, delta_buffer, pixel_width, dest_width, DO_XOR)

    if (search_dir < 0) curr_frame--
    else if (curr_frame === total_frames) curr_frame = 0
  }

  handle.current_frame = frame_number
  return true
}

export function Get_Animation_Frame_Count(handle: SysAnimHeaderType): number {
  return handle.total_frames
}

function Has_Palette(file: DataView): boolean {
  return (file.getUint16(12, true) & 1) !== 0
}

function Frame_Offset(file: DataView, frame: number): number {
  return file.getUint32(WSA_FILE_HEADER_SIZE + frame * 4, true)
}

function Load_Delta(handle: SysAnimHeaderType, frame: number): void {
  const { file, delta_buffer } = handle
  const at = Frame_Offset(file, frame) + (Has_Palette(file) ? 768 : 0)
  LCW_Uncompress(new Uint8Array(file.buffer, file.byteOffset + at, file.byteLength - at), delta_buffer, delta_buffer.length)
}

/*
**	The delta code, a byte n and what follows it:
**	0, count, value      XOR the next count bytes with value.
**	1..127               XOR as many bytes with those that follow.
**	129..255             Skip n - 128 bytes.
**	128, word            0: the end. Below 0x8000: skip as many. Then bit 14 tells whether to XOR
**	                     the lower 14 bits' number of bytes with one value or with those that follow.
*/

/** Applies XOR delta data to a buffer without gaps between its lines. */
export function Apply_XOR_Delta(target: Uint8Array, delta: Uint8Array): void {
  Apply_XOR_Delta_To_Page_Or_Viewport(target, delta, 0x7fffffff, 0, DO_XOR)
}

/** Applies XOR delta data to a picture of the given width on a page with nextrow bytes a line. */
export function Apply_XOR_Delta_To_Page_Or_Viewport(
  target: Uint8Array,
  delta: Uint8Array,
  width: number,
  nextrow: number,
  copy: number,
): void {
  let row = 0
  let x = 0
  let at = 0
  while (at < delta.length) {
    let count = delta[at++]!
    let run = false
    let skip = false
    if (count === 0) {
      count = delta[at++]!
      run = true
    } else if (count & 0x80) {
      count &= 0x7f
      skip = true
      if (count === 0) {
        count = delta[at]! | (delta[at + 1]! << 8)
        at += 2
        if (count === 0) return
        if (count & 0x8000) {
          skip = false
          run = (count & 0x4000) !== 0
          count &= 0x3fff
        }
      }
    }

    if (skip) {
      for (x += count; x >= width; x -= width) row += nextrow
      continue
    }
    const value = run ? delta[at++]! : 0
    for (; count > 0; count--) {
      const color = run ? value : delta[at++]!
      if (copy === DO_COPY) target[row + x] = color
      else target[row + x]! ^= color
      if (++x === width) {
        x = 0
        row += nextrow
      }
    }
  }
}

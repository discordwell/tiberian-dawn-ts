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

// Translated to TypeScript and changed: QUEUE.CPP and its header.

import {
  Untranslated, type TCountDownTimerClass,
} from './all.ts'

/** A line of entries, first in and first out, with room for `size` of them. */
export class QueueClass<T> {
  readonly Array: T[] = []
  readonly Size: number

  constructor(size: number) {
    this.Size = size
  }

  get Count(): number {
    return this.Array.length
  }

  /** False when the queue is full. The entry is then lost. */
  Add(entry: T): boolean {
    if (this.Array.length >= this.Size) return false
    this.Array.push(entry)
    return true
  }

  First(): T {
    return this.Array[0]!
  }

  /** Drops the first entry, and returns how many are left. */
  Next(): number {
    this.Array.shift()
    return this.Array.length
  }

  Init(): void {
    this.Array.length = 0
  }

  At(index: number): T {
    return this.Array[index]!
  }
}

// queue.cpp:239
export function Queue_Mission(whom: number, mission: number, target: number, destination: number): boolean {
  throw new Untranslated('Queue_Mission')
}

// queue.cpp:267
export function Queue_Options(): boolean {
  throw new Untranslated('Queue_Options')
}

// queue.cpp:294
export function Queue_Exit(): boolean {
  throw new Untranslated('Queue_Exit')
}

// queue.cpp:321
export function Queue_AI(): void {
  throw new Untranslated('Queue_AI')
}

// queue.cpp:374
export function Queue_AI_Normal(): void {
  throw new Untranslated('Queue_AI_Normal')
}

// queue.cpp:2833
export function Execute_DoList(arg0: number, arg1: number, net: unknown, arg3: TCountDownTimerClass | null, their_frame: unknown, their_sent: unknown, their_recv: unknown): number {
  throw new Untranslated('Execute_DoList')
}

// queue.cpp:3082
export function Clean_DoList(net: unknown): void {
  throw new Untranslated('Clean_DoList')
}

// queue.cpp:3988
export function Init_Queue_Mono(net: unknown): void {
  throw new Untranslated('Init_Queue_Mono')
}

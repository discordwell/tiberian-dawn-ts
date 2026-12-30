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

// Translated to TypeScript and changed: FTIMER.H, and the timers of the system clock from the library's TIMER.H.

/** The number of the current game tick. Other modules import it, and change it with `Set_Frame`. */
export let Frame = 0

export function Set_Frame(value: number): void {
  Frame = value | 0
}

/** Counts down to zero by one for each game tick. The C++ reads one as if it were a number, here `Time()`. */
export class TCountDownTimerClass {
  Started: number
  DelayTime: number

  constructor(set = 0) {
    this.Started = Frame
    this.DelayTime = set | 0
  }

  Set(set: number): void {
    this.Started = Frame
    this.DelayTime = set | 0
  }

  Clear(): void {
    this.Started = -1
    this.DelayTime = 0
  }

  Get_Start(): number {
    return this.Started
  }

  Get_Delay(): number {
    return this.DelayTime
  }

  Active(): boolean {
    return this.Started !== -1
  }

  Expired(): boolean {
    return this.Time() === 0
  }

  Time(): number {
    const remain = (this.DelayTime - (Frame - this.Started)) | 0
    return remain < 0 ? 0 : remain
  }
}

/** The system clock, in sixtieths of a second. The engine reads no clock: whoever shows the game sets it. Only what is shown depends on it. */
export let SystemTicks = 0

export function Set_System_Ticks(value: number): void {
  SystemTicks = value | 0
}

/** Counts down to zero by one for each sixtieth of a second. */
export class CountDownTimerClass {
  Ends = 0

  Set(set: number): void {
    this.Ends = (SystemTicks + set) | 0
  }

  Time(): number {
    return Math.max(0, (this.Ends - SystemTicks) | 0)
  }
}

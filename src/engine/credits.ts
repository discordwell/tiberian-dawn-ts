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

// Translated to TypeScript and changed: CREDITS.CPP and its header.

import {
  Untranslated,
} from './all.ts'

export class CreditClass {
  Credits: number = 0
  Current: number = 0
  IsToRedraw: boolean = false
  IsUp: boolean = false
  IsAudible: boolean = false
  Countdown: number = 0

  // credits.cpp:59
  Construct_Credit(): void {
    throw new Untranslated('CreditClass::CreditClass')
  }

  // credits.h:57
  Update(forced: boolean = false, redraw: boolean = false): void {
    throw new Untranslated('CreditClass::Update')
  }

  // credits.cpp:89
  Graphic_Logic(forced: boolean = false): void {
    throw new Untranslated('CreditClass::Graphic_Logic')
  }

  // credits.cpp:142
  AI(forced: boolean = false): void {
    throw new Untranslated('CreditClass::AI')
  }
}

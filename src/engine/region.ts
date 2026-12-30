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

// Translated to TypeScript and changed: REGION.CPP and its header.

import {
  Untranslated,
} from './all.ts'

export class RegionClass {
  Threat: number = 0

  // region.h:44
  Construct_Region(): void {
    throw new Untranslated('RegionClass::RegionClass')
  }

  // region.h:51
  Reset_Threat(): void {
    throw new Untranslated('RegionClass::Reset_Threat')
  }

  // region.h:52
  Adjust_Threat(threat: number, neg: number): void {
    throw new Untranslated('RegionClass::Adjust_Threat')
  }

  // region.h:53
  Threat_Value(): number {
    throw new Untranslated('RegionClass::Threat_Value')
  }
}

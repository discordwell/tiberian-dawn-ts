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

// Translated to TypeScript and changed: REGION.H.

/** How dangerous a part of the map is for a house. */
export class RegionClass {
  Threat: number = 0

  Construct_Region(): void {
    this.Threat = 0
  }

  Reset_Threat(): void {
    this.Threat = 0
  }

  Adjust_Threat(threat: number, neg: number): void {
    if (neg) this.Threat = (this.Threat - threat) | 0
    else this.Threat = (this.Threat + threat) | 0
  }

  Threat_Value(): number {
    return this.Threat
  }
}

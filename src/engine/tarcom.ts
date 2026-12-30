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

// Translated to TypeScript and changed: TARCOM.CPP and its header.

import {
  TurretClass, Untranslated,
} from './all.ts'

export class TarComClass extends TurretClass {

  // tarcom.h:55
  Construct_TarCom_Void(): void {
    throw new Untranslated('TarComClass::TarComClass')
  }

  // tarcom.h:56
  Construct_TarCom(classid: number, house: number): void {
    throw new Untranslated('TarComClass::TarComClass')
  }

  // tarcom.cpp:58
  Destruct_TarCom(): void {
    throw new Untranslated('TarComClass::~TarComClass')
  }

  // tarcom.cpp:99
  override AI(): void {
    throw new Untranslated('TarComClass::AI')
  }
}

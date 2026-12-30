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

// Translated to TypeScript and changed: ADATA.CPP and its header.

import {
  ARMOR_NONE, HOUSE_NONE, ObjectTypeClass, TXT_NONE, Untranslated, type HouseClass, type ObjectClass,
} from './all.ts'

export class AnimTypeClass extends ObjectTypeClass {
  IsNormalized: boolean = false
  IsGroundLayer: boolean = false
  IsTranslucent: boolean = false
  IsWhiteTrans: boolean = false
  IsFlameThrower: boolean = false
  IsScorcher: boolean = false
  IsCraterForming: boolean = false
  IsSticky: boolean = false
  Type: number = 0 // AnimType, 1 byte
  Size: number = 0
  Biggest: number = 0
  Damage: number = 0 // 32 bits, no sign
  Delay: number = 0 // 8 bits, no sign
  Start: number = 0
  LoopStart: number = 0
  LoopEnd: number = 0
  Stages: number = 0
  Loops: number = 0 // 8 bits, no sign
  Sound: number = 0 // VocType, 1 byte
  ChainTo: number = 0 // AnimType, 1 byte
  static Pointers: (AnimTypeClass | null)[] = Array.from({ length: 78 }, () => null)

  constructor(anim: number, name: string, size: number, biggest: number, isnormal: boolean, iswhitetrans: boolean, isscorcher: boolean, iscrater: boolean, issticky: boolean, ground: boolean, istrans: boolean, isflame: boolean, damage: number, delaytime: number, start: number, loopstart: number, loopend: number, stages: number, loops: number, sound: number, chainto: number) {
    super(true, false, false, true, false, false, true, true, TXT_NONE, name, ARMOR_NONE, 0)
    this.Biggest = biggest
    this.ChainTo = chainto
    this.Damage = damage
    this.Delay = delaytime
    this.IsCraterForming = iscrater
    this.IsFlameThrower = isflame
    this.IsGroundLayer = ground
    this.IsNormalized = isnormal
    this.IsScorcher = isscorcher
    this.IsSticky = issticky
    this.IsTranslucent = istrans
    this.IsWhiteTrans = iswhitetrans
    this.LoopEnd = loopend
    this.LoopStart = loopstart
    this.Loops = loops
    this.Size = size
    this.Sound = sound
    this.Stages = stages
    this.Start = start
    this.Type = anim
  }

  // type.h:1661
  override What_Am_I(): number {
    throw new Untranslated('AnimTypeClass::What_Am_I')
  }

  // type.h:1663
  static As_Reference(type: number): AnimTypeClass {
    throw new Untranslated('AnimTypeClass::As_Reference')
  }

  // type.h:1664
  static Init(arg0: number): void {
    throw new Untranslated('AnimTypeClass::Init')
  }

  // adata.cpp:2411
  static override One_Time(): void {
    throw new Untranslated('AnimTypeClass::One_Time')
  }

  // type.h:1667
  override Create_And_Place(arg0: number, arg1: number = HOUSE_NONE): boolean {
    throw new Untranslated('AnimTypeClass::Create_And_Place')
  }

  // type.h:1668
  override Create_One_Of(arg0: HouseClass | null): ObjectClass | null {
    throw new Untranslated('AnimTypeClass::Create_One_Of')
  }
}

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
  RTTI_ANIMTYPE, HOUSE_NONE, ANIM_NONE, ANIM_FBALL1, ANIM_GRENADE, ANIM_FRAG1, ANIM_FRAG2, ANIM_VEH_HIT1, ANIM_VEH_HIT2, ANIM_VEH_HIT3,
  ANIM_ART_EXP1, ANIM_NAPALM1, ANIM_NAPALM2, ANIM_NAPALM3, ANIM_SMOKE_PUFF, ANIM_PIFF, ANIM_PIFFPIFF, ANIM_FLAME_N, ANIM_FLAME_NE, ANIM_FLAME_E,
  ANIM_FLAME_SE, ANIM_FLAME_S, ANIM_FLAME_SW, ANIM_FLAME_W, ANIM_FLAME_NW, ANIM_CHEM_N, ANIM_CHEM_NE, ANIM_CHEM_E, ANIM_CHEM_SE, ANIM_CHEM_S,
  ANIM_CHEM_SW, ANIM_CHEM_W, ANIM_CHEM_NW, ANIM_FIRE_SMALL, ANIM_FIRE_MED, ANIM_FIRE_MED2, ANIM_FIRE_TINY, ANIM_MUZZLE_FLASH, ANIM_SMOKE_M,
  ANIM_BURN_SMALL, ANIM_BURN_MED, ANIM_BURN_BIG, ANIM_ON_FIRE_SMALL, ANIM_ON_FIRE_MED, ANIM_ON_FIRE_BIG, ANIM_SAM_N, ANIM_SAM_NE, ANIM_SAM_E,
  ANIM_SAM_SE, ANIM_SAM_S, ANIM_SAM_SW, ANIM_SAM_W, ANIM_SAM_NW, ANIM_GUN_N, ANIM_GUN_NE, ANIM_GUN_E, ANIM_GUN_SE, ANIM_GUN_S, ANIM_GUN_SW,
  ANIM_GUN_W, ANIM_GUN_NW, ANIM_LZ_SMOKE, ANIM_ION_CANNON, ANIM_ATOM_BLAST, ANIM_CRATE_DEVIATOR, ANIM_CRATE_DOLLAR, ANIM_CRATE_EARTH,
  ANIM_CRATE_EMPULSE, ANIM_CRATE_INVUN, ANIM_CRATE_MINE, ANIM_CRATE_RAPID, ANIM_CRATE_STEALTH, ANIM_CRATE_MISSILE, ANIM_ATOM_DOOR, ANIM_MOVE_FLASH,
  ANIM_OILFIELD_BURN, ANIM_TRIC_DIE, ANIM_TREX_DIE, ANIM_STEG_DIE, ANIM_RAPT_DIE, ANIM_CHEM_BALL, ANIM_COUNT, ANIM_FIRST, ARMOR_NONE, VOC_NONE,
  VOC_FLAMER1, VOC_GUN20, VOC_ION_CANNON, VOC_NUKE_EXPLODE, VOC_XPLOBIG4, VOC_XPLOBIG6, VOC_XPLOS, VOC_XPLOSML2, TXT_NONE,
  ObjectTypeClass, type HouseClass, type ObjectClass,
} from './all.ts'
import { MixFileClass } from '../formats/mixfile.ts'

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
  /** By AnimType. */
  static Pointers: readonly AnimTypeClass[] = []

  constructor(anim: number, name: string, size: number, biggest: number, isnormal: boolean, iswhitetrans: boolean, isscorcher: boolean, iscrater: boolean, issticky: boolean, ground: boolean, istrans: boolean, isflame: boolean, damage: number, delaytime: number, start: number, loopstart: number, loopend: number, stages: number, loops: number, sound: number, chainto: number) {
    super(true, false, false, true, false, false, true, true, TXT_NONE, name, ARMOR_NONE, 0)
    this.Biggest = biggest
    this.ChainTo = chainto
    this.Damage = damage
    this.Delay = delaytime & 0xFF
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
    this.Loops = loops & 0xFF
    this.Size = size
    this.Sound = sound
    this.Stages = stages
    this.Start = start
    this.Type = anim
  }

  // Never: nobody asks the type of an animation
  override What_Am_I(): number {
    return RTTI_ANIMTYPE
  }

  static As_Reference(type: number): AnimTypeClass {
    return AnimTypeClass.Pointers[type]!
  }

  static Init(_theater: number): void {}

  static override One_Time(): void {
    for (let index = ANIM_FIRST; index < ANIM_COUNT; index++) {
      const anim = AnimTypeClass.As_Reference(index)
      // The C++ takes a loose file of this name from the game's folder first.
      anim.ImageData = MixFileClass.Retrieve(`${anim.IniName}.SHP`)
    }
  }

  // Never: only the editor asked for this
  override Create_And_Place(_cell: number, _house: number = HOUSE_NONE): boolean {
    return false
  }

  // Never: only the editor asked for this
  override Create_One_Of(_house: HouseClass | null): ObjectClass | null {
    return null
  }
}

//                                     anim                 name        size biggest normal white  scorch crater sticky ground trans  flame  damage  delay start   loopstart loopend stages loops  sound             chainto
// Dinosaur death animations
const TricDie      = new AnimTypeClass(ANIM_TRIC_DIE,       'TRIC',     32,  4,      true,  false, false, false, false, true,  true,  false, 0,      2,    176,    0,        0,      20,    0,     VOC_NONE,         ANIM_NONE)
const TRexDie      = new AnimTypeClass(ANIM_TREX_DIE,       'TREX',     48,  4,      true,  false, false, false, false, true,  true,  false, 0,      2,    144,    0,        0,      40,    0,     VOC_NONE,         ANIM_NONE)
const StegDie      = new AnimTypeClass(ANIM_STEG_DIE,       'STEG',     33,  4,      true,  false, false, false, false, true,  true,  false, 0,      2,    176,    0,        0,      22,    0,     VOC_NONE,         ANIM_NONE)
const RaptDie      = new AnimTypeClass(ANIM_RAPT_DIE,       'RAPT',     24,  4,      true,  false, false, false, false, true,  true,  false, 0,      2,    144,    0,        0,      40,    0,     VOC_NONE,         ANIM_NONE)
const SAMN         = new AnimTypeClass(ANIM_SAM_N,          'SAMFIRE',  55,  4,      false, false, false, false, false, false, false, false, 0,      1,    18 * 0, 0,        0,      18,    0,     VOC_NONE,         ANIM_NONE)
const SAMNW        = new AnimTypeClass(ANIM_SAM_NW,         'SAMFIRE',  55,  22,     false, false, false, false, false, false, false, false, 0,      1,    18 * 1, 0,        0,      18,    0,     VOC_NONE,         ANIM_NONE)
const SAMW         = new AnimTypeClass(ANIM_SAM_W,          'SAMFIRE',  55,  40,     false, false, false, false, false, false, false, false, 0,      1,    18 * 2, 0,        0,      18,    0,     VOC_NONE,         ANIM_NONE)
const SAMSW        = new AnimTypeClass(ANIM_SAM_SW,         'SAMFIRE',  55,  58,     false, false, false, false, false, false, false, false, 0,      1,    18 * 3, 0,        0,      18,    0,     VOC_NONE,         ANIM_NONE)
const SAMS         = new AnimTypeClass(ANIM_SAM_S,          'SAMFIRE',  55,  76,     false, false, false, false, false, false, false, false, 0,      1,    18 * 4, 0,        0,      18,    0,     VOC_NONE,         ANIM_NONE)
const SAMSE        = new AnimTypeClass(ANIM_SAM_SE,         'SAMFIRE',  55,  94,     false, false, false, false, false, false, false, false, 0,      1,    18 * 5, 0,        0,      18,    0,     VOC_NONE,         ANIM_NONE)
const SAME         = new AnimTypeClass(ANIM_SAM_E,          'SAMFIRE',  55,  112,    false, false, false, false, false, false, false, false, 0,      1,    18 * 6, 0,        0,      18,    0,     VOC_NONE,         ANIM_NONE)
const SAMNE        = new AnimTypeClass(ANIM_SAM_NE,         'SAMFIRE',  55,  130,    false, false, false, false, false, false, false, false, 0,      1,    18 * 7, 0,        0,      18,    0,     VOC_NONE,         ANIM_NONE)
const LZSmoke      = new AnimTypeClass(ANIM_LZ_SMOKE,       'SMOKLAND', 32,  72,     true,  false, false, false, false, true,  false, false, 0,      1,    0,      72,       91,     -1,    255,   VOC_NONE,         ANIM_NONE)
/*
**	Flammable object burning animations. Primarily used on trees and buildings.
*/
const BurnSmall    = new AnimTypeClass(ANIM_BURN_SMALL,     'BURN-S',   11,  13,     false, false, false, false, false, true,  false, false, 0x0008, 1,    0,      30,       62,     -1,    4,     VOC_NONE,         ANIM_NONE)
const BurnMed      = new AnimTypeClass(ANIM_BURN_MED,       'BURN-M',   14,  13,     false, false, false, false, false, true,  false, false, 0x0010, 1,    0,      30,       62,     -1,    4,     VOC_NONE,         ANIM_NONE)
const BurnBig      = new AnimTypeClass(ANIM_BURN_BIG,       'BURN-L',   23,  13,     false, false, true,  false, false, true,  false, false, 0x0018, 1,    0,      30,       62,     -1,    4,     VOC_NONE,         ANIM_NONE)
/*
**	Flammable object burning animations that trail into smoke. Used for
**	buildings and the gunboat.
*/
const OnFireSmall  = new AnimTypeClass(ANIM_ON_FIRE_SMALL,  'BURN-S',   11,  13,     false, false, false, false, false, true,  false, false, 0x0008, 1,    0,      30,       62,     -1,    4,     VOC_NONE,         ANIM_SMOKE_M)
const OnFireMed    = new AnimTypeClass(ANIM_ON_FIRE_MED,    'BURN-M',   14,  13,     false, false, false, false, false, true,  false, false, 0x0010, 1,    0,      30,       62,     -1,    4,     VOC_NONE,         ANIM_ON_FIRE_SMALL)
const OnFireBig    = new AnimTypeClass(ANIM_ON_FIRE_BIG,    'BURN-L',   23,  13,     false, false, true,  false, false, true,  false, false, 0x0018, 1,    0,      30,       62,     -1,    4,     VOC_NONE,         ANIM_ON_FIRE_MED)
/*
**	Flame thrower animations. These are direction specific.
*/
const FlameN       = new AnimTypeClass(ANIM_FLAME_N,        'FLAME-N',  0,   9,      false, false, false, false, false, false, false, true,  0,      1,    0,      0,        -1,     -1,    1,     VOC_NONE,         ANIM_NONE)
const FlameNW      = new AnimTypeClass(ANIM_FLAME_NW,       'FLAME-NW', 0,   9,      false, false, false, false, false, false, false, true,  0,      1,    0,      0,        -1,     -1,    1,     VOC_NONE,         ANIM_NONE)
const FlameW       = new AnimTypeClass(ANIM_FLAME_W,        'FLAME-W',  0,   9,      false, false, false, false, false, false, false, true,  0,      1,    0,      0,        -1,     -1,    1,     VOC_NONE,         ANIM_NONE)
const FlameSW      = new AnimTypeClass(ANIM_FLAME_SW,       'FLAME-SW', 0,   9,      false, false, false, false, false, false, false, true,  0,      1,    0,      0,        -1,     -1,    1,     VOC_NONE,         ANIM_NONE)
const FlameS       = new AnimTypeClass(ANIM_FLAME_S,        'FLAME-S',  0,   9,      false, false, false, false, false, false, false, true,  0,      1,    0,      0,        -1,     -1,    1,     VOC_NONE,         ANIM_NONE)
const FlameSE      = new AnimTypeClass(ANIM_FLAME_SE,       'FLAME-SE', 0,   9,      false, false, false, false, false, false, false, true,  0,      1,    0,      0,        -1,     -1,    1,     VOC_NONE,         ANIM_NONE)
const FlameE       = new AnimTypeClass(ANIM_FLAME_E,        'FLAME-E',  0,   9,      false, false, false, false, false, false, false, true,  0,      1,    0,      0,        -1,     -1,    1,     VOC_NONE,         ANIM_NONE)
const FlameNE      = new AnimTypeClass(ANIM_FLAME_NE,       'FLAME-NE', 0,   9,      false, false, false, false, false, false, false, true,  0,      1,    0,      0,        -1,     -1,    1,     VOC_NONE,         ANIM_NONE)
/*
**	Chem sprayer animations. These are direction specific.
*/
const ChemN        = new AnimTypeClass(ANIM_CHEM_N,         'CHEM-N',   0,   9,      false, false, false, false, false, false, false, false, 0,      1,    0,      0,        -1,     -1,    1,     VOC_NONE,         ANIM_NONE)
const ChemNW       = new AnimTypeClass(ANIM_CHEM_NW,        'CHEM-NW',  0,   9,      false, false, false, false, false, false, false, false, 0,      1,    0,      0,        -1,     -1,    1,     VOC_NONE,         ANIM_NONE)
const ChemW        = new AnimTypeClass(ANIM_CHEM_W,         'CHEM-W',   0,   9,      false, false, false, false, false, false, false, false, 0,      1,    0,      0,        -1,     -1,    1,     VOC_NONE,         ANIM_NONE)
const ChemSW       = new AnimTypeClass(ANIM_CHEM_SW,        'CHEM-SW',  0,   9,      false, false, false, false, false, false, false, false, 0,      1,    0,      0,        -1,     -1,    1,     VOC_NONE,         ANIM_NONE)
const ChemS        = new AnimTypeClass(ANIM_CHEM_S,         'CHEM-S',   0,   9,      false, false, false, false, false, false, false, false, 0,      1,    0,      0,        -1,     -1,    1,     VOC_NONE,         ANIM_NONE)
const ChemSE       = new AnimTypeClass(ANIM_CHEM_SE,        'CHEM-SE',  0,   9,      false, false, false, false, false, false, false, false, 0,      1,    0,      0,        -1,     -1,    1,     VOC_NONE,         ANIM_NONE)
const ChemE        = new AnimTypeClass(ANIM_CHEM_E,         'CHEM-E',   0,   9,      false, false, false, false, false, false, false, false, 0,      1,    0,      0,        -1,     -1,    1,     VOC_NONE,         ANIM_NONE)
const ChemNE       = new AnimTypeClass(ANIM_CHEM_NE,        'CHEM-NE',  0,   9,      false, false, false, false, false, false, false, false, 0,      1,    0,      0,        -1,     -1,    1,     VOC_NONE,         ANIM_NONE)
const Grenade      = new AnimTypeClass(ANIM_GRENADE,        'VEH-HIT2', 21,  1,      true,  false, false, true,  false, true,  false, false, 0,      1,    0,      0,        -1,     -1,    1,     VOC_GUN20,        ANIM_NONE)
const FBall1       = new AnimTypeClass(ANIM_FBALL1,         'FBALL1',   67,  6,      true,  false, false, true,  false, false, false, false, 0,      1,    0,      0,        -1,     -1,    1,     VOC_XPLOS,        ANIM_NONE)
const Frag1        = new AnimTypeClass(ANIM_FRAG1,          'FRAG1',    45,  3,      true,  false, false, true,  true,  true,  false, false, 0,      1,    0,      0,        -1,     -1,    1,     VOC_XPLOBIG4,     ANIM_NONE)
const Frag3        = new AnimTypeClass(ANIM_FRAG2,          'FRAG3',    41,  3,      true,  false, false, true,  false, true,  false, false, 0,      1,    0,      0,        -1,     -1,    1,     VOC_XPLOBIG6,     ANIM_NONE)
const VehHit1      = new AnimTypeClass(ANIM_VEH_HIT1,       'VEH-HIT1', 30,  4,      true,  false, false, false, true,  false, false, false, 0,      1,    0,      0,        -1,     -1,    1,     VOC_XPLOS,        ANIM_NONE)
const VehHit2      = new AnimTypeClass(ANIM_VEH_HIT2,       'VEH-HIT2', 21,  1,      true,  false, false, false, true,  false, false, false, 0,      1,    0,      0,        -1,     -1,    1,     VOC_XPLOS,        ANIM_NONE)
const VehHit3      = new AnimTypeClass(ANIM_VEH_HIT3,       'VEH-HIT3', 19,  3,      true,  false, false, false, true,  false, false, false, 0,      1,    0,      0,        -1,     -1,    1,     VOC_XPLOS,        ANIM_NONE)
const ArtExp1      = new AnimTypeClass(ANIM_ART_EXP1,       'ART-EXP1', 41,  1,      true,  false, false, true,  false, false, false, false, 0,      1,    0,      0,        -1,     -1,    1,     VOC_XPLOSML2,     ANIM_NONE)
const Napalm1      = new AnimTypeClass(ANIM_NAPALM1,        'NAPALM1',  21,  5,      false, false, true,  false, false, false, false, false, 0,      1,    0,      0,        -1,     -1,    1,     VOC_FLAMER1,      ANIM_NONE)
const Napalm2      = new AnimTypeClass(ANIM_NAPALM2,        'NAPALM2',  41,  5,      false, false, true,  false, false, false, false, false, 0,      1,    0,      0,        -1,     -1,    1,     VOC_FLAMER1,      ANIM_NONE)
const Napalm3      = new AnimTypeClass(ANIM_NAPALM3,        'NAPALM3',  78,  5,      false, false, true,  false, false, false, false, false, 0,      1,    0,      0,        -1,     -1,    1,     VOC_FLAMER1,      ANIM_NONE)
const SmokePuff    = new AnimTypeClass(ANIM_SMOKE_PUFF,     'SMOKEY',   24,  2,      true,  false, false, false, false, false, true,  false, 0,      1,    0,      0,        -1,     -1,    1,     VOC_NONE,         ANIM_NONE)
const Piff         = new AnimTypeClass(ANIM_PIFF,           'PIFF',     13,  1,      true,  false, false, false, false, false, false, false, 0,      1,    0,      0,        -1,     -1,    1,     VOC_NONE,         ANIM_NONE)
const PiffPiff     = new AnimTypeClass(ANIM_PIFFPIFF,       'PIFFPIFF', 20,  2,      true,  false, false, false, false, false, false, false, 0,      1,    0,      0,        -1,     -1,    1,     VOC_NONE,         ANIM_NONE)
const Fire3        = new AnimTypeClass(ANIM_FIRE_SMALL,     'FIRE3',    23,  0,      false, false, false, false, false, true,  false, false, 0x0008, 1,    0,      0,        -1,     -1,    2,     VOC_NONE,         ANIM_NONE)
const Fire1        = new AnimTypeClass(ANIM_FIRE_MED2,      'FIRE1',    23,  0,      false, false, true,  false, false, true,  false, false, 0x0010, 1,    0,      0,        -1,     -1,    3,     VOC_NONE,         ANIM_NONE)
const Fire4        = new AnimTypeClass(ANIM_FIRE_TINY,      'FIRE4',    7,   0,      false, false, false, false, false, true,  false, false, 0x0008, 1,    0,      0,        -1,     -1,    3,     VOC_NONE,         ANIM_NONE)
const Fire2        = new AnimTypeClass(ANIM_FIRE_MED,       'FIRE2',    23,  0,      false, false, true,  false, false, true,  false, false, 0x0010, 1,    0,      0,        -1,     -1,    3,     VOC_NONE,         ANIM_NONE)
const OilFieldBurn = new AnimTypeClass(ANIM_OILFIELD_BURN,  'FLMSPT',   42,  58,     true,  false, false, false, false, true,  false, false, 0,      1,    0,      33,       99,     66,    65535, VOC_NONE,         ANIM_NONE)
const Gunfire      = new AnimTypeClass(ANIM_MUZZLE_FLASH,   'GUNFIRE',  16,  0,      false, false, false, false, false, true,  true,  false, 0,      1,    0,      0,        0,      1,     1,     VOC_NONE,         ANIM_NONE)
const SmokeM       = new AnimTypeClass(ANIM_SMOKE_M,        'SMOKE_M',  28,  30,     true,  false, false, false, false, true,  false, false, 0,      1,    0,      67,       -1,     -1,    6,     VOC_NONE,         ANIM_NONE)
/*
**	Mini-gun fire effect -- used by guard towers.
*/
const GUNN         = new AnimTypeClass(ANIM_GUN_N,          'MINIGUN',  18,  0,      false, false, false, false, false, false, false, false, 0,      1,    0,      0,        0,      6,     0,     VOC_NONE,         ANIM_NONE)
const GUNNW        = new AnimTypeClass(ANIM_GUN_NW,         'MINIGUN',  18,  0,      false, false, false, false, false, false, false, false, 0,      1,    6,      0,        0,      6,     0,     VOC_NONE,         ANIM_NONE)
const GUNW         = new AnimTypeClass(ANIM_GUN_W,          'MINIGUN',  18,  0,      false, false, false, false, false, false, false, false, 0,      1,    12,     0,        0,      6,     0,     VOC_NONE,         ANIM_NONE)
const GUNSW        = new AnimTypeClass(ANIM_GUN_SW,         'MINIGUN',  18,  0,      false, false, false, false, false, false, false, false, 0,      1,    18,     0,        0,      6,     0,     VOC_NONE,         ANIM_NONE)
const GUNS         = new AnimTypeClass(ANIM_GUN_S,          'MINIGUN',  18,  0,      false, false, false, false, false, false, false, false, 0,      1,    24,     0,        0,      6,     0,     VOC_NONE,         ANIM_NONE)
const GUNSE        = new AnimTypeClass(ANIM_GUN_SE,         'MINIGUN',  18,  0,      false, false, false, false, false, false, false, false, 0,      1,    30,     0,        0,      6,     0,     VOC_NONE,         ANIM_NONE)
const GUNE         = new AnimTypeClass(ANIM_GUN_E,          'MINIGUN',  18,  0,      false, false, false, false, false, false, false, false, 0,      1,    36,     0,        0,      6,     0,     VOC_NONE,         ANIM_NONE)
const GUNNE        = new AnimTypeClass(ANIM_GUN_NE,         'MINIGUN',  18,  0,      false, false, false, false, false, false, false, false, 0,      1,    42,     0,        0,      6,     0,     VOC_NONE,         ANIM_NONE)
const IonCannon    = new AnimTypeClass(ANIM_ION_CANNON,     'IONSFX',   48,  11,     false, false, true,  true,  false, false, false, false, 0,      1,    0,      0,        0,      15,    0,     VOC_ION_CANNON,   ANIM_ART_EXP1)
const AtomBomb     = new AnimTypeClass(ANIM_ATOM_BLAST,     'ATOMSFX',  72,  19,     false, false, true,  true,  false, false, false, false, 0,      1,    0,      0,        0,      -1,    0,     VOC_NUKE_EXPLODE, ANIM_NONE)
const AtomDoor     = new AnimTypeClass(ANIM_ATOM_DOOR,      'ATOMDOOR', 48,  19,     false, false, true,  true,  true,  false, false, false, 0,      1,    0,      0,        0,      -1,    0,     VOC_NONE,         ANIM_NONE)
const CDeviator    = new AnimTypeClass(ANIM_CRATE_DEVIATOR, 'DEVIATOR', 48,  0,      true,  false, false, false, false, false, false, false, 0,      2,    0,      0,        0,      -1,    0,     VOC_NONE,         ANIM_NONE)
const CDollar      = new AnimTypeClass(ANIM_CRATE_DOLLAR,   'DOLLAR',   48,  0,      true,  false, false, false, false, false, false, false, 0,      2,    0,      0,        0,      -1,    0,     VOC_NONE,         ANIM_NONE)
const CEarth       = new AnimTypeClass(ANIM_CRATE_EARTH,    'EARTH',    48,  0,      true,  false, false, false, false, false, false, false, 0,      2,    0,      0,        0,      -1,    0,     VOC_NONE,         ANIM_NONE)
const CEmpulse     = new AnimTypeClass(ANIM_CRATE_EMPULSE,  'EMPULSE',  48,  0,      true,  false, false, false, false, false, false, false, 0,      2,    0,      0,        0,      -1,    0,     VOC_NONE,         ANIM_NONE)
const CInvun       = new AnimTypeClass(ANIM_CRATE_INVUN,    'INVUN',    48,  0,      true,  false, false, false, false, false, false, false, 0,      2,    0,      0,        0,      -1,    0,     VOC_NONE,         ANIM_NONE)
const CMine        = new AnimTypeClass(ANIM_CRATE_MINE,     'MINE',     48,  0,      true,  false, false, false, false, false, false, false, 0,      2,    0,      0,        0,      -1,    0,     VOC_NONE,         ANIM_NONE)
const CRapid       = new AnimTypeClass(ANIM_CRATE_RAPID,    'RAPID',    48,  0,      true,  false, false, false, false, false, false, false, 0,      2,    0,      0,        0,      -1,    0,     VOC_NONE,         ANIM_NONE)
const CStealth     = new AnimTypeClass(ANIM_CRATE_STEALTH,  'STEALTH2', 48,  0,      true,  false, false, false, false, false, false, false, 0,      2,    0,      0,        0,      -1,    0,     VOC_NONE,         ANIM_NONE)
const CMissile     = new AnimTypeClass(ANIM_CRATE_MISSILE,  'MISSILE2', 48,  0,      true,  false, false, false, false, false, false, false, 0,      2,    0,      0,        0,      -1,    0,     VOC_NONE,         ANIM_NONE)
const MoveFlash    = new AnimTypeClass(ANIM_MOVE_FLASH,     'MOVEFLSH', 24,  0,      true,  true,  false, false, false, true,  false, false, 0,      1,    0,      0,        0,      -1,    0,     VOC_NONE,         ANIM_NONE)
const ChemBall     = new AnimTypeClass(ANIM_CHEM_BALL,      'CHEMBALL', 21,  5,      false, false, false, false, false, false, false, false, 0,      1,    0,      0,        -1,     -1,    1,     VOC_FLAMER1,      ANIM_NONE)

AnimTypeClass.Pointers = [
  FBall1, Grenade, Frag1, Frag3, VehHit1, VehHit2, VehHit3, ArtExp1, Napalm1, Napalm2,
  Napalm3, SmokePuff, Piff, PiffPiff, FlameN, FlameNE, FlameE, FlameSE, FlameS, FlameSW,
  FlameW, FlameNW, ChemN, ChemNE, ChemE, ChemSE, ChemS, ChemSW, ChemW, ChemNW,
  Fire3, Fire2, Fire1, Fire4, Gunfire, SmokeM, BurnSmall, BurnMed, BurnBig, OnFireSmall,
  OnFireMed, OnFireBig, SAMN, SAMNE, SAME, SAMSE, SAMS, SAMSW, SAMW, SAMNW,
  GUNN, GUNNE, GUNE, GUNSE, GUNS, GUNSW, GUNW, GUNNW, LZSmoke, IonCannon,
  AtomBomb, CDeviator, CDollar, CEarth, CEmpulse, CInvun, CMine, CRapid, CStealth, CMissile,
  AtomDoor, MoveFlash, OilFieldBurn, TricDie, TRexDie, StegDie, RaptDie, ChemBall,
]

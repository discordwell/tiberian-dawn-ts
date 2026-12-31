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

// Translated to TypeScript and changed: BBDATA.CPP and its header.

import {
  RTTI_BULLETTYPE, MPH_MEDIUM_SLOW, MPH_MEDIUM_FAST, MPH_FAST, MPH_ROCKET, MPH_VERY_FAST, MPH_LIGHT_SPEED, HOUSE_NONE, BULLET_BULLET, BULLET_APDS,
  BULLET_HE, BULLET_SSM, BULLET_SSM2, BULLET_SAM, BULLET_TOW, BULLET_FLAME, BULLET_CHEMSPRAY, BULLET_NAPALM, BULLET_GRENADE, BULLET_LASER,
  BULLET_NUKE_UP, BULLET_NUKE_DOWN, BULLET_HONEST_JOHN, BULLET_SPREADFIRE, BULLET_HEADBUTT, BULLET_TREXBITE, BULLET_COUNT, BULLET_FIRST, ANIM_NONE,
  ANIM_FRAG1, ANIM_VEH_HIT1, ANIM_VEH_HIT2, ANIM_VEH_HIT3, ANIM_ART_EXP1, ANIM_NAPALM2, ANIM_NAPALM3, ANIM_PIFF, ANIM_PIFFPIFF, ANIM_ATOM_BLAST,
  WARHEAD_SA, WARHEAD_HE, WARHEAD_AP, WARHEAD_FIRE, WARHEAD_LASER, WARHEAD_HOLLOW_POINT, WARHEAD_HEADBUTT, WARHEAD_FEEDME, ARMOR_NONE, TXT_NONE,
  ObjectTypeClass, type HouseClass, type ObjectClass,
} from './all.ts'
import { MixFileClass } from '../formats/mixfile.ts'

export class BulletTypeClass extends ObjectTypeClass {
  IsHigh: boolean = false
  IsArcing: boolean = false
  IsHoming: boolean = false
  IsDropping: boolean = false
  IsInvisible: boolean = false
  IsProximityArmed: boolean = false
  IsFlameEquipped: boolean = false
  IsFueled: boolean = false
  IsFaceless: boolean = false
  IsInaccurate: boolean = false
  IsTranslucent: boolean = false
  IsAntiAircraft: boolean = false
  Type: number = 0 // BulletType, 1 byte
  MaxSpeed: number = 0 // MPHType, 1 byte
  Warhead: number = 0 // WarheadType, 1 byte
  Explosion: number = 0 // AnimType, 1 byte
  ROT: number = 0 // 8 bits, no sign
  Arming: number = 0
  Range: number = 0
  /** By BulletType. */
  static Pointers: readonly BulletTypeClass[] = []

  constructor(type: number, ininame: string, is_high: boolean, is_homing: boolean, is_arcing: boolean, is_dropping: boolean, is_invisible: boolean, is_proximity_armed: boolean, is_flame_equipped: boolean, is_fueled: boolean, is_faceless: boolean, is_inaccurate: boolean, is_translucent: boolean, is_antiaircraft: boolean, arming: number, range: number, maxspeed: number, rot: number, warhead: number, explosion: number) {
    super(true, false, false, true, false, false, true, true, TXT_NONE, ininame, ARMOR_NONE, 0)
    this.Explosion = explosion
    this.IsHigh = is_high
    this.IsAntiAircraft = is_antiaircraft
    this.IsTranslucent = is_translucent
    this.IsArcing = is_arcing
    this.IsHoming = is_homing
    this.IsDropping = is_dropping
    this.IsInvisible = is_invisible
    this.IsProximityArmed = is_proximity_armed
    this.IsFlameEquipped = is_flame_equipped
    this.IsFueled = is_fueled
    this.IsFaceless = is_faceless
    this.IsInaccurate = is_inaccurate
    this.Type = type
    this.Warhead = warhead
    this.MaxSpeed = maxspeed
    this.ROT = rot
    this.Arming = arming
    this.Range = range
  }

  // Never: nobody asks the type of a shot
  override What_Am_I(): number {
    return RTTI_BULLETTYPE
  }

  static As_Reference(type: number): BulletTypeClass {
    return BulletTypeClass.Pointers[type]!
  }

  static Init(_theater: number): void {}

  static override One_Time(): void {
    /*
    **	Load the bullet shapes.
    */
    for (let index = BULLET_FIRST; index < BULLET_COUNT; index++) {
      const bullet = BulletTypeClass.As_Reference(index)

      if (!bullet.IsInvisible) {
        // The C++ takes a loose file of this name from the game's folder first.
        bullet.ImageData = MixFileClass.Retrieve(`${bullet.IniName}.SHP`)
      }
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

//                                          type                ininame     high   homing arcing drop   invis  prox   flame  fuel   faceless inacc  trans  aa     arm range speed            rot warhead               explosion
/***************************************************************************
**	Detailed information about each class of bullet (projectile) in the game.
*/
// Its type is BULLET_BULLET, though it stands at BULLET_SNIPER.
const ClassSniper     = new BulletTypeClass(BULLET_BULLET,      '50cal',    false, false, false, false, true,  false, false, false, true,    false, false, false, 0,  0,    MPH_LIGHT_SPEED, 0,  WARHEAD_HOLLOW_POINT, ANIM_PIFF)
const ClassBullet     = new BulletTypeClass(BULLET_BULLET,      '50cal',    false, false, false, false, true,  false, false, false, true,    false, false, false, 0,  0,    MPH_LIGHT_SPEED, 0,  WARHEAD_SA,           ANIM_PIFF)
const ClassSpreadfire = new BulletTypeClass(BULLET_SPREADFIRE,  '50cal',    true,  false, false, false, true,  false, false, false, true,    false, false, false, 0,  0,    MPH_LIGHT_SPEED, 0,  WARHEAD_HE,           ANIM_PIFFPIFF)
const ClassAPDS       = new BulletTypeClass(BULLET_APDS,        '120mm',    false, false, false, false, false, false, false, false, true,    false, false, false, 0,  0,    MPH_VERY_FAST,   0,  WARHEAD_AP,           ANIM_VEH_HIT3)
const Class120mm      = new BulletTypeClass(BULLET_HE,          '120mm',    true,  false, true,  false, false, false, false, false, true,    true,  false, false, 0,  0,    MPH_MEDIUM_FAST, 0,  WARHEAD_HE,           ANIM_ART_EXP1)
const ClassMissile    = new BulletTypeClass(BULLET_SSM,         'DRAGON',   true,  true,  false, false, false, true,  true,  true,  false,   true,  true,  true,  7,  0,    MPH_ROCKET,      5,  WARHEAD_HE,           ANIM_FRAG1)
const ClassMissile2   = new BulletTypeClass(BULLET_SSM2,        'DRAGON',   true,  true,  false, false, false, true,  true,  true,  false,   true,  true,  true,  9,  0,    MPH_ROCKET,      7,  WARHEAD_HE,           ANIM_FRAG1)
const ClassPatriot    = new BulletTypeClass(BULLET_SAM,         'MISSILE',  true,  true,  false, false, false, true,  true,  true,  false,   false, false, true,  0,  0,    MPH_VERY_FAST,   10, WARHEAD_AP,           ANIM_VEH_HIT1)
const ClassDragon     = new BulletTypeClass(BULLET_TOW,         'DRAGON',   true,  true,  false, false, false, true,  true,  true,  false,   false, true,  true,  3,  0,    MPH_ROCKET,      5,  WARHEAD_AP,           ANIM_VEH_HIT2)
const ClassFlame      = new BulletTypeClass(BULLET_FLAME,       'FLAME',    false, false, false, false, true,  false, false, true,  false,   false, false, false, 12, 12,   MPH_FAST,        0,  WARHEAD_FIRE,         ANIM_NONE)
const ClassChem       = new BulletTypeClass(BULLET_CHEMSPRAY,   'FLAME',    false, false, false, false, true,  false, false, true,  false,   false, false, false, 12, 12,   MPH_FAST,        0,  WARHEAD_HE,           ANIM_NONE)
const ClassNapalm     = new BulletTypeClass(BULLET_NAPALM,      'BOMBLET',  true,  false, false, true,  false, false, false, false, true,    false, true,  false, 24, 24,   MPH_MEDIUM_SLOW, 0,  WARHEAD_FIRE,         ANIM_NAPALM2)
const ClassGrenade    = new BulletTypeClass(BULLET_GRENADE,     'BOMB',     true,  false, true,  false, false, false, false, false, true,    true,  true,  false, 0,  0,    MPH_MEDIUM_SLOW, 0,  WARHEAD_HE,           ANIM_VEH_HIT2)
const ClassLaser      = new BulletTypeClass(BULLET_LASER,       'Laser',    true,  false, false, false, true,  false, false, false, true,    false, false, false, 0,  0,    MPH_LIGHT_SPEED, 0,  WARHEAD_LASER,        ANIM_NONE)
const ClassNukeUp     = new BulletTypeClass(BULLET_NUKE_UP,     'ATOMICUP', true,  false, false, false, false, true,  false, false, true,    false, false, false, 0,  0,    MPH_VERY_FAST,   0,  WARHEAD_HE,           ANIM_FRAG1)
const ClassNukeDown   = new BulletTypeClass(BULLET_NUKE_DOWN,   'ATOMICDN', true,  false, false, false, false, true,  false, false, true,    false, false, false, 0,  0,    MPH_VERY_FAST,   0,  WARHEAD_HE,           ANIM_ATOM_BLAST)
const ClassHonestJohn = new BulletTypeClass(BULLET_HONEST_JOHN, 'MISSILE',  true,  false, false, false, false, true,  true,  true,  false,   false, false, false, 10, 0,    MPH_FAST,        10, WARHEAD_FIRE,         ANIM_NAPALM3)
const ClassHeadButt   = new BulletTypeClass(BULLET_HEADBUTT,    'GORE',     false, false, false, false, true,  false, false, false, true,    false, false, false, 0,  0,    MPH_LIGHT_SPEED, 0,  WARHEAD_HEADBUTT,     ANIM_NONE)
const ClassTRexBite   = new BulletTypeClass(BULLET_TREXBITE,    'CHEW',     false, false, false, false, true,  false, false, false, true,    false, false, false, 0,  0,    MPH_LIGHT_SPEED, 0,  WARHEAD_FEEDME,       ANIM_NONE)

BulletTypeClass.Pointers = [
  ClassSniper, ClassBullet, ClassAPDS, Class120mm, ClassMissile, ClassMissile2, ClassPatriot, ClassDragon, ClassFlame, ClassChem,
  ClassNapalm, ClassGrenade, ClassLaser, ClassNukeUp, ClassNukeDown, ClassHonestJohn, ClassSpreadfire, ClassHeadButt, ClassTRexBite,
]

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

// Translated to TypeScript and changed: CONST.CPP. The tables that work on coordinates are in coord.ts, those of facings in facing.ts.

import {
  ANIM_CHEM_N, ANIM_FBALL1, ANIM_FLAME_N, ANIM_GUN_N, ANIM_MUZZLE_FLASH, ANIM_NONE, BLUE, BULLET_APDS, BULLET_BULLET, BULLET_CHEMSPRAY, BULLET_FLAME, BULLET_GRENADE, BULLET_HE, BULLET_HEADBUTT, BULLET_HONEST_JOHN, BULLET_LASER, BULLET_NAPALM, BULLET_SAM, BULLET_SNIPER, BULLET_SPREADFIRE, BULLET_SSM, BULLET_SSM2, BULLET_TOW, BULLET_TREXBITE, DKGREY, VOC_BAZOOKA, VOC_DINOATK1, VOC_FLAMER1, VOC_LASER, VOC_MGUN11, VOC_MGUN2, VOC_MINI, VOC_NONE, VOC_RIFLE, VOC_ROCKET1, VOC_ROCKET2, VOC_SNIPER, VOC_TANK1, VOC_TANK2, VOC_TANK3, VOC_TANK4, VOC_TOSS, WEAPON_NONE,
} from './defines.ts'

/** By SourceType. */
export const SourceName: readonly string[] = ['North', 'East', 'South', 'West', 'Shipping', 'Beach', 'Air', 'Visible', 'EnemyBase', 'HomeBase', 'Ocean']

/** Where infantry stops in a cell, as coordinates within it: the center, upper left, upper right, lower left, lower right. */
export const StoppingCoordAbs: readonly number[] = [0x00800080, 0x00400040, 0x004000C0, 0x00C00040, 0x00C000C0]

/** WeaponTypeClass of TYPE.H. Range is in leptons, ROF in ticks between two shots. */
export interface WeaponTypeClass {
  readonly Fires: number
  readonly Attack: number
  readonly ROF: number
  readonly Range: number
  readonly Sound: number
  readonly Anim: number
}

/**
 * By WeaponType. WEAPON_NONE has an entry too, since a cargo plane that hunts fires without asking whether it can. The original then reads the 9 bytes in front
 * of its table, and this is what they say (but for the sound, which has the number -40h there).
 */
export const Weapons: readonly WeaponTypeClass[] = Object.assign([
  { Fires: BULLET_SNIPER, Attack: 125, ROF: 40, Range: 0x0580, Sound: VOC_SNIPER, Anim: ANIM_NONE }, // WEAPON_RIFLE
  { Fires: BULLET_SPREADFIRE, Attack: 25, ROF: 50, Range: 0x0400, Sound: VOC_MINI, Anim: ANIM_GUN_N }, // WEAPON_CHAIN_GUN
  { Fires: BULLET_BULLET, Attack: 1, ROF: 7, Range: 0x01C0, Sound: VOC_RIFLE, Anim: ANIM_NONE }, // WEAPON_PISTOL
  { Fires: BULLET_BULLET, Attack: 15, ROF: 20, Range: 0x0200, Sound: VOC_MGUN2, Anim: ANIM_NONE }, // WEAPON_M16
  { Fires: BULLET_TOW, Attack: 30, ROF: 60, Range: 0x0400, Sound: VOC_BAZOOKA, Anim: ANIM_NONE }, // WEAPON_DRAGON
  { Fires: BULLET_FLAME, Attack: 35, ROF: 50, Range: 0x0200, Sound: VOC_FLAMER1, Anim: ANIM_FLAME_N }, // WEAPON_FLAMETHROWER
  { Fires: BULLET_FLAME, Attack: 50, ROF: 50, Range: 0x0200, Sound: VOC_FLAMER1, Anim: ANIM_FLAME_N }, // WEAPON_FLAME_TONGUE
  { Fires: BULLET_CHEMSPRAY, Attack: 80, ROF: 70, Range: 0x0200, Sound: VOC_FLAMER1, Anim: ANIM_CHEM_N }, // WEAPON_CHEMSPRAY
  { Fires: BULLET_GRENADE, Attack: 50, ROF: 60, Range: 0x0340, Sound: VOC_TOSS, Anim: ANIM_NONE }, // WEAPON_GRENADE
  { Fires: BULLET_APDS, Attack: 25, ROF: 60, Range: 0x0400, Sound: VOC_TANK2, Anim: ANIM_MUZZLE_FLASH }, // WEAPON_75MM
  { Fires: BULLET_APDS, Attack: 30, ROF: 50, Range: 0x04C0, Sound: VOC_TANK3, Anim: ANIM_MUZZLE_FLASH }, // WEAPON_105MM
  { Fires: BULLET_APDS, Attack: 40, ROF: 80, Range: 0x04C0, Sound: VOC_TANK4, Anim: ANIM_MUZZLE_FLASH }, // WEAPON_120MM
  { Fires: BULLET_APDS, Attack: 40, ROF: 60, Range: 0x0600, Sound: VOC_TANK4, Anim: ANIM_MUZZLE_FLASH }, // WEAPON_TURRET_GUN
  { Fires: BULLET_SSM, Attack: 75, ROF: 80, Range: 0x0500, Sound: VOC_ROCKET1, Anim: ANIM_NONE }, // WEAPON_MAMMOTH_TUSK
  { Fires: BULLET_SSM2, Attack: 75, ROF: 80, Range: 0x0600, Sound: VOC_ROCKET1, Anim: ANIM_NONE }, // WEAPON_MLRS
  { Fires: BULLET_HE, Attack: 150, ROF: 65, Range: 0x0600, Sound: VOC_TANK1, Anim: ANIM_MUZZLE_FLASH }, // WEAPON_155MM
  { Fires: BULLET_BULLET, Attack: 15, ROF: 30, Range: 0x0400, Sound: VOC_MGUN11, Anim: ANIM_GUN_N }, // WEAPON_M60MG
  { Fires: BULLET_SSM, Attack: 60, ROF: 35, Range: 0x0780, Sound: VOC_ROCKET2, Anim: ANIM_NONE }, // WEAPON_TOMAHAWK
  { Fires: BULLET_SSM, Attack: 60, ROF: 40, Range: 0x0680, Sound: VOC_ROCKET2, Anim: ANIM_NONE }, // WEAPON_TOW_TWO
  { Fires: BULLET_NAPALM, Attack: 100, ROF: 20, Range: 0x0480, Sound: VOC_NONE, Anim: ANIM_NONE }, // WEAPON_NAPALM
  { Fires: BULLET_LASER, Attack: 200, ROF: 90, Range: 0x0780, Sound: VOC_LASER, Anim: ANIM_NONE }, // WEAPON_OBELISK_LASER
  { Fires: BULLET_SAM, Attack: 50, ROF: 50, Range: 0x0780, Sound: VOC_ROCKET2, Anim: ANIM_NONE }, // WEAPON_NIKE
  { Fires: BULLET_HONEST_JOHN, Attack: 100, ROF: 200, Range: 0x0A00, Sound: VOC_ROCKET1, Anim: ANIM_NONE }, // WEAPON_HONEST_JOHN
  { Fires: BULLET_HEADBUTT, Attack: 100, ROF: 30, Range: 0x0180, Sound: VOC_DINOATK1, Anim: ANIM_NONE }, // WEAPON_STEG
  { Fires: BULLET_TREXBITE, Attack: 155, ROF: 30, Range: 0x0180, Sound: VOC_DINOATK1, Anim: ANIM_NONE }, // WEAPON_TREX
], { [WEAPON_NONE]: { Fires: BULLET_SNIPER, Attack: 0x40, ROF: 0, Range: 0x00C000C0, Sound: VOC_NONE, Anim: ANIM_FBALL1 } })

/** WarheadTypeClass of TYPE.H. Modifier has 256ths of the damage by ArmorType. */
export interface WarheadTypeClass {
  readonly SpreadFactor: number
  readonly IsWallDestroyer: boolean
  readonly IsWoodDestroyer: boolean
  readonly IsTiberiumDestroyer: boolean
  readonly Modifier: readonly number[]
}

/** By WarheadType. */
export const Warheads: readonly WarheadTypeClass[] = [
  { SpreadFactor: 2, IsWallDestroyer: false, IsWoodDestroyer: false, IsTiberiumDestroyer: false, Modifier: [0xFF, 0x80, 0x90, 0x40, 0x40] }, // WARHEAD_SA: Small arms -- good against infantry.
  { SpreadFactor: 6, IsWallDestroyer: true, IsWoodDestroyer: true, IsTiberiumDestroyer: true, Modifier: [0xE0, 0xC0, 0x90, 0x40, 0xFF] }, // WARHEAD_HE: High explosive -- good against buildings & infantry.
  { SpreadFactor: 6, IsWallDestroyer: true, IsWoodDestroyer: true, IsTiberiumDestroyer: false, Modifier: [0x40, 0xC0, 0xC0, 0xFF, 0x80] }, // WARHEAD_AP: Armor piercing -- good against armor.
  { SpreadFactor: 8, IsWallDestroyer: false, IsWoodDestroyer: true, IsTiberiumDestroyer: true, Modifier: [0xE0, 0xFF, 0xB0, 0x40, 0x80] }, // WARHEAD_FIRE: Incendiary -- Good against flammables.
  { SpreadFactor: 4, IsWallDestroyer: false, IsWoodDestroyer: false, IsTiberiumDestroyer: false, Modifier: [0xFF, 0xFF, 0xFF, 0xFF, 0xFF] }, // WARHEAD_LASER: Light Amplification of Stimulated Emission by Radiation.
  { SpreadFactor: 7, IsWallDestroyer: true, IsWoodDestroyer: true, IsTiberiumDestroyer: true, Modifier: [0xFF, 0xFF, 0xC0, 0xC0, 0xC0] }, // WARHEAD_PB: Particle beam (neutron beam).
  { SpreadFactor: 4, IsWallDestroyer: false, IsWoodDestroyer: false, IsTiberiumDestroyer: false, Modifier: [0xFF, 0x20, 0x20, 0x10, 0x10] }, // WARHEAD_FIST: Punching in hand-to-hand combat.
  { SpreadFactor: 4, IsWallDestroyer: false, IsWoodDestroyer: false, IsTiberiumDestroyer: false, Modifier: [0xFF, 0x20, 0x20, 0x10, 0x10] }, // WARHEAD_FOOT: Kicking in hand-to-hand combat.
  { SpreadFactor: 4, IsWallDestroyer: false, IsWoodDestroyer: false, IsTiberiumDestroyer: false, Modifier: [0xFF, 0x08, 0x08, 0x08, 0x08] }, // WARHEAD_HOLLOW_POINT: Sniper bullet type.
  { SpreadFactor: 255, IsWallDestroyer: false, IsWoodDestroyer: false, IsTiberiumDestroyer: false, Modifier: [0xFF, 0x01, 0x01, 0x01, 0x01] }, // WARHEAD_SPORE
  { SpreadFactor: 1, IsWallDestroyer: true, IsWoodDestroyer: true, IsTiberiumDestroyer: false, Modifier: [0xFF, 0xC0, 0x80, 0x20, 0x08] }, // WARHEAD_HEADBUTT
  { SpreadFactor: 1, IsWallDestroyer: true, IsWoodDestroyer: true, IsTiberiumDestroyer: false, Modifier: [0xFF, 0xC0, 0x80, 0x20, 0x08] }, // WARHEAD_FEEDME
]

const S1 = 0x00, S2 = 0x40, S3 = 0x70, S4 = 0xA0, S5 = 0xC0, S6 = 0xFF

/** GroundType of DEFINES.H. Cost has 256ths of the full speed by SpeedType, Color the radar's. */
export interface GroundType {
  readonly Color: number
  readonly Cost: readonly number[]
  readonly Build: boolean
}

/** By LandType. The columns of Cost: foot, tracked, harvester, wheeled, winged, hover, float. */
export const Ground: readonly GroundType[] = [
  { Color: 66, Cost: [S3, S3, S3, S4, S6, S5, S1], Build: true }, // LAND_CLEAR
  { Color: 68, Cost: [S5, S4, S4, S4, S6, S5, S1], Build: true }, // LAND_ROAD
  { Color: BLUE, Cost: [S1, S1, S1, S1, S6, S5, S6], Build: false }, // LAND_WATER
  { Color: DKGREY, Cost: [S1, S1, S1, S1, S6, S1, S1], Build: false }, // LAND_ROCK
  { Color: DKGREY, Cost: [S1, S1, S1, S1, S6, S1, S1], Build: false }, // LAND_WALL
  { Color: 143, Cost: [S3, S3, S3, S4, S6, S5, S1], Build: false }, // LAND_TIBERIUM
  { Color: 66, Cost: [S3, S3, S3, S4, S6, S5, S1], Build: false }, // LAND_BEACH
]

/** By TheaterType: the name, the name of its MIX file, and the ending of its files. */
export const Theaters: readonly { readonly Name: string; readonly Root: string; readonly Suffix: string }[] = [
  { Name: 'DESERT', Root: 'DESERT', Suffix: 'DES' },
  { Name: 'JUNGLE', Root: 'JUNGLE', Suffix: 'JUN' },
  { Name: 'TEMPERATE', Root: 'TEMPERAT', Suffix: 'TEM' },
  { Name: 'WINTER', Root: 'WINTER', Suffix: 'WIN' },
]

/** The colours of a house: only the 16 from 176 on change. */
function Remap(...colors: number[]): Uint8Array {
  const table = Uint8Array.from({ length: 256 }, (_, index) => index)
  table.set(colors, 176)
  return table
}
export const RemapYellow = Remap(176, 177, 178, 179, 180, 181, 182, 183, 184, 185, 186, 187, 188, 189, 190, 191)
export const RemapRed = Remap(127, 126, 125, 124, 122, 46, 120, 47, 125, 124, 123, 122, 42, 121, 120, 120)
export const RemapBlueGreen = Remap(2, 119, 118, 135, 136, 138, 112, 12, 118, 135, 136, 137, 138, 139, 114, 112)
export const RemapOrange = Remap(24, 25, 26, 27, 29, 31, 46, 47, 26, 27, 28, 29, 30, 31, 43, 47)
export const RemapGreen = Remap(5, 165, 166, 167, 159, 142, 140, 199, 166, 167, 157, 3, 159, 143, 142, 141)
export const RemapBlue = Remap(161, 200, 201, 202, 204, 205, 206, 12, 201, 202, 203, 204, 205, 115, 198, 114)
export const RemapNone = Remap(176, 177, 178, 179, 180, 181, 182, 183, 184, 185, 186, 187, 188, 189, 190, 191)

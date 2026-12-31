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

// Translated to TypeScript and changed: OPTIONS.CPP and its header, and Obfuscate of INIT.CPP.
// The palette follows from the settings here, and nothing of the game depends on it. So Adjust_Palette is in src/browser/remap-palette.ts, and whoever
// shows the game calls it when a setting has changed.

import { Calculate_CRC } from '../formats/crc.ts'
import {
  Bound, Cardinal_To_Fixed, Fixed_To_Cardinal, G, PARM_3POINT, PARM_6PLAYER, PARM_BIB, PARM_COMBAT, PARM_HELIPAD, PARM_HUMAN, PARM_IQ, PARM_MCV, PARM_SCORE,
  PARM_SCROLLING, PARM_SQUISH, PARM_TREETARGET, PARM_TRUENAME, Sound_Effect_Voctype_Coordinate_Int, Special, TICKS_PER_SECOND, TIMER_SECOND, Theme,
  VOC_BLEEPY3, WWGetPrivateProfileInt, WWGetPrivateProfileString, WWWritePrivateProfileInt,
} from './all.ts'

const OPTIONS = 'Options'

/** Four rows, one after the other as in memory: a GameSpeed above 7, which a file can hold, reads on in the next row. */
const _adjust = [
  2, 2, 1, 1, 1, 1, 1, 1,
  3, 3, 3, 2, 2, 2, 1, 1,
  5, 4, 4, 3, 3, 2, 2, 1,
  7, 6, 5, 4, 4, 4, 3, 2,
]

/** What the player has set. GameSpeed is part of the game: Normalize_Delay turns it into the length of animations. */
export class OptionsClass {
  /**
   * This is actually the delay between game frames expressed as 1/60 of
   * a second. The default value is 4 (1/15 second).
   */
  GameSpeed: number = 0 // 32 bits, no sign
  /** Distance to scroll. */
  ScrollRate: number = 0
  Brightness: number = 0 // 8 bits, no sign
  /** Volume for sound effects. */
  Volume: number = 0 // 8 bits, no sign
  /** Volume for scores. */
  ScoreVolume: number = 0 // 8 bits, no sign
  /** Value. */
  Contrast: number = 0 // 8 bits, no sign
  /** Saturation. */
  Color: number = 0 // 8 bits, no sign
  /** Hue. */
  Tint: number = 0 // 8 bits, no sign
  /** Does map autoscroll? */
  AutoScroll: boolean = false
  /** Score should repeat? */
  IsScoreRepeat: boolean = false
  /** Score list should shuffle? */
  IsScoreShuffle: boolean = false
  /** Announce enemy deaths? */
  IsDeathAnnounce: boolean = false
  /** Allow free direction scrolling? */
  IsFreeScroll: boolean = false

  constructor() {
    this.Construct_Options()
  }

  Construct_Options(): void {
    this.GameSpeed = TIMER_SECOND / TICKS_PER_SECOND
    this.ScrollRate = TIMER_SECOND / TICKS_PER_SECOND
    this.Volume = 0xE0
    this.ScoreVolume = 0x90
    this.Contrast = 0x80
    this.Color = 0x80
    this.Contrast = 0x80
    this.Tint = 0x80
    this.Brightness = 0x80
    this.AutoScroll = true
    this.IsDeathAnnounce = false
    this.IsScoreRepeat = false
    this.IsScoreShuffle = false
    this.IsFreeScroll = false
  }

  /** This performs any one time initialization for the options class. */
  One_Time(): void {
    Theme.Player?.Set_Score_Vol(this.ScoreVolume)
  }

  // Page: test/browser/page.test.ts
  Process(): void {}

  /** Here it does nothing: see the head of this file. */
  Fixup_Palette(): void {}

  /** Controls the play shuffle setting. */
  Set_Shuffle(on: boolean): void {
    this.IsScoreShuffle = on
  }

  /** Controls the score repeat option. */
  Set_Repeat(on: boolean): void {
    this.IsScoreRepeat = on
  }

  /** Sets the global score volume to that specified, from 0 to 255. */
  Set_Score_Volume(volume: number): void {
    volume = Bound(volume, 0, 255)
    this.ScoreVolume = volume
    Theme.Player?.Set_Score_Vol(this.ScoreVolume)
  }

  /** Sets the sound effects volume level, from 0 to 255. With `feedback` it can be heard. */
  Set_Sound_Volume(volume: number, feedback: boolean): void {
    volume = Bound(volume, 0, 255)
    this.Volume = volume
    if (feedback) {
      Sound_Effect_Voctype_Coordinate_Int(VOC_BLEEPY3, 0)
    }
  }

  /** Keeps the middle half of the range: 0 becomes 0x40, and 0xFF becomes 0xC0. */
  Set_Brightness(brightness: number): void {
    this.Brightness = (0x40 + Fixed_To_Cardinal(0x80, brightness)) & 0xFF
  }

  Get_Brightness(): number {
    return Cardinal_To_Fixed(0x80, this.Brightness - 0x40)
  }

  Set_Color(color: number): void {
    this.Color = color & 0xFF
  }

  Get_Color(): number {
    return this.Color
  }

  /** Keeps the middle half of the range, as Set_Brightness does. */
  Set_Contrast(contrast: number): void {
    this.Contrast = (0x40 + Fixed_To_Cardinal(0x80, contrast)) & 0xFF
  }

  Get_Contrast(): number {
    return Cardinal_To_Fixed(0x80, this.Contrast - 0x40)
  }

  Set_Tint(tint: number): void {
    this.Tint = tint & 0xFF
  }

  Get_Tint(): number {
    return this.Tint
  }

  /**
   * Reads the options from the text of CONQUER.INI. Whoever has the file hands it over; without one the settings stay as they are.
   *
   * SlowPalette, which is for old graphics cards, is left out.
   */
  // Page: read when the game starts. Held against the original with 1500 files made by chance
  Load_Settings(buffer: string | null = null): void {
    if (buffer === null) return
    const Int = (entry: string, def: number): number => WWGetPrivateProfileInt(OPTIONS, entry, def, buffer)
    // A field of one bit keeps the lowest one, so 2 is off.
    const Bit = (entry: string, def: number): boolean => (Int(entry, def) & 1) !== 0

    /*
    **	Read in the Options values
    */
    this.GameSpeed = Int('GameSpeed', 4) >>> 0
    this.ScrollRate = Int('ScrollRate', 4)
    this.Set_Brightness(Int('Brightness', 0x80))
    this.Set_Sound_Volume(Int('Volume', 0xA0), false)
    this.Set_Score_Volume(Int('ScoreVolume', 0xFF))
    this.Set_Contrast(Int('Contrast', 0x80))
    this.Set_Color(Int('Color', 0x80))
    this.Set_Tint(Int('Tint', 0x80))
    this.AutoScroll = Bit('AutoScroll', 1)
    this.Set_Repeat(Bit('IsScoreRepeat', 0))
    this.Set_Shuffle(Bit('IsScoreShuffle', 0))
    this.IsDeathAnnounce = Bit('DeathAnnounce', 0)
    this.IsFreeScroll = Bit('FreeScrolling', 0)

    /** Whether the entry holds the secret word that belongs to this number. */
    const Is_Phrase = (entry: string, code: number): boolean => Obfuscate(WWGetPrivateProfileString(OPTIONS, entry, '', 128, buffer)) === code

    /*
    **	Check for and possible enable true object names.
    */
    if (Is_Phrase('TrueNames', PARM_TRUENAME)) {
      Special.IsNamed = true
    }

    /*
    **	Enable 6 player games if special flag is detected.
    */
    if (Is_Phrase('Players', PARM_6PLAYER)) {
      G.MPlayerMax = 6
    }

    /*
    **	Enable three point turning logic as indicated.
    */
    if (Is_Phrase('Rotation', PARM_3POINT)) {
      Special.IsThreePoint = true
    }

    /*
    **	Allow purchase of the helipad separately from the helicopter.
    */
    if (Is_Phrase('Helipad', PARM_HELIPAD)) {
      Special.IsSeparate = true
    }

    /*
    **	Allow the MCV to undeploy rather than sell.
    */
    if (Is_Phrase('MCV', PARM_MCV)) {
      Special.IsMCVDeploy = true
    }

    /*
    **	Allow disabling of building bibs so that tigher building packing can occur.
    */
    if (Is_Phrase('Bibs', PARM_BIB)) {
      Special.IsRoad = true
    }

    /*
    **	Allow targeting of trees without having to hold down the shift key.
    */
    if (Is_Phrase('TreeTarget', PARM_TREETARGET)) {
      Special.IsTreeTarget = true
    }

    /*
    **	Allow infantry to fire while moving. Attacker gets advantage with this flag.
    */
    if (Is_Phrase('Combat', PARM_COMBAT)) {
      Special.IsDefenderAdvantage = false
    }

    /*
    **	Allow custom scores.
    */
    if (Is_Phrase('Scores', PARM_SCORE)) {
      Special.IsVariation = true
    }

    /*
    **	Smarter self defense logic. Tanks will try to run over adjacent infantry. Buildings
    **	will automatically return fire if they are fired upon. Infantry will run from an
    **	incoming explosive (grenade or napalm) or damage that can't be directly addressed.
    */
    if (Is_Phrase('CombatIQ', PARM_IQ)) {
      Special.IsSmartDefense = true
      Special.IsScatter = true
    }

    /*
    **	Enable the infantry squish marks when run over by a vehicle.
    */
    if (Is_Phrase('Overrun', PARM_SQUISH)) {
      Special.IsGross = true
    }

    /*
    **	Enable the human generated sound effects.
    */
    if (Is_Phrase('Sounds', PARM_HUMAN)) {
      Special.IsJuvenile = true
    }

    /*
    **	Scrolling is disabled over the tabs with this option.
    */
    if (Is_Phrase('Scrolling', PARM_SCROLLING)) {
      Special.IsScrollMod = true
    }
  }

  /**
   * Returns the text of CONQUER.INI with the options in it. `buffer` is the file as it was, whose other entries are carried over. Whoever has the file
   * stores it.
   *
   * As in the original, Brightness and Contrast are written as they are kept. Load_Settings sends them through Set_Brightness and Set_Contrast once more.
   * So each time the file is written and read moves them halfway to the middle, and Set does the same with each mission.
   */
  Save_Settings(buffer: string = ''): string {
    const Write = (entry: string, value: number | boolean): void => {
      buffer = WWWritePrivateProfileInt(OPTIONS, entry, Number(value), buffer)
    }

    /*
    **	Save Options settings
    */
    Write('GameSpeed', this.GameSpeed | 0)
    Write('ScrollRate', this.ScrollRate)
    Write('Brightness', this.Brightness)
    Write('Volume', this.Volume)
    Write('ScoreVolume', this.ScoreVolume)
    Write('Contrast', this.Contrast)
    Write('Color', this.Color)
    Write('Tint', this.Tint)
    Write('AutoScroll', this.AutoScroll)
    Write('IsScoreRepeat', this.IsScoreRepeat)
    Write('IsScoreShuffle', this.IsScoreShuffle)
    Write('DeathAnnounce', this.IsDeathAnnounce)
    Write('FreeScrolling', this.IsFreeScroll)
    return buffer
  }

  /** Sets options based on current settings, after a fresh scenario load. */
  Set(): void {
    this.Set_Brightness(this.Brightness)
    this.Set_Contrast(this.Contrast)
    this.Set_Color(this.Color)
    this.Set_Tint(this.Tint)
    this.Set_Sound_Volume(this.Volume, false)
    this.Set_Score_Volume(this.ScoreVolume)
    this.Set_Repeat(this.IsScoreRepeat)
    this.Set_Shuffle(this.IsScoreShuffle)
  }

  /**
   * Normalizes delay factor to keep rate constant.
   *
   * This routine is used to adjust delay factors that MUST be synchronized on all machines
   * but should maintain a speed as close to constant as possible. Building animations are
   * a good example of this.
   */
  Normalize_Delay(delay: number): number {
    if (delay) {
      if (delay < 5) {
        delay = _adjust[(delay - 1) * 8 + this.GameSpeed]
      } else {
        // GameSpeed is unsigned, and so is the division.
        delay = ((Math.imul(delay, 8) >>> 0) / (this.GameSpeed + 1)) | 0
      }
    }
    return delay
  }

  /** Convert to a real volume value. */
  Normalize_Sound(volume: number): number {
    return Fixed_To_Cardinal(volume, this.Volume)
  }
}

/** Turns a secret word into the number by which the game knows it. The C++ meant to keep the words out of the program. */
// Page: read when the game starts. Held against the original with 3013 words
function Obfuscate(string: string): number {
  const buffer = new Uint8Array(128)

  /*
  **	Only upper case letters are significant.
  */
  let length = Math.min(string.length, buffer.length - 1)
  for (let index = 0; index < length; index++) {
    const char = string.charCodeAt(index)
    buffer[index] = char >= 0x61 && char <= 0x7A ? char - 0x20 : char
  }

  /*
  **	Ensure that only visible ASCII characters compose the key phrase.
  */
  for (let index = 0; index < length; index++) {
    if (buffer[index] <= 0x20 || buffer[index] >= 0x7F) {
      buffer[index] = 0x41 + (index % 26)
    }
  }

  /*
  **	Extend the length to be at least a minimum number of characters, and an even multiple of four.
  */
  if (length < 16 || length & 0x03) {
    const maxlen = Math.max(16, (length + 3) & 0x00FC)
    for (let index = length; index < maxlen; index++) {
      buffer[index] = 0x41 + (((0x3F ^ buffer[index - length]) + index) % 26)
    }
    length = maxlen
  }
  const phrase = buffer.subarray(0, length)

  /*
  **	Transform the buffer into a number. This transformation is character
  **	order dependant.
  */
  let code = Calculate_CRC(phrase)
  const copy = code

  /*
  **	Reverse the character string and combine with the previous transformation.
  */
  code ^= Calculate_CRC(phrase.toReversed())

  /*
  **	Perform a self referential transformation.
  */
  code ^= copy

  /*
  **	Unroll and combine the code value into the pass phrase and then perform
  **	another self referential transformation.
  */
  for (let index = 0; index < length; index++) {
    code ^= phrase[index]
    const temp = code & 0xFF
    phrase[index] ^= temp
    code = (code >> 8) | (temp << 24)
  }

  /*
  **	Introduce loss into the vector.
  */
  const _lossbits = [0x00, 0x08, 0x00, 0x20, 0x00, 0x04, 0x10, 0x00]
  const _addbits = [0x10, 0x00, 0x00, 0x80, 0x40, 0x00, 0x00, 0x04]
  for (let index = 0; index < length; index++) {
    phrase[index] = (phrase[index] | _addbits[index % 8]) & ~_lossbits[index % 8]
  }

  /*
  **	Perform a general cypher transformation on the vector
  **	and use the vector itself as the cypher key.
  */
  const Short = (value: number): number => (value << 16) >> 16
  const Char = (index: number): number => (phrase[index] << 24) >> 24
  for (let index = 0; index < length; index += 4) {
    const key1 = Char(index)
    const key2 = Char(index + 1)
    const key3 = Char(index + 2)
    const key4 = Char(index + 3)

    let val1 = Short(key1 * key1)
    let val2 = Short(key2 + key2)
    let val3 = Short(key3 + key3)
    let val4 = Short(key4 * key4)

    const s3 = val3
    val3 ^= val1
    val3 = Short(val3 * key1)
    const s2 = val2
    val2 ^= val4
    val2 = Short(val2 + val3)
    val2 = Short(val2 * key3)
    val3 = Short(val3 + val2)

    val1 ^= val2
    val4 ^= val3

    val2 ^= s3
    val3 ^= s2

    phrase[index] = val1
    phrase[index + 1] = val2
    phrase[index + 2] = val3
    phrase[index + 3] = val4
  }

  /*
  **	Convert this final vector into a cypher key code to be
  **	returned by this routine.
  */
  return Calculate_CRC(phrase) >>> 0
}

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

// Translated to TypeScript and changed: the sound effects of AUDIO.CPP.

import {
  Bound, Cardinal_To_Fixed, Cell_X, Coord_Cell, Coord_XCell, Distance_Cell, Fixed_To_Cardinal, Lepton_To_Cell, type CELL, type COORDINATE,
} from '../engine/coord.ts'
import { MAP_CELL_W, VOC_NONE } from '../engine/defines.ts'
import type { Sample, SoundClass } from './sound.ts'

/** What the sounds need to know of the game. */
export interface SoundGame {
  /** Options.Volume, 0 to 255, for all but the music. */
  readonly Volume: number
  /** Special.IsJuvenile. */
  readonly IsJuvenile: boolean
  /** The view of the player: Map.TacticalCoord, Map.TacLeptonWidth and Map.In_View. */
  readonly TacticalCoord: COORDINATE
  readonly TacLeptonWidth: number
  In_View(cell: CELL): boolean
  /** The sound in a file of the archives, or null. The same name gives the same object. */
  Retrieve(name: string): Sample | null
}

/** The sound has a second version, made by mouth. */
const IN_JUV = 1
/** The sound is an answer of a soldier or a driver, and each has two voices. */
const IN_VAR = 2

/** For each VocType its file and its priority. */
const SoundEffectName: readonly (readonly [Name: string, Priority: number, Where?: number])[] = [
  ['BOMBIT1', 20], ['CMON1', 20], ['GOTIT1', 20], ['KEEPEM1', 20], ['LAUGH1', 20], ['LEFTY1', 20], ['NOPRBLM1', 20], ['ONIT1', 20], ['RAMYELL1', 20],
  ['ROKROLL1', 20], ['TUFFGUY1', 20], ['YEAH1', 20], ['YES1', 20], ['YO1', 20], ['GIRLOKAY', 20], ['GIRLYEAH', 20], ['GUYOKAY1', 20], ['GUYYEAH1', 20],
  ['2DANGR1', 10, IN_VAR], ['ACKNO', 10, IN_VAR], ['AFFIRM1', 10, IN_VAR], ['AWAIT1', 10, IN_VAR], ['MOVOUT1', 10, IN_VAR], ['NEGATV1', 10, IN_VAR],
  ['NOPROB', 10, IN_VAR], ['READY', 10, IN_VAR], ['REPORT1', 10, IN_VAR], ['RITWAWA', 10, IN_VAR], ['ROGER', 10, IN_VAR], ['UGOTIT', 10, IN_VAR],
  ['UNIT1', 10, IN_VAR], ['VEHIC1', 10, IN_VAR], ['YESSIR1', 10, IN_VAR], ['BAZOOK1', 1, IN_JUV], ['BLEEP2', 1, IN_JUV], ['BOMB1', 1, IN_JUV],
  ['BUTTON', 1, IN_JUV], ['COMCNTR1', 10, IN_JUV], ['CONSTRU2', 10, IN_JUV], ['CRUMBLE', 1, IN_JUV], ['FLAMER2', 4, IN_JUV], ['GUN18', 4, IN_JUV],
  ['GUN19', 4, IN_JUV], ['GUN20', 4, IN_JUV], ['GUN5', 4, IN_JUV], ['GUN8', 4, IN_JUV], ['GUNCLIP1', 1, IN_JUV], ['HVYDOOR1', 5, IN_JUV],
  ['HVYGUN10', 1, IN_JUV], ['ION1', 1, IN_JUV], ['MGUN11', 1, IN_JUV], ['MGUN2', 1, IN_JUV], ['NUKEMISL', 1, IN_JUV], ['NUKEXPLO', 1, IN_JUV],
  ['OBELRAY1', 1, IN_JUV], ['OBELPOWR', 1, IN_JUV], ['POWRDN1', 1, IN_JUV], ['RAMGUN2', 1, IN_JUV], ['ROCKET1', 1, IN_JUV], ['ROCKET2', 1, IN_JUV],
  ['SAMMOTR2', 1, IN_JUV], ['SCOLD2', 1, IN_JUV], ['SIDBAR1C', 1, IN_JUV], ['SIDBAR2C', 1, IN_JUV], ['SQUISH2', 1, IN_JUV], ['TNKFIRE2', 1, IN_JUV],
  ['TNKFIRE3', 1, IN_JUV], ['TNKFIRE4', 1, IN_JUV], ['TNKFIRE6', 1, IN_JUV], ['TONE15', 0, IN_JUV], ['TONE16', 0, IN_JUV], ['TONE2', 1, IN_JUV],
  ['TONE5', 10, IN_JUV], ['TOSS', 1, IN_JUV], ['TRANS1', 1, IN_JUV], ['TREEBRN1', 1, IN_JUV], ['TURRFIR5', 1, IN_JUV], ['XPLOBIG4', 5, IN_JUV],
  ['XPLOBIG6', 5, IN_JUV], ['XPLOBIG7', 5, IN_JUV], ['XPLODE', 1, IN_JUV], ['XPLOS', 4, IN_JUV], ['XPLOSML2', 5, IN_JUV], ['NUYELL1', 10], ['NUYELL3', 10],
  ['NUYELL4', 10], ['NUYELL5', 10], ['NUYELL6', 10], ['NUYELL7', 10], ['NUYELL10', 10], ['NUYELL11', 10], ['NUYELL12', 10], ['YELL1', 1], ['MYES1', 10],
  ['MCOMND1', 10], ['MHELLO1', 10], ['MHMMM1', 10], ['MPLAN3', 10], ['MCOURSE1', 10], ['MYESYES1', 10], ['MTIBER1', 10], ['MTHANKS1', 10], ['CASHTURN', 1],
  ['BLEEP2', 10], ['DINOMOUT', 10], ['DINOYES', 10], ['DINOATK1', 10], ['DINODIE1', 10],
]

/** Sound_Effect with a place: it grows quieter with the distance from the view, and comes from its side. */
export function Sound_Effect_Coord(sound: SoundClass, game: SoundGame, voc: number, coord: COORDINATE, variation = 1): void {
  let distance = 0xFF
  let pan_value = 0
  const cell_pos = Coord_Cell(coord)
  if (coord !== 0 && !game.In_View(cell_pos)) {
    distance = Math.min(Distance_Cell(cell_pos, Coord_Cell(game.TacticalCoord)), MAP_CELL_W)
    distance = Math.min(Cardinal_To_Fixed(MAP_CELL_W, distance), 0xFF) ^ 0xFF
    distance = Math.max(distance >> 1, 25)

    pan_value = Cell_X(cell_pos) - (Coord_XCell(game.TacticalCoord) + (Lepton_To_Cell(game.TacLeptonWidth) >> 1))
    if (Math.abs(pan_value) > Lepton_To_Cell(game.TacLeptonWidth >> 1)) {
      pan_value = Bound(Math.trunc((pan_value * 0x8000) / (MAP_CELL_W >> 2)), -0x7FFF, 0x7FFF)
    } else {
      pan_value = 0
    }
  }
  Sound_Effect(sound, game, voc, Fixed_To_Cardinal(distance, game.Volume), variation, pan_value)
}

/** `volume` runs from 0 to 255. The volume of the options counts here only when it is 0. Returns the voice, or -1 when nothing is played. */
export function Sound_Effect(sound: SoundClass, game: SoundGame, voc: number, volume: number, variation = 1, pan_value = 0): number {
  if (game.Volume === 0 || voc === VOC_NONE) return -1

  const [name, priority, where] = SoundEffectName[voc]!
  let ext = 'AUD'
  if (where === IN_JUV && game.IsJuvenile) {
    ext = 'JUV'
  } else if (where === IN_VAR) {
    /*
    **	For infantry, use a variation on the response. For vehicles, always
    **	use the vehicle response table.
    */
    const odd = variation % 2 !== 0
    if (variation < 0) ext = odd ? 'V00' : 'V02'
    else ext = odd ? 'V01' : 'V03'
  }

  // Some files that the game asks for were never on the discs: RITWAWA, TOSS and those of the dinosaurs. They stay silent.
  const ptr = game.Retrieve(`${name}.${ext}`)
  return ptr === null ? -1 : sound.Play_Sample(ptr, Fixed_To_Cardinal(priority, volume), volume, pan_value)
}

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

// Translated to TypeScript and changed: INI.CPP and its header. The writing of a mission is for the editor and is left out.

import {
  Add_CRC, Base, BuildingClass, Call_Back, Cardinal_To_Fixed, Cell_Coord, Cell_X, Cell_Y, Clear_Scenario, DIR_N, Distance_Cell, FACING_E, FACING_N, FACING_NE, FACING_NW, FACING_S, FACING_SE,
  FACING_SW, FACING_W, Fixed_To_Cardinal, Force_CD_Available, G, GAME_NORMAL, HOUSE_BAD, HOUSE_GOOD, HOUSE_JP, HOUSE_MULTI1, HouseClass, HouseTypeClass, INFANTRY_E1, INFANTRY_E2, INFANTRY_E3,
  INFANTRY_E4, INFANTRY_RAMBO, InfantryClass, IRandom, Is_Available, Load_Alloc_Data, Map, MAP_CELL_TOTAL, MAX_PLAYERS, MISSION_TIMED_HUNT, MPLAYER_NAME_MAX, MPlayerHouses, MPlayerID,
  MPlayerNames, OverlayClass, Random_Pick, Read_Profile, REMAP_FIRST, REMAP_LAST, RTTI_INFANTRY, SCEN_DIR_EAST, SCEN_DIR_NONE, SCEN_DIR_WEST, SCEN_PLAYER_2PLAYER, SCEN_PLAYER_GDI,
  SCEN_PLAYER_JP, SCEN_PLAYER_MPLAYER, SCEN_PLAYER_NOD, SCEN_VAR_COUNT, SCEN_VAR_FIRST, SCEN_VAR_NONE, SHAPE_BUFFER_SIZE, SmudgeClass, Special, TeamTypeClass, TemplateClass, TerrainClass,
  Theme, TriggerClass, UNIT_APC, UNIT_ARTY, UNIT_BIKE, UNIT_BUGGY, UNIT_FTANK, UNIT_HTANK, UNIT_JEEP, UNIT_LTANK, UNIT_MCV, UNIT_MHQ, UNIT_MLRS, UNIT_MSAM, UNIT_MTANK, UNIT_STANK, UnitClass,
  Waypoint, WWGetPrivateProfileInt, WWGetPrivateProfileString, XY_Cell, type ObjectClass, type TechnoClass,
} from './all.ts'

/** sizeof(IntroMovie) and its like: _MAX_FNAME + _MAX_EXT. */
const MOVIE_NAME_SIZE = 512
/** sizeof(BriefingText). */
const BRIEFING_SIZE = 512

/**
 * The root of the scenario's file name, such as `SCG01EA`: the C++ writes it into a buffer. Without a direction or a variation one is picked at random,
 * the variation from those that are there.
 */
export function Set_Scenario_Name(scenario: number, player: number, dir: number = SCEN_DIR_NONE, var_: number = SCEN_VAR_NONE): string {
  /*
  ** Set the player-type value.
  */
  let house: number
  switch (player) {
    case SCEN_PLAYER_GDI:
      house = HOUSE_GOOD
      break

    case SCEN_PLAYER_NOD:
      house = HOUSE_BAD
      break

    case SCEN_PLAYER_JP:
      house = HOUSE_JP
      break

    /*
    **	Multi player scenario.
    */
    default:
      house = HOUSE_MULTI1
      break
  }
  const c_player = String.fromCharCode(HouseTypeClass.As_Reference(house).Prefix)

  /*
  ** Set the directional character value.
  ** If SCEN_DIR_NONE is specified, randomly pick a direction; otherwise, use 'E' or 'W'
  */
  let c_dir: string
  switch (dir) {
    case SCEN_DIR_EAST:
      c_dir = 'E'
      break

    case SCEN_DIR_WEST:
      c_dir = 'W'
      break

    default:
      c_dir = Random_Pick(0, 1) === 0 ? 'W' : 'E'
      break
  }

  /*
  ** Set the variation value.
  */
  const root = `SC${c_player}${String(scenario).padStart(2, '0')}${c_dir}`
  let c_var: string
  if (var_ === SCEN_VAR_NONE) {
    /*
    ** Find which variations are available for this scenario
    */
    let i: number
    for (i = SCEN_VAR_FIRST; i < SCEN_VAR_COUNT; i++) {
      if (!Is_Available(`${root}${'ABCD'[i]}.INI`)) {
        break
      }
    }

    if (i === SCEN_VAR_FIRST) {
      c_var = 'X' // indicates an error
    } else {
      c_var = 'ABCD'[Random_Pick(0, i - 1)]!
    }
  } else {
    c_var = 'ABCD'[var_] ?? 'L'
  }

  /*
  ** generate the filename
  */
  return root + c_var
}

/** The text of the mission objective: the entries 1, 2, 3 and so on of a section, up to the first that is missing or empty. */
function Read_Briefing(section: string, profile: string): string {
  let text = ''
  for (let index = 1; ; index++) {
    const line = WWGetPrivateProfileString(section, String(index), '', BRIEFING_SIZE - text.length - 1, profile)
    if (line === '') return text
    text += `${line} `
  }
}

/**
 * Read in the scenario INI file. This routine only sets the game globals with that data that is explicitly defined in the INI file. The remaining
 * necessary interpolated data is generated elsewhere.
 *
 * `root` is the root filename for the scenario file to read. `fresh` says whether the current scenario should be cleared. When the file is missing,
 * ScenarioInit stays above zero, as in the original.
 */
export function Read_Scenario_Ini(root: string, fresh: boolean = true): boolean {
  G.ScenarioInit++

  if (fresh) {
    Clear_Scenario()
  }

  /*
  ** If we are not dealing with scenario 1, or a multi player scenario
  ** then make sure the correct disk is in the drive.
  */
  if (G.RequiredCD !== -2) {
    if (G.Scenario >= 20 && G.Scenario < 60 && G.GameToPlay === GAME_NORMAL) {
      G.RequiredCD = 2
    } else {
      if (G.Scenario !== 1 && G.Scenario < 60) {
        switch (G.ScenPlayer) {
          case SCEN_PLAYER_GDI:
            G.RequiredCD = 0
            break
          case SCEN_PLAYER_NOD:
            G.RequiredCD = 1
            break
          default:
            G.RequiredCD = -1
            break
        }
      } else {
        G.RequiredCD = -1
      }
    }
  }
  if (!Force_CD_Available(G.RequiredCD)) {
    G.GameActive = false // The original ends the program here.
    return false
  }

  /*
  **	Create scenario filename and read the file.
  */
  const file = Load_Alloc_Data(`${root}.INI`)
  if (file === null) {
    return false
  }
  const buffer = Read_Profile(file, SHAPE_BUFFER_SIZE - 1)

  /*
  ** Init the Scenario CRC value
  */
  const crc = { Value: 0 }
  for (let i = 0; i < buffer.length; i++) {
    Add_CRC(crc, buffer.charCodeAt(i))
  }

  /*
  **	Fetch the appropriate movie names from the INI file.
  */
  G.IntroMovie = WWGetPrivateProfileString('Basic', 'Intro', 'x', MOVIE_NAME_SIZE, buffer)
  G.BriefMovie = WWGetPrivateProfileString('Basic', 'Brief', 'x', MOVIE_NAME_SIZE, buffer)
  G.WinMovie = WWGetPrivateProfileString('Basic', 'Win', 'x', MOVIE_NAME_SIZE, buffer)
  G.LoseMovie = WWGetPrivateProfileString('Basic', 'Lose', 'x', MOVIE_NAME_SIZE, buffer)
  G.ActionMovie = WWGetPrivateProfileString('Basic', 'Action', 'x', MOVIE_NAME_SIZE, buffer)

  /*
  **	For single-player scenarios, 'BuildLevel' is the scenario number.
  **	This must be set before any buildings are created (if a factory is created,
  **	it needs to know the BuildLevel for the sidebar.)
  */
  if (G.GameToPlay === GAME_NORMAL) {
    if (G.Scenario <= 15) {
      G.BuildLevel = G.Scenario
    } else {
      // Never: no mission has a higher number
      G.BuildLevel = WWGetPrivateProfileInt('Basic', 'BuildLevel', G.Scenario, buffer) >>> 0
    }
  }

  /*
  **	Jurassic scenarios are allowed to build the full multiplayer set
  **	of objects.
  */
  if (Special.IsJurassic && G.AreThingiesEnabled) {
    G.BuildLevel = 98
  }

  /*
  **	Fetch the transition theme for this scenario.
  */
  G.TransitTheme = Theme.From_Name(WWGetPrivateProfileString('Basic', 'Theme', 'No Theme', 128, buffer))

  /*
  **	Read in the team-type data. The team types must be created before any
  **	triggers can be created.
  */
  TeamTypeClass.Read_INI(buffer)
  Call_Back()

  /*
  **	Read in the specific information for each of the house types.  This creates
  **	the houses of different types.
  */
  HouseClass.Read_INI(buffer)
  Call_Back()

  /*
  **	Assign PlayerPtr by reading the player's house from the INI;
  **	Must be done before any TechnoClass objects are created.
  */
  if (G.GameToPlay === GAME_NORMAL) {
    const name = WWGetPrivateProfileString('Basic', 'Player', 'GoodGuy', 127, buffer)
    G.CarryOverPercent = WWGetPrivateProfileInt('Basic', 'CarryOverMoney', 100, buffer)
    G.CarryOverPercent = Cardinal_To_Fixed(100, G.CarryOverPercent)
    G.CarryOverCap = WWGetPrivateProfileInt('Basic', 'CarryOverCap', -1, buffer)

    const player = HouseClass.As_Pointer(HouseTypeClass.From_Name(name))!
    G.PlayerPtr = player
    player.IsHuman = true
    let carryover: number
    if (G.CarryOverCap !== -1) {
      carryover = Math.min(Fixed_To_Cardinal(G.CarryOverMoney, G.CarryOverPercent), G.CarryOverCap)
    } else {
      carryover = Fixed_To_Cardinal(G.CarryOverMoney, G.CarryOverPercent)
    }
    player.Credits = (player.Credits + carryover) | 0
    player.InitialCredits = (player.InitialCredits + carryover) | 0

    if (Special.IsJurassic) {
      player.ActLike = G.Whom
    }
  } else {
    Assign_Houses()
  }

  /*
  **	Read in the trigger data. The triggers must be created before any other
  **	objects can be initialized.
  */
  TriggerClass.Read_INI(buffer)
  Call_Back()

  /*
  **	Read in the map control values. This includes dimensions
  **	as well as theater information.
  */
  Map.Read_INI(buffer)
  Call_Back()

  /*
  **	Attempt to read the map's binary image file; if fails, read the
  **	template data from the INI, for backward compatibility
  */
  if (fresh) {
    if (!Map.Read_Binary(root, crc)) {
      // Never: every map of the discs has its .BIN
      TemplateClass.Read_INI(buffer)
    }
  }
  G.ScenarioCRC = crc.Value
  Call_Back()

  /*
  **	Read in and place the 3D terrain objects.
  */
  TerrainClass.Read_INI(buffer)
  Call_Back()

  /*
  **	Read in and place the units (all sides).
  */
  UnitClass.Read_INI(buffer)
  Call_Back()

  /*
  **	Read in and place the infantry units (all sides).
  */
  InfantryClass.Read_INI(buffer)
  Call_Back()

  /*
  **	Read in and place all the buildings on the map.
  */
  BuildingClass.Read_INI(buffer)
  Call_Back()

  /*
  **	Read in the AI's base information.
  */
  Base.Read_INI(buffer)
  Call_Back()

  /*
  **	Read in any normal overlay objects.
  */
  OverlayClass.Read_INI(buffer)
  Call_Back()

  /*
  **	Read in any smudge overlays.
  */
  SmudgeClass.Read_INI(buffer)
  Call_Back()

  /*
  **	Read in any briefing text.
  */
  G.BriefingText = Read_Briefing('Briefing', buffer)

  /*
  **	If the briefing text could not be found in the INI file, then search
  **	the mission.ini file.
  */
  if (G.BriefingText === '') {
    const missions = Load_Alloc_Data('MISSION.INI')
    G.BriefingText = missions === null ? '' : Read_Briefing(root, Read_Profile(missions, SHAPE_BUFFER_SIZE))
  }

  /*
  **	Perform a final overpass of the map. This handles smoothing of certain
  **	types of terrain (tiberium).
  */
  Map.Overpass()
  Call_Back()

  /*
  **	Multi-player last-minute fixups:
  **	- If computer players are disabled, remove all computer-owned houses
  ** - Otherwise, set MPlayerBlitz to 0 or 1, randomly
  **	- If bases are disabled, create the scenario dynamically
  **	- Remove any flag spot overlays lying around
  **	- If capture-the-flag is enabled, assign flags to cells.
  */
  if (G.GameToPlay !== GAME_NORMAL || G.ScenPlayer === SCEN_PLAYER_2PLAYER || G.ScenPlayer === SCEN_PLAYER_MPLAYER) {
    /*
    **	If Ghosts are disabled, remove computer players
    **	(Must be done after all objects are read in from the INI)
    */
    if (!G.MPlayerGhosts) {
      // Never: in a skirmish the computers play along
      Remove_AI_Players()
    } else {
      /*
      ** If Ghosts are on, set up their houses for blitzing the humans
      */
      G.MPlayerBlitz = IRandom(0, 1) // 1 = computer will blitz
      if (G.MPlayerBlitz) {
        const rndmax = G.MPlayerBases ? 14000 : 8000
        const rndmin = G.MPlayerBases ? 10000 : 4000

        for (let i = 0; i < G.MPlayerMax; i++) {
          const housep = HouseClass.As_Pointer(i + HOUSE_MULTI1)!
          housep.BlitzTime.Set(IRandom(rndmin, rndmax))
        }
      }
    }

    /*
    **	Units must be created for each house.  If bases are ON, this routine
    **	will create an MCV along with the units; otherwise, it will just create
    **	a whole bunch of units.  MPlayerUnitCount is the total # of units
    **	to create.
    */
    const save_init = G.ScenarioInit // turn ScenarioInit off
    G.ScenarioInit = 0
    Create_Units()
    G.ScenarioInit = save_init // turn ScenarioInit back on

    /*
    **	Place crates if MPlayerGoodies is on.
    */
    if (G.MPlayerGoodies) {
      for (let index = 0; index < G.MPlayerCount; index++) {
        Map.Place_Random_Crate()
      }
    }

    /*
    **	Compute my starting location as the average Coord of all my stuff.
    */
    Map.Compute_Start_Pos()
  }

  Call_Back()

  /*
  **	Return with flag saying that the scenario file was read.
  */
  G.ScenarioInit--
  return true
}

/** Assigns multiplayer houses to various players. */
function Assign_Houses(): void {
  const house_used: boolean[] = new Array(MAX_PLAYERS).fill(false) // true = this house is in use
  const color_used: boolean[] = new Array(6).fill(false) // true = this color is in use

  /*
  **	For each player, randomly pick a house
  */
  for (let i = 0; i < G.MPlayerCount; i++) {
    const j = Random_Pick(0, G.MPlayerMax - 1)

    /*
    **	If this house was already selected, decrement 'i' & keep looping.
    */
    if (house_used[j]) {
      i--
      continue
    }

    /*
    **	Set the house, preferred house (GDI/NOD), color, and actual house;
    **	get a pointer to the house instance
    */
    const house = j + HOUSE_MULTI1
    const pref_house = MPlayerID[i]! & 0x0F
    const color = MPlayerID[i]! >> 4
    const housep = HouseClass.As_Pointer(house)!
    MPlayerHouses[i] = house

    /*
    **	Mark this house & color as used
    */
    house_used[j] = true
    color_used[color] = true

    /*
    **	Set the house's IsHuman, Credits, ActLike, & RemapTable
    */
    housep.Name = MPlayerNames[i]!.slice(0, MPLAYER_NAME_MAX - 1)
    housep.IsHuman = true
    housep.Init_Data(color, pref_house, G.MPlayerCredits)

    /*
    **	If this ID is for myself, set up PlayerPtr
    */
    if (MPlayerID[i] === G.MPlayerLocalID) {
      G.PlayerPtr = housep
    }
  }

  /*
  **	For all houses not assigned to a player, set them up for computer use
  */
  for (let i = 0; i < G.MPlayerMax; i++) {
    if (!house_used[i]) {
      /*
      **	Set the house, preferred house (GDI/NOD), and color; get a pointer
      **	to the house instance
      */
      const pref_house = IRandom(0, 1) + HOUSE_GOOD
      let color: number
      do {
        color = Random_Pick(REMAP_FIRST, REMAP_LAST)
      } while (color_used[color])
      const housep = HouseClass.As_Pointer(i + HOUSE_MULTI1)!

      /*
      **	Mark this house & color as used
      */
      house_used[i] = true
      color_used[color] = true

      /*
      **	Set the house's IsHuman, Credits, ActLike, & RemapTable
      */
      housep.IsHuman = false
      housep.Init_Data(color, pref_house, G.MPlayerCredits)
    }
  }

  /*
  **	Now make all computer-owned houses allies of each other.
  */
  for (let house = HOUSE_MULTI1; house < HOUSE_MULTI1 + G.MPlayerMax; house++) {
    const housep = HouseClass.As_Pointer(house)!
    if (housep.IsHuman) continue

    for (let house2 = HOUSE_MULTI1; house2 < HOUSE_MULTI1 + G.MPlayerMax; house2++) {
      const housep2 = HouseClass.As_Pointer(house2)!
      if (housep2.IsHuman) continue
      housep.Make_Ally_Housestype(house2)
    }
  }
}

/** Removes the computer AI houses & their units. */
// Never: in a skirmish the computers play along
function Remove_AI_Players(): void {
  for (let i = 0; i < MAX_PLAYERS; i++) {
    const housep = HouseClass.As_Pointer(i + HOUSE_MULTI1)!
    if (!housep.IsHuman) {
      housep.Clobber_All()
    }
  }
}

const utable = [
  { MinLevel: 0, GDICount: 1, GDIType: UNIT_MTANK, NODCount: 2, NODType: UNIT_LTANK },
  { MinLevel: 2, GDICount: 1, GDIType: UNIT_JEEP, NODCount: 1, NODType: UNIT_BUGGY },
  { MinLevel: 3, GDICount: 1, GDIType: UNIT_MLRS, NODCount: 1, NODType: UNIT_ARTY },
  { MinLevel: 4, GDICount: 1, GDIType: UNIT_APC, NODCount: 2, NODType: UNIT_BUGGY },
  { MinLevel: 5, GDICount: 1, GDIType: UNIT_JEEP, NODCount: 1, NODType: UNIT_BIKE },
  { MinLevel: 5, GDICount: 2, GDIType: UNIT_JEEP, NODCount: 1, NODType: UNIT_FTANK },
  { MinLevel: 6, GDICount: 1, GDIType: UNIT_MSAM, NODCount: 1, NODType: UNIT_MSAM },
  { MinLevel: 7, GDICount: 1, GDIType: UNIT_HTANK, NODCount: 2, NODType: UNIT_STANK },
]
const itable = [
  { MinLevel: 0, GDICount: 1, GDIType: INFANTRY_E1, NODCount: 1, NODType: INFANTRY_E1 },
  { MinLevel: 1, GDICount: 1, GDIType: INFANTRY_E2, NODCount: 1, NODType: INFANTRY_E3 },
  { MinLevel: 3, GDICount: 1, GDIType: INFANTRY_E3, NODCount: 1, NODType: INFANTRY_E3 },
  { MinLevel: 5, GDICount: 1, GDIType: INFANTRY_E3, NODCount: 1, NODType: INFANTRY_E4 },
  { MinLevel: 7, GDICount: 1, GDIType: INFANTRY_RAMBO, NODCount: 1, NODType: INFANTRY_RAMBO },
]

/** Deals `total` objects out to the places 0 to `limit` in turn. */
function Deal_Out(total: number, limit: number): number[] {
  const count: number[] = new Array(limit + 1).fill(0)
  let j = 0
  for (let i = 0; i < total; i++) {
    count[j]!++
    j++
    if (j > limit) {
      j = 0
    }
  }
  return count
}

/**
 * Creates infantry & units, for non-base multiplayer.
 *
 * This routine uses data tables to determine which units to create for either a GDI or NOD house, and how many of each. It also sets each house's
 * FlagHome & FlagLocation to the Waypoint selected as that house's "home" cell.
 */
function Create_Units(): void {
  /*------------------------------------------------------------------------
  For the current BuildLevel, find the max allowable index into the tables
  ------------------------------------------------------------------------*/
  let u_limit = 0 // last allowable index of units for this BuildLevel
  let i_limit = 0 // last allowable index of infantry for this BuildLevel
  for (let i = 0; i < utable.length; i++) {
    if (G.BuildLevel >= utable[i]!.MinLevel) u_limit = i
  }
  for (let i = 0; i < itable.length; i++) {
    if (G.BuildLevel >= utable[i]!.MinLevel) i_limit = i // An error of the original: the levels are those of the units.
  }

  /*------------------------------------------------------------------------
  Compute how many of each buildable category to create
  ------------------------------------------------------------------------*/
  const tot_units = ((G.MPlayerUnitCount * 2) / 3) | 0
  const num_units = Deal_Out(tot_units, u_limit)

  const tot_infantry = G.MPlayerUnitCount - tot_units
  const num_infantry = Deal_Out(tot_infantry, i_limit)

  /*------------------------------------------------------------------------
  Now sort all the Waypoints on the map by distance.
  ------------------------------------------------------------------------*/
  let num_waypts = 0 // counts # waypoints

  /*........................................................................
  First, copy all valid waytpoints into my 'waypts' array. The C++ does not
  set the rest of both arrays. No map of the game has so few waypoints that
  it is read.
  ........................................................................*/
  const waypts = new Int16Array(26)
  const sorted_waypts = new Int16Array(26)
  for (let i = 0; i < 26; i++) {
    if (Waypoint[i] !== -1) {
      waypts[num_waypts] = Waypoint[i]!
      num_waypts++
    }
  }

  /*........................................................................
  Now sort the 'waypts' array
  ........................................................................*/
  Sort_Cells(waypts, num_waypts, sorted_waypts)

  /*------------------------------------------------------------------------
  Loop through all houses.  Computer-controlled houses, with MPlayerBases
  ON, are treated as though bases are OFF (since we have no base-building
  AI logic.)
  ------------------------------------------------------------------------*/
  for (let h = HOUSE_MULTI1; h < HOUSE_MULTI1 + G.MPlayerMax; h++) {
    /*.....................................................................
    Get a pointer to this house; if there is none, go to the next house
    .....................................................................*/
    const hptr = HouseClass.As_Pointer(h)
    if (hptr === null) continue

    /*.....................................................................
    Pick a random waypoint; if the chosen waypoint isn't valid, try again.
    'centroid' will be the centroid of all this house's stuff.
    .....................................................................*/
    let centroid: number
    let try_count = 0
    while (true) {
      const j = IRandom(0, G.MPlayerMax - 1)
      if (sorted_waypts[j] !== -1) {
        centroid = sorted_waypts[j]!
        sorted_waypts[j] = -1
        break
      }
      try_count++

      /*..................................................................
      OK, we've tried enough; just pick any old cell at random, as long
      as it's mappable.
      ..................................................................*/
      if (try_count > 200) {
        do {
          centroid = IRandom(0, MAP_CELL_TOTAL - 1)
        } while (!Map.In_Radar(centroid))
        break
      }
    }

    /*---------------------------------------------------------------------
    If Bases are ON, human & computer houses are treated differently
    ---------------------------------------------------------------------*/
    let scaleval: number // value to scale # units or infantry
    if (G.MPlayerBases) {
      /*..................................................................
      - For a human-controlled house:
        - Set 'scaleval' to 1
        - Create an MCV
        - Attach a flag to it for capture-the-flag mode
      ..................................................................*/
      if (hptr.IsHuman) {
        scaleval = 1
        const obj = UnitClass.New(UNIT_MCV, h)!
        if (!obj.Unlimbo(Cell_Coord(centroid), DIR_N) && !Scan_Place_Object(obj, centroid)) {
          obj.Delete()
        } else {
          hptr.FlagHome = 0
          hptr.FlagLocation = 0
          if (Special.IsCaptureTheFlag) {
            hptr.Flag_Attach_Unit_Bool(obj, true)
          }
        }
      } else {
        /*..................................................................
        - For computer-controlled house:
          - Set 'scaleval' to 3
          - Create a Mobile HQ for capture-the-flag mode
        ..................................................................*/
        scaleval = (3 / (G.MPlayerMax - G.MPlayerCount)) | 0
        if (scaleval === 0) {
          scaleval = 1
        }

        if (Special.IsCaptureTheFlag) {
          const obj = UnitClass.New(UNIT_MHQ, h)!
          if (!obj.Unlimbo(Cell_Coord(centroid), DIR_N) && !Scan_Place_Object(obj, centroid)) {
            obj.Delete()
          }
          hptr.FlagHome = 0 // turn house's flag off
          hptr.FlagLocation = 0
        }
      }
    } else {
      /*---------------------------------------------------------------------
      If bases are OFF, set 'scaleval' to 1 & create a Mobile HQ for
      capture-the-flag mode.
      ---------------------------------------------------------------------*/
      scaleval = 1
      if (Special.IsCaptureTheFlag) {
        const obj = UnitClass.New(UNIT_MHQ, h)!
        obj.Unlimbo(Cell_Coord(centroid), DIR_N)
        hptr.FlagHome = 0 // turn house's flag off
        hptr.FlagLocation = 0
      }
    }

    /*---------------------------------------------------------------------
    Set the house's max # units (this is used in the Mission_Timed_Hunt())
    ---------------------------------------------------------------------*/
    hptr.MaxUnit = (G.MPlayerUnitCount * scaleval) >>> 0

    const Place = (obj: TechnoClass, centerpt: number): void => {
      if (!Scan_Place_Object(obj, centerpt)) {
        obj.Delete()
      } else {
        /*
        **	Unlimbo calls Enter_Idle_Mode(), which assigns the infantry to HUNT;
        **	we must use Set_Mission() to override this state.
        */
        if (!hptr.IsHuman) {
          obj.Set_Mission(MISSION_TIMED_HUNT)
        }
      }
    }

    /*---------------------------------------------------------------------
    Create units for this house
    ---------------------------------------------------------------------*/
    for (let i = 0; i <= u_limit; i++) {
      /*..................................................................
      Find the center point for this category.
      ..................................................................*/
      const centerpt = Clip_Scatter(centroid, 4)

      /*..................................................................
      Place objects; loop through all unit in this category
      ..................................................................*/
      const { GDICount, GDIType, NODCount, NODType } = utable[i]!
      for (let j = 0; j < num_units[i]! * scaleval; j++) {
        if (hptr.ActLike === HOUSE_GOOD) {
          for (let k = 0; k < GDICount; k++) {
            Place(UnitClass.New(GDIType, h)!, centerpt)
          }
        } else {
          for (let k = 0; k < NODCount; k++) {
            Place(UnitClass.New(NODType, h)!, centerpt)
          }
        }
      }
    }

    /*---------------------------------------------------------------------
    Create infantry
    ---------------------------------------------------------------------*/
    for (let i = 0; i <= i_limit; i++) {
      /*..................................................................
      Find the center point for this category.
      ..................................................................*/
      const centerpt = Clip_Scatter(centroid, 4)

      /*..................................................................
      Place objects; loop through all unit in this category
      ..................................................................*/
      const { GDICount, GDIType, NODCount, NODType } = itable[i]!
      for (let j = 0; j < num_infantry[i]! * scaleval; j++) {
        if (hptr.ActLike === HOUSE_GOOD) {
          for (let k = 0; k < GDICount; k++) {
            Place(InfantryClass.New(GDIType, h)!, centerpt)
          }
        } else {
          for (let k = 0; k < NODCount; k++) {
            Place(InfantryClass.New(NODType, h)!, centerpt)
          }
        }
      }
    }
  }
}

/** Places an object >near< the given cell. Returns 1 when it was placed, and otherwise 0. */
export function Scan_Place_Object(obj: ObjectClass, cell: number): number {
  /*------------------------------------------------------------------------
  First try to unlimbo the object in the given cell.
  ------------------------------------------------------------------------*/
  if (Map.In_Radar(cell)) {
    const techno = Map.Cell(cell).Cell_Techno()
    if (techno === null || (techno.What_Am_I() === RTTI_INFANTRY && obj.What_Am_I() === RTTI_INFANTRY)) {
      if (obj.Unlimbo(Cell_Coord(cell), DIR_N)) {
        return 1
      }
    }
  }

  /*------------------------------------------------------------------------
  Loop through distances from the given center cell; skip the center cell.
  For each distance, try placing the object along each rotational direction;
  if none are available, try each direction with a random scatter value.
  If that fails, go to the next distance.
  This ensures that the closest coordinates are filled first.
  ------------------------------------------------------------------------*/
  for (let dist = 1; dist < 32; dist++) {
    /*.....................................................................
    Pick a random starting direction
    .....................................................................*/
    let rot = IRandom(FACING_N, FACING_NW)

    /*.....................................................................
    Try all directions twice
    .....................................................................*/
    for (let tryval = 0; tryval < 2; tryval++) {
      /*..................................................................
      Loop through all directions, at this distance.
      ..................................................................*/
      for (let fcounter = FACING_N; fcounter <= FACING_NW; fcounter++) {
        /*...............................................................
        Pick a coordinate along this directional axis
        ...............................................................*/
        let newcell = Clip_Move(cell, rot, dist)

        /*...............................................................
        If this is our second try at this distance, add a random scatter
        to the desired cell, so our units aren't all aligned along spokes.
        ...............................................................*/
        if (tryval > 0) newcell = Clip_Scatter(newcell, 1)

        /*...............................................................
        If, by randomly scattering, we've chosen the exact center, skip
        it & try another direction.
        ...............................................................*/
        if (newcell !== cell) {
          /*............................................................
          Only attempt to Unlimbo the object if:
          - there is no techno in the cell
          - the techno in the cell & the object are both infantry
          ............................................................*/
          const techno = Map.Cell(newcell).Cell_Techno()
          if (techno === null || (techno.What_Am_I() === RTTI_INFANTRY && obj.What_Am_I() === RTTI_INFANTRY)) {
            if (obj.Unlimbo(Cell_Coord(newcell), DIR_N)) {
              return 1
            }
          }
        }

        rot++
        if (rot > FACING_NW) rot = FACING_N
      }
    }
  }

  return 0
}

/** Sorts an array of cells by distance. `outcells` gets the sorted values, and `cells` loses its own. */
function Sort_Cells(cells: Int16Array, numcells: number, outcells: Int16Array): void {
  let num_sorted = 0
  let num_unsorted = numcells

  /*------------------------------------------------------------------------
  Pick the first cell at random
  ------------------------------------------------------------------------*/
  let j = Random_Pick(0, numcells - 1)
  outcells[0] = cells[j]!
  num_sorted++

  for (let k = j; k < num_unsorted - 1; k++) {
    cells[k] = cells[k + 1]!
  }
  num_unsorted--

  /*------------------------------------------------------------------------
  After the first cell, assign the other cells based on who's furthest away
  from the chosen ones. (An error of the original: it goes one too far, so
  one cell more than there are is written.)
  ------------------------------------------------------------------------*/
  for (let i = 0; i < numcells; i++) {
    j = Furthest_Cell(outcells, num_sorted, cells, num_unsorted)
    outcells[num_sorted] = cells[j]!
    num_sorted++

    for (let k = j; k < num_unsorted - 1; k++) {
      cells[k] = cells[k + 1]!
    }
    num_unsorted--
  }
}

/** The index of the one of `tcells` that's furthest away from all the cells in `cells`. */
function Furthest_Cell(cells: Int16Array, numcells: number, tcells: Int16Array, numtcells: number): number {
  let maxmindist = 0 // the highest mindist value of all tcells
  let maxmin_idx = 0 // index of the tcell with largest mindist

  /*------------------------------------------------------------------------
  Loop through all test cells, finding the furthest one from all entries in
  the 'cells' array
  ------------------------------------------------------------------------*/
  for (let i = 0; i < numtcells; i++) {
    /*.....................................................................
    Find the 'cell' closest to this 'tcell'
    .....................................................................*/
    let mindist = 0xFFFF
    for (let j = 0; j < numcells; j++) {
      const dist = Distance_Cell(tcells[i]!, cells[j]!)
      if (dist <= mindist) {
        mindist = dist
      }
    }

    /*.....................................................................
    If this tcell is further away than the others, save its distance &
    index value
    .....................................................................*/
    if (mindist >= maxmindist) {
      maxmindist = mindist
      maxmin_idx = i
    }
  }

  return maxmin_idx
}

/** Randomly scatters from given cell; won't fall off map. */
function Clip_Scatter(cell: number, maxdist: number): number {
  /*------------------------------------------------------------------------
  Get X & Y coords of given starting cell
  ------------------------------------------------------------------------*/
  let x = Cell_X(cell)
  let y = Cell_Y(cell)

  /*------------------------------------------------------------------------
  Compute our x & y limits
  ------------------------------------------------------------------------*/
  const xmin = Map.MapCellX
  const xmax = xmin + Map.MapCellWidth - 1
  const ymin = Map.MapCellY
  const ymax = ymin + Map.MapCellHeight - 1

  /*------------------------------------------------------------------------
  Adjust the x-coordinate
  ------------------------------------------------------------------------*/
  const xdist = IRandom(0, maxdist)
  if (IRandom(0, 1) === 0) {
    x += xdist
    if (x > xmax) {
      x = xmax
    }
  } else {
    x -= xdist
    if (x < xmin) {
      x = xmin
    }
  }

  /*------------------------------------------------------------------------
  Adjust the y-coordinate
  ------------------------------------------------------------------------*/
  const ydist = IRandom(0, maxdist)
  if (IRandom(0, 1) === 0) {
    y += ydist
    if (y > ymax) {
      y = ymax
    }
  } else {
    y -= ydist
    if (y < ymin) {
      y = ymin
    }
  }

  return XY_Cell(x, y)
}

/** Moves in given direction from given cell; clips to map. */
function Clip_Move(cell: number, facing: number, dist: number): number {
  /*------------------------------------------------------------------------
  Get X & Y coords of given starting cell
  ------------------------------------------------------------------------*/
  let x = Cell_X(cell)
  let y = Cell_Y(cell)

  /*------------------------------------------------------------------------
  Compute our x & y limits
  ------------------------------------------------------------------------*/
  const xmin = Map.MapCellX
  const xmax = xmin + Map.MapCellWidth - 1
  const ymin = Map.MapCellY
  const ymax = ymin + Map.MapCellHeight - 1

  switch (facing) {
    case FACING_N:
      y -= dist
      break

    case FACING_NE:
      x += dist
      y -= dist
      break

    case FACING_E:
      x += dist
      break

    case FACING_SE:
      x += dist
      y += dist
      break

    case FACING_S:
      y += dist
      break

    case FACING_SW:
      x -= dist
      y += dist
      break

    case FACING_W:
      x -= dist
      break

    case FACING_NW:
      x -= dist
      y -= dist
      break
  }

  /*------------------------------------------------------------------------
  Clip to the map
  ------------------------------------------------------------------------*/
  if (x > xmax) x = xmax
  if (x < xmin) x = xmin

  if (y > ymax) y = ymax
  if (y < ymin) y = ymin

  return XY_Cell(x, y)
}

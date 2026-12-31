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

// Translated to TypeScript and changed: INIT.CPP, with what STARTUP.CPP does before it, CCFILE.CPP and Read_Scenario_Descriptions of MPLAYER.CPP.
// The menus, films, fonts and palettes belong to the browser side. The command line, the network, the CD and the recording of a game are left out.

import { MixFileClass } from '../formats/mixfile.ts'
import {
  AIRCRAFT_MAX, ANIM_MAX, Aircraft, AircraftTypeClass, AnimTypeClass, Anims, BUILDING_MAX, BULLET_MAX, Base, BuildingTypeClass, Buildings, BulletTypeClass, Bullets, Call_Back, CreditDisplay,
  DoList, FACTORY_MAX, Factories, G, GAME_IPX, GAME_NORMAL, HOUSE_BAD, HOUSE_GOOD, HOUSE_MAX, HOUSE_NONE, HouseClass, HouseTypeClass, Houses, INFANTRY_MAX, Infantry, InfantryTypeClass,
  Keyboard, Language, Language_Name, MAX_MULTI_GAMES, MOUSE_NORMAL, MPLAYER_NAME_MAX, MPlayerFilenum, MPlayerID, MPlayerNames, MPlayerScenarios, MPlayerScore, Map, Messages, OVERLAY_MAX, ObjectTypeClass, Options,
  OutList, OverlayTypeClass, Overlays, RandomState, Read_Profile, Remember_Start, SCEN_DIR_EAST, SCEN_DIR_WEST, SCEN_PLAYER_GDI, SCEN_PLAYER_JP, SCEN_PLAYER_MPLAYER, SCEN_PLAYER_NOD, SCEN_VAR_A,
  SCEN_VAR_LOSE, SCEN_VAR_NONE, SHAPE_BUFFER_SIZE, SMUDGE_MAX, STRUCT_NONE, Set_Frame, Set_Scenario_Name, SmudgeTypeClass, Smudges, Special, Start_Scenario, TEAMTYPE_MAX, TEAM_MAX,
  TEMPLATE_MAX, TERRAIN_MAX, THEATER_NONE, TRIGGER_MAX, TeamTypes, Teams, TemplateTypeClass, Templates, TerrainTypeClass, Terrains, Theme, ThemeClass, Triggers, UNIT_MAX, UnitTypeClass, Units,
  WWGetPrivateProfileString, Waypoint, srand,
} from './all.ts'

/** The folder of the game's data. Node reads it from the disk, and a browser has the files from the player. */
export interface FolderType {
  /** The names of the files that lie open in it. */
  readonly Names: readonly string[]
  /** The bytes of one of these files, or null when there is none. Upper and lower case are the same. */
  Read(name: string): Uint8Array | null
  /** Where a film such as GDI1.VQA lies, or null when there is none. Only the page has this: elsewhere nobody shows films, and the game goes on as without them. */
  Film?(name: string): object | null
}

let Folder: FolderType = { Names: [], Read: () => null }

/** Starts with another folder, with no MIX file open. */
export function Set_Folder(folder: FolderType): void {
  Folder = folder
  MixFileClass.MixList.length = 0
}

/** Find_First_File and Find_Next_File for a name such as SC*.MIX. */
const Find_Files = (start: string, end: string): string[] => Folder.Names.filter((name) => name.toUpperCase().startsWith(start) && name.toUpperCase().endsWith(end))

/** C++ `CCFileClass(name).Is_Available()`. */
export function Is_Available(name: string): boolean {
  return MixFileClass.Offset(name) !== null || Folder.Names.some((other) => other.toUpperCase() === name.toUpperCase())
}

/** The same for a film. */
export const Is_Film_Available = (name: string): boolean => Boolean(Folder.Film?.(name))

/**
 * The bytes of a file, or null when there is none: C++ `Load_Alloc_Data(name)`, which reads the whole of `CCFileClass(name)`. A file that lies open in the
 * folder goes before one in a MIX file. The bytes may be those of the MIX file itself, so nobody writes into them.
 */
export function Load_Alloc_Data(name: string): Uint8Array | null {
  const file = Folder.Read(name)
  if (file !== null) return file
  const found = MixFileClass.Offset(name)
  return found === null ? null : found.mixfile.Content(found.block)
}

/** C++ `new MixFileClass(name)`. From now on files are looked for in this MIX file too, after those that are open already. */
export const New_MixFile = (name: string): MixFileClass => new MixFileClass(name, Load_Alloc_Data(name))

/** The bytes of a file out of a MIX file that is cached, or null. */
export const Retrieve = (name: string): Uint8Array | null => MixFileClass.Retrieve(name)

/** The same for a picture that is there for both sizes of the screen. The name of the one for 640 by 400 begins with an H. */
export const Hires_Retrieve = (name: string): Uint8Array | null => Retrieve(`H${name}`)

/** Everything that is done once, before the first game. Files can be added later: then it is called once more. False when a MIX file is missing that no game can do without. */
export function Init_Game(folder: FolderType): boolean {
  Remember_Start()

  /*
  **	What the constructors of the globals do before the program starts.
  */
  Options.Construct_Options()
  Theme.Construct_Theme()
  Map.Construct_Mouse()
  CreditDisplay.Construct_Credit()
  Base.Construct_Base()

  /*
  **	What the original does when it reads its command line.
  */
  G.Scenario = 1
  G.ScenPlayer = SCEN_PLAYER_GDI
  G.ScenDir = SCEN_DIR_EAST
  G.Whom = HOUSE_GOOD
  Special.Init()
  G.Debug_Map = false
  G.Debug_Unshroud = false

  /*
  **	Initialize the game object heaps.
  */
  Units.Set_Heap(UNIT_MAX)
  Factories.Set_Heap(FACTORY_MAX)
  Terrains.Set_Heap(TERRAIN_MAX)
  Templates.Set_Heap(TEMPLATE_MAX)
  Smudges.Set_Heap(SMUDGE_MAX)
  Overlays.Set_Heap(OVERLAY_MAX)
  Infantry.Set_Heap(INFANTRY_MAX)
  Bullets.Set_Heap(BULLET_MAX)
  Buildings.Set_Heap(BUILDING_MAX)
  Anims.Set_Heap(ANIM_MAX)
  Aircraft.Set_Heap(AIRCRAFT_MAX)
  Triggers.Set_Heap(TRIGGER_MAX)
  TeamTypes.Set_Heap(TEAMTYPE_MAX)
  Teams.Set_Heap(TEAM_MAX)
  Houses.Set_Heap(HOUSE_MAX)

  /*
  **	Initialize all the waypoints to invalid values.
  */
  Waypoint.fill(-1)

  /*
  **	Setup the keyboard processor in preparation for the game.
  */
  Keyboard.Clear()

  // The MIX files of the last folder are closed, and with them that of its theater.
  Set_Folder(folder)
  G.LastTheater = THEATER_NONE
  G.TheaterData = G.TheaterIcons = null

  /*
  **	Bootstrap enough of the system so that the error dialog box can sucessfully
  **	be displayed. UPDATE.MIX is only listed, so Retrieve finds nothing in it.
  */
  New_MixFile('CCLOCAL.MIX') // Cached.
  if (!MixFileClass.Cache('CCLOCAL.MIX')) return false
  New_MixFile('UPDATE.MIX')
  New_MixFile('UPDATEC.MIX') // Cached.
  MixFileClass.Cache('UPDATEC.MIX')

  /*
  **	Fetch the language text from the hard drive first. If it cannot be
  **	found on the hard drive, then look for it in the mixfile.
  */
  Language.SystemStrings = Load_Alloc_Data(Language_Name('CONQUER'))

  /*
  **	Before all else, cache any additional mixfiles.
  */
  for (const name of Find_Files('SC', '.MIX')) {
    // don't cache scores
    if (name.toUpperCase() === 'SCORES.MIX') continue
    New_MixFile(name)
    MixFileClass.Cache(name)
  }
  for (const name of Find_Files('SS', '.MIX')) {
    New_MixFile(name)
  }

  /*
  **	Inform the file system of the various MIX files. MOVIES.MIX is left to whoever shows films.
  */
  New_MixFile('GENERAL.MIX') // Never cached.
  New_MixFile('CONQUER.MIX') // Cached.
  New_MixFile('TRANSIT.MIX')

  /*
  **	Register the score mixfile.
  */
  G.ScoresPresent = true
  New_MixFile('SCORES.MIX')
  ThemeClass.Scan()

  /*
  **	These are sound card specific, but the install program would have
  **	copied the coorect versions to the hard drive.
  */
  if (Is_Available('SPEECH.MIX')) {
    New_MixFile('SPEECH.MIX') // Never cached.
  }
  New_MixFile('SOUNDS.MIX') // Cached.

  /*
  **	Cache the main game data. This operation can take a very long time.
  */
  if (!MixFileClass.Cache('CONQUER.MIX')) return false
  if (G.SampleType !== 0) {
    // Page: test/browser/sound.test.ts
    MixFileClass.Cache('SOUNDS.MIX')
  }

  /*
  **	Perform one-time game system initializations.
  */
  Map.One_Time()
  Options.One_Time()

  ObjectTypeClass.One_Time()
  BuildingTypeClass.One_Time()
  BulletTypeClass.One_Time()
  HouseTypeClass.One_Time()

  TemplateTypeClass.One_Time()
  OverlayTypeClass.One_Time()
  SmudgeTypeClass.One_Time()
  TerrainTypeClass.One_Time()
  UnitTypeClass.One_Time()

  InfantryTypeClass.One_Time()
  AnimTypeClass.One_Time()
  AircraftTypeClass.One_Time()
  HouseClass.One_Time()

  Map.Set_Default_Mouse(MOUSE_NORMAL, false)

  /*
  **	Load multiplayer scenario descriptions
  */
  Read_Scenario_Descriptions()

  /*
  **	Initialize the multiplayer score values
  */
  G.MPlayerGamesPlayed = 0
  G.MPlayerNumScores = 0
  G.MPlayerCurGame = 0
  for (const score of MPlayerScore) {
    score.Name = ''
    score.Wins = 0
    score.Kills.fill(-1) // -1 = this player didn't play this round
  }

  /*
  **	Read game options, so the GameSpeed is initialized when multiplayer
  ** dialogs are invoked.  (GameSpeed must be synchronized between systems.)
  */
  const file = Load_Alloc_Data('CONQUER.INI')
  if (file !== null) Options.Load_Settings(Read_Profile(file, SHAPE_BUFFER_SIZE - 1))

  return true
}

/** What a player chooses before a skirmish. The dialog of the original for a new network game asks for the same, but for the number of computers. */
export interface SkirmishType {
  /** The place of the map in MPlayerScenarios. */
  Map: number
  Name: string
  /** HOUSE_GOOD or HOUSE_BAD. */
  Side: number
  /** 0 to MAX_MPLAYER_COLORS - 1. */
  Color: number
  /** 0 to 9999. */
  Credits: number
  Bases: boolean
  /** Whether it grows and spreads. What lies on the map is there without it too. */
  Tiberium: boolean
  Crates: boolean
  /** MPlayerCountMin to MPlayerCountMax, which depend on Bases. */
  Units: number
  /** 1 to MPLAYER_BUILD_LEVEL_MAX. */
  Level: number
  /** 1 to 5. The original has 3, or 5 with a line in CONQUER.INI. */
  Computers: number
  /** Capture the flag. The dialog of the original has it only without computers, and that of the page has it not at all. */
  Flags?: boolean
}

/** Leaves the choice of the player in the globals, as Net_New_Dialog of NETDLG.CPP does. Then Select_Game(null) starts the skirmish. */
export function Choose_Skirmish(choice: SkirmishType): void {
  G.ScenarioIdx = choice.Map
  G.MPlayerName = choice.Name.slice(0, MPLAYER_NAME_MAX - 1)
  G.MPlayerHouse = choice.Side
  G.MPlayerColorIdx = G.MPlayerPrefColor = choice.Color
  G.MPlayerCredits = choice.Credits
  G.MPlayerBases = Number(choice.Bases)
  G.MPlayerTiberium = Number(choice.Tiberium)
  G.MPlayerGoodies = Number(choice.Crates)
  G.MPlayerUnitCount = choice.Units
  G.BuildLevel = choice.Level
  G.MPlayerGhosts = 1
  G.MPlayerMax = choice.Computers + 1 // Each house without a person is the computer's.
  Special.IsCaptureTheFlag = choice.Flags === true
}

/**
 * Starts a mission, or a game between several houses, without the menus in which the original asks for it. False when it cannot be read.
 *
 * `name` is the file of a mission, as in SCG01EA.INI. It is null for a skirmish, a game between several houses, one of them the player's and the others the
 * computer's. Its settings are those of Choose_Skirmish.
 * `difficulty` is 0 for easy, 1 for normal and 2 for hard. Before, G.CustomSeed gets the seed of the random numbers.
 */
export function Select_Game(name: string | null, difficulty: number): boolean {
  /*
  **	[Re]set any globals that need it, in preparation for a new scenario
  */
  G.GameActive = true
  G.Waits = ''
  G.IsLoopUnfinished = false
  DoList.Init()
  OutList.Init()
  Set_Frame(0)
  G.PlayerWins = false
  G.PlayerLoses = false
  G.MPlayerObiWan = 0
  G.Debug_Unshroud = false
  Map.Set_Cursor_Shape(null)
  Map.PendingObjectPtr = null
  Map.PendingObject = null
  Map.PendingHouse = HOUSE_NONE

  /*
  **	Init multiplayer game scores.  Let Wins accumulate; just init the current
  ** Kills for this game.  Kills of -1 means this player didn't play this round.
  **
  ** The original counts the games here and not the players, so only four of the eight are reset.
  */
  for (let i = 0; i < MAX_MULTI_GAMES; i++) {
    MPlayerScore[i]!.Kills[G.MPlayerCurGame] = -1
  }

  /*
  **	Set default mouse shape
  */
  Map.Set_Default_Mouse(MOUSE_NORMAL, false)

  /*
  **	The original's command line switches these on, and it has no other way to them. Without them the difficulty is normal.
  */
  Special.IsHealthBar = difficulty !== 2
  Special.IsEasy = difficulty === 0
  Special.IsDifficult = difficulty === 2

  // The original begins with the first mission of a campaign, and nothing is there to be carried over. Here the player may start in the middle, behind another game.
  G.CarryOverMoney = 0
  G.SabotagedType = STRUCT_NONE

  if (name !== null) {
    const [, side, scenario, dir, variation] = /^SC([GBJM])(\d\d)([EW])([ABCDL])(?:\.INI)?$/i.exec(name) ?? []
    if (side === undefined) return false
    G.Scenario = Number(scenario)
    G.ScenPlayer = [SCEN_PLAYER_GDI, SCEN_PLAYER_NOD, SCEN_PLAYER_JP, SCEN_PLAYER_MPLAYER]['GBJM'.indexOf(side.toUpperCase())]!
    G.ScenDir = dir!.toUpperCase() === 'W' ? SCEN_DIR_WEST : SCEN_DIR_EAST
    G.ScenVar = variation!.toUpperCase() === 'L' ? SCEN_VAR_LOSE : 'ABCD'.indexOf(variation!.toUpperCase())
    // The menus for the missions of the add-on, from 20 on, leave HOUSE_GOOD for both sides. Before those with dinosaurs the player chooses, as before a campaign.
    if (G.ScenPlayer !== SCEN_PLAYER_JP) G.Whom = G.ScenPlayer === SCEN_PLAYER_NOD && G.Scenario < 20 ? HOUSE_BAD : HOUSE_GOOD
    G.BuildLevel = 1
    Set_Jurassic(G.ScenPlayer === SCEN_PLAYER_JP)
    G.GameToPlay = GAME_NORMAL
  } else {
    /*
    **	What Net_New_Dialog of NETDLG.CPP and the menu leave behind when the player starts a game on the network. The original also turns the music off then.
    */
    G.Scenario = MPlayerFilenum[G.ScenarioIdx]!
    G.ScenPlayer = SCEN_PLAYER_MPLAYER
    G.ScenDir = SCEN_DIR_EAST
    G.ScenVar = SCEN_VAR_NONE
    G.MPlayerCount = 1
    G.MPlayerLocalID = (G.MPlayerColorIdx << 4) | G.MPlayerHouse // Build_MPlayerID
    MPlayerID[0] = G.MPlayerLocalID
    MPlayerNames[0] = G.MPlayerName
    G.MPlayerMaxAhead = 2 // The least that there is. It grows with the time that an answer takes over the network.
    Special.IsTGrowth = Special.IsTSpread = G.MPlayerTiberium !== 0
    Set_Jurassic(false)
    G.GameToPlay = GAME_IPX
  }
  Theme.Fade_Out()

  /*
  **	Don't carry stray keystrokes into game.
  */
  Keyboard.Clear()

  /*
  **	Initialize the random-number generator. Without a seed from the player the original takes one from the clock, which the engine does not read. So
  **	whoever starts a game gives it.
  */
  G.Seed = G.CustomSeed
  srand(G.Seed)
  RandomState.RandNumb = G.Seed | 0
  RandomState.SimRandIndex = 0

  /*
  **	Load the scenario. Without a variation Set_Scenario_Name picks a random one. That is what the original's menu does with a mission too, but here the
  **	name of a mission holds it.
  */
  G.ScenarioName = Set_Scenario_Name(G.Scenario, G.ScenPlayer, G.ScenDir, G.ScenVar)
  if (!Start_Scenario(G.ScenarioName)) {
    return false
  }

  /*
  **	For multiplayer games, initialize the inter-player message system.
  **	Do this after loading the scenario, so the map's upper-left corner is
  **	properly set.
  */
  Messages.Init(6)

  Call_Back()
  Map.Flag_To_Redraw()
  Call_Back()
  Map.Render()
  return true
}

/**
 * Switches the dinosaurs on or off. The original does it with its command line, before it loads the pictures, and only then it loads those of the dinosaurs and
 * gives their house its color on the radar. So both are done here, and the pictures for the sidebar come with the theater.
 */
export function Set_Jurassic(on: boolean): void {
  const load = on && !(Special.IsJurassic && G.AreThingiesEnabled)
  Special.IsJurassic = G.AreThingiesEnabled = on
  if (!load) return
  HouseTypeClass.One_Time()
  UnitTypeClass.One_Time()
  G.LastTheater = THEATER_NONE
}

/** Looks for the maps for several players, and reads their names. */
function Read_Scenario_Descriptions(): void {
  MPlayerScenarios.length = 0
  MPlayerFilenum.length = 0
  for (let i = 0; i < 100; i++) {
    const name = `${Set_Scenario_Name(i, SCEN_PLAYER_MPLAYER, SCEN_DIR_EAST, SCEN_VAR_A)}.INI`
    if (!Is_Available(name)) continue
    MPlayerFilenum.push(i)
    MPlayerScenarios.push(WWGetPrivateProfileString('Basic', 'Name', 'Nulls-Ville', 40, Read_Profile(Load_Alloc_Data(name)!, SHAPE_BUFFER_SIZE - 1)))
  }
}

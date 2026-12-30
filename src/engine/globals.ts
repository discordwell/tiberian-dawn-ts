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

// Translated to TypeScript and changed: the globals of GLOBALS.CPP that the game's rules use.
// Heaps and single objects are constants. The plain variables are fields of G, since a module cannot assign to a variable of another one.
// Frame is in ftimer.ts, beside the timers that count from it. The state of the random generators is in random.ts.

import {
  GAME_NORMAL, HOUSE_COUNT, SCEN_DIR_EAST, SCEN_PLAYER_GDI, SCEN_VAR_A, SDLG_NONE, STRUCT_NONE, THEATER_NONE, THEME_NONE, VOX_NONE, WAYPT_COUNT,
  AircraftClass, AnimClass, BaseClass, BuildingClass, BulletClass, CreditClass, EventClass, FactoryClass, HouseClass, InfantryClass, LogicClass, MouseClass, OptionsClass, OverlayClass, QueueClass,
  ScoreClass, SmudgeClass, SpecialClass, TCountDownTimerClass, TFixedIHeapClass, TeamClass, TeamTypeClass, TemplateClass, TerrainClass, ThemeClass, TriggerClass, UnitClass, WWKeyboardClass,
  type ObjectClass,
} from './all.ts'

export const Units = new TFixedIHeapClass<UnitClass>(() => new UnitClass())
export const Factories = new TFixedIHeapClass<FactoryClass>(() => new FactoryClass())
export const Terrains = new TFixedIHeapClass<TerrainClass>(() => new TerrainClass())
export const Templates = new TFixedIHeapClass<TemplateClass>(() => new TemplateClass())
export const Smudges = new TFixedIHeapClass<SmudgeClass>(() => new SmudgeClass())
export const Overlays = new TFixedIHeapClass<OverlayClass>(() => new OverlayClass())
export const Infantry = new TFixedIHeapClass<InfantryClass>(() => new InfantryClass())
export const Bullets = new TFixedIHeapClass<BulletClass>(() => new BulletClass())
export const Buildings = new TFixedIHeapClass<BuildingClass>(() => new BuildingClass())
export const Anims = new TFixedIHeapClass<AnimClass>(() => new AnimClass())
export const Aircraft = new TFixedIHeapClass<AircraftClass>(() => new AircraftClass())
export const Triggers = new TFixedIHeapClass<TriggerClass>(() => new TriggerClass())
export const TeamTypes = new TFixedIHeapClass<TeamTypeClass>(() => new TeamTypeClass())
export const Teams = new TFixedIHeapClass<TeamClass>(() => new TeamClass())
export const Houses = new TFixedIHeapClass<HouseClass>(() => new HouseClass())

export const Options = new OptionsClass()
export const Logic = new LogicClass()
export const Theme = new ThemeClass()
export const Map = new MouseClass()
export const Score = new ScoreClass()
export const CreditDisplay = new CreditClass()
export const Special = new SpecialClass()
export const Base = new BaseClass()

/** The objects that the player has selected. */
export const CurrentObject: ObjectClass[] = []
const MAX_EVENTS = 64
/** Orders given in this tick, and orders that wait for theirs. */
export const OutList = new QueueClass<EventClass>(MAX_EVENTS)
export const DoList = new QueueClass<EventClass>(MAX_EVENTS * 8)

/** By cell, for cells with IsTrigger. */
export const CellTriggers: (TriggerClass | null)[] = []
/** By HousesType. */
export const HouseTriggers: TriggerClass[][] = Array.from({ length: HOUSE_COUNT }, () => [])
/** Cells by WaypointEnum, -1 for none. */
export const Waypoint = new Int16Array(WAYPT_COUNT)
/** The places that the keys F9 to F12 remember. */
export const Views = new Int16Array(4)
export const CrateTimer = new TCountDownTimerClass()

/** The queue of keys and clicks, and the pointer. The browser side fills it, and the game reads it at its own points. */
export const Keyboard = new WWKeyboardClass()
export const Get_Mouse_X = (): number => Keyboard.MouseX
export const Get_Mouse_Y = (): number => Keyboard.MouseY

export const G = {
  ScreenWidth: 640,
  ScreenHeight: 400,
  AllowVoice: true,
  /** SAMPLE_NONE (0) for a game without sound. */
  SampleType: 1,
  GameInFocus: true,
  BreakoutAllowed: true,
  SpecialDialog: SDLG_NONE as number,
  Debug_Map: false,
  Debug_Unshroud: false,
  Debug_Check_Map: false,
  /** Everything that a single button of debugging switches on. The game of the player never has it. */
  Debug_Flag: false,
  Debug_Lose: false,
  Debug_Win: false,
  Debug_Remap: false,
  Debug_Icon: false,
  Debug_Passable: false,
  Debug_Threat: false,
  Debug_Find_Path: false,
  Debug_Playtest: false,
  Debug_Instant_Build: false,

  IntroMovie: '',
  BriefMovie: '',
  WinMovie: '',
  LoseMovie: '',
  ActionMovie: '',
  BriefingText: '',
  TransitTheme: THEME_NONE as number,
  SpeakQueue: VOX_NONE as number,
  ScoresPresent: false,

  CrateCount: 0,
  CrateMaker: false,
  PlayerWins: false,
  PlayerLoses: false,
  PlayerRestarts: false,
  PlayerAborts: false,
  SpareTicks: 0,
  EndCountDown: 0,
  SabotagedType: STRUCT_NONE as number,
  TempleIoned: false,

  /** The house of the player's choice in the menu. */
  Whom: 0,
  Scenario: 0,
  ScenPlayer: SCEN_PLAYER_GDI as number,
  ScenDir: SCEN_DIR_EAST as number,
  ScenVar: SCEN_VAR_A as number,
  ScenarioName: '',
  CarryOverMoney: 0,
  CarryOverPercent: 0,
  CarryOverCap: 0,
  /** Above zero while a mission is being set up. */
  ScenarioInit: 0,
  SpecialFlag: false,
  BuildLevel: 3,
  ScenarioCRC: 0,
  GameActive: false,
  LParam: 0,
  CurrentCell: 0,
  PlayerPtr: null as HouseClass | null,
  LastTheater: THEATER_NONE as number,
  AreThingiesEnabled: false,

  GameToPlay: GAME_NORMAL as number,
  Seed: 0,
  CustomSeed: 0,
  RequiredCD: -1,

  MPlayerName: '',
  MPlayerMax: 4,
  MPlayerPrefColor: 0,
  MPlayerColorIdx: 0,
  MPlayerHouse: 0,
  MPlayerLocalID: 0,
  /** How many people play. */
  MPlayerCount: 0,
  MPlayerBases: 0,
  MPlayerCredits: 0,
  MPlayerTiberium: 0,
  MPlayerGoodies: 0,
  /** 1 when the computer plays the houses that no person has. */
  MPlayerGhosts: 0,
  MPlayerSolo: 0,
  MPlayerUnitCount: 10,
  MPlayerMaxAhead: 3,
  MPlayerBlitz: 0,
  MPlayerObiWan: 0,
  MPlayerGamesPlayed: 0,
  MPlayerNumScores: 0,
  MPlayerWinner: 0,
  MPlayerCurGame: 0,
  ScenarioIdx: 0,
}

const MAX_PLAYERS = 6
export const MPlayerCountMin: readonly number[] = [1, 0]
export const MPlayerCountMax: readonly number[] = [50, 12]
export const MPlayerID = new Uint8Array(MAX_PLAYERS)
export const MPlayerHouses = new Int8Array(MAX_PLAYERS)
export const MPlayerNames: string[] = Array.from({ length: MAX_PLAYERS }, () => '')

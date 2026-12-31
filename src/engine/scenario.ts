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

// Translated to TypeScript and changed: SCENARIO.CPP and its header.

import {
  AircraftClass, AnimClass, Base, BuildingClass, Buildings, BulletClass, CrateTimer, CurrentObject, FactoryClass, G, GAME_NORMAL, HOUSE_BAD, HOUSE_GOOD, HouseClass, InfantryClass,
  Is_Film_Available, Keyboard, Logic, Map, MAX_MULTI_GAMES, MOUSE_NORMAL, Multi_Score_Presentation, ObjectClass, Options, OverlayClass, Play_Movie, Read_Scenario_Ini, Score, Set_Scenario_Name,
  SmudgeClass, Speak, Special, Stop_Speaking, STRUCT_AIRSTRIP, STRUCT_NONE, TeamClass, TeamTypeClass, TemplateClass, TerrainClass, Theme, THEME_AOI, THEME_NONE, TICKS_PER_SECOND, TriggerClass,
  TutorFlags, TXT_NONE, TXT_OBJECTIVE, TXT_OK, UnitClass, VOX_ACCOMPLISHED, VOX_FAIL,
} from './all.ts'

/** A box with a text and one or two buttons (TXT_NONE for none), as the C++ hands it to CCMessageBox. */
export interface MessageBoxType {
  Caption: number
  Text: string
  Button1: number
  Button2: number
}

export const ScenarioStatics = {
  /**
   * The mission objective as text, which Restate_Mission wants shown, or null. The C++ shows it and waits. The engine cannot wait: whoever shows the
   * game shows it and sets this back to null.
   */
  Message: null as MessageBoxType | null,
}

/**
 * Starts the scenario. In addition to loading the scenario data, it will play the briefing and action movies.
 *
 * `root` is the filename root for this scenario (e.g., "SCG01EA"). `briefing` is false when the scenario is restarting. The movies are only asked
 * for (Play_Movie). Whoever shows the game shows them, and then ScenarioStatics.Message, before the first tick.
 */
export function Start_Scenario(root: string, briefing: boolean = true): boolean {
  if (!Read_Scenario(root)) {
    G.GameActive = false // A saved game may come without its disc, and begin anew. The original says so and goes on with an empty map.
    return false
  }

  /*
  ** Install some hacks around the movie playing to account for the choose-
  ** sides introduction.  We don't want an intro movie on scenario 1, and
  ** we don't want a briefing movie on GDI scenario 1.
  */
  if (Is_Campaign()) {
    if (G.Scenario !== 1 || G.Whom === HOUSE_GOOD) {
      Play_Movie(G.IntroMovie)
    }

    if ((G.Scenario > 1 || G.Whom === HOUSE_BAD) && briefing) {
      G.PreserveVQAScreen = Number(G.Scenario === 1)
      Play_Movie(G.BriefMovie)
    }
    Play_Movie(G.ActionMovie, G.TransitTheme)
  } else {
    Play_Movie(G.BriefMovie)
    Play_Movie(G.ActionMovie, G.TransitTheme)

    if (Is_Briefing_Text()) {
      /*
      ** Show the mission briefing.
      */
      Restate_Mission(G.ScenarioName, TXT_OK, TXT_NONE)
    }
  }
  Queue_First_Song()

  /*
  ** Set the options values, since the palette has been initialized by Read_Scenario
  */
  Options.Set()
  return true
}

/** Not one of the additional missions, nor one of the dinosaurs. */
const Is_Campaign = (): boolean => G.Scenario < 20 && (!Special.IsJurassic || !G.AreThingiesEnabled)

/** Whether an additional mission has its briefing only as text. */
const Is_Briefing_Text = (): boolean => G.GameToPlay === GAME_NORMAL && !Is_Film_Available(`${G.BriefMovie}.VQA`)

/**
 * The song at the start of a mission: that of the action movie, which goes on into the game, or else the first one. Movies take it away, so whoever
 * has shown some before the first tick calls this once more. An additional mission with a movie for its briefing and no song of its own has none.
 */
export function Queue_First_Song(): void {
  if (G.GameToPlay === GAME_NORMAL) {
    Theme.Queue_Song(G.TransitTheme)
  }
  if (G.TransitTheme === THEME_NONE && (Is_Campaign() || Is_Briefing_Text())) {
    Theme.Queue_Song(THEME_AOI)
  }
}

/**
 * Reads a scenario from disk. It doesn't perform any rendering, it merely sets up the system with the proper data. It is assumed that Scenario is
 * set to the current scenario number. When it fails, ScenarioInit stays above zero, as in the original.
 */
export function Read_Scenario(root: string): boolean {
  Clear_Scenario()
  G.ScenarioInit++
  if (Read_Scenario_Ini(root)) {
    Fill_In_Data()

    /*
    **	SPECIAL CASE:
    **	Clear out the tutor flags for scenarios one and two. This is designed
    **	so that tutorial message will reappear in scenario two.
    */
    if (G.Scenario < 5) {
      TutorFlags[0] = 0
      TutorFlags[1] = 0
    }
  } else {
    return false
  }
  G.ScenarioInit--
  return true
}

/** Recreate all data that is not loaded with scenario: infers the game state from the scenario INI data. */
export function Fill_In_Data(): void {
  /*
  **	The basic scenario data load does not contain the full set of
  **	game data. We now must fill in the missing pieces.
  */
  G.ScenarioInit++

  for (let index = 0; index < Buildings.Count(); index++) {
    Buildings.Ptr(index).Update_Buildables()
  }

  Map.Flag_To_Redraw(true)

  /*
  **	Bring up the score display on the radar map when starting a multiplayer
  **	game.
  */
  if (G.GameToPlay !== GAME_NORMAL) {
    Map.Player_Names(true)
  }

  G.ScenarioInit--
}

/** Clears all data in preparation for scenario load. This will free all units, animations, and icon maps. */
export function Clear_Scenario(): void {
  G.EndCountDown = TICKS_PER_SECOND * 30
  G.CrateCount = 0
  CrateTimer.Set(0)
  G.CrateMaker = false

  /*
  ** Call everyone's Init routine, except the Map's; for the Map, only call
  ** MapClass::Init, which clears the Cell array.  The Display::Init requires
  ** a Theater argument, and the theater is not known at this point; also, it
  ** would reload MixFiles, which isn't desired.  Display::Read_INI calls its
  ** own Init, which will Init the entire Map hierarchy.
  */
  Map.Init_Clear()
  Score.Init()
  Logic.Init()

  HouseClass.Init()
  ObjectClass.Init()
  TeamTypeClass.Init()
  TeamClass.Init()
  TriggerClass.Init()
  AircraftClass.Init()
  AnimClass.Init()
  BuildingClass.Init()
  BulletClass.Init()
  InfantryClass.Init()
  OverlayClass.Init()
  SmudgeClass.Init()
  TemplateClass.Init()
  TerrainClass.Init()
  UnitClass.Init()

  FactoryClass.Init()

  Base.Init()

  CurrentObject.length = 0
}

/** The end of a game with several houses. */
// Page: test/browser/page.test.ts
function End_Multiplayer_Game(): void {
  G.MPlayerGamesPlayed++
  Multi_Score_Presentation()
  G.MPlayerCurGame++
  if (G.MPlayerCurGame >= MAX_MULTI_GAMES) {
    G.MPlayerCurGame = MAX_MULTI_GAMES - 1
  }
  G.GameActive = false
}

/**
 * The player has won. After a mission it stops with G.Waits where the C++ begins to show things and to wait for the player: the movie G.WinMovie,
 * the ending behind the last mission (Nod's 13, GDI's 15), or else the score and the map, but these two not after a dinosaur mission, and only
 * the score after an additional one. Between the score and the map belongs Skip_Sabotaged_Mission, and at the end Next_Mission.
 */
export function Do_Win(): void {
  Map.Set_Default_Mouse(MOUSE_NORMAL)

  /*
  **	Announce win to player.
  */
  Stop_Speaking()
  Speak(VOX_ACCOMPLISHED)

  /*
  ** Stop here if this is a multiplayer game.
  */
  if (G.GameToPlay !== GAME_NORMAL) {
    End_Multiplayer_Game()
    return
  }

  /*
  **	The disc with the winning movie.
  */
  if (G.RequiredCD !== -2) {
    if (G.Scenario >= 20 && G.Scenario < 60) {
      G.RequiredCD = 2
    } else {
      if (G.Scenario >= 60) {
        G.RequiredCD = -1
      } else {
        if (G.PlayerPtr!.Class.House === HOUSE_GOOD) {
          G.RequiredCD = 0
        } else {
          G.RequiredCD = 1
        }
      }
    }
  }

  G.Waits = 'won'
}

/** Skip scenario #7 if the airfield was blown up. */
export function Skip_Sabotaged_Mission(): void {
  if (G.Scenario === 6 && G.PlayerPtr!.Class.House === HOUSE_GOOD && G.SabotagedType === STRUCT_AIRSTRIP) {
    G.Scenario++
  }
}

/** The mission that follows, behind the choice on the map, which has set G.ScenDir and G.ScenVar. Null when none does. */
export function Next_Scenario_Name(): string | null {
  const house = G.PlayerPtr!.Class.House
  const is_dinosaur = Special.IsJurassic && G.AreThingiesEnabled
  const is_last = G.Scenario >= 20 || (house === HOUSE_BAD && G.Scenario === 13) || (house === HOUSE_GOOD && G.Scenario === 15) || (is_dinosaur && G.Scenario === 5)
  return is_last ? null : Set_Scenario_Name(G.Scenario + 1, G.ScenPlayer, G.ScenDir, G.ScenVar)
}

/** The rest of the C++ Do_Win, behind the choice on the map. When no mission follows, G.GameActive is false afterwards. */
export function Next_Mission(): void {
  G.Waits = ''

  const name = Next_Scenario_Name()
  if (name === null) {
    G.GameActive = false
    return
  }
  G.Scenario++
  Keyboard.Clear()

  G.CarryOverMoney = G.PlayerPtr!.Credits

  const pieces = G.PlayerPtr!.NukePieces

  G.ScenarioName = name
  Start_Scenario(G.ScenarioName)

  G.PlayerPtr!.NukePieces = pieces

  /*
  **	Destroy the building that was sabotaged in the previous scenario. This only
  **	applies to GDI mission #7.
  */
  if (G.SabotagedType !== STRUCT_NONE && G.Scenario === 7 && G.PlayerPtr!.Class.House === HOUSE_GOOD) {
    for (let index = 0; index < Buildings.Count(); index++) {
      const building = Buildings.Ptr(index)

      if (!building.IsInLimbo && building.House !== G.PlayerPtr && building.Class.Type === G.SabotagedType) {
        building.Limbo()
        building.Delete()
        break
      }
    }

    /*
    **	Remove the building from the prebuild list.
    */
    for (let index = 0; index < Base.Nodes.length; index++) {
      if (Base.Get_Node_Int(index)!.Type === G.SabotagedType) {
        Base.Nodes.splice(index, 1)
        break
      }
    }
  }
  G.SabotagedType = STRUCT_NONE

  Map.Render()
}

/** The player has lost. After a mission it stops with G.Waits where the C++ shows the movie G.LoseMovie and asks whether to play again. */
// Page: test/browser/page.test.ts
export function Do_Lose(): void {
  Map.Set_Default_Mouse(MOUSE_NORMAL)

  /*
  **	Announce the loss to player.
  */
  Stop_Speaking()
  Speak(VOX_FAIL)

  /*
  ** Stop here if this is a multiplayer game.
  */
  if (G.GameToPlay !== GAME_NORMAL) {
    End_Multiplayer_Game()
    return
  }

  G.Waits = 'lost'
}

/** The rest of the C++ Do_Lose, with the player's answer. */
export function Play_Again(yes: boolean): void {
  G.Waits = ''

  /*
  ** Start same scenario again
  */
  if (yes) {
    Keyboard.Clear()
    Start_Scenario(G.ScenarioName, false)
    Map.Render()
  } else {
    G.GameActive = false
  }
}

/** Handle the restart mission process: throws away the current game and reloads the appropriate mission. */
// Page: test/browser/page.test.ts
export function Do_Restart(): void {
  Map.Set_Default_Mouse(MOUSE_NORMAL)
  Keyboard.Clear()
  Start_Scenario(G.ScenarioName, false)
  Keyboard.Clear()
  Map.Render()
}

/**
 * Handles restating the mission objective: leaves its text in ScenarioStatics.Message. Returns false when there is none.
 *
 * The C++ waits for the answer and returns true for the second button, or for either one where there is no movie to show again.
 */
export function Restate_Mission(name: string | null, button1: number, button2: number): boolean {
  if (name !== null) {
    /*
    **	Make sure that if there is no briefing movie, that the briefing text is
    **	the only option available.
    */
    if (!Is_Film_Available(`${G.BriefMovie}.VQA`) && !Is_Film_Available(`${G.ActionMovie}.VQA`)) {
      button1 = TXT_OK
      button2 = TXT_NONE
    }

    /*
    **	If mission object text was found, then display it.
    */
    if (G.BriefingText !== '') {
      ScenarioStatics.Message = { Caption: TXT_OBJECTIVE, Text: G.BriefingText, Button1: button1, Button2: button2 }
      return true
    }
  }
  return false
}

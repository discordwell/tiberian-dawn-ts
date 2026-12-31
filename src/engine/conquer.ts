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

// Translated to TypeScript and changed: CONQUER.CPP, with Text_String of FUNCTION.H, MessageListClass of MSGLIST.CPP and Computer_Message of MPLAYER.CPP.
// The network, the recording of a game, the search for a CD, the editor and the keys for debugging are left out, among them Alt+W, which wins the mission in
// the released source but not in the program that was sold. CC_Draw_Shape, Color_Cycle and most of Play_Movie only show and belong to the browser side.

import { Build_Frame, Get_Build_Frame_Count, Get_Build_Frame_Height, Get_Build_Frame_Width } from '../formats/keyframe.ts'
import {
  Aircraft, AircraftTypeClass, Buildings, BuildingTypeClass, CurrentObject, DisplayClass, Do_Lose, Do_Restart, Do_Win, EventClass_ALLY, EventClass_IDLE, EventClass_Int, EventClass_Mission,
  EventClass_SCATTER, EventClass_Target, FACING_E, FACING_N, FACING_NE, FACING_NONE, FACING_NW, FACING_S, FACING_SE, FACING_SW, FACING_W, Frame, G, GAME_NORMAL, HOUSE_MULTI1, HouseClass, IRandom,
  Infantry, InfantryTypeClass, Is_Film_Available, KN_ALT_BIT, KN_CTRL_BIT, KN_DOWN, KN_DOWNLEFT, KN_DOWNRIGHT, KN_ESC, KN_LEFT, KN_NONE, KN_RIGHT, KN_SHIFT_BIT, KN_SPACE, KN_UP, KN_UPLEFT,
  KN_UPRIGHT, Keyboard, LAYER_GROUND, LTGREEN, Logic, MAX_NUM_MESSAGES, MISSION_GUARD_AREA, MPlayerTColors, Map, Messages, Options, OutList, Queue_AI, Queue_Options, RTTI_AIRCRAFT,
  RTTI_AIRCRAFTTYPE, RTTI_BUILDING, RTTI_BUILDINGTYPE, RTTI_INFANTRY, RTTI_INFANTRYTYPE, RTTI_UNIT, RTTI_UNITTYPE, SDLG_NONE, SDLG_SURRENDER, SOURCE_COUNT, SOURCE_FIRST, SOURCE_NONE, STRUCT_CONST, Score, Select_Game, Set_Frame,
  SoundQueue, SourceName, Speak_AI, SystemTicks, THEATER_COUNT, THEATER_FIRST, THEATER_NONE, THEME_NONE, THEME_PICK_ANOTHER, TICKS_PER_SECOND, TIMER_SECOND, TPF_6PT_GRAD,
  TPF_FULLSHADOW, TPF_USE_GRAD_PAL, TXT_COMP_MSG1, TXT_FROM_COMPUTER, TXT_NONE, TXT_READING_IMAGE_DATA, Theaters, Theme, UNIT_MCV, UnitTypeClass, Units, VK_0, VK_1, VK_2, VK_3, VK_4, VK_5,
  VK_6, VK_7, VK_8, VK_9, VK_A, VK_F10, VK_F7, VK_F8, VK_F9, VK_G, VK_H, VK_HOME, VK_N, VK_R, VK_S, VK_X, Views, Cell_Coord, Coord_Cell, type FootClass, type ObjectClass, type Ref,
  type TechnoTypeClass, type TFixedIHeapClass,
} from './all.ts'

/**
 * Starts a game as Main_Game does: the first half of the body of its outer loop, up to the first tick. The parameters are those of Select_Game. Then Tick
 * plays it, until it returns true.
 */
export function Main_Game(name: string | null, difficulty: number): boolean {
  if (!Select_Game(name, difficulty)) return false

  G.ScenarioInit = 0 // Kludge.

  Keyboard.Clear()
  G.SpecialDialog = SDLG_NONE
  return true
}

/**
 * One tick, or one turn of the inner loop of Main_Game. Returns true when the game is over.
 *
 * The original opens a dialog here if G.SpecialDialog names one, and the game of one person stands still meanwhile. So whoever calls this shows the dialog
 * between two ticks and then sets G.SpecialDialog to SDLG_NONE. Giving up in SDLG_SURRENDER adds EventClass_Type(EventClass_DESTRUCT) to OutList.
 */
export function Tick(input?: () => void, judge?: () => void): boolean {
  return Main_Loop(input, judge)
}

/** Acts on a key that no button took. Sets `input` to KN_NONE when nobody else is to see it. */
export function Keyboard_Process(input: Ref<number>): void {
  let obj: ObjectClass | null

  /*
  **	Don't do anything if there is not keyboard event.
  */
  if (input.Value === KN_NONE) {
    return
  }

  const plain = input.Value & ~(KN_SHIFT_BIT | KN_ALT_BIT | KN_CTRL_BIT)

  /*
  **	If the options key(s) were pressed, then bring up the options screen.
  */
  if (input.Value === KN_SPACE || input.Value === KN_ESC) {
    Map.Help_Text(TXT_NONE) // Turns off help text.
    Queue_Options()
    input.Value = KN_NONE
  }

  /*
  **	Process prerecorded team selection. This will be an addative select
  **	if the SHIFT key is held down. It will create the team if the
  **	CTRL or ALT key is held down.
  */
  let action = 0
  if (input.Value & KN_SHIFT_BIT) action = 1
  if (input.Value & KN_ALT_BIT) action = 3
  if (input.Value & KN_CTRL_BIT) action = 2

  switch (plain) {
    /*
    **	Center the map around the currently selected objects. If no
    **	objects are selected, then fall into the home case.
    */
    case VK_HOME:
      if (CurrentObject.length) {
        Map.Center_Map()
        Map.Flag_To_Redraw(true)
        break
      }
    // Fall into next case.

    /*
    **	Center the map about the construction yard or construction vehicle
    **	if one is present.
    */
    case VK_H:
      for (let index = 0; index < Units.Count(); index++) {
        const unit = Units.Ptr(index)

        if (!unit.IsInLimbo && unit.House === G.PlayerPtr && unit.Class.Type === UNIT_MCV) {
          Unselect_All()
          unit.Select()
          break
        }
      }
      for (let index = 0; index < Buildings.Count(); index++) {
        const building = Buildings.Ptr(index)

        if (!building.IsInLimbo && building.House === G.PlayerPtr && building.Class.Type === STRUCT_CONST) {
          Unselect_All()
          building.Select()
          break
        }
      }
      Map.Center_Map()
      Map.Flag_To_Redraw(true)
      break

    /*
    **	If the "N" key is pressed, then select the next object.
    */
    case VK_N:
      if (action) {
        obj = Map.Prev_Object(CurrentObject.length ? CurrentObject[0]! : null)
      } else {
        obj = Map.Next_Object(CurrentObject.length ? CurrentObject[0]! : null)
      }
      if (obj !== null) {
        Unselect_All()
        obj.Select()
        Map.Center_Map()
        Map.Flag_To_Redraw(true)
      }
      break

    /*
    ** 'R' pops up the surrender dialog.
    */
    case VK_R:
      if (!G.PlayerPtr!.IsDefeated) {
        G.SpecialDialog = SDLG_SURRENDER
        input.Value = KN_NONE
      }
      break

    /*
    **	Handle making and breaking alliances.
    */
    case VK_A:
      if (G.GameToPlay !== GAME_NORMAL) {
        if (CurrentObject.length && !G.PlayerPtr!.IsDefeated) {
          if (CurrentObject[0]!.Owner() !== G.PlayerPtr!.Class.House) {
            OutList.Add(EventClass_Int(EventClass_ALLY, CurrentObject[0]!.Owner()))
          }
        }
      }
      break

    /*
    **	Control the remembered tactical location.
    */
    case VK_F7:
    case VK_F8:
    case VK_F9:
    case VK_F10:
      Handle_View(plain - VK_F7, action)
      break

    /*
    **	Control the custom team select state. The key 0 comes before the 1 in the numbers of Windows, so its team is -1. No object has that one: the
    **	key alone only drops what is selected, and with CTRL it takes what is selected out of its team.
    */
    case VK_0:
      Handle_Team(-1, action)
      break

    case VK_1:
    case VK_2:
    case VK_3:
    case VK_4:
    case VK_5:
    case VK_6:
    case VK_7:
    case VK_8:
    case VK_9:
      Handle_Team(plain - VK_1, action)
      break

    /*
    **	All selected units will go into idle mode.
    */
    case VK_S:
      for (let index = 0; index < CurrentObject.length; index++) {
        const tech = CurrentObject[index]!

        if (tech.Can_Player_Move() || (tech.Can_Player_Fire() && tech.What_Am_I() !== RTTI_BUILDING)) {
          OutList.Add(EventClass_Target(EventClass_IDLE, tech.As_Target()))
        }
      }
      break

    /*
    **	All selected units will attempt to scatter.
    */
    case VK_X:
      for (let index = 0; index < CurrentObject.length; index++) {
        const tech = CurrentObject[index]!

        if (tech.Can_Player_Move()) {
          OutList.Add(EventClass_Target(EventClass_SCATTER, tech.As_Target()))
        }
      }
      break

    /*
    **	All selected units will attempt to go into guard area mode.
    */
    case VK_G:
      for (let index = 0; index < CurrentObject.length; index++) {
        const tech = CurrentObject[index]!

        if (tech.Can_Player_Move() && tech.Can_Player_Fire()) {
          OutList.Add(EventClass_Mission(tech.As_Target(), MISSION_GUARD_AREA))
        }
      }
      break
  }
}

/** Keeps speech and music going. The browser side plays them. */
export function Call_Back(): void {
  /*
  **	Score maintenance
  */
  // Page: test/browser/sound.test.ts
  if (G.SampleType) {
    Theme.AI()
    Speak_AI()
  }
}

/** The name of a file in the language of the game. */
export const Language_Name = (basename: string): string => `${basename}.ENG`

/** SourceType by its name. */
export function Source_From_Name(name: string | null): number {
  if (name !== null) {
    for (let source = SOURCE_FIRST; source < SOURCE_COUNT; source++) {
      if (Same_Name(SourceName[source]!, name)) {
        return source
      }
    }
  }
  return SOURCE_NONE // Never: no mission of the discs has an unknown name
}

export function Name_From_Source(source: number): string {
  if (source >>> 0 < SOURCE_COUNT) {
    return SourceName[source]!
  }
  return 'None'
}

/** TheaterType by its name. */
export function Theater_From_Name(name: string | null): number {
  if (name !== null) {
    for (let index = THEATER_FIRST; index < THEATER_COUNT; index++) {
      if (Same_Name(name, Theaters[index]!.Name)) {
        return index
      }
    }
  }
  return THEATER_NONE // Never: no mission of the discs has an unknown name
}

/** C++ `stricmp(a, b) == 0`. */
const Same_Name = (a: string, b: string): boolean => a.toLowerCase() === b.toLowerCase()

/** FacingType of an arrow key. */
export function KN_To_Facing(input: number): number {
  input &= ~(KN_ALT_BIT | KN_SHIFT_BIT | KN_CTRL_BIT)
  switch (input) {
    case KN_LEFT:
      return FACING_W

    case KN_RIGHT:
      return FACING_E

    case KN_UP:
      return FACING_N

    case KN_DOWN:
      return FACING_S

    case KN_UPLEFT:
      return FACING_NW

    case KN_UPRIGHT:
      return FACING_NE

    case KN_DOWNLEFT:
      return FACING_SW

    case KN_DOWNRIGHT:
      return FACING_SE
  }
  return FACING_NONE
}

/** How long the current tick is shown, in sixtieths of a second. The original waits so long in Sync_Delay. It changes nothing in the game. */
export let FrameTimer = 0

/**
 * What the player does: buttons, clicks and keys. Main_Loop asks for it once in each tick. The original asks again and again while it waits for the next
 * tick, in Sync_Delay, and so may whoever waits here, once in each sixtieth of a second: an order that is given then goes out in the next tick.
 */
export function Process_Input(): void {
  if (G.SpecialDialog === SDLG_NONE && G.GameInFocus) {
    const input = { Value: KN_NONE as number }
    Map.Input(input, { Value: 0 }, { Value: 0 })
    if (input.Value) {
      Keyboard_Process(input)
    }
    Map.Render()
  }
}

/**
 * One tick without drawing and without waiting. Tick calls it. Returns true when the game is over.
 *
 * `input` is called where the original reads what the player does, and `judge` where the comparison with the original looks at the state.
 */
export function Main_Loop(input?: () => void, judge?: () => void): boolean {
  if (G.IsLoopUnfinished) End_Loop()
  if (!G.GameActive) return true

  /*
  **	If there is no theme playing, but it looks like one is required, then start one
  **	playing. This is usually the symptom of there being no transition score.
  */
  // Page: test/browser/sound.test.ts
  if (G.SampleType && Theme.What_Is_Playing() === THEME_NONE) {
    Theme.Queue_Song(THEME_PICK_ANOTHER)
  }

  /*
  **	Setup the timer so that the Main_Loop function processes at the correct rate.
  */
  FrameTimer = Options.GameSpeed

  input?.()

  /*
  **	Update the display, unless we're inside a dialog.
  */
  Process_Input()

  /*
  ** Sort the map's ground layer by y-coordinate value.  This is done
  ** outside the IsToRedraw check, for the purposes of game sync'ing
  ** between machines; this way, all machines will sort the Map's
  ** layer in the same way, and any processing done that's based on
  ** the order of this layer will sync on different machines.
  */
  DisplayClass.Layer[LAYER_GROUND]!.Sort()

  /*
  **	AI logic operations are performed here.
  */
  Logic.AI()

  /*
  **	Manage the inter-player message list.  If Manage() returns true, it means
  **	a message has expired & been removed, and the entire map must be updated.
  */
  if (Messages.Manage()) {
    Map.Flag_To_Redraw(true)
  }

  /*
  **	Process all commands that are ready to be processed.
  */
  Queue_AI()

  judge?.()

  /*
  **	Keep track of elapsed time in the game.
  */
  Score.ElapsedTime += TIMER_SECOND / TICKS_PER_SECOND

  Call_Back()

  /*
  **	Perform any win/lose code as indicated by the global control flags.
  */
  if (G.EndCountDown) G.EndCountDown--

  /*
  **	Check for player wins or loses according to global event flag. Unlike Red Alert, this game goes on behind it, with the next mission if there is one.
  */
  if (G.PlayerWins) {
    G.PlayerLoses = false
    G.PlayerWins = false
    G.PlayerRestarts = false
    Map.Help_Text(TXT_NONE)
    Do_Win()
  }
  // Page: test/browser/page.test.ts
  if (G.PlayerLoses) {
    G.PlayerWins = false
    G.PlayerLoses = false
    G.PlayerRestarts = false
    Map.Help_Text(TXT_NONE)
    Do_Lose()
  }
  // Page: test/browser/page.test.ts
  if (G.PlayerRestarts) {
    G.PlayerWins = false
    G.PlayerLoses = false
    G.PlayerRestarts = false
    Map.Help_Text(TXT_NONE)
    Do_Restart()
  }

  if (G.Waits !== '') {
    G.IsLoopUnfinished = true
    return false
  }
  End_Loop()
  return !G.GameActive
}

/** What Main_Loop does behind Do_Win and Do_Lose. When the game waits for the player there, it comes at the start of the next tick, with the next mission loaded. */
function End_Loop(): void {
  G.IsLoopUnfinished = false

  /*
  **	The frame logic has been completed. Increment the frame
  **	counter.
  */
  Set_Frame(Frame + 1)

  /*
  ** Very rarely, the human players will get a message from the computer.
  */
  if (G.GameToPlay !== GAME_NORMAL && G.MPlayerGhosts && IRandom(0, 10000) === 1) {
    Computer_Message()
  }

  // The end of Sync_Delay.
  Call_Back()
}

/**
 * Asks for a film, if the player has it. Whatever music plays ends, and `theme` is the next. The engine does not wait for the end of the film: see SoundQueue.
 * The original clears the screen behind it if `clrscrn` is set.
 */
export function Play_Movie(name: string | null, theme: number = THEME_NONE, _clrscrn: boolean = true): void {
  /*
  ** Don't play movies in multiplayer mode
  */
  if (G.GameToPlay !== GAME_NORMAL) {
    return
  }

  if (name !== null) {
    Theme.Queue_Song(theme)
    Keyboard.Clear()
    // Page: test/browser/movie.test.ts
    if (Is_Film_Available(`${name}.VQA`)) SoundQueue.push({ What: 'Play_Movie', name })
  }
}

/** Causes all selected objects to become unselected. */
export function Unselect_All(): void {
  while (CurrentObject.length) {
    CurrentObject[0]!.Unselect()
  }
}

/**
 * The pictures of an object for the zoomed radar: the width and height in cells, and then for each frame and each cell zoomfactor * zoomfactor pixels. Null
 * without a shape file. There is room for 9 pixels a cell, so zoomfactor is 3.
 */
export function Get_Radar_Icon(shapefile: Uint8Array | null, shapenum: number, frames: number, zoomfactor: number): Uint8Array | null {
  const _offx = [0, 0, -1, 1, 0, -1, 1, -1, 1]
  const _offy = [0, 0, -1, 1, 0, -1, 1, -1, 1]

  /*
  **	If there is no shape file, then there can be no radar icon imagery.
  */
  if (shapefile === null) return null

  /*
  ** Get the pixel width and height of the frame we built.  This will
  ** be used to extract icons and build pixels.
  */
  const pixel_width = Get_Build_Frame_Width(shapefile)
  const pixel_height = Get_Build_Frame_Height(shapefile)

  /*
  ** Find the width and height in icons, adjust these by half an
  ** icon because the artists may be sloppy and miss the edge of an
  ** icon one way or the other.
  */
  const icon_width = ((pixel_width + 12) / 24) | 0
  const icon_height = ((pixel_height + 12) / 24) | 0

  /*
  ** If we have been told to build as many frames as possible, then
  ** find out how many frames there are to build.
  */
  if (frames === -1) frames = Get_Build_Frame_Count(shapefile)

  const retval = new Uint8Array(icon_width * icon_height * 9 * frames + 2)
  let buffer = 0
  retval[buffer++] = icon_width
  retval[buffer++] = icon_height
  const val = (24 / zoomfactor) | 0

  for (let framelp = 0; framelp < frames; framelp++) {
    /*
    ** Build the current frame.  If the frame can not be built then we
    ** just need to skip past this set of icons and try to build the
    ** next frame.
    */
    const ptr = Build_Frame(shapefile, shapenum + framelp, new Uint8Array(pixel_width * pixel_height))
    if (ptr === null) {
      buffer += icon_width * icon_height * 9
      continue
    }

    /*
    ** Loop through the icon width and the icon height building icons
    ** into the buffer pointer.  When the getx or gety falls outside of
    ** the width and height of the shape, just insert transparent pixels.
    */
    for (let icony = 0; icony < icon_height; icony++) {
      for (let iconx = 0; iconx < icon_width; iconx++) {
        for (let y = 0; y < zoomfactor; y++) {
          for (let x = 0; x < zoomfactor; x++) {
            const getx = iconx * 24 + x * val + ((zoomfactor / 2) | 0)
            const gety = icony * 24 + y * val + ((zoomfactor / 2) | 0)
            let pixel = 0
            if (getx < pixel_width && gety < pixel_height) {
              for (let lp = 0; lp < 9; lp++) {
                // Outside of the picture the original reads what lies beside it in memory.
                pixel = ptr[(gety - _offy[lp]!) * pixel_width + getx - _offx[lp]!] ?? 0
                if (pixel === LTGREEN) pixel = 0
                if (pixel) {
                  break
                }
              }
            }
            retval[buffer++] = pixel
          }
        }
      }
    }
  }
  return retval
}

/** The type of an object by RTTIType and number, for what the player can build. */
export function Fetch_Techno_Type(type: number, id: number): TechnoTypeClass | null {
  switch (type) {
    case RTTI_UNITTYPE:
    case RTTI_UNIT:
      return UnitTypeClass.As_Reference(id)

    case RTTI_BUILDINGTYPE:
    case RTTI_BUILDING:
      return BuildingTypeClass.As_Reference(id)

    case RTTI_INFANTRYTYPE:
    case RTTI_INFANTRY:
      return InfantryTypeClass.As_Reference(id)

    case RTTI_AIRCRAFTTYPE:
    case RTTI_AIRCRAFT:
      return AircraftTypeClass.As_Reference(id)
  }
  return null
}

/** Selects or makes one of the player's teams. `action`: 0 selects it, 1 adds it to the selection, 2 makes it of what is selected, 3 also shows it. */
export function Handle_Team(team: number, action: number = 0): void {
  const Select_Members = (heap: TFixedIHeapClass<FootClass>): void => {
    for (let index = 0; index < heap.Count(); index++) {
      const obj = heap.Ptr(index)
      if (!obj.IsInLimbo && obj.Group === team && obj.House === G.PlayerPtr) {
        if (!obj.IsSelected) {
          obj.Select()
          G.AllowVoice = false
        }
      }
    }
  }
  const Set_Members = (heap: TFixedIHeapClass<FootClass>): void => {
    for (let index = 0; index < heap.Count(); index++) {
      const obj = heap.Ptr(index)
      if (!obj.IsInLimbo && obj.House === G.PlayerPtr) {
        if (obj.Group === team) obj.Group = 0xFF
        if (obj.IsSelected) obj.Group = team & 0xFF
      }
    }
  }

  G.AllowVoice = true
  switch (action) {
    /*
    **	Toggle the team selection. If the team is selected, then merely unselect it. If the
    **	team is not selected, then unselect all others before selecting this team.
    */
    case 3:
    case 0:
      /*
      **	If a non team member is currently selected, then deselect all objects
      **	before selecting this team.
      */
      if (CurrentObject.length) {
        switch (CurrentObject[0]!.What_Am_I()) {
          case RTTI_UNIT:
          case RTTI_INFANTRY:
          case RTTI_AIRCRAFT:
            if ((CurrentObject[0] as FootClass).Group !== team) {
              Unselect_All()
            }
            break
        }
      }
      Select_Members(Units)
      Select_Members(Infantry)
      Select_Members(Aircraft)

      /*
      **	Center the map around the team if the ALT key was pressed too.
      */
      if (action === 3) {
        Map.Center_Map()
        Map.Flag_To_Redraw(true)
      }
      break

    /*
    **	Additive selection of team.
    */
    case 1:
      Select_Members(Units)
      Select_Members(Infantry)
      Select_Members(Aircraft)
      break

    /*
    **	Create the team.
    */
    case 2:
      Set_Members(Units)
      Set_Members(Infantry)
      Set_Members(Aircraft)
      break
  }
  G.AllowVoice = true
}

/** Goes to one of the player's four bookmarks, or with an `action` above 0 sets it to the current view. */
export function Handle_View(view: number, action: number = 0): void {
  if (view >>> 0 < Views.length) {
    if (action === 0) {
      Map.Set_Tactical_Position(Cell_Coord(Views[view]!) & 0xFF00FF00)
      Map.Flag_To_Redraw(true)
    } else {
      Views[view] = Coord_Cell(Map.TacticalCoord)
    }
  }
}

/** Everything lies in the folder of the game, so no CD is ever missing. */
export const Force_CD_Available = (_cd: number): boolean => true

/** 1 for a screen of 640 by 400, and 0 for one of 320 by 200, which this game no longer has. */
export const Get_Resolution_Factor = (): number => 1

/** A line of text over the map. */
export interface MessageType {
  readonly Text: string
  /** The color, and TextPrintType. */
  readonly Color: number
  readonly Style: number
  /** It goes away when SystemTicks is above this. 0 is never. */
  readonly Ends: number
}

/**
 * The messages that the game has for the player, the oldest first. The engine knows neither the clock nor the font. So whoever shows them takes them off
 * when their time is up, which is MessageListClass::Manage. Writing to other players is left out.
 */
export class MessageListClass {
  readonly List: MessageType[] = []
  MaxMessages = 0

  /** The place of the messages on the screen, which the original also takes here, belongs to whoever shows them. */
  Init(max_msg: number): void {
    this.List.length = 0
    this.MaxMessages = Math.min(max_msg, MAX_NUM_MESSAGES)
  }

  Num_Messages(): number {
    return this.List.length
  }

  /** `timeout` is in sixtieths of a second, or -1 for ever. The last two parameters put together a long message that came over the network in pieces. */
  Add_Message(txt: string, color: number, style: number, timeout: number, _magic_number: number, _crc: number): void {
    /*
    **	Prevent a duplicate message.
    */
    if (this.List.some(({ Text, Color, Style }) => Text === txt && Color === color && Style === style)) return

    /*
    **	If MaxMessages is going to be exceeded, remove the top-most message.
    */
    if (this.MaxMessages > 0 && this.List.length + 1 > this.MaxMessages) {
      this.List.shift()
    }
    this.List.push({ Text: txt, Color: color, Style: style, Ends: timeout === -1 ? 0 : SystemTicks + timeout })
  }

  /** Takes off the messages whose time is up. Returns whether there was one. */
  Manage(): boolean {
    const { List } = this
    const before = List.length
    for (let index = before - 1; index >= 0; index--) {
      const { Ends } = List[index]!
      if (Ends !== 0 && SystemTicks > Ends) List.splice(index, 1)
    }
    return List.length < before
  }
}

/** "Sends" a message from one of the houses that the computer plays. */
function Computer_Message(): void {
  /*
  **	Find the computer house that the message will be from
  */
  for (let house = HOUSE_MULTI1; house < HOUSE_MULTI1 + G.MPlayerMax; house++) {
    const ptr = HouseClass.As_Pointer(house)

    if (ptr === null || ptr.IsHuman || ptr.IsDefeated) {
      continue
    }

    /*
    **	We now have a 1/4 chance of echoing one of the human players' messages
    **	back, and then a 1/3 chance of garbling it. Without a network nobody has written one, so only the draw is left of that.
    */
    if (IRandom(0, 3) === 2) {
      IRandom(0, 2)
    } else {
      const txt = `${Text_String(TXT_FROM_COMPUTER)} ${Text_String(TXT_COMP_MSG1 + IRandom(0, 12))}`
      Messages.Add_Message(txt, MPlayerTColors[ptr.RemapColor]!, TPF_6PT_GRAD | TPF_USE_GRAD_PAL | TPF_FULLSHADOW, 600, 0, 0)
    }
    return
  }
}

/** CONQUER.ENG, the texts of the game. Init_Game loads it. */
export const Language = { SystemStrings: null as Uint8Array | null }

/** The texts that the release for Windows 95 had not got in its file. */
const NewStrings = [
  'READING IMAGE DATA', 'ANALYZING', 'ENHANCING IMAGE DATA', 'ISOLATING OPERATIONAL THEATER', 'ESTABLISHING TRADITIONAL BOUNDARIES', 'FOR VISUAL REFERENCE', 'ENHANCING IMAGE',
  'Bonus Missions', 'Bonus Mission 1', 'Bonus Mission 2', 'Bonus Mission 3', 'Bonus Mission 4', 'Bonus Mission 5',
]

/** The text with this number, one of the TXT_ constants. */
export function Text_String(string: number): string {
  return NewStrings[string - TXT_READING_IMAGE_DATA] ?? Extract_String(Language.SystemStrings, string)
}

function Extract_String(data: Uint8Array | null, string: number): string {
  if (!data || string < 0) return ''
  const Offset = (index: number) => data[index * 2]! | (data[index * 2 + 1]! << 8)
  // The first text begins where the table of the offsets ends
  if (string >= Offset(0) >> 1) return ''
  const start = Offset(string)
  return String.fromCharCode(...data.subarray(start, data.indexOf(0, start)))
}

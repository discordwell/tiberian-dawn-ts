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

// Translated to TypeScript and changed: SIDEBAR.CPP and its header.
// Draw_It only clears the flags that ask for drawing. src/browser/draw/sidebar.ts draws the sidebar.

import {
  CC_GREEN, EventClass_ABANDON, EventClass_PLACE, EventClass_PRODUCE, EventClass_SUSPEND, G, GAME_NORMAL, GadgetClass_LEFTPRESS, GadgetClass_LEFTUP, GadgetClass_RIGHTPRESS,
  HOUSE_NONE, KN_BUTTON, KN_DOWN, KN_NONE, KN_TAB, KN_UP, MOUSE_NORMAL, REFRESH_SIDEBAR, RESFACTOR, RTTI_AIRCRAFT, RTTI_AIRCRAFTTYPE, RTTI_BUILDING, RTTI_BUILDINGTYPE, RTTI_INFANTRY,
  RTTI_INFANTRYTYPE, RTTI_NONE, RTTI_SPECIAL, RTTI_UNIT, RTTI_UNITTYPE, SPC_AIR_STRIKE, SPC_ION_CANNON, SPC_NUCLEAR_BOMB, SidebarClass_COLUMNS, SidebarClass_SIDEBARWIDTH,
  StripClass_BUTTON_DOWN, StripClass_BUTTON_SELECT, StripClass_BUTTON_UP, StripClass_BUTTON_WIDTH, StripClass_MAX_BUILDABLES, StripClass_MAX_VISIBLE, StripClass_OBJECT_HEIGHT,
  StripClass_OBJECT_WIDTH, StripClass_SCROLL_RATE, StripClass_STRIP_WIDTH, THEATER_NONE, TXT_AIR_STRIKE, TXT_ION_CANNON, TXT_NONE, TXT_NUKE_STRIKE, VOX_BUILDING, VOX_CANCELED,
  VOX_CONSTRUCTION, VOX_NEW_CONSTRUCT, VOX_NO_FACTORY, VOX_SELECT_TARGET, VOX_SUSPENDED, VOX_UNIT_READY, WINDOWHEIGHT, WINDOWWIDTH, WINDOWX, WINDOWY, WINDOW_SIDEBAR,
  BuildType, ControlClass, Coord_Cell, EventClass_Rtti_Int, Factories, Fading_Table_Name, Fetch_Techno_Type, GadgetClass, Get_Resolution_Factor, Hires_Retrieve, Load_Alloc_Data, Map,
  OutList, PowerClass, RadarClass, Retrieve, ShapeButtonClass, Speak, StageClass, Theaters, Unselect_All, WindowList, type BuildingClass, type FactoryClass, type ObjectTypeClass, type Ref,
} from './all.ts'

// ButtonNumberType. The buttons of the side strips have their own numbers.
const BUTTON_REPAIR = 101
const BUTTON_UPGRADE = 103
const BUTTON_ZOOM = 105

/** The names of the pictures of the special weapons, which are numbered from 1. */
const _file = ['ION', 'ATOM', 'BOMB']

/** SidebarClass::StripClass::SelectClass: the button of one place in a strip, where the player starts, stops and places what is built there. */
export class SelectClass extends ControlClass {
  Strip: StripClass | null = null
  Index: number = 0

  constructor() {
    super(0, 0, 0, 0, 0, GadgetClass_LEFTPRESS | GadgetClass_RIGHTPRESS | GadgetClass_LEFTUP)
    this.Width = StripClass_OBJECT_WIDTH * RESFACTOR
    this.Height = StripClass_OBJECT_HEIGHT * RESFACTOR
  }

  Set_Owner(strip: StripClass, index: number): void {
    const factor = Get_Resolution_Factor()
    this.Strip = strip
    this.Index = index
    this.X = strip.X
    this.Y = strip.Y + index * (StripClass_OBJECT_HEIGHT << factor)
  }

  override Action(flags: number, key: Ref<number>): number {
    const strip = this.Strip!
    const player = G.PlayerPtr!
    const index = strip.TopIndex + this.Index
    const otype = strip.Buildables[index]!.BuildableType
    const oid = strip.Buildables[index]!.BuildableID
    const fnumber = strip.Buildables[index]!.Factory

    let factory: FactoryClass | null = null
    let choice: ObjectTypeClass | null = null
    let spc = 0

    /*
    **	Determine the factory number that would apply to objects of the type
    **	the mouse is currently addressing. This doesn't mean that the factory number
    **	fetched is actually producing the indicated object, merely that that particular
    **	kind of factory is specified by the "genfactory" value. This can be used to see
    **	if the factory type is currently busy or not.
    */
    let genfactory = -1
    switch (otype) {
      case RTTI_INFANTRYTYPE:
        genfactory = player.InfantryFactory
        break

      case RTTI_UNITTYPE:
        genfactory = player.UnitFactory
        break

      case RTTI_AIRCRAFTTYPE:
        genfactory = player.AircraftFactory
        break

      case RTTI_BUILDINGTYPE:
        genfactory = player.BuildingFactory
        break

      default:
        genfactory = -1
        break
    }

    Map.Override_Mouse_Shape(MOUSE_NORMAL)

    if (index < strip.BuildableCount) {
      if (otype !== RTTI_SPECIAL) {
        choice = Fetch_Techno_Type(otype, oid)
      } else {
        spc = oid
      }

      if (fnumber !== -1) {
        factory = Factories.Raw_Ptr(fnumber)
      }
    } else {
      Map.Help_Text(TXT_NONE)
    }

    if (spc) {
      /*
      **	Display the help text if the mouse is over the button.
      */
      if (flags & GadgetClass_LEFTUP) {
        switch (spc) {
          case SPC_ION_CANNON:
            Map.Help_Text(TXT_ION_CANNON, this.X, this.Y, CC_GREEN, true)
            break

          case SPC_NUCLEAR_BOMB:
            Map.Help_Text(TXT_NUKE_STRIKE, this.X, this.Y, CC_GREEN, true)
            break

          case SPC_AIR_STRIKE:
            Map.Help_Text(TXT_AIR_STRIKE, this.X, this.Y, CC_GREEN, true)
            break
        }
        flags &= ~GadgetClass_LEFTUP
      }

      /*
      **	A right mouse button signals "cancel".  If we are in targetting
      ** mode then we don't want to be any more.
      */
      if (flags & GadgetClass_RIGHTPRESS) {
        Map.IsTargettingMode = 0
      }
      /*
      **	A left mouse press signal "activate".  If our weapon type is
      ** available then we should activate it.
      */
      if (flags & GadgetClass_LEFTPRESS) {
        switch (spc) {
          case SPC_ION_CANNON:
            if (player.IonCannon.Is_Ready()) {
              Map.IsTargettingMode = spc
              Unselect_All()
              Speak(VOX_SELECT_TARGET)
            } else {
              player.IonCannon.Impatient_Click()
            }
            break

          case SPC_AIR_STRIKE:
            if (player.AirStrike.Is_Ready()) {
              Map.IsTargettingMode = spc
              Unselect_All()
              Speak(VOX_SELECT_TARGET)
            } else {
              player.AirStrike.Impatient_Click()
            }
            break

          case SPC_NUCLEAR_BOMB:
            if (player.NukeStrike.Is_Ready()) {
              Map.IsTargettingMode = spc
              Unselect_All()
              Speak(VOX_SELECT_TARGET)
            } else {
              player.NukeStrike.Impatient_Click()
            }
            break
        }
      }
    } else {
      if (choice) {
        /*
        **	Display the help text if the mouse is over the button.
        */
        if (flags & GadgetClass_LEFTUP) {
          Map.Help_Text(choice.Full_Name(), this.X, this.Y, CC_GREEN, true, choice.Cost_Of())
          flags &= ~GadgetClass_LEFTUP
        }

        /*
        **	A right mouse button signals "cancel".
        */
        if (flags & GadgetClass_RIGHTPRESS) {
          /*
          **	If production is in progress, put it on hold. If production is already
          **	on hold, then abandon it. Money will be refunded, the factory
          **	manager deleted, and the object under construction is returned to
          **	the free pool.
          */
          if (factory) {
            /*
            **	Cancels placement mode if the sidebar factory is abandoned or
            **	suspended.
            */
            if (Map.PendingObjectPtr && Map.PendingObjectPtr.Is_Techno()) {
              Map.PendingObjectPtr = null
              Map.PendingObject = null
              Map.PendingHouse = HOUSE_NONE
              Map.Set_Cursor_Shape(null)
            }

            if (!factory.Is_Building()) {
              Speak(VOX_CANCELED)
              OutList.Add(EventClass_Rtti_Int(EventClass_ABANDON, otype, oid))
            } else {
              Speak(VOX_SUSPENDED)
              OutList.Add(EventClass_Rtti_Int(EventClass_SUSPEND, otype, oid))
            }
          }
        }

        if (flags & GadgetClass_LEFTPRESS) {
          /*
          **	If there is already a factory attached to this strip but the player didn't click
          **	on the icon that has the attached factory, then say that the factory is busy and
          **	ignore the click.
          */
          if (fnumber === -1 && genfactory !== -1) {
            Speak(VOX_NO_FACTORY)
            super.Action(flags, key)
            return 1
          }

          if (factory) {
            /*
            **	If this object is currently being built, then give a scold sound and text and then
            **	bail.
            */
            if (factory.Is_Building()) {
              Speak(VOX_NO_FACTORY)
            } else {
              /*
              **	If production has completed, then attempt to have the object exit
              **	the factory or go into placement mode.
              */
              if (factory.Has_Completed()) {
                const pending = factory.Get_Object()
                if (!pending && factory.Get_Special_Item()) {
                  Map.IsTargettingMode = 1
                } else {
                  const builder = pending!.Who_Can_Build_Me(false, false)
                  if (!builder) {
                    OutList.Add(EventClass_Rtti_Int(EventClass_ABANDON, otype, oid))
                    Speak(VOX_NO_FACTORY)
                  } else {
                    /*
                    **	If the completed object is a building, then change the
                    **	game state into building placement mode. This fact is
                    **	not transmitted to any linked computers until the moment
                    **	the building is actually placed down.
                    */
                    if (pending!.What_Am_I() === RTTI_BUILDING) {
                      player.Manual_Place(builder, pending as BuildingClass)
                    } else {
                      /*
                      **	For objects that can leave the factory under their own
                      **	power, queue this event and process through normal house
                      **	production channels.
                      */
                      OutList.Add(EventClass_Rtti_Int(EventClass_PLACE, otype, -1))
                    }
                  }
                }
              } else {
                /*
                **	The factory must have been in a suspended state. Resume construction
                **	normally.
                */
                Speak(VOX_BUILDING)
                OutList.Add(EventClass_Rtti_Int(EventClass_PRODUCE, strip.Buildables[index]!.BuildableType, strip.Buildables[index]!.BuildableID))
              }
            }
          } else {
            Speak(VOX_BUILDING)
            OutList.Add(EventClass_Rtti_Int(EventClass_PRODUCE, strip.Buildables[index]!.BuildableType, strip.Buildables[index]!.BuildableID))
          }
        }
      } else {
        flags = 0
      }
    }

    super.Action(flags, key)
    return 1
  }
}

/** SidebarClass::StripClass: one of the two columns, with what can be built and what is being built. */
export class StripClass {
  Stage = new StageClass()
  ObjectWidth: number = 0
  ObjectHeight: number = 0
  StripWidth: number = 0
  LeftEdgeOffset: number = 0
  ButtonSpacingOffset: number = 0

  /** The upper left corner of the strip, in pixels. */
  X: number = 0
  Y: number = 0

  /** The strip's place in Column. */
  ID: number = 0

  IsToRedraw: boolean = false

  /** Whether anything in this strip is in production. */
  IsBuilding: boolean = false

  /** Down shows what comes later in the list. */
  IsScrollingDown: boolean = false
  IsScrolling: boolean = false

  /** The slot that flashes, or -1. */
  Flasher: number = 0

  /** The slot that is shown at the top. */
  TopIndex: number = 0

  /** How many slots there are still to scroll. Negative is up. */
  Scroller: number = 0

  /** How many pixels the strip has slid. */
  Slid: number = 0

  /** How many slots are in use. */
  BuildableCount: number = 0
  Buildables: BuildType[] = Array.from({ length: StripClass_MAX_BUILDABLES }, () => new BuildType())

  /** Pictures: what fills an empty strip, the clock that shows the progress, and those of the special weapons. */
  static LogoShapes: Uint8Array | null = null
  static ClockShapes: Uint8Array | null = null
  static SpecialShapes: (Uint8Array | null)[] = Array.from({ length: 3 }, () => null)
  static LastTheater: number = THEATER_NONE // TheaterType, 1 byte
  static UpButton: ShapeButtonClass[] = Array.from({ length: SidebarClass_COLUMNS }, () => new ShapeButtonClass())
  static DownButton: ShapeButtonClass[] = Array.from({ length: SidebarClass_COLUMNS }, () => new ShapeButtonClass())
  static SelectButton: SelectClass[][] = Array.from({ length: SidebarClass_COLUMNS }, () => Array.from({ length: StripClass_MAX_VISIBLE }, () => new SelectClass()))

  /** The colours through which the clock shows the picture under it. */
  static ClockTranslucentTable = new Uint8Array(512)

  /** Flasher and Scroller are not set here, as in the original. */
  Construct_Strip(): void {
    this.IsScrollingDown = false
    this.IsScrolling = false
    this.IsBuilding = false
    this.TopIndex = 0
    this.Slid = 0
    this.BuildableCount = 0
    for (let index = 0; index < StripClass_MAX_BUILDABLES; index++) {
      this.Buildables[index]!.BuildableID = 0
      this.Buildables[index]!.BuildableType = RTTI_NONE
      this.Buildables[index]!.Factory = -1
    }
  }

  One_Time(id: number): void {
    const factor = Get_Resolution_Factor()

    this.ObjectWidth = StripClass_OBJECT_WIDTH << factor
    this.ObjectHeight = StripClass_OBJECT_HEIGHT << factor
    this.StripWidth = StripClass_STRIP_WIDTH << factor
    this.LeftEdgeOffset = (this.StripWidth - this.ObjectWidth) >> 1
    this.ButtonSpacingOffset = ((this.StripWidth - ((StripClass_BUTTON_WIDTH << factor) << 1)) / 3) | 0

    StripClass.LogoShapes = Hires_Retrieve('STRIP.SHP')
    StripClass.ClockShapes = Hires_Retrieve('CLOCK.SHP')

    for (let lp = 0; lp < 3; lp++) {
      StripClass.SpecialShapes[lp] = Retrieve(`${_file[lp]!}${factor ? 'ICNH' : 'ICON'}.SHP`)
    }
  }

  Get_Special_Cameo(type: number): Uint8Array | null {
    return StripClass.SpecialShapes[type]!
  }

  /** Scroller keeps its value, as in the original. */
  Init_Clear(): void {
    this.IsScrollingDown = false
    this.IsScrolling = false
    this.IsBuilding = false
    this.Flasher = -1
    this.TopIndex = 0
    this.Slid = 0
    this.BuildableCount = 0

    /*
    ** Since we're resetting the strips, clear out all the buildables & factory pointers.
    */
    for (let index = 0; index < StripClass_MAX_BUILDABLES; index++) {
      this.Buildables[index]!.BuildableID = 0
      this.Buildables[index]!.BuildableType = RTTI_NONE
      this.Buildables[index]!.Factory = -1
    }
  }

  /** Sets up the strip's buttons. Activate adds them to the list. */
  Init_IO(id: number): void {
    this.ID = id

    const up = StripClass.UpButton[this.ID]!
    up.IsSticky = true
    up.ID = StripClass_BUTTON_UP + id
    up.X = this.X + this.ButtonSpacingOffset + 1
    up.Y = this.Y + StripClass_MAX_VISIBLE * this.ObjectHeight - (RESFACTOR - 1)

    up.Set_Shape(Hires_Retrieve('STRIPUP.SHP'))

    const down = StripClass.DownButton[this.ID]!
    down.IsSticky = true
    down.ID = StripClass_BUTTON_DOWN + id
    down.X = up.X + up.Width + this.ButtonSpacingOffset - RESFACTOR
    down.Y = this.Y + StripClass_MAX_VISIBLE * this.ObjectHeight - (RESFACTOR - 1)

    down.Set_Shape(Hires_Retrieve('STRIPDN.SHP'))

    for (let index = 0; index < StripClass_MAX_VISIBLE; index++) {
      const g = StripClass.SelectButton[this.ID]![index]!
      g.ID = StripClass_BUTTON_SELECT
      g.X = this.X
      g.Y = this.Y + this.ObjectHeight * index
      g.Width = this.ObjectWidth
      g.Height = this.ObjectHeight
      g.Set_Owner(this, index)
    }
  }

  Init_Theater(theater: number): void {
    for (let lp = 0; lp < 3; lp++) {
      const cameo_ptr = Retrieve(`${_file[lp]!}${Get_Resolution_Factor() ? 'ICNH' : 'ICON'}.${Theaters[theater]!.Suffix}`)
      if (cameo_ptr) {
        StripClass.SpecialShapes[lp] = cameo_ptr
      }
    }

    const table = Load_Alloc_Data(Fading_Table_Name('CLOCK', theater))
    if (table) {
      StripClass.ClockTranslucentTable.set(table.subarray(0, StripClass.ClockTranslucentTable.length))
    }
    StripClass.LastTheater = theater
  }

  /** Adds the strip's buttons to the input system. */
  Activate(): void {
    StripClass.UpButton[this.ID]!.Zap()
    Map.Add_A_Button(StripClass.UpButton[this.ID]!)

    StripClass.DownButton[this.ID]!.Zap()
    Map.Add_A_Button(StripClass.DownButton[this.ID]!)

    for (let index = 0; index < StripClass_MAX_VISIBLE; index++) {
      StripClass.SelectButton[this.ID]![index]!.Zap()
      Map.Add_A_Button(StripClass.SelectButton[this.ID]![index]!)
    }
  }

  Deactivate(): void {
    Map.Remove_A_Button(StripClass.UpButton[this.ID]!)
    Map.Remove_A_Button(StripClass.DownButton[this.ID]!)
    for (let index = 0; index < StripClass_MAX_VISIBLE; index++) {
      Map.Remove_A_Button(StripClass.SelectButton[this.ID]![index]!)
    }
  }

  /**
   * Returns whether the object is new in the list.
   *
   * Factory keeps what an entry removed by Recalc left there, as in the original. The original also lets a 31st entry through, which would run into
   * the memory behind the strip; fewer kinds than that can be built.
   */
  Add(type: number, id: number): boolean {
    if (this.BuildableCount <= StripClass_MAX_BUILDABLES) {
      for (let index = 0; index < this.BuildableCount; index++) {
        if (this.Buildables[index]!.BuildableType === type && this.Buildables[index]!.BuildableID === id) {
          return false
        }
      }
      if (!G.ScenarioInit && type !== RTTI_SPECIAL) {
        Speak(VOX_NEW_CONSTRUCT)
      }
      this.Buildables[this.BuildableCount]!.BuildableType = type
      this.Buildables[this.BuildableCount]!.BuildableID = id
      this.BuildableCount++
      this.IsToRedraw = true
      return true
    }
    return false
  }

  /** Asks for scrolling by one slot. AI does it. */
  Scroll(up: boolean): boolean {
    if (up) {
      this.Scroller--
    } else {
      this.Scroller++
    }
    return true
  }

  Flag_To_Redraw(): void {
    this.IsToRedraw = true
    Map.Flag_To_Redraw(false)
  }

  /** Scrolls, and lets out what is finished: vehicles, aircraft and infantry leave the factory by an order that is given here. */
  AI(input: Ref<number>, x: number, y: number): boolean {
    let redraw = false

    /*
    **	If this is scroll button for this side strip, then scroll the strip as
    **	indicated.
    */
    if (input.Value === (StripClass.UpButton[this.ID]!.ID | KN_BUTTON)) {
      StripClass.UpButton[this.ID]!.IsPressed = false
      this.Scroll(true)
    }
    if (input.Value === (StripClass.DownButton[this.ID]!.ID | KN_BUTTON)) {
      StripClass.DownButton[this.ID]!.IsPressed = false
      this.Scroll(false)
    }

    /*
    **	Reflect the scroll desired direction/value into the scroll
    **	logic handler. This might result in up or down scrolling.
    */
    if (!this.IsScrolling && this.Scroller) {
      if (this.BuildableCount <= StripClass_MAX_VISIBLE) {
        this.Scroller = 0
      } else {
        /*
        **	Top of list is moving toward lower ordered entries in the object list. It looks like
        **	the "window" to the object list is moving up even though the actual object images are
        **	scrolling downward.
        */
        if (this.Scroller < 0) {
          if (!this.TopIndex) {
            this.Scroller = 0
          } else {
            this.Scroller++
            this.IsScrollingDown = false
            this.IsScrolling = true
            this.TopIndex--
            this.Slid = 0
          }
        } else {
          if (this.TopIndex + StripClass_MAX_VISIBLE >= this.BuildableCount) {
            this.Scroller = 0
          } else {
            this.Scroller--
            this.Slid = this.ObjectHeight
            this.IsScrollingDown = true
            this.IsScrolling = true
          }
        }
      }
    }

    /*
    **	Scroll logic is handled here.
    */
    if (this.IsScrolling) {
      if (this.IsScrollingDown) {
        this.Slid -= StripClass_SCROLL_RATE
        if (this.Slid <= 0) {
          this.IsScrolling = false
          this.Slid = 0
          this.TopIndex++
        }
      } else {
        this.Slid += StripClass_SCROLL_RATE
        if (this.Slid >= this.ObjectHeight) {
          this.IsScrolling = false
          this.Slid = 0
        }
      }
      redraw = true
    }

    /*
    **	Handle any flashing logic. Flashing occurs when the player selects an object
    **	and provides the visual feedback of a recognized and legal selection.
    */
    if (this.Flasher !== -1) {
      if (this.Stage.Graphic_Logic()) {
        redraw = true
        if (this.Stage.Fetch_Stage() >= 7) {
          this.Stage.Set_Rate(0)
          this.Stage.Set_Stage(0)
          this.Flasher = -1
        }
      }
    }

    /*
    **	Handle any building clock animation logic.
    */
    if (this.IsBuilding) {
      for (let index = 0; index < this.BuildableCount; index++) {
        const factoryid = this.Buildables[index]!.Factory

        if (factoryid !== -1) {
          const factory = Factories.Raw_Ptr(factoryid)

          if (factory && factory.Has_Changed()) {
            redraw = true
            if (factory.Has_Completed()) {
              /*
              **	Construction has been completed. Announce this fact to the player and
              **	try to get the object to automatically leave the factory. Buildings are
              **	the main exception to the ability to leave the factory under their own
              **	power.
              */
              const pending = factory.Get_Object()
              if (pending) {
                switch (pending.What_Am_I()) {
                  case RTTI_UNIT:
                  case RTTI_AIRCRAFT:
                    OutList.Add(EventClass_Rtti_Int(EventClass_PLACE, pending.What_Am_I(), -1))
                    // Fall into next case.

                  case RTTI_BUILDING:
                    Speak(VOX_CONSTRUCTION)
                    break

                  case RTTI_INFANTRY:
                    OutList.Add(EventClass_Rtti_Int(EventClass_PLACE, pending.What_Am_I(), -1))
                    Speak(VOX_UNIT_READY)
                    break
                }
              }
            }
          }
        }
      }
    }

    /*
    **	If any of the logic determined that this side strip needs to be redrawn, then
    **	set the redraw flag for this side strip.
    */
    if (redraw) {
      this.Flag_To_Redraw()
    }
    return redraw
  }

  Draw_It(complete: boolean): void {
    if (this.IsToRedraw || complete) {
      this.IsToRedraw = false

      StripClass.UpButton[this.ID]!.Draw_Me(true)
      StripClass.DownButton[this.ID]!.Draw_Me(true)
    }
  }

  /** Takes out what can no longer be built, not even in theory. Returns whether the list changed. */
  Recalc(): boolean {
    if (!this.BuildableCount) {
      return false
    }

    const player = G.PlayerPtr!

    /*
    **	Sweep through all objects listed in the sidebar. If any of those object can
    **	not be created -- even in theory -- then they must be removed form the sidebar and
    **	any current production must be abandoned.
    */
    let redraw = false
    for (let index = 0; index < this.BuildableCount; index++) {
      let ok: boolean
      const tech = Fetch_Techno_Type(this.Buildables[index]!.BuildableType, this.Buildables[index]!.BuildableID)
      if (tech) {
        ok = tech.Who_Can_Build_Me(true, false, player.Class.House) !== null
      } else {
        switch (this.Buildables[index]!.BuildableID) {
          case SPC_ION_CANNON:
            ok = player.IonCannon.Is_Present()
            break

          case SPC_NUCLEAR_BOMB:
            ok = player.NukeStrike.Is_Present()
            break

          case SPC_AIR_STRIKE:
            ok = player.AirStrike.Is_Present()
            break

          default:
            ok = false
            break
        }
      }

      if (!ok) {
        /*
        **	Removes this entry from the list. The last one stays behind the end, with its factory.
        */
        for (let next = index + 1; next < this.BuildableCount; next++) {
          Object.assign(this.Buildables[next - 1]!, this.Buildables[next]!)
        }
        this.TopIndex = 0
        this.IsToRedraw = true
        redraw = true
        this.BuildableCount--
        index--
      }
    }

    return redraw
  }

  /** Shows the progress of a factory at the object that it makes. Returns false if that is not in the list. */
  Factory_Link(factory: number, type: number, id: number): boolean {
    for (let index = 0; index < this.BuildableCount; index++) {
      if (this.Buildables[index]!.BuildableType === type && this.Buildables[index]!.BuildableID === id) {
        this.Buildables[index]!.Factory = factory
        this.IsBuilding = true

        /*
        ** Flag that all the icons on this strip need to be redrawn
        */
        this.Flag_To_Redraw()
        return true
      }
    }
    return false
  }

  Abandon_Production(factory: number): boolean {
    let noprod = true
    let abandon = false
    for (let index = 0; index < this.BuildableCount; index++) {
      if (this.Buildables[index]!.Factory === factory) {
        Factories.Raw_Ptr(factory).Abandon()
        this.Buildables[index]!.Factory = -1
        abandon = true
      } else {
        if (this.Buildables[index]!.Factory !== -1) {
          noprod = false
        }
      }
    }

    /*
    **	If there was a change to the strip, then flag the strip to be redrawn.
    */
    if (abandon) {
      this.Flag_To_Redraw()
    }

    /*
    **	If there is no production whatsoever on this strip, then flag it so.
    */
    if (noprod) {
      this.IsBuilding = false
    }
    return abandon
  }
}

/** SidebarClass::SBGadgetClass: the ground of the sidebar, where the pointer is always the arrow. */
export class SBGadgetClass extends GadgetClass {
  constructor() {
    super(0, 0, 0, 0, GadgetClass_LEFTUP)
  }

  override Action(flags: number, key: Ref<number>): number {
    Map.Help_Text(TXT_NONE)
    Map.Override_Mouse_Shape(MOUSE_NORMAL, false)
    return 1
  }
}

export class SidebarClass extends PowerClass {
  SideX: number = 0
  SideY: number = 0
  SideBarWidth: number = 0
  SideWidth: number = 0
  SideHeight: number = 0
  TopHeight: number = 0
  MaxVisible: number = 0
  /** Nothing sets these three. */
  ButtonOneWidth: number = 0
  ButtonTwoWidth: number = 0
  ButtonThreeWidth: number = 0
  ButtonHeight: number = 0

  /** What can be built: buildings on the left, all else on the right. */
  Column: StripClass[] = Array.from({ length: SidebarClass_COLUMNS }, () => new StripClass())
  IsSidebarActive: boolean = false
  IsToRedraw_Sidebar: boolean = false
  static Repair = new ShapeButtonClass()
  static Upgrade = new ShapeButtonClass()
  static Zoom = new ShapeButtonClass()
  static Background = new SBGadgetClass()

  /** Pictures: the ground of the sidebar, in two parts from top to bottom. */
  static SidebarShape1: Uint8Array | null = null
  static SidebarShape2: Uint8Array | null = null
  IsRepairActive: boolean = false
  IsUpgradeActive: boolean = false
  IsDemolishActive: boolean = false

  Construct_Sidebar(): void {
    this.Construct_Power()

    this.IsSidebarActive = false
    this.IsRepairActive = false
    this.IsUpgradeActive = false
    this.IsDemolishActive = false
    this.IsToRedraw_Sidebar = true

    this.Column[0]!.Construct_Strip()
    this.Column[1]!.Construct_Strip()
  }

  override One_Time(): void {
    super.One_Time()

    /*
    ** Set up the pixel offsets and widths and heights used to render the
    ** sidebar.  They are now variables because we need to change them for
    ** variable resolutions.
    */
    const factor = G.ScreenWidth === 320 ? 1 : 2
    this.SideBarWidth = SidebarClass_SIDEBARWIDTH * factor
    this.SideX = G.ScreenWidth - this.SideBarWidth
    this.SideY = Map.RadY + Map.RadHeight + (factor - 1)
    this.SideWidth = G.ScreenWidth - this.SideX
    this.SideHeight = G.ScreenHeight - this.SideY
    this.MaxVisible = 4
    this.ButtonHeight = 9 * factor
    this.TopHeight = this.ButtonHeight + 4 * factor

    const { Background } = SidebarClass
    Background.X = this.SideX + 8 * factor
    Background.Y = this.SideY
    Background.Width = this.SideWidth - 1
    Background.Height = this.SideHeight - 1

    /*
    **	This sets up the clipping window. This window is used by the shape drawing
    **	code so that as the sidebar buildable buttons scroll, they get properly
    **	clipped at the top and bottom edges.
    */
    const window = WindowList[WINDOW_SIDEBAR]!
    window[WINDOWX] = (this.SideX + this.PowWidth) >> 3
    window[WINDOWY] = this.SideY + 1 + this.TopHeight
    window[WINDOWWIDTH] = this.SideWidth >> 3
    window[WINDOWHEIGHT] = this.MaxVisible * (StripClass_OBJECT_HEIGHT * factor) - 1

    /*
    **	Set up the coordinates for the sidebar strips. These coordinates are for
    **	the upper left corner.
    */
    const width = this.SideWidth - this.PowWidth - ((StripClass_STRIP_WIDTH * factor) << 1)
    const spacing = (width / 3) | 0

    this.Column[0]!.X = this.SideX + this.PowWidth + spacing
    this.Column[0]!.Y = this.SideY + this.TopHeight + 1
    this.Column[1]!.X = this.Column[0]!.X + StripClass_STRIP_WIDTH * factor + spacing - (factor - 1)
    this.Column[1]!.Y = this.SideY + this.TopHeight + 1

    this.Column[0]!.One_Time(0)
    this.Column[1]!.One_Time(1)

    SidebarClass.SidebarShape1 = Hires_Retrieve('SIDE1.SHP')
    SidebarClass.SidebarShape2 = Hires_Retrieve('SIDE2.SHP')
  }

  override Init_Clear(): void {
    super.Init_Clear()

    this.IsToRedraw_Sidebar = true
    this.IsRepairActive = false
    this.IsUpgradeActive = false
    this.IsDemolishActive = false

    this.Column[0]!.Init_Clear()
    this.Column[1]!.Init_Clear()

    this.Activate(0)
  }

  /** The original also gives the three buttons a width that fits their words in all languages. Set_Shape replaces it with that of the picture. */
  override Init_IO(): void {
    super.Init_IO()

    const { Repair, Upgrade, Zoom } = SidebarClass

    Repair.IsSticky = true
    Repair.ID = BUTTON_REPAIR
    Repair.X = 242 * RESFACTOR
    Repair.Y = 80 * RESFACTOR
    Repair.IsPressed = false
    Repair.IsToggleType = true

    Repair.ReflectButtonState = true
    Repair.Set_Shape(Hires_Retrieve('REPAIR.SHP'))

    Upgrade.IsSticky = true
    Upgrade.ID = BUTTON_UPGRADE
    Upgrade.X = 480 + 57
    Upgrade.Y = 80 * RESFACTOR
    Upgrade.IsPressed = false
    Upgrade.IsToggleType = true

    Upgrade.ReflectButtonState = true
    Upgrade.Set_Shape(Hires_Retrieve('SELL.SHP'))

    Zoom.IsSticky = true
    Zoom.ID = BUTTON_ZOOM
    Zoom.X = 480 + 110
    Zoom.Y = 80 * RESFACTOR
    Zoom.IsPressed = false

    Zoom.Set_Shape(Hires_Retrieve('MAP.SHP'))

    if (this.IsRadarActive || G.GameToPlay !== GAME_NORMAL) {
      Zoom.Enable()
    } else {
      Zoom.Disable()
    }

    this.Column[0]!.Init_IO(0)
    this.Column[1]!.Init_IO(1)

    /*
    ** If a game was loaded & the sidebar was enabled, pop it up now
    */
    if (this.IsSidebarActive) {
      this.IsSidebarActive = false
      this.Activate(1)
    }
  }

  override Init_Theater(theater: number): void {
    super.Init_Theater(theater)

    this.Column[0]!.Init_Theater(theater)
    this.Column[1]!.Init_Theater(theater)
  }

  Which_Column(type: number): number {
    if (type === RTTI_BUILDINGTYPE || type === RTTI_BUILDING) {
      return 0
    }
    return 1
  }

  Factory_Link(factory: number, type: number, id: number): boolean {
    return this.Column[this.Which_Column(type)]!.Factory_Link(factory, type, id)
  }

  override Refresh_Cells(cell: number, list: readonly number[] | null): void {
    if (list![0] === REFRESH_SIDEBAR) {
      this.IsToRedraw_Sidebar = true
      this.Column[0]!.IsToRedraw = true
      this.Column[1]!.IsToRedraw = true
      this.Flag_To_Redraw(false)
    }
    super.Refresh_Cells(cell, list)
  }

  /** `control` is 0 for off, 1 for on, -1 for the other of the two. Returns what it was. */
  Activate_Repair(control: number): boolean {
    const old = this.IsRepairActive

    if (control === -1) {
      control = this.IsRepairActive ? 0 : 1
    }
    this.IsRepairActive = control === 1
    if (old !== this.IsRepairActive) {
      this.Flag_To_Redraw(false)
      this.IsToRedraw_Sidebar = true

      if (!this.IsRepairActive) {
        this.Help_Text(TXT_NONE)
        this.Set_Default_Mouse(MOUSE_NORMAL, false)
      }
    }
    return old
  }

  /** `control` as for Activate_Repair. */
  Activate_Upgrade(control: number): boolean {
    const old = this.IsUpgradeActive
    if (control === -1) {
      control = this.IsUpgradeActive ? 0 : 1
    }
    this.IsUpgradeActive = control === 1
    if (old !== this.IsUpgradeActive) {
      this.Flag_To_Redraw(false)
      this.IsToRedraw_Sidebar = true
      if (!this.IsUpgradeActive) {
        this.Set_Default_Mouse(MOUSE_NORMAL, false)
      }
    }
    return old
  }

  /** `control` as for Activate_Repair. */
  Activate_Demolish(control: number): boolean {
    const old = this.IsDemolishActive

    if (control === -1) {
      control = this.IsDemolishActive ? 0 : 1
    }
    this.IsDemolishActive = control === 1
    if (old !== this.IsDemolishActive) {
      this.Flag_To_Redraw(false)
      this.IsToRedraw_Sidebar = true
      if (!this.IsDemolishActive) {
        this.Set_Default_Mouse(MOUSE_NORMAL, false)
      }
    }
    return old
  }

  /** Returns whether the object is new in the sidebar. */
  Add(type: number, id: number): boolean {
    const column = this.Which_Column(type)

    if (this.Column[column]!.Add(type, id)) {
      this.Activate(1)
      this.IsToRedraw_Sidebar = true
      this.Flag_To_Redraw(false)
      return true
    }
    return false
  }

  Scroll(up: boolean, column: number): boolean {
    if (this.Column[column]!.Scroll(up)) {
      this.IsToRedraw_Sidebar = true
      this.Flag_To_Redraw(false)
      return true
    }
    return false
  }

  override Draw_It(complete: boolean): void {
    super.Draw_It(complete)

    if (this.IsSidebarActive) {
      this.Column[0]!.Draw_It(complete)
      this.Column[1]!.Draw_It(complete)
      SidebarClass.Repair.Draw_Me(true)
      SidebarClass.Upgrade.Draw_Me(true)
      SidebarClass.Zoom.Draw_Me(true)
    }

    this.IsToRedraw_Sidebar = false
  }

  override AI(input: Ref<number>, x: number, y: number): void {
    let redraw = false

    /*
    **	Toggle the sidebar in and out with the <TAB> key.
    */
    if (input.Value === KN_TAB) {
      this.Activate(-1)
    }

    this.Column[0]!.AI(input, x, y)
    this.Column[1]!.AI(input, x, y)

    if (this.IsSidebarActive) {
      if (input.Value === KN_DOWN) {
        redraw = this.Column[0]!.Scroll(false) || redraw
        redraw = this.Column[1]!.Scroll(false) || redraw
        input.Value = KN_NONE
      }
      if (input.Value === KN_UP) {
        redraw = this.Column[0]!.Scroll(true) || redraw
        redraw = this.Column[1]!.Scroll(true) || redraw
        input.Value = KN_NONE
      }
    }

    if (this.IsSidebarActive) {
      /*
      **	If there are any buildings in the payer's inventory, then allow the repair
      **	option.
      */
      if (G.PlayerPtr!.BScan) {
        this.Activate_Repair(1)
      } else {
        this.Activate_Repair(0)
      }

      if (input.Value === (BUTTON_REPAIR | KN_BUTTON)) {
        this.Repair_Mode_Control(-1)
      }

      if (input.Value === (BUTTON_ZOOM | KN_BUTTON)) {
        /*
        ** If radar is active, cycle as follows:
        ** Zoomed => not zoomed
        ** not zoomed => player status (multiplayer only)
        ** player status => zoomed
        */
        if (this.IsRadarActive) {
          if (this.Is_Zoomed() || G.GameToPlay === GAME_NORMAL) {
            this.Zoom_Mode(Coord_Cell(this.TacticalCoord))
          } else {
            if (!this.Is_Player_Names()) {
              this.Player_Names(true)
            } else {
              this.Player_Names(false)
              this.Zoom_Mode(Coord_Cell(this.TacticalCoord))
            }
          }
        } else {
          if (G.GameToPlay !== GAME_NORMAL) {
            this.Player_Names(!this.Is_Player_Names())
          }
        }
      }

      if (input.Value === (BUTTON_UPGRADE | KN_BUTTON)) {
        this.Sell_Mode_Control(-1)
      }

      if (redraw) {
        this.Column[0]!.Flag_To_Redraw()
        this.Column[1]!.Flag_To_Redraw()

        this.Flag_To_Redraw(false)
      }
    }

    if (!this.IsRepairMode && SidebarClass.Repair.IsOn) {
      SidebarClass.Repair.Turn_Off()
    }

    if (!this.IsSellMode && SidebarClass.Upgrade.IsOn) {
      SidebarClass.Upgrade.Turn_Off()
    }

    super.AI(input, x, y)
  }

  /** Takes out of both columns what can no longer be built. */
  Recalc(): void {
    let redraw = false

    redraw = this.Column[0]!.Recalc() || redraw
    redraw = this.Column[1]!.Recalc() || redraw

    if (redraw) {
      this.IsToRedraw_Sidebar = true
      this.Flag_To_Redraw(false)
    }
  }

  /** `control` is 0 for off, 1 for on, -1 for the other of the two. Returns what it was. */
  Activate(control: number): boolean {
    const old = this.IsSidebarActive

    const sidex = G.ScreenWidth - this.SideBarWidth
    const sidewidth = G.ScreenWidth - sidex

    /*
    **	Determine the new state of the sidebar.
    */
    switch (control) {
      case -1:
        this.IsSidebarActive = this.IsSidebarActive === false
        break

      case 1:
        this.IsSidebarActive = true
        break

      default:
      case 0:
        this.IsSidebarActive = false
        break
    }

    /*
    **	Only if there is a change in the state of the sidebar will anything
    **	be done to change it.
    */
    if (this.IsSidebarActive !== old) {
      const { Repair, Upgrade, Zoom, Background } = SidebarClass

      /*
      **	If the sidebar is activated but was on the right side of the screen, then
      **	activate it on the left side of the screen.
      */
      if (this.IsSidebarActive) {
        this.Set_View_Dimensions(0, Map.Get_Tab_Height(), G.ScreenWidth - sidewidth)
        this.IsToRedraw_Sidebar = true
        this.Help_Text(TXT_NONE)
        Repair.Zap()
        this.Add_A_Button(Repair)
        Upgrade.Zap()
        this.Add_A_Button(Upgrade)
        Zoom.Zap()
        this.Add_A_Button(Zoom)
        this.Column[0]!.Activate()
        this.Column[1]!.Activate()
        Background.Zap()
        this.Add_A_Button(Background)
        RadarClass.RadarButton.Zap()
        this.Add_A_Button(RadarClass.RadarButton)
        PowerClass.PowerButton.Zap()
        this.Add_A_Button(PowerClass.PowerButton)
      } else {
        this.Help_Text(TXT_NONE)
        this.Set_View_Dimensions(0, Map.Get_Tab_Height())
        this.Remove_A_Button(Repair)
        this.Remove_A_Button(Upgrade)
        this.Remove_A_Button(Zoom)
        this.Remove_A_Button(Background)
        this.Column[0]!.Deactivate()
        this.Column[1]!.Deactivate()
        this.Remove_A_Button(RadarClass.RadarButton)
        this.Remove_A_Button(PowerClass.PowerButton)
      }

      /*
      **	Since the sidebar status has changed, update the map so that the graphics
      **	will be rendered correctly.
      */
      this.Flag_To_Redraw(true)
    }

    return old
  }

  Abandon_Production(type: number, factory: number): boolean {
    return this.Column[this.Which_Column(type)]!.Abandon_Production(factory)
  }
}

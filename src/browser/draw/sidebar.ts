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

// Translated to TypeScript and changed: SIDEBAR.CPP, the pictures of the sidebar and its two strips.

import {
  Factories, Fetch_Techno_Type, G, ObjectTypeClass, PIP_HOLDING, PIP_READY, PowerClass, RTTI_AIRCRAFTTYPE, RTTI_BUILDINGTYPE, RTTI_INFANTRYTYPE, RTTI_SPECIAL, RTTI_UNITTYPE,
  SPC_AIR_STRIKE, SPC_ION_CANNON, SPC_NUCLEAR_BOMB, SidebarClass, StripClass, StripClass_MAX_VISIBLE as MAX_VISIBLE, WINDOW_MAIN, WINDOW_SIDEBAR,
} from '../../engine/all.ts'
import { Get_Build_Frame_Height } from '../../formats/keyframe.ts'
import {
  CC_Draw_Shape, ClockTranslucentTable, LogicPage, SHAPE_CENTER, SHAPE_GHOST, SHAPE_NORMAL, SHAPE_WIN_REL, WINDOWX, WINDOWY, WindowList,
} from './shared.ts'

const One_Time = SidebarClass.prototype.One_Time
SidebarClass.prototype.One_Time = function (this: SidebarClass): void {
  One_Time.call(this)

  /*
  **	This sets up the clipping window. This window is used by the shape drawing
  **	code so that as the sidebar buildable buttons scroll, they get properly
  **	clipped at the top and bottom edges.
  */
  WindowList[WINDOW_SIDEBAR] = [
    (this.SideX + this.PowWidth) >> 3, this.SideY + 1 + this.TopHeight, this.SideWidth >> 3, this.MaxVisible * this.Column[0]!.ObjectHeight - 1,
  ]
}

SidebarClass.prototype.Draw_It = function (this: SidebarClass, complete: boolean): void {
  PowerClass.prototype.Draw_It.call(this, complete)

  if (this.IsSidebarActive) {
    if (this.IsToRedraw_Sidebar || complete) {
      LogicPage.Draw_Line(this.SideX, 157, G.ScreenWidth - 1, 157, 0)
      CC_Draw_Shape(SidebarClass.SidebarShape1, 0, this.SideX, 158, WINDOW_MAIN, SHAPE_WIN_REL)
      CC_Draw_Shape(SidebarClass.SidebarShape2, 0, this.SideX, 158 + 118, WINDOW_MAIN, SHAPE_WIN_REL)
    }

    /*
    **	Draw the side strip elements by calling their respective draw functions.
    */
    this.Column[0]!.Draw_It(complete)
    this.Column[1]!.Draw_It(complete)
    SidebarClass.Repair.Draw_Me(true)
    SidebarClass.Upgrade.Draw_Me(true)
    SidebarClass.Zoom.Draw_Me(true)
  }
  this.IsToRedraw_Sidebar = false
}

/** Whether the player's factories already build something of this kind. */
function Is_Busy(type: number): boolean {
  const player = G.PlayerPtr!
  switch (type) {
    case RTTI_INFANTRYTYPE:
      return player.InfantryFactory !== -1
    case RTTI_BUILDINGTYPE:
      return player.BuildingFactory !== -1
    case RTTI_UNITTYPE:
      return player.UnitFactory !== -1
    case RTTI_AIRCRAFTTYPE:
      return player.AircraftFactory !== -1
    default:
      return false
  }
}

function Special_Weapon(spc: number) {
  const player = G.PlayerPtr!
  switch (spc) {
    case SPC_ION_CANNON:
      return player.IonCannon
    case SPC_AIR_STRIKE:
      return player.AirStrike
    case SPC_NUCLEAR_BOMB:
      return player.NukeStrike
    default:
      return null
  }
}

StripClass.prototype.Draw_It = function (this: StripClass, complete: boolean): void {
  if (!this.IsToRedraw && !complete) return
  this.IsToRedraw = false

  /*
  **	Fills the background to the side strip. We shouldnt need to do this if the strip
  ** has a full complement of icons.
  */
  if (this.BuildableCount < MAX_VISIBLE) {
    CC_Draw_Shape(StripClass.LogoShapes, this.ID, this.X + 3, this.Y - 1, WINDOW_MAIN, SHAPE_WIN_REL | SHAPE_NORMAL)
  }

  /*
  **	Redraw the scroll buttons.
  */
  StripClass.UpButton[this.ID]!.Draw_Me(true)
  StripClass.DownButton[this.ID]!.Draw_Me(true)

  /*
  **	Loop through all the buildable objects that are visible in the strip and render
  **	them. Their Y offset may be adjusted if the strip is in the process of scrolling.
  */
  const window = WindowList[WINDOW_SIDEBAR]!
  const x = this.X - window[WINDOWX]! * 8 + this.LeftEdgeOffset
  for (let i = 0; i < MAX_VISIBLE + (this.IsScrolling ? 1 : 0); i++) {
    const index = i + this.TopIndex
    // Where nothing is to be built the picture of the strip stays as it is.
    if (index >= this.BuildableCount) break
    const { BuildableType, BuildableID, Factory } = this.Buildables[index]!

    let y = this.Y + i * this.ObjectHeight - 1 - window[WINDOWY]!
    if (this.IsScrolling) {
      y -= this.ObjectHeight - this.Slid
    }

    let shapefile: Uint8Array | null
    let production = false
    let completed = false
    let stage = 0
    let darken = false
    let onhold = false

    if (BuildableType !== RTTI_SPECIAL) {
      const obj = Fetch_Techno_Type(BuildableType, BuildableID)
      if (!obj) continue
      shapefile = obj.Get_Cameo_Data()
      if (Factory !== -1) {
        const factory = Factories.Raw_Ptr(Factory)
        production = true
        completed = factory.Has_Completed()
        stage = factory.Completion()
        onhold = !factory.Is_Building()
      } else {
        /*
        **	Darken the imagery if a factory of a matching type is
        **	already busy.
        */
        darken = Is_Busy(BuildableType)
      }
    } else {
      const weapon = Special_Weapon(BuildableID)
      if (!weapon) continue
      shapefile = this.Get_Special_Cameo(BuildableID - 1)
      production = true
      completed = weapon.Is_Ready()
      stage = weapon.Anim_Stage()
    }

    // The original also chooses colors for the player's side and for an object that flashes, and then draws without them.
    CC_Draw_Shape(shapefile, 0, x, y, WINDOW_SIDEBAR, SHAPE_NORMAL | SHAPE_WIN_REL)

    /*
    **	Darken this object because it cannot be produced or is otherwise
    **	unavailable.
    */
    if (darken) {
      CC_Draw_Shape(StripClass.ClockShapes, 0, x, y, WINDOW_SIDEBAR, SHAPE_NORMAL | SHAPE_WIN_REL | SHAPE_GHOST, null, ClockTranslucentTable)
    }

    /*
    **	Draw the overlapping clock shape if this is object is being constructed.
    **	If the object is completed, then display "Ready" with no clock shape.
    */
    if (production) {
      if (!completed) {
        CC_Draw_Shape(StripClass.ClockShapes, stage + 1, x, y, WINDOW_SIDEBAR, SHAPE_NORMAL | SHAPE_WIN_REL | SHAPE_GHOST, null, ClockTranslucentTable)
      }

      /*
      **	Display text showing that the object is ready to place, or that the
      **	construction is temporarily on hold.
      */
      if (completed || onhold) {
        const pips = ObjectTypeClass.PipShapes!
        CC_Draw_Shape(
          pips, completed ? PIP_READY : PIP_HOLDING, x + (this.ObjectWidth >> 1), y + this.ObjectHeight - Get_Build_Frame_Height(pips) - 8, WINDOW_SIDEBAR, SHAPE_CENTER,
        )
      }
    }
  }
}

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

// Translated to TypeScript and changed: SPECIAL.H. Special_Dialog of SPECIAL.CPP is not here: only a debugging key opens it.

/**
 * Switches of the rules. They stand in the order of the C++, where each is one bit of a number, the first the lowest.
 * Init has to run once when the program starts, before OptionsClass.Load_Settings, which sets some of them.
 */
export class SpecialClass {
  /** Show the health bar on the enemy units? */
  IsHealthBar: boolean = false

  /** Is the game flagged for easy mode? */
  IsEasy: boolean = false

  /** Is the game flagged for difficult? */
  IsDifficult: boolean = false

  /** Controls the speedy build option -- used for testing. */
  IsSpeedBuild: boolean = false

  /** If the player can build the helipad separate from the helipad and helicopter combo, then this flag will be true. */
  IsSeparate: boolean = false

  /**
   * If the defender has the advantage then this will be true. This flag allows the defender to have a better advantage in combat than the
   * attacker. Moving units will not be able to dish out or take as much damage when this flag is true.
   */
  IsDefenderAdvantage: boolean = false

  /** If civilian structures are to have a name, then this flag will be set to true. The default case is to just use generic names for civilians. */
  IsNamed: boolean = false

  /** If from install, then play the special installation movie and skip asking them what type of game they want to play. */
  IsFromInstall: boolean = false

  /** If capture the flag mode is on, this flag will be true. With this flag enabled, then the flag is initially placed at the start of the scenario. */
  IsCaptureTheFlag: boolean = false

  /** Is target selecting by other human opponents visible to the player? */
  IsVisibleTarget: boolean = false

  /** If human generated sound effects are to be used, then this flag will be true. */
  IsJuvenile: boolean = false

  /** If friendly units should return fire when fired upon, set this flag to true. The default is only for the enemy units to do this. */
  IsSmartDefense: boolean = false

  /** If targeting of trees is allowed, then this flag will be true. */
  IsTreeTarget: boolean = false

  /** If this flag is true, then the construction yard can undeploy back into an MCV. */
  IsMCVDeploy: boolean = false

  /** If the monochrome debugging output is enabled, then this flag will be true. */
  IsMonoEnabled: boolean = false

  /** This flags controls whether weapons are inert. An inert weapon doesn't do any damage. Effectively, if this is true, then the units never die. */
  IsInert: boolean = false

  /** When this flag is true, the computer findpath algorithm reveals the route being examined. This is used to trace findpath bugs. */
  IsShowPath: boolean = false

  /** All units will display their health bargraph if this is true. */
  IsBarOn: boolean = false

  /** If wheeled vehicles should do a 3-point turn when rotating in place, then this flag is true. */
  IsThreePoint: boolean = false

  /** If Tiberium is allowed to grow, then this flag will be true. */
  IsTGrowth: boolean = false

  /** If Tiberium is allowed to spread, then this flag will be true. */
  IsTSpread: boolean = false

  /** This controls whether Tiberium grows&spreads quickly or not. */
  IsTFast: boolean = false

  /** This flag controls whether the road additional pieces are added to the bottom of buildings. If true, then the roads are NOT added. */
  IsRoad: boolean = false

  /**
   * Controls whether units (especially infantry) will scatter when there is an immediate threat. This gives infantry a "mind of their own" when
   * it comes to self preservation. If set to false, then units will not scatter.
   */
  IsScatter: boolean = false

  /** Special bonus scenario enabled. */
  IsJurassic: boolean = false

  /** Are score variations allowed? */
  IsVariation: boolean = false

  /** If the gross human splatter marks should be present. */
  IsGross: boolean = false

  /** Disables scrolling over the "options" and "sidebar" tabs. */
  IsScrollMod: boolean = false

  /** Flag that we were spawned from WChat. */
  IsFromWChat: boolean = false

  Init(): void {
    this.IsScrollMod = false
    this.IsGross = false
    this.IsHealthBar = true
    this.IsEasy = false
    this.IsDifficult = false
    this.IsSpeedBuild = false
    this.IsDefenderAdvantage = true
    this.IsVisibleTarget = false
    this.IsVariation = false
    this.IsJurassic = false
    this.IsJuvenile = false
    this.IsSmartDefense = false
    this.IsTreeTarget = false
    this.IsMCVDeploy = false
    this.IsMonoEnabled = false
    this.IsInert = false
    this.IsShowPath = false
    this.IsBarOn = false
    this.IsThreePoint = false
    this.IsTGrowth = true
    this.IsTSpread = true
    this.IsTFast = true
    this.IsRoad = false
    this.IsScatter = false
    this.IsCaptureTheFlag = false
    this.IsNamed = false
    this.IsFromInstall = false
    this.IsSeparate = false
    this.IsFromWChat = false
  }
}

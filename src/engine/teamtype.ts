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

// Translated to TypeScript and changed: TEAMTYPE.CPP and its header.

import {
  AIRCRAFT_NONE, AbstractTypeClass, AircraftTypeClass, Build_Target, G, HOUSE_NONE, HouseClass, HouseTypeClass, INFANTRY_NONE, InfantryTypeClass, KIND_TEAMTYPE, RTTI_INFANTRYTYPE,
  RTTI_UNITTYPE, SHAPE_BUFFER_SIZE, TMISSION_COUNT, TMISSION_FIRST, TMISSION_NONE, TeamClass, TeamMissionStruct, TeamTypes, Teams, Triggers, UNIT_NONE, UnitTypeClass,
  WWGetPrivateProfileEntries, WWGetPrivateProfileString, atoi,
  type TechnoTypeClass,
} from './all.ts'

const Lower = (text: string): string => text.replace(/[A-Z]/g, (letter) => letter.toLowerCase())
const stricmp = (a: string, b: string): number => (Lower(a) === Lower(b) ? 0 : 1)

/** C++ `strtok` over one text, with other delimiters in each call. Null when no token is left. */
function Tokens(text: string): (delimiters: string) => string | null {
  let at = 0
  return (delimiters) => {
    while (at < text.length && delimiters.includes(text[at]!)) at++
    if (at >= text.length) return null
    const start = at
    while (at < text.length && !delimiters.includes(text[at]!)) at++
    return text.slice(start, at++)
  }
}

/** The number in a token. Where there is no token the C++ reads through a null pointer and dies. */
function Number_In(token: string | null): number {
  if (token === null) throw new Error('strtok: no token is left')
  return atoi(token)
}

/** What a bit field of one bit takes of the number in a token: its lowest bit. */
const Bit_In = (token: string | null): boolean => (Number_In(token) & 1) !== 0

/** The type of infantry, unit or aircraft with this name, or null. */
function Techno_Type_From_Name(name: string | null): TechnoTypeClass | null {
  let otype: TechnoTypeClass | null = null

  const i_id = InfantryTypeClass.From_Name(name)
  if (i_id !== INFANTRY_NONE) {
    otype = InfantryTypeClass.As_Reference(i_id)
  }

  const u_id = UnitTypeClass.From_Name(name)
  if (u_id !== UNIT_NONE) {
    otype = UnitTypeClass.As_Reference(u_id)
  }

  const a_id = AircraftTypeClass.From_Name(name)
  if (a_id !== AIRCRAFT_NONE) {
    otype = AircraftTypeClass.As_Reference(a_id)
  }

  return otype
}

export class TeamTypeClass extends AbstractTypeClass {
  IsActive: boolean = false
  IsRoundAbout: boolean = false
  IsLearning: boolean = false
  IsSuicide: boolean = false
  IsAutocreate: boolean = false
  IsMercenary: boolean = false
  IsPrebuilt: boolean = false
  IsReinforcable: boolean = false
  IsTransient: boolean = false
  RecruitPriority: number = 0
  InitNum: number = 0 // 8 bits, no sign
  MaxAllowed: number = 0 // 8 bits, no sign
  Fear: number = 0 // 8 bits, no sign
  House: number = 0 // HousesType, 1 byte
  MissionCount: number = 0
  MissionList: TeamMissionStruct[] = Array.from({ length: 20 }, () => new TeamMissionStruct())
  ClassCount: number = 0 // 8 bits, no sign
  Class: (TechnoTypeClass | null)[] = Array.from({ length: 5 }, () => null)
  DesiredNum = new Uint8Array(5)
  /** By TeamMissionType. */
  static readonly TMissions: readonly string[] = [
    'Attack Base',
    'Attack Units',
    'Attack Civil.',
    'Rampage',
    'Defend Base',
    'Move',
    'Move to Cell',
    'Retreat',
    'Guard',
    'Loop',
    'Attack Tarcom',
    'Unload',
  ]

  /** C++ new: null when the heap is full. The C++ then does not evaluate the arguments: where one draws a random number, the caller asks TeamTypes.Avail() first. */
  static New(): TeamTypeClass | null {
    const object = TeamTypes.Allocate()
    if (object === null) return null
    object.IsActive = true
    object.Construct_TeamType()
    return object
  }

  Construct_TeamType(): void {
    this.IsPrebuilt = true
    this.IsReinforcable = true
    this.IsRoundAbout = false
    this.IsLearning = false
    this.IsSuicide = false
    this.IsAutocreate = false
    this.IsTransient = false
    this.IsMercenary = false
    this.RecruitPriority = 7
    this.MaxAllowed = 0
    this.Fear = 0
    this.InitNum = 0
    this.House = HOUSE_NONE
    this.MissionCount = 0
    this.IniName = ''
    this.ClassCount = 0
    this.Class.fill(null)
    this.DesiredNum.fill(0)
  }

  Destruct_TeamType(): void {}

  /** C++ delete. */
  Delete(): void {
    this.Destruct_TeamType()
    this.IsActive = false
    TeamTypes.Free(this)
  }

  /** Clears all types of teams before a mission is set up. The C++ also makes one and deletes it, only to learn the address of its virtual functions for saved games. */
  static Init(): void {
    TeamTypes.Free_All()
  }

  /**
   * Reads the types of teams of a mission:
   *
   *     TeamName = Housename,Roundabout,Learning,Suicide,Spy,Mercenary,
   *       RecruitPriority,MaxAllowed,InitNum,Fear,
   *       ClassCount,Class:Num,Class:Num,...,
   *       MissionCount,Mission:Arg,Mission:Arg,Mission:Arg,...,
   *       Reinforcable,Prebuilt
   */
  static Read_INI(buffer: string | null): void {
    for (const name of WWGetPrivateProfileEntries(TeamTypeClass.INI_Name(), SHAPE_BUFFER_SIZE - (buffer!.length + 2), buffer!)) {
      const team = TeamTypeClass.New()!
      team.Fill_In(name, WWGetPrivateProfileString(TeamTypeClass.INI_Name(), name, null, 499, buffer!))
    }

    /*
    ** If no teams were read in, try reading the old INI format.
    */
    if (TeamTypes.Count() === 0) {
      TeamTypeClass.Read_Old_INI(buffer!)
    }
  }

  /** Fills in the type from the entry of an INI. */
  Fill_In(name: string | null, entry: string | null): void {
    this.Set_Name(name)

    const strtok = Tokens(entry!)
    this.Fill_In_Settings(strtok)
    this.Fear = Number_In(strtok(',')) & 0xFF

    const num_classes = Number_In(strtok(','))

    /*
    -------------- Loop through entries, setting class ptr & num -------------
    */
    this.ClassCount = 0
    for (let i = 0; i < num_classes; i++) {
      const p1 = strtok(',:')
      const p2 = strtok(',:')
      const otype = Techno_Type_From_Name(p1)

      /*
      --------------- If the name was resolved, add this class --------------
      */
      if (otype !== null) {
        this.Class[this.ClassCount] = otype
        this.DesiredNum[this.ClassCount] = Number_In(p2)
        this.ClassCount++
      }
    }

    this.MissionCount = Number_In(strtok(','))

    for (let i = 0; i < this.MissionCount; i++) {
      const p1 = strtok(',:')
      const p2 = strtok(',:')
      const mission = this.MissionList[i]!
      mission.Mission = TeamTypeClass.Mission_From_Name(p1)
      mission.Argument = Number_In(p2)
    }

    let ptr = strtok(',')
    if (ptr !== null) {
      this.IsReinforcable = Bit_In(ptr)
    }
    ptr = strtok(',')
    if (ptr !== null) {
      this.IsPrebuilt = Bit_In(ptr)
    }
  }

  /** The first nine tokens of an entry, which the C++ reads in the same way in `Fill_In` and in `Read_Old_INI`. */
  private Fill_In_Settings(strtok: (delimiters: string) => string | null): void {
    this.House = HouseTypeClass.From_Name(strtok(','))
    this.IsRoundAbout = Bit_In(strtok(','))
    this.IsLearning = Bit_In(strtok(','))
    this.IsSuicide = Bit_In(strtok(','))
    this.IsAutocreate = Bit_In(strtok(','))
    this.IsMercenary = Bit_In(strtok(','))
    this.RecruitPriority = Number_In(strtok(','))
    this.MaxAllowed = Number_In(strtok(',')) & 0xFF
    this.InitNum = Number_In(strtok(',')) & 0xFF
  }

  /**
   * Reads types of teams in an older format, from a section of another name:
   *
   *     TeamName = Housename,Roundabout,Learning,Suicide,Spy,Mercenary,
   *       RecruitPriority,MaxAllowed,InitNum,Mission,Class:Num,Class:Num,...
   */
  private static Read_Old_INI(buffer: string): void {
    // Never: no mission of the discs has teams in the old format
    for (const name of WWGetPrivateProfileEntries('Teams', SHAPE_BUFFER_SIZE - (buffer.length + 2), buffer)) {
      const team = TeamTypeClass.New()!
      team.Set_Name(name)

      const strtok = Tokens(WWGetPrivateProfileString('Teams', name, null, 255, buffer)!)
      team.Fill_In_Settings(strtok)

      /*
      ....................... 10th token: Mission name ......................
      */
      strtok(',') // just throw it away

      /*
      ............ Loop through entries, setting class ptr & num ............
      */
      let index = 0
      let p1 = strtok(',:')
      let p2 = strtok(',:')
      while (p1 !== null && p2 !== null) {
        const otype = Techno_Type_From_Name(p1)

        /*
        ............. If the name was resolved, add this class .............
        */
        if (otype !== null) {
          team.Class[index] = otype
          team.DesiredNum[index] = Number_In(p2)
          index++
          team.ClassCount = index & 0xFF
        }

        /*
        ................. Go to the next entry on the line .................
        */
        p1 = strtok(',:')
        p2 = strtok(',:')
      }

      team.Fear = 0
    }
  }

  static INI_Name(): string {
    return 'TeamTypes'
  }

  static As_Pointer(name: string | null): TeamTypeClass | null {
    if (name === null) {
      return null
    }

    for (let i = 0; i < TeamTypes.Count(); i++) {
      if (stricmp(name, TeamTypes.Ptr(i).IniName) === 0) {
        return TeamTypes.Ptr(i)
      }
    }

    return null
  }

  // Never: only the editor took a team away
  Remove(): void {
    /*
    **	Remove all trigger references to this team.
    */
    for (let i = 0; i < Triggers.Count(); i++) {
      const trigger = Triggers.Ptr(i)
      if (trigger.Team === this) {
        trigger.Team = null
      }
    }

    /*
    **	Delete myself.
    */
    this.Delete()
  }

  /** A new team of this type without members, or null if there are as many as are allowed. */
  Create_One_Of(): TeamClass | null {
    if (G.ScenarioInit || TeamClass.Number[TeamTypes.ID(this)]! < this.MaxAllowed) {
      return TeamClass.New(this, HouseClass.As_Pointer(this.House))
    }
    return null
  }

  Destroy_All_Of(): void {
    for (let index = 0; index < Teams.Count(); index++) {
      const team = Teams.Ptr(index)

      if (team.Class === this) {
        team.Delete()
        index--
      }
    }
  }

  static Name_From_Mission(order: number): string {
    if (order <= TMISSION_NONE || order >= TMISSION_COUNT) {
      return 'None'
    } else {
      return TeamTypeClass.TMissions[order]!
    }
  }

  static Mission_From_Name(name: string | null): number {
    if (name !== null) {
      for (let order = TMISSION_FIRST as number; order < TMISSION_COUNT; order++) {
        if (stricmp(TeamTypeClass.TMissions[order]!, name) === 0) {
          return order
        }
      }
    }

    return TMISSION_NONE // Never: no mission of the discs has an unknown name
  }

  /**
   * The type of team that a house should create next, or null.
   *
   * `utypes` and `itypes` have a bit for each type of unit and of infantry that the house has. With `alerted`, the types for autocreation are considered too.
   */
  static Suggested_New_Team(house: HouseClass | null, utypes: number, itypes: number, alerted: boolean): TeamTypeClass | null {
    let best: TeamTypeClass | null = null
    let bestvalue = 0

    for (let index = 0; index < TeamTypes.Count(); index++) {
      const ttype = TeamTypes.Ptr(index)

      // An error of the original: Number goes by the place in the heap, and `index` is the position among the active types. After a type was deleted they differ.
      if (
        ttype !== null &&
        ttype.House === house!.Class.House &&
        TeamClass.Number[index]! < (alerted || !ttype.IsAutocreate ? ttype.MaxAllowed : 0)
      ) {
        /*
        **	Determine what kind of units this team requires.
        */
        let uneeded = 0
        let ineeded = 0
        for (let ctype = 0; ctype < ttype.ClassCount; ctype++) {
          switch (ttype.Class[ctype]!.What_Am_I()) {
            case RTTI_INFANTRYTYPE:
              ineeded |= 1 << (ttype.Class[ctype] as InfantryTypeClass).Type
              break

            case RTTI_UNITTYPE:
              uneeded |= 1 << (ttype.Class[ctype] as UnitTypeClass).Type
              break
          }
        }

        /*
        **	If this team can use the types required, then consider it a possible
        **	team type to create.
        */
        let value = 0
        if (ineeded & itypes || uneeded & utypes) {
          value = ttype.RecruitPriority
        } else {
          value = Math.trunc(ttype.RecruitPriority / 2)
        }

        if (best === null || bestvalue < value) {
          bestvalue = value
          best = ttype
        }
      }
    }

    return best
  }

  // Never: nobody aims at a type of team
  As_Target(): number {
    return Build_Target(KIND_TEAMTYPE, TeamTypes.ID(this))
  }
}

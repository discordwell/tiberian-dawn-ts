# Map of the C++

What each file of the original holds, in which order a tick calls it, and where a straightforward translation goes wrong. The source is the folder `TD` of the commit named in `tools/original/build.sh`.

`tools/source-map.ts` reads the C++ with clang and fills in everything that can be derived: lines, functions, classes, who uses whom, the draws of random numbers. The rest was written by hand after reading the code. To run it again:

    node tools/source-map.ts <folder of the original C++>

It takes about a minute. It keeps what is written by hand and names every file that is missing from the table. With `--tables <folder>` it writes tables instead: every function, field and variable, which overload each call takes, and which lines the preprocessor removes.

"The release" is the source that Electronic Arts published. "The game's program" is C&C95.EXE from the discs, read as machine code where a question was open.

## Traps

These are places where a straightforward translation goes wrong. Each was checked in the C++, and in both releases of it. Where a compiler decides, it was read in the game's program. Numbers in brackets are lines of the source named above.

**Random numbers**

1. **Order of arguments.** 13 calls draw two or three random numbers in one list of arguments. C++ leaves the order open; the game's program takes the last argument first, JavaScript the first. So these calls need their draws taken out in front, the one for the last argument first. They are listed under "Two draws in one call".
2. **A full heap draws nothing.** `new AnimClass(...)` first asks the heap for a slot. If there is none, the arguments are not evaluated, so their random numbers are not drawn. In the game's program the call of `operator new` stands before those of `IRandom`, with a jump behind them. The places are listed under "Draws that a full heap leaves out".
3. **A draw is not one step.** `IRandom` takes numbers from the C library's `rand` and cuts them with a mask until one fits the range, so one call can take many. For a range of one value the mask is 1 and not 0: `Random_Pick(5, 5)` goes on until a number is even. It happens: `Random_Pick(0, TiberiumGrowthCount-1)` with one cell, `Random_Pick(0, bestcount-1)` with one candidate.
4. **Three generators.** `Random_Pick` and `IRandom` belong to the game. `Sim_Random_Pick` only decides what is heard and seen, though the judge compares its state too; `Random` decides when a blossom tree sheds its spores, and those do damage.

**Order and lists**

5. **The best target is not the best.** In `TechnoClass::Greatest_Threat`, the search in rings around the object [1412-1482] compares with `bestval` and never sets it. So of all targets with a value of 0 or more the last one looked at wins, not the best one. Aircraft, which are looked at before, do set it. The search over the whole map does it right. Red Alert's function looks the same and sets it.
6. **The ground layer is part of the game.** A search over the whole map in `Greatest_Threat` goes through `Map.Layer[LAYER_GROUND]` and takes the first of equally good targets. So do crates [`cell.cpp` 2003, 2185]. Its order comes from `Sort_Y`, compared as unsigned numbers, from one bubble step per tick, and from three more when a vehicle is unloaded [`unit.cpp` 1383].
7. **Lists change while they are walked.** `LogicClass::AI` corrects its index for `Logic`. For `Teams` it does not: when a team ends itself, the next team misses that tick. In `HouseClass::AI` a house trigger that has fired and is gone makes the next one wait a tick, and one that destroys other triggers moves the list under the loop. `Factories` and `Buildings` are walked like `Teams`. Keep the index arithmetic as it is.
8. **The sidebar gives orders.** When the player's vehicle, aircraft or infantry is finished, it leaves the factory because `SidebarClass::StripClass::AI` adds a `PLACE` event. That runs inside `Map.Input`, not inside `Logic.AI`, and only when the column has the factory. A build without `Map.Input` never lets these out.
9. **What the house owns is a tick old.** `BScan`, `UScan` and so on are collected at the end of the objects' turn and taken over at the start of the house's turn. Placing an object sets the bit at once, losing it does not clear it.

**Objects that are gone**

10. **A deleted object is still read.** `delete` marks the slot free and sets `IsActive` to false; the members stay as they are until the slot is given out again, and only then are they set to 0. The code counts on it:
    - `TechnoClass::Fire_At` [2034-2111] deletes a bullet that finds no place, then asks `bullet->Class`, and returns the bullet all the same. So a shot that never was still costs ammunition and time.
    - `TriggerClass::Spring` goes on after the trigger may have destroyed itself.
    - `As_Unit`, `As_Building` and their kin give back an object that is gone; only `As_Object` and `As_Techno` look at `IsActive`.
11. **Some triggers are deleted twice.** `ACTION_DESTROY_XXXX`, `YYYY`, `ZZZZ` call `trig->Remove()`, which ends with `delete this`, and then `delete trig`. The heap does not mind, but the destructor runs twice: for a trigger with `ACTION_ALLOWWIN` it takes 2 from `Blockage`, not below 0, and sets `BorrowedTime`.
12. **Fields that a constructor leaves out are 0,** because the heap clears the slot when it gives it out. The slot is the lowest free one; `Ptr(index)` counts in the order of creation, `Raw_Ptr(index)` by slot, and targets hold the slot.

**Functions that are not what they seem**

13. **The three `TriggerClass::Spring` are three functions.** `ACTION_BEGIN_PRODUCTION` starts the trigger's house for an object or a house, but the player's enemy for a cell. `ACTION_AUTOCREATE` alerts the object's house, all houses, or the trigger's. `ACTION_AIRSTRIKE` differs too. An object lets any event through when the trigger has `EVENT_ANY`; the others do not.
14. **Two overrides are none.** `AnimClass::Occupy_List()` and `BulletClass::Occupy_List()` lack the parameter of `ObjectClass::Occupy_List(bool)`. A call through an `ObjectClass *`, as in `MapClass::Place_Down`, goes to the one of the type; a call inside `BulletClass` goes to its own. All such pairs are listed under "Not an override".
15. **`&&` binds before `||`.** `MapClass::Logic` [818]: a blossom tree spreads tiberium also when `IsTSpread` is off, as long as `IsTGrowth` is on. `TeamClass::AI` [459]: a team that is not moving recruits also for a person.
16. **`ACTION_NONE` is 0 for the mouse and -1 for a trigger.** `EventType` and `ActionType` are the name of two enums each. The one in a class has the class in front in `defines.ts`.

**Numbers**

17. **`long`, sets of bits and buildings.** `BScan` has 32 bits, and there are 65 types of building. `1L << Type` takes the type modulo 32, on the processor as in JavaScript. So whoever owns the house V31 (53) has `STRUCTF_EYE` (21), and the wooden wall (64) or V10 (32) counts as a weapons factory. The missions have such buildings. Do not mend it. `BScan` is unsigned and V09 is bit 31: compare it with 0, not with `>`.
18. **Fractions of 256.** `Cardinal_To_Fixed(base, x)` is `(x << 8) / base`, unsigned and in 32 bits; with a base of 0 it gives back `x`. `Fixed_To_Cardinal(base, f)` is `(base * f + 0x80) >> 8`, and 0xFFFF when that product does not fit in 24 bits. So money carried over to the next mission never exceeds 65535.
19. **Narrow members.** `Arm`, `Fear`, `Speed`, `SpeedAccum`, the `Rate` and `StageTimer` of `StageClass`, `Delay` and `Loops` of an animation are bytes without a sign; `Strength` is 16 bits with a sign, `Riser` 8. What is assigned is cut off: `Set_Rate` with 256 is 0 and stops the animation. `char` has a sign: `TrackNumber` is -1 when there is no track. In an expression they are `int` again. Enum types are as narrow as their values allow, see the comments in `defines.ts`.
20. **Coordinates are two signed halves of 16 bits.** `Coord_Add` and `Coord_Sub` keep the carry out of the other half. A coordinate is compared as one unsigned number. The map has 64 by 64 cells of 256 leptons, so a coordinate off the map has bits in `0xC000C000`.
21. **Cells run on.** `Adjacent_Cell(CELL, facing)` only adds: from the right edge it comes to the left edge one row down, and from the top row to a negative number. `CellClass::Adjacent_Cell` gives back the cell itself when the neighbour is off the map, at the top and the bottom, not at the sides.
22. **Facings and directions go round.** `operator+` for `FacingType` cuts with 7 and for `DirType` with 255, also with an `int` on the right. `++` does not, so loops up to `FACING_COUNT` end. `FACING_NONE + 1` is `FACING_N`.
23. **Shifts by -1.** `findpath.cpp` [340, 352, 404, 419, 601] marks cells with `1 << ((cell & 31) - 1)`. For every 32nd cell that is a shift by -1, which the processor and JavaScript both take as 31. `Modify_Damage` shifts by a spread of 255, which is 31 too.
24. **Targets are 16 bits:** 4 for the kind, 12 for the slot. `TARGET_NONE` is 0. A cell as a target has its kind in front, so `As_Target((CELL)0)` is not `TARGET_NONE`. `TMISSION_ATTACKTARCOM` puts the number from the mission file there as it is.

**Time**

25. **Two kinds of timers.** `TCountDownTimerClass` stores the frame at which it was set and compares it with `Frame`; all of them move together at `Frame++`. But `Arm`, `Fear`, `EndCountDown`, `StageTimer`, the fuse of a bullet and the delay of an animation go down by one where their function runs, so it matters whether that was before or after in the same tick, and whether it ran at all.
26. **Pictures set times.** The number of frames in a SHP file decides how long an animation lasts (`AnimTypeClass::Stages` of -1, set at the first use [`anim.cpp` 540]), how fast a building goes up [`bdata.cpp` 4153], when a felled tree is gone and when a blossom tree sheds spores [`terrain.cpp` 555, 577]. The size of vehicles' pictures only matters for drawing. The engine needs the counts, not the pictures.
27. **The speed setting changes the game.** `OptionsClass::Normalize_Delay` scales by `Options.GameSpeed` the rates of buildings under construction or idle, of infantry actions, of vehicles with an animated picture and dinosaurs, of blossom trees and of animations marked `IsNormalized`. Both sides of a comparison need the same setting. 4 is the default.
28. **A mission that ends still counts its frame.** `Do_Win` and `Do_Lose` load the next mission inside `Main_Loop`, and `Frame++` comes after them. `Frame` is not set back between missions, nor are the random generators.

**Outside of an array**

These came out of a build of the original with checks for bad addresses and undefined behaviour, which played all 72 missions for 9000 ticks without orders.

29. **`Waypoint` is read far outside,** in `TeamClass::AI` [496]. Two missions name waypoints below 0 (`SCB04EA` team `civ2` with -14 and -15, `SCG07EA` team `grd3` with -16): that is the memory of `HouseTriggers`, which lies in front of it. And every cargo plane for an airstrip carries the building's target as the number of its waypoint [`building.cpp` 2092], 0x4000 and more. What it reads there becomes `NavCom` and `MissionTarget`, until `AircraftClass::Mission_Unload` finds the airstrip by itself.
30. **`Weapons[-1]`.** `InfantryClass::Can_Fire` [1755] takes the address for the unarmed before it asks whether there is a weapon. It does not read it. In JavaScript the member of an `undefined` throws.
31. **The shroud looks below the map.** `DisplayClass::Cell_Shadow` [1515] asks `IsMapped` of cells after the last row, when the last row is uncovered.
32. **`memcpy` onto itself.** `SidebarClass::StripClass::Recalc` [2087] closes a gap with it, from the front. It is meant as a move.
33. **Static lists.** `Occupy_List`, `Overlap_List` and `Coord_Spillage_List` may give back an array that the next call fills again. A caller that keeps the list over another call reads the new one.

## One tick

`Main_Loop` in `conquer.cpp`, for one player. What only draws, plays sound or keeps the time is in italics.

1. *Mouse, focus, big shape buffer, next song.* `FrameTimer` is set from `Options.GameSpeed`; it only decides how long the tick is shown.
2. `Map.Input`. Steps 2 to 4 are left out while a recording is played back, a dialog is open (`SpecialDialog`) or the window is not in front (`GameInFocus`):
   1. `Buttons->Input()`: a click runs the `Action` of a button. Clicks on the map and the sidebar add events to `OutList`.
   2. `Map.AI`, from the outermost class inwards: `MouseClass`, `ScrollClass` (scrolls), `HelpClass`, `TabClass` (`Credits.AI`), `SidebarClass`, `PowerClass`, `RadarClass`, `DisplayClass`. `SidebarClass::AI` calls `Column[0].AI` and `Column[1].AI`, which add a `PLACE` event for each finished object that is not a building.
3. `Keyboard_Process`: orders by key also go to `OutList`. Teams by number are the exception: they write to the objects at once.
4. *`Map.Render`.* It clears `IsToDisplay` of what it draws.
5. `Do_Record_Playback`, when recording or playing back.
6. `Map.Layer[LAYER_GROUND].Sort()`: one bubble step over the whole list, from the front.
7. `Logic.AI()`, below.
8. *Messages run out.*
9. `Queue_AI`, for one player `Queue_AI_Normal`: `OutList` moves to `DoList`; `Execute_DoList` runs `EventClass::Execute` for each event whose frame has come, in the order they were given; `Clean_DoList` removes them from the front. So an order given in step 2 or 3 takes effect in the same tick, after the logic.
10. `Score.ElapsedTime` grows by 4. *`Call_Back`: sound, speech, music.*
11. `EndCountDown` goes down by one.
12. `PlayerWins`, then `PlayerLoses`, then `PlayerRestarts` lead to `Do_Win`, `Do_Lose`, `Do_Restart`. They read the next mission right here.
13. `Frame++`, also after a mission has ended. Red Alert leaves the tick before that; this game does not.
14. *`Sync_Delay` waits for `FrameTimer`.* While it waits it calls `Map.Input`, `Keyboard_Process` and `Map.Render` again, any number of times. Events from here carry the new frame number and run in step 9 of the next tick.

### Logic.AI

`LogicClass::AI` in `logic.cpp`:

1. A new crate, only with several players.
2. `Teams`: `TeamClass::AI` of each.
3. Every object in `Logic`: `obj->AI()`. Objects are in the order in which they were placed on the map; one placed during the loop is at the end and still gets its turn in this tick. If `Logic[index]` is another object afterwards, the index goes back by one.
4. The scans: `Units`, `Infantry`, `Aircraft`, `Buildings`, in the order of creation, set the bit of their type in `NewUScan`, `NewIScan` and so on of their house. Not those that are not `IsLocked`, and not those of a person that `IsDiscoveredByPlayer` does not name.
5. `Map.Logic`: 30 cells per tick for growth and spread of tiberium. When the scan has reached the end of the map, one cell grows and one spreads, two of each with `Special.IsTFast`.
6. `Factories`: `FactoryClass::AI` of each: next stage, and its share of the money. A person's factory takes as many steps per tick as there are buildings of its kind.
7. `HouseClass::AI` of each active house from `HOUSE_FIRST` to the last.

### An object's turn

Aircraft, buildings, infantry, vehicles, projectiles, animations and terrain are in `Logic`, those whose type has `IsSentient`. Overlays, smudges and templates are not: they pass into the cells when they are placed.

The common part, called by the heirs in the place marked with its name:

- **`TechnoClass::AI`**: `MissionClass::AI` (called as `RadioClass::AI`); `DoorClass::AI`; stop if no longer active; cloaking (draws); `Arm` goes down by one; next animation stage, except for buildings; flashing.
- **`MissionClass::AI`**: if `Timer` is at 0 and there is strength left, the function of the current mission. What it returns becomes the new `Timer`. `ObjectClass::AI` does nothing.
- **`FootClass::AI`** is `TechnoClass::AI`.
- **`DriveClass::AI`**: `FootClass::AI`; then on a track `While_Moving`, and at its end `Start_Of_Move` and `While_Moving` again; otherwise turning, or `Start_Of_Move` and `While_Moving`, or `Stop_Driver`.
- **`TurretClass::AI`**: `DriveClass::AI`; the dish of a radar vehicle turns by 8; a turret turns towards its goal, or back to the front.
- **`TarComClass::AI`**: `TurretClass::AI`; `Can_Fire` with the first weapon and, if that cannot, with the second; `Fire_At`, or turning to the target, or `Do_Uncloak`; then the turret, or the body of a tracked vehicle, turns to the target.

| Class | Order |
|---|---|
| `UnitClass` | `Commence` · `TarComClass::AI` · gone if on guard outside the map without a team · reload of the SSM launcher · repair of the mammoth tank and of the visceroid, every 16th frame · closing the door · `Commence` · end of recoil · stage of an animated picture · steps of a dinosaur · `Do_Shimmer` |
| `InfantryClass` | `FootClass::AI` · end of firing · gone if on guard outside the map without a team · `Commence` · fear, `Do_Action` · `Scatter` of the timid · gesture (draws) · `Can_Fire` and the firing action · `Fire_At` at the frame of the shot · next action, or gone when a death has ended · path and movement |
| `AircraftClass` | `Commence` · `FootClass::AI` · `Commence` · turning · `Physics` · sight once per second for the player · landing and taking off, change of layer · gone at the edge of the map when retreating |
| `BuildingClass` | `Graphic_Logic` and the stage · `Commence` · `TechnoClass::AI` · `Commence` · change of animation · power after damage · at strength 0 `Limbo`, `Drop_Debris` and gone, when `CountDown` is over · charging of the obelisk · repair, every 15th frame · leaving the factory · repair, sale (draws) and production of the computer · sabotage · turning |
| `BulletClass` | arc and drop · aims anew on odd frames · smoke · turning · `Physics` · at the edge gone, on target damage, explosion and gone |
| `AnimClass` | gone if marked · nothing in its first tick · delay · next stage: damage to what it is attached to, `Middle` at the biggest frame, loop, next animation, or gone |
| `TerrainClass` | next stage, gone when crumbled · blossom tree: opens (draws), sheds spores (asks `Random`) |

### A team's turn

`TeamClass::AI`: waits while suspended; counts its strength if altered, and ends when nobody is left, for the player or after it has been complete once; falls back to a safe building when it became too weak; starts to move when full or forced (draws one number for the gesture, whether or not it has infantry); `Calc_Center`; `Recruit` for each member type; ends when it is empty; next mission of the list, or its end; then the function of the current mission, `Coordinate_Attack`, `Coordinate_Move`, `Coordinate_Unload` or `Coordinate_Regroup`; at last the end of the time for this mission.

### A house's turn

`HouseClass::AI`:

1. The scans of this tick become `BScan`, `ActiveBScan` and so on, and the new ones are cleared. So everything that asks for them during `Logic.AI` sees the last tick, plus what was placed since.
2. Win and loss of a mission, when `BorrowedTime` is over; `Blowup_All`.
3. Automatic teams, when `IsAlerted` and `AlertTime` is over (draws).
4. When `TeamTime` is over: one team that `Suggested_New_Team` names; the flag's home and visitors with several players (draws).
5. When `DamageTime` is over: the free harvester, damage from lack of power.
6. *Warnings by voice.* The flag.
7. Ion cannon, nuclear strike, air strike: each is removed, charged, used by the computer, or given.
8. `MPlayer_Defeated`, with several players.
9. `HouseTriggers`, all events of each trigger in a fixed order. `EVENT_TIME` counts only when `TriggerTime` is over, every 90 ticks.
10. *Radar on or off.*
11. For the player: `Map.Recalc`, `Update_Specials` and `Update_Buildables`, when `IsRecalcNeeded`.

The computer's production is not here but in `BuildingClass::AI`, through `HouseClass::Suggest_New_Object` (draws).

### Start of a mission

`Start_Scenario` calls `Read_Scenario`, then the films. `Read_Scenario` calls `Clear_Scenario`, `Read_Scenario_Ini` and `Fill_In_Data`. The order gives every object its number and its place in `Logic`. `ScenarioInit` is 2 meanwhile:

1. `Clear_Scenario`, a second time.
2. `[Basic]`: films, `BuildLevel` (the number of the mission up to 15, then from the file; 98 with dinosaurs), music.
3. `TeamTypeClass::Read_INI`, `HouseClass::Read_INI`, the player and the money carried over.
4. `TriggerClass`, `Map`, then the ground from the BIN file, `TerrainClass`, `UnitClass`, `InfantryClass`, `BuildingClass`, `Base`, `OverlayClass`, `SmudgeClass`, each with `Read_INI`.
5. The briefing, from the mission or from MISSION.INI. `Map.Overpass`.
6. Several players only: `Assign_Houses` in place of the player in step 3 (draws), `Remove_AI_Players` or `MPlayerBlitz` (draws), `Create_Units` (draws), crates (draw), `Map.Compute_Start_Pos`.
7. `Fill_In_Data`: `Update_Buildables` of every building.

All three generators are set in `Select_Game`, from `Seed`, and not again between the missions of a campaign. `Set_Scenario_Name` draws there for a mission of which the direction or the variant is open.

## Draws of the random number

Each of these moves the game's generator on. "When" says from where the function can be reached: from the logic of a tick, from an order, from the start of a mission. It follows virtual calls to all heirs, so it can name too much. It stops at clicks, menus, films and the end of a mission. "Several players" marks what happens only when `GameToPlay` is not `GAME_NORMAL`.

<!-- derived:draws -->
142 calls in 53 functions.

| Function | File | When | Line and call |
|---|---|---|---|
| `AircraftClass::Mission_Unload` | aircraft | tick | 1041 `Random_Pick(DIR_N, DIR_MAX)` |
| `AircraftClass::New_LZ` | aircraft | tick | 2403 `Random_Pick(FACING_N, FACING_NW)` |
| `AircraftClass::Good_Fire_Location` | aircraft | tick | 2821 `Random_Pick(0, 1)` |
| `AnimClass::Middle` | anim | tick, order, start | 978 `Random_Pick(SMUDGE_SCORCH1, SMUDGE_SCORCH6)`<br>991 `Random_Pick(SMUDGE_SCORCH1, SMUDGE_SCORCH6)`<br>1022 `Random_Pick(0, 1)`<br>1027 `Random_Pick(0, 1)`<br>1033 `Random_Pick(0, 1)`<br>1072 `Random_Pick(0, 1)`<br>1073 `Random_Pick(0, 1)`<br>1074 `Random_Pick(0, 1)`<br>1076 `Random_Pick(0, 1)`<br>1077 `Random_Pick(0, 1)`<br>1083 `Random_Pick(0, 1)` |
| `BuildingClass::Fire_At` | building | tick | 819 `Random_Pick(SMUDGE_SCORCH1, SMUDGE_SCORCH6)` |
| `BuildingClass::AI` | building | tick | 1131 `Random_Pick(0, 50)` |
| `BuildingClass::Take_Damage` | building | tick, order, start | 1449 `Random_Pick(SMUDGE_CRATER1, SMUDGE_CRATER6)`<br>1450 `Random_Pick(0, 1)`<br>1451 `Random_Pick(0, 7), Random_Pick(1, 3)`<br>1452 `Random_Pick(0, 1)`<br>1453 `Random_Pick(0, 7), Random_Pick(1, 3)`<br>1457 `Random_Pick(0,3)`<br>1504 `Random_Pick(0, 13)`<br>1510 `Random_Pick(1, 3)`<br>1516 `Random_Pick(1, 3)`<br>1531 `Random_Pick(0, 1)`<br>1532 `Random_Pick(0, 7), Random_Pick(1, 3)`<br>1581 `Random_Pick(DIR_N, DIR_MAX)` |
| `BuildingClass::Drop_Debris` | building | tick | 1799 `Random_Pick(5, (int)i->Class->MaxStrength)`<br>1830 `Random_Pick(0, odds)`<br>1836 `Random_Pick(5, (int)i->Class->MaxStrength)`<br>1859 `Random_Pick(0, 5)`<br>1863 `Random_Pick(0, 5), Random_Pick(1, 2)`<br>1873 `Random_Pick(0, 3)`<br>1874 `Random_Pick(SMUDGE_SCORCH1, SMUDGE_SCORCH6)`<br>1876 `Random_Pick(SMUDGE_CRATER1, SMUDGE_CRATER6)` |
| `BuildingClass::Exit_Object` | building | tick, order | 2052 `Random_Pick(0, Map.MapCellHeight-1)`<br>2054 `Random_Pick(0, Map.MapCellHeight-1)` |
| `BuildingClass::Crew_Type` | building | tick | 4727 `Random_Pick(0, 1)`<br>4734 `Random_Pick(0, 3)` |
| `BulletClass::Unlimbo` | bullet | tick, order, start | 676 `Random_Pick(0, 10)`<br>677 `Random_Pick(0, scatterdist)`<br>679 `Random_Pick(0, 0x0100)` |
| `CellClass::Reduce_Wall` | cell | tick, order, start | 1451 `Random_Pick(0, wall.DamagePoints)` |
| `CellClass::Closest_Free_Spot` | cell | tick, order, start | 1621 `Random_Pick(0,3)` |
| `CellClass::Tiberium_Adjust` | cell | tick, order, start | 1800 `Random_Pick(OVERLAY_TIBERIUM1, OVERLAY_TIBERIUM12)` |
| `CellClass::Goodie_Check` | cell | tick, order, start | 1918 `Random_Pick(1, 2)` (several players)<br>1934 `Random_Pick(0, 1)` (several players)<br>1944 `Random_Pick(0, int(sizeof(_what)/sizeof(_what[0])-1))` (several players)<br>1985 `Random_Pick(0,19)` (several players)<br>2054 `Random_Pick(UNIT_FIRST, (UnitType)(UNIT_COUNT-1))`<br>2086 `Random_Pick(0, int(sizeof(_inf)/sizeof(_inf[0])-1))`<br>2150 `Random_Pick(0, 0x0200)` |
| `Main_Loop` | conquer | neither | 1671 `IRandom(0,10000)` (several players) |
| `Coord_Scatter` | coord | tick, order, start | 393 `Random_Pick(DIR_N, DIR_MAX)` |
| `DisplayClass::Calculated_Cell` | display | tick, order, start | 2424 `Random_Pick(1, MapCellWidth)`<br>2433 `Random_Pick(1, MapCellHeight)`<br>2442 `Random_Pick(1, MapCellWidth)`<br>2451 `Random_Pick(1, MapCellHeight)`<br>2485 `Random_Pick(0, Lepton_To_Cell(TacLeptonWidth)-1), Random_Pick(0, Lepton_To_Cell(TacLeptonHeight)-1)`<br>2573 `Random_Pick(0, MapCellWidth-2)` |
| `FootClass::Mission_Guard` | foot | tick | 640 `Random_Picky((int)0, (int)4, (char*)NULL, (int)0)` |
| `FootClass::Mission_Timed_Hunt` | foot | tick | 721 `IRandom(0,rndmax)`<br>735 `Random_Pick(0, 4)` |
| `FootClass::Mission_Guard_Area` | foot | tick | 988 `Random_Pick(1, 10)`<br>1017 `Random_Picky((int)0, (int)4, (char*)NULL, (int)0)` |
| `HouseClass::AI` | house | tick | 844 `Random_Pick(2, (int)(((BuildLevel-1)/3)+1))`<br>854 `Random_Pick(4, 10)`<br>857 `Random_Pick(16, 40)`<br>859 `Random_Pick(5, 20)`<br>934 `IRandom(0, rlimit)` (several players)<br>939 `Random_Pick(UNIT_TRIC, UNIT_STEG)` (several players)<br>949 `Random_Pick(0, Map.MapCellWidth - 1)` (several players)<br>950 `Random_Pick(0, Map.MapCellHeight - 1)` (several players) |
| `HouseClass::Suggest_New_Object` | house | tick | 3276 `Random_Pick(0, bestcount-1)`<br>3373 `Random_Pick(0, bestcount-1)` |
| `HouseClass::Flag_Attach` | house | tick, order, start | 3492 `IRandom(0,1)`<br>3525 `IRandom(FACING_N, FACING_NW)`<br>3541 `IRandom (FACING_N, FACING_NW)` |
| `HouseClass::Blowup_All` | house | tick | 4040 `IRandom (WARHEAD_SA, WARHEAD_FIRE)` |
| `InfantryClass::AI` | infantry | tick | 1078 `Random_Pick(0, 1)` |
| `InfantryClass::Random_Animate` | infantry | tick | 1879 `Random_Pick(0, 3)`<br>1889 `Random_Picky((int)0, (int)55, (char*)NULL, (int)0)`<br>1909 `Random_Pick(FACING_N, FACING_NW)`<br>1915 `Random_Pick(FACING_N, FACING_NW)`<br>1932 `Random_Pick(FACING_N, FACING_NW)` |
| `InfantryClass::Scatter` | infantry | tick, order, start | 2007 `Random_Pick(0, 4)`<br>2016 `Random_Pick(0, 4)` |
| `InfantryClass::Receive_Message` | infantry | tick, order, start | 2710 `Random_Pick(0, (int)(sizeof(Infantry_Kick_Damage) / sizeof(Infantry_Kick_Damage[0])))`<br>2718 `Random_Pick(0, (int)(sizeof(Infantry_Punch_Damage) / sizeof(Infantry_Punch_Damage[0])))` |
| `InfantryClass::Made_A_Kill` | infantry | tick, order, start | 3079 `Random_Pick(0, 5)` |
| `Set_Scenario_Name` | ini | neither | 135 `Random_Pick(0, 1)`<br>157 `Random_Pick(0, i-1)` |
| `Read_Scenario_Ini` | ini | start | 533 `IRandom (0,1)` (several players)<br>546 `IRandom (rndmin,rndmax)` (several players) |
| `Assign_Houses` | ini | start (several players) | 756 `Random_Pick(0, MPlayerMax-1)`<br>809 `IRandom(0, 1)`<br>811 `Random_Pick(REMAP_FIRST, REMAP_LAST)` |
| `Create_Units` | ini | start (several players) | 1085 `IRandom(0,MPlayerMax - 1)`<br>1099 `IRandom(0,MAP_CELL_TOTAL - 1)` |
| `Scan_Place_Object` | ini | tick (several players), start (several players) | 1324 `IRandom (FACING_N, FACING_NW)` |
| `Sort_Cells` | ini | start (several players) | 1407 `Random_Pick(0,numcells - 1)` |
| `Clip_Scatter` | ini | tick (several players), start (several players) | 1539 `IRandom(0,maxdist)`<br>1540 `IRandom(0,1)`<br>1555 `IRandom(0,maxdist)`<br>1556 `IRandom(0,1)` |
| `LogicClass::AI` | logic | tick | 179 `Random_Pick(7, 15)` (several players) |
| `MapClass::Logic` | map | tick | 810 `Random_Pick(0, TiberiumGrowthCount-1)`<br>828 `Random_Pick(0, TiberiumSpreadCount-1)`<br>848 `Random_Pick(0, TiberiumGrowthCount-1)`<br>862 `Random_Pick(0, TiberiumSpreadCount-1)`<br>868 `Random_Pick(FACING_N, FACING_NW)`<br>884 `Random_Pick(OVERLAY_TIBERIUM1, OVERLAY_TIBERIUM12)` |
| `MapClass::Place_Random_Crate` | map | tick (several players), start (several players) | 963 `Random_Pick(0, MapCellWidth-1)`<br>964 `Random_Pick(0, MapCellHeight-1)` |
| `Bit_It_In_Scale` | mapsel | neither | 1374 `IRandom(0,w-1)`<br>1381 `IRandom(0,h-1)` |
| `Computer_Message` | mplayer | neither | 1115 `IRandom(0,3)`<br>1119 `IRandom(0,2)`<br>1133 `IRandom(0,12)` |
| `Compute_Game_CRC` | queue | neither | 3371 `IRandom(0, INT_MAX)` |
| `Do_Reinforcements` | reinf | tick, order, start | 274 `Random_Pick(DIR_N, DIR_MAX)` |
| `TeamClass::AI` | team | tick | 430 `Random_Pick(1, 2)` |
| `TechnoClass::TechnoClass` | techno | tick, order, start | 787 `Random_Pick(0, 255)` |
| `TechnoClass::AI` | techno | tick | 1613 `Random_Pick(0, 25)`<br>1651 `Random_Pick(1, 3)` |
| `TechnoClass::Crew_Type` | techno | tick | 3124 `Random_Pick(INFANTRY_C1, INFANTRY_C9)`<br>3126 `Random_Pick(0, 6)`<br>3127 `Random_Pick(0, 1)` |
| `TerrainClass::AI` | terrain | tick | 595 `Random_Picky((int)1, (int)5000, (char*)NULL, (int)0)` |
| `UnitTypeClass::Create_And_Place` | udata | neither | 1705 `Random_Pick(DIR_N, DIR_MAX)` |
| `UnitClass::Take_Damage` | unit | tick, order, start | 875 `Random_Pick(0, 1)`<br>885 `Random_Pick(5, (int)i->Class->MaxStrength/2)`<br>951 `Random_Pick(0, 16)` |
| `UnitClass::Scatter` | unit | tick, order, start | 3062 `Random_Pick(1, 4)`<br>3069 `Random_Pick(0, 2)` |
| `UnitClass::Crew_Type` | unit | tick | 4025 `Random_Pick(0, 1)` |
<!-- end -->

`Coord_Scatter` draws a direction for its caller. It is called by:

<!-- derived:scatter -->
`AnimClass::Middle` 1072, `AnimClass::Middle` 1074, `AnimClass::Middle` 1077, `BuildingClass::Take_Damage` 1451, `BuildingClass::Take_Damage` 1453, `BuildingClass::Take_Damage` 1457, `BuildingClass::Take_Damage` 1510, `BuildingClass::Take_Damage` 1516, `BuildingClass::Take_Damage` 1520, `BuildingClass::Take_Damage` 1532, `BuildingClass::Drop_Debris` 1863, `BuildingClass::Drop_Debris` 1876, `BulletClass::AI` 465, `BulletClass::Unlimbo` 677, `CellClass::Goodie_Check` 2150, `DisplayClass::Calculated_Cell` 2470.
<!-- end -->

### Two draws in one call

The game's program takes the last argument first. In `XY_Cell(x + draw, y + draw)`, a function without a body of its own, it is the same: first the draw for `y`.

<!-- derived:operands -->
| Place | Function | Draws, from left to right |
|---|---|---|
| anim.cpp:1072 | `AnimClass::Middle` | `Coord_Scatter`, then `Random_Picky` |
| anim.cpp:1074 | `AnimClass::Middle` | `Coord_Scatter`, then `Random_Picky` |
| anim.cpp:1077 | `AnimClass::Middle` | `Coord_Scatter`, then `Random_Picky` |
| building.cpp:1451 | `BuildingClass::Take_Damage` | `Coord_Scatter`, then `Random_Picky`, then `Random_Picky` |
| building.cpp:1453 | `BuildingClass::Take_Damage` | `Coord_Scatter`, then `Random_Picky`, then `Random_Picky` |
| building.cpp:1457 | `BuildingClass::Take_Damage` | `Coord_Scatter`, then `Random_Picky` |
| building.cpp:1510 | `BuildingClass::Take_Damage` | `Coord_Scatter`, then `Random_Picky` |
| building.cpp:1516 | `BuildingClass::Take_Damage` | `Coord_Scatter`, then `Random_Picky` |
| building.cpp:1532 | `BuildingClass::Take_Damage` | `Coord_Scatter`, then `Random_Picky`, then `Random_Picky` |
| building.cpp:1863 | `BuildingClass::Drop_Debris` | `Coord_Scatter`, then `Random_Picky`, then `Random_Picky` |
| building.cpp:1876 | `BuildingClass::Drop_Debris` | `Random_Picky`, then `Coord_Scatter` |
| display.cpp:2485 | `DisplayClass::Calculated_Cell` | `Random_Picky`, then `Random_Picky` |
| house.cpp:949 | `HouseClass::AI` | `Random_Picky`, then `Random_Picky` |
<!-- end -->

### Draws that a full heap leaves out

<!-- derived:unmade -->
`AnimClass::Middle` 978, 991, 1072, 1074, 1077, 1083; `BuildingClass::Fire_At` 819; `BuildingClass::Take_Damage` 1449, 1451, 1453, 1457, 1510, 1516, 1520, 1532; `BuildingClass::Drop_Debris` 1863, 1874, 1876; `HouseClass::AI` 939; `MapClass::Logic` 884; `UnitClass::Take_Damage` 951.
<!-- end -->

### The other generators

`Sim_Random_Pick`, `Sim_IRandom` and `Sim_Random` go through a table of 256 numbers with `SimRandIndex`. They serve voices, music and shaking and do not touch the game. `Random` works on `RandNumb`: the blossom trees ask it, and the score screen.

<!-- derived:other-draws -->
29 calls in 19 functions.

| Function | File | When | Line and call |
|---|---|---|---|
| `AircraftClass::Response_Attack` | aircraft | neither | 3428 `Sim_Random_Pick(0, (int)(sizeof(_response) / sizeof(_response[0]))-1)` |
| `AircraftClass::Response_Move` | aircraft | neither | 3460 `Sim_Random_Pick(0, (int)(sizeof(_response) / sizeof(_response[0]))-1)` |
| `AircraftClass::Response_Select` | aircraft | tick, order, start | 3492 `Sim_Random_Pick(0, (int)(sizeof(_response) / sizeof(_response[0]))-1)` |
| `InfantryClass::Take_Damage` | infantry | tick, order, start | 446 `Sim_Random_Pick(VOC_SCREAM1, VOC_SCREAM5)` |
| `InfantryClass::AI` | infantry | tick | 1086 `Sim_Random_Pick(0, (int)(sizeof(_response) / sizeof(_response[0]))-1)` |
| `InfantryClass::Random_Animate` | infantry | tick | 1916 `Sim_Random_Pick(1,20)`<br>1926 `Sim_Random_Pick(0, (int)(sizeof(_response) / sizeof(_response[0]))-1)`<br>1933 `Sim_Random_Pick(0, 2)` |
| `InfantryClass::Response_Select` | infantry | tick, order, start | 2474 `Sim_Random_Pick(0, (int)(sizeof(_response) / sizeof(_response[0]))-1)`<br>2484 `Sim_Random_Pick(0, (int)(sizeof(_response) / sizeof(_response[0]))-1)`<br>2502 `Sim_Random_Pick(0, (int)(sizeof(_response) / sizeof(_response[0]))-1)` |
| `InfantryClass::Response_Move` | infantry | neither | 2537 `Sim_Random_Pick(0, (int)(sizeof(_response) / sizeof(_response[0]))-1)`<br>2545 `Sim_Random_Pick(0, (int)(sizeof(_response) / sizeof(_response[0]))-1)`<br>2564 `Sim_Random_Pick(0, (int)(sizeof(_response) / sizeof(_response[0]))-1)` |
| `InfantryClass::Response_Attack` | infantry | neither | 2600 `Sim_Random_Pick(0, (int)(sizeof(_response) / sizeof(_response[0]))-1)`<br>2619 `Sim_Random_Pick(0, (int)(sizeof(_response) / sizeof(_response[0]))-1)` |
| `Garble_Message` | mplayer | neither | 1214 `Sim_IRandom(0,numwords)` |
| `ScoreClass::Do_Nod_Casualties_Graph` | score | neither | 1363 `Random()` |
| `New_Infantry_Anim` | score | neither | 1804 `Random()` |
| `Draw_Bar_Graphs` | score | neither | 1835 `Random()`<br>1851 `Random()`<br>1868 `Random()` |
| `Shake_Screen` | sdlstub | tick, order, start | 133 `Sim_Random_Pick(0,2)` |
| `TerrainClass::AI` | terrain | tick | 580 `Random()`<br>586 `Random()` |
| `ThemeClass::Next_Song` | theme | neither | 245 `Sim_Random_Pick(THEME_FIRST, THEME_LAST)` |
| `UnitClass::Response_Select` | unit | tick, order, start | 3221 `Sim_Random_Pick(0, (int)(sizeof(_response) / sizeof(_response[0]))-1)` |
| `UnitClass::Response_Move` | unit | neither | 3258 `Sim_Random_Pick(0, (int)(sizeof(_response) / sizeof(_response[0]))-1)` |
| `UnitClass::Response_Attack` | unit | neither | 3294 `Sim_Random_Pick(0, (int)(sizeof(_response) / sizeof(_response[0]))-1)` |
<!-- end -->

## Not an override

A function that has the name of a virtual one of its base class, but other parameters. It hides that one and does not replace it: a call through the base goes past it.

<!-- derived:hidden -->
| Function | The virtual one that it does not override | Declared |
|---|---|---|
| `AnimClass::Occupy_List( const)` | `ObjectClass::Occupy_List(bool const)` | anim.h 76 |
| `BulletClass::Occupy_List( const)` | `ObjectClass::Occupy_List(bool const)` | bullet.h 95 |
| `ColorListClass::Add_Item(char *, char)` | `ListClass::Add_Item(char *)` | colrlist.h 65 |
| `ColorListClass::Add_Item(int, char)` | `ListClass::Add_Item(char *)` | colrlist.h 66 |
| `TFixedHeapClass::Free(T *)` | `FixedHeapClass::Free(void *)` | heap.h 128 |
| `TFixedIHeapClass::Free(T *)` | `FixedIHeapClass::Free(void *)` | heap.h 179 |
| `TechnoClass::In_Range(ObjectClass *, int const)` | `ObjectClass::In_Range(COORDINATE, int const)` | techno.h 247 |
| `TechnoClass::In_Range(TARGET, int const)` | `ObjectClass::In_Range(COORDINATE, int const)` | techno.h 246 |
| `TurretClass::Ok_To_Move(DirType)` | `DriveClass::Ok_To_Move(DirType const)` | turret.h 80 |
<!-- end -->

## What the engine asks of the other side

Functions of files that go to the browser side or are dropped, and that a tick, an order or the start of a mission reaches. Some need an answer that the game depends on; the others can be empty.

<!-- derived:asked -->
| Function | In | Asked by |
|---|---|---|
| `Is_Sample_Playing` | SDLLIB/audio | Is_Speaking, Speak_AI |
| `Play_Sample` | SDLLIB/audio | Speak_AI, Sound_Effect |
| `Stop_Sample_Playing` | SDLLIB/audio | Stop_Speaking |
| `BufferClass::Get_Buffer` | SDLLIB/buffer | Get_Radar_Icon |
| `GraphicBufferClass::GraphicBufferClass` | SDLLIB/drawbuff | RadarClass::Set_Radar_Position |
| `GraphicBufferClass::Init` | SDLLIB/drawbuff | RadarClass::Set_Radar_Position |
| `Set_Logic_Page` | SDLLIB/drawbuff | Force_CD_Available, FootClass::Debug_Draw_Map, BuildingClass::Fire_At |
| `Video_End_Frame` | SDLLIB/drawbuff | Call_Back, Delay |
| `Get_Font_Palette_Ptr` | SDLLIB/font | Force_CD_Available |
| `Set_Font` | SDLLIB/font | SidebarClass::Init_IO, Force_CD_Available |
| `String_Pixel_Width` | SDLLIB/font | SidebarClass::Init_IO, DisplayClass::Text_Overlap_List |
| `GraphicViewPortClass::Blit` | SDLLIB/gbuffer | RadarClass::Set_Radar_Position |
| `GraphicViewPortClass::Clear` | SDLLIB/gbuffer | FootClass::Debug_Draw_Map |
| `GraphicViewPortClass::Fill_Rect` | SDLLIB/gbuffer | Fat_Put_Pixel |
| `GraphicViewPortClass::Get_Height` | SDLLIB/gbuffer | DisplayClass::Set_View_Dimensions, DisplayClass::Text_Overlap_List, SidebarClass::Activate |
| `GraphicViewPortClass::Get_IsDirectDraw` | SDLLIB/gbuffer | RadarClass::Set_Radar_Position |
| `GraphicViewPortClass::Get_Width` | SDLLIB/gbuffer | SidebarClass::Activate, DisplayClass::Set_View_Dimensions, Get_Resolution_Factor, Hires_Retrieve |
| `GraphicViewPortClass::Put_Pixel` | SDLLIB/gbuffer | Draw_Cell_Point |
| `Register_Icon_Set` | SDLLIB/iconcach | TemplateTypeClass::Init |
| `Get_Key_Num` | SDLLIB/keyboard | FootClass::Debug_Draw_Map |
| `Alloc` | SDLLIB/mem (dropped) | Build_Frame |
| `Mem_Copy` | SDLLIB/mem (dropped) | FootClass::Find_Path, Build_Frame, Force_CD_Available, DisplayClass::Init_Theater, CCFileClass::Read +1 |
| `Add_Long_To_Pointer` | SDLLIB/memflag (dropped) | Build_Frame, CCFileClass::Read, Get_Radar_Icon, MixFileClass::Offset, Read_Scenario_Ini |
| `Get_Mouse_State` | SDLLIB/mouse | Force_CD_Available |
| `Hide_Mouse` | SDLLIB/mouse | Force_CD_Available, Read_Scenario |
| `Show_Mouse` | SDLLIB/mouse | Force_CD_Available, Read_Scenario |
| `GetCDClass::Get_Next_CD_Drive` | SDLLIB/playcd (dropped) | Force_CD_Available |
| `GetCDClass::Get_Number_Of_Drives` | SDLLIB/playcd (dropped) | Force_CD_Available |
| `Change_Window` | SDLLIB/window | DisplayClass::Set_View_Dimensions |
| `CDFileClass::CDFileClass` | cdfile (dropped) | CCFileClass::CCFileClass |
| `CDFileClass::Get_CD_Drive` | cdfile (dropped) | Force_CD_Available |
| `CDFileClass::Get_Last_CD_Drive` | cdfile (dropped) | Force_CD_Available |
| `CDFileClass::Open` | cdfile (dropped) | CCFileClass::Open |
| `CDFileClass::Refresh_Search_Drives` | cdfile (dropped) | Force_CD_Available |
| `CDFileClass::Searching` | cdfile (dropped) | CCFileClass::Open |
| `CDFileClass::Set_CD_Drive` | cdfile (dropped) | Force_CD_Available |
| `CDFileClass::Set_Name` | cdfile (dropped) | CCFileClass::Open, CCFileClass::CCFileClass, MapClass::Read_Binary, MixFileClass::MixFileClass |
| `Fancy_Text_Print` | dialog | FootClass::Debug_Draw_Map, SidebarClass::Init_IO |
| `GadgetClass::Disable` | gadget | RadarClass::Radar_Activate, SidebarClass::Init_IO |
| `GadgetClass::Enable` | gadget | RadarClass::Radar_Activate, SidebarClass::Init_IO |
| `GScreenClass::Add_A_Button` | gscreen | SidebarClass::Activate, SidebarClass::StripClass::Activate, DisplayClass::Init_IO |
| `GScreenClass::Flag_To_Redraw` | gscreen | RadarClass::Player_Names, RadarClass::Radar_Activate, RadarClass::Set_Radar_Position, AircraftClass::AI, BuildingClass::Captured +18 |
| `GScreenClass::Init` | gscreen | DisplayClass::Read_INI |
| `GScreenClass::Init_Clear` | gscreen | MapClass::Init_Clear |
| `GScreenClass::Init_IO` | gscreen | DisplayClass::Init_IO |
| `GScreenClass::Init_Theater` | gscreen | DisplayClass::Init_Theater |
| `GScreenClass::Remove_A_Button` | gscreen | SidebarClass::Activate, SidebarClass::StripClass::Deactivate |
| `GScreenClass::Revert_Mouse_Shape` | gscreen | DisplayClass::Sell_Mode_Control |
| `Mono_Printf` | monoc (dropped) | Fatal |
| `MouseClass::Init_Clear` | mouse | Clear_Scenario |
| `CCMessageBox::CCMessageBox` | msgbox | Force_CD_Available, Read_Scenario |
| `CCMessageBox::Process` | msgbox | Force_CD_Available, Read_Scenario |
| `MessageListClass::Add_Message` | msglist | EventClass::Execute |
| `Fade_Palette_To` | palette | AnimClass::Middle, Read_Scenario |
| `Set_Palette` | palette | Force_CD_Available |
| `_makepath` | port (dropped) | BuildingTypeClass::Init, OverlayTypeClass::Init, AircraftTypeClass::Init, Fading_Table_Name, InfantryTypeClass::Init +7 |
| `memicmp` | port (dropped) | WWGetPrivateProfileString |
| `stricmp` | port (dropped) | AircraftTypeClass::From_Name, BuildingTypeClass::From_Name, HouseTypeClass::From_Name, InfantryTypeClass::From_Name, MissionClass::Mission_From_Name +12 |
| `strupr` | port (dropped) | MixFileClass::Offset, WWGetPrivateProfileString |
| `PowerClass::Init_Clear` | power | SidebarClass::Init_Clear |
| `PowerClass::Refresh_Cells` | power | SidebarClass::Refresh_Cells |
| `RawFileClass::Close` | rawfile (dropped) | CCFileClass::Close |
| `RawFileClass::File_Name` | rawfile (dropped) | CCFileClass::Open, CCFileClass::Is_Available, MixFileClass::MixFileClass |
| `RawFileClass::Is_Available` | rawfile (dropped) | CCFileClass::Is_Available, CCFileClass::Open |
| `RawFileClass::Is_Open` | rawfile (dropped) | CCFileClass::Is_Open |
| `RawFileClass::Read` | rawfile (dropped) | CCFileClass::Read |
| `RawFileClass::Seek` | rawfile (dropped) | CCFileClass::Read, CCFileClass::Seek |
| `CCDebugString` | sdlstub (dropped) | EventClass::Execute, Build_Frame, Read_Scenario |
| `Calculate_CRC` | sdlstub (dropped) | MixFileClass::Offset |
| `Shake_Screen` | sdlstub (dropped) | AnimClass::Middle, BuildingClass::Take_Damage, UnitClass::Take_Damage |
| `ShapeButtonClass::Set_Shape` | shapebtn | SidebarClass::Init_IO, SidebarClass::StripClass::Init_IO |
| `Prog_End` | startup (dropped) | Fatal, MixFileClass::MixFileClass, Read_Scenario_Ini |
| `TabClass::Get_Tab_Height` | tab | SidebarClass::Activate |
| `ThemeClass::AI` | theme | Call_Back |
| `ThemeClass::From_Name` | theme | Read_Scenario_Ini |
| `ThemeClass::Queue_Song` | theme | EventClass::Execute, Force_CD_Available |
| `ThemeClass::Scan` | theme | Force_CD_Available |
| `ThemeClass::Stop` | theme | Force_CD_Available |
| `ThemeClass::What_Is_Playing` | theme | Force_CD_Available |
| `UnitTrackerClass::UnitTrackerClass` | utracker (dropped) | HouseClass::HouseClass |
| `UnitTrackerClass::~UnitTrackerClass` | utracker (dropped) | HouseClass::~HouseClass |
<!-- end -->

## Files

"Goes to": `engine` runs without a browser; `browser` draws, plays and asks; `both` is split; `formats` reads the files of the game; `dropped` is not translated: network, modem, editor, debugging and the operating system. "Lines" counts lines of code, without comments. "Needs" and "Needed by" count uses, the most used first.

Needed by more than a third of all, and left out of "Needs":

<!-- derived:everywhere -->
function, globals, jshell, object, type.
<!-- end -->

<!-- derived:files -->
| File | What it holds | Goes to | Lines | Functions | Needs | Needed by |
|---|---|---|---|---|---|---|
| `aadata` | Aircraft types | engine | 440 | 14 | mixfile, techno, house, aircraft, building, conquer, heap, const +3 | aircraft, teamtype, display, init, iomap, type |
| `abstract` | `AbstractClass`: kind, number, coordinate, height | engine | 52 | 21 | target, bdata, building | aircraft, unit, building, infantry, object, house, team, drive +30 |
| `adata` | Animation types; which picture they use and which follows | engine | 2289 | 2 | mixfile | init, type |
| `aircraft` | Aircraft, landing zones, attack runs | both | 1786 | 62 | foot, techno, radio, facing, abstract, target, cargo, cell +28 | building, reinf, house, ioobj, techno, aadata, bullet, infantry +3 |
| `anim` | Animations; some cause damage, craters, fires and further animations | both | 555 | 29 | stage, display, vector, abstract, heap, smudge, cell, coord +12 | building, cell, terrain, unit, infantry, trigger, ioobj, bullet +6 |
| `audio` | Sounds and voices: names and queue. Playing goes to the browser side | both | 330 | 6 | SDLLIB/audio, SDLLIB/wwstd, options, coord, display, ccfile, map, mixfile +1 | building, infantry, sidebar, house, foot, scenario, aircraft, super +14 |
| `base` | The base that the computer rebuilds | engine | 192 | 20 | vector, profile, abstract, bdata, building, cell, hdata | saveload, scenario, building, house, globals, ini |
| `bbdata` | Projectile types | engine | 496 | 2 | mixfile | init, type |
| `bdata` | Building types, their cells and animation controls | engine | 4268 | 22 | building, mixfile, special, techno, house, SDLLIB/wwstd, conquer, heap +12 | building, house, unit, cell, techno, abstract, base, foot +7 |
| `building` | Buildings: factories, repair, power, sale, survivors, special weapons | both | 2691 | 74 | techno, house, radio, mission, stage, abstract, anim, facing +44 | house, infantry, unit, aircraft, bdata, scenario, techno, ioobj +17 |
| `bullet` | Projectiles | both | 358 | 21 | abstract, target, coord, facing, fuse, fly, SDLLIB/wwstd, techno +10 | building, techno, house, ioobj, aircraft, object, scenario |
| `cargo` | Passengers | engine | 72 | 8 | foot | unit, aircraft, techno, building, ioobj, reinf, team, infantry |
| `ccdde` | Internet lobby. | dropped | 173 | not compiled | - | - |
| `ccfile` | A file on disk or in a MIX | formats | 290 | 24 | mixfile, SDLLIB/wwstd, conquer | init, conquer, SDLLIB/wsa, display, mplayer, SDLLIB/audio, map, nondosstub +19 |
| `cdata` | Ground pieces: their picture, size and land type per icon | engine | 2536 | 7 | template, SDLLIB/iconcach, SDLLIB/tile, const, defines, mixfile | display, init, iomap, template, type |
| `cdfile` | Search paths and CD drives | dropped | 208 | 17 | conquer | ccfile, init, conquer, expand, mplayer, map, mixfile, options |
| `cell` | `CellClass`: what stands on a cell, land type, tiberium, walls, crates | both | 1204 | 44 | anim, house, techno, display, unit, vector, sidebar, super +24 | display, map, infantry, unit, drive, aircraft, iomap, overlay +18 |
| `checkbox` | Tick box | browser | 30 | 2 | gadget, SDLLIB/gbuffer, toggle, SDLLIB/mouse, SDLLIB/drawbuff, control, dialog | special |
| `cheklist` | List with ticks | browser | 58 | 6 | list, vector | - |
| `colrlist` | List with colours | browser | 109 | 7 | vector, list, dialog, SDLLIB/gbuffer, SDLLIB/drawbuff | only what is dropped |
| `combat` | `Modify_Damage`, `Explosion_Damage`, `Wide_Area_Damage` | engine | 76 | 2 | cell, vector, const, special, coord | house, infantry, anim, cell, bullet, object, terrain, unit |
| `combuf` | Network | dropped | 510 | 23 | - | only what is dropped |
| `compat` | Header of an icon set (`IconsetClass`): the land type per icon comes from here | engine | 89 | 0 | - | jshell |
| `confdlg` | Box with a question before ending or restarting | browser | 142 | 3 | gadget, toggle, dialog, SDLLIB/font, SDLLIB/gbuffer, link, SDLLIB/misc, SDLLIB/mouse +6 | goptions |
| `connect` | Network | dropped | 101 | 14 | SDLLIB/timer | only what is dropped |
| `connmgr` | Network | dropped | 32 | 2 | - | queue |
| `conquer` | `Main_Loop`, `Keyboard_Process`, names, `Fetch_Techno_Type`. `CC_Draw_Shape` and palette cycling go to the browser side | both | 2903 | 34 | heap, vector, ccfile, keyframe, defines, SDLLIB/mouse, gscreen, SDLLIB/gbuffer +44 | init, sidebar, ending, score, display, ini, scenario, expand +42 |
| `const` | Tables: `Ground` (speed and buildability per land), `AdjacentCell`, `Facing8/16/32`, theaters, colours, names of sounds | engine | 304 | 0 | - | hdata, house, techno, unit, infantry, cell, conquer, function +19 |
| `control` | Buttons with a number | browser | 52 | 5 | gadget | list, sidebar, gauge, edit, toggle, slider, checkbox, confdlg +5 |
| `coord` | `Distance`, `Coord_Move`, `Coord_Scatter` (draws), spillage lists. Partly assembly in the first release (`coorda.asm`) | engine | 312 | 8 | SDLLIB/wwstd, const | building, turret, aircraft, bullet, anim, infantry, drive, options +19 |
| `credits` | The counter of money that runs up and down | browser | 78 | 4 | SDLLIB/wwstd, audio, SDLLIB/gbuffer, conquer, dialog, gscreen, house, tab | tab, globals |
| `crew` | Kills of one object | engine | 12 | 2 | - | techno, infantry |
| `dde` | Internet lobby. | dropped | 225 | not compiled | - | - |
| `debug` | Debugging keys | dropped | 525 | 0 | - | - |
| `defines` | Every enum, flag and limit | engine | 1880 | 8 | - | findpath, mplayer, conquer, infantry, drive, score, profile, unit +24 |
| `dial8` | Dial with eight positions, for the editor | dropped | 120 | 5 | gadget, control, SDLLIB/mouse, SDLLIB/gbuffer, dialog, SDLLIB/drawbuff, face | - |
| `dialog` | Boxes and `Fancy_Text_Print` | browser | 350 | 8 | SDLLIB/font, SDLLIB/gbuffer, SDLLIB/drawbuff, defines, SDLLIB/mouse, conquer, mixfile | colrlist, findpath, gamedlg, sounddlg, edit, msgbox, textbtn, radar +21 |
| `display` | Layers, shroud and sight, edge cells for reinforcements, reading the map from INI, the limits of placement. Drawing, clicks and view go to the browser side | both | 1948 | 55 | vector, cell, gscreen, map, ccfile, conquer, profile, SDLLIB/mouse +38 | radar, house, sidebar, anim, conquer, cell, help, reinf +19 |
| `door` | Doors of transports and buildings | engine | 96 | 14 | stage | unit, building, techno, aircraft, ioobj |
| `drive` | `DriveClass`: how vehicles move: tracks for turning, blocked cells, harvesting | engine | 1377 | 23 | foot, cell, vector, abstract, techno, facing, defines, house +15 | unit, turret, building, tarcom, ioobj, foot, house, logic +3 |
| `edit` | Field to type in | browser | 190 | 10 | gadget, SDLLIB/font, dialog, control, SDLLIB/mouse, SDLLIB/drawbuff | loaddlg |
| `ending` | Films at the end of the campaigns | browser | 218 | 2 | conquer, SDLLIB/gbuffer, palette, score, SDLLIB/audio, SDLLIB/timer, ccfile, SDLLIB/keyboard +5 | scenario |
| `event` | `EventClass`: every order, and its execution | engine | 461 | 13 | heap, house, target, techno, anim, audio, foot, special +10 | queue, display, sidebar, conquer, building, foot, gamedlg, goptions +1 |
| `expand` | Menus of the add-on: Covert Operations and the bonus missions | browser | 264 | 5 | list, ccfile, conquer, SDLLIB/misc, SDLLIB/mouse, dialog, gadget, ini +9 | init, menus |
| `externs` | Declarations of the globals | engine | 299 | 0 | - | conquer, init |
| `face` | Direction between two points in 8 and 256 steps | engine | 68 | 2 | - | function, infantry, scroll |
| `facing` | `FacingClass`: current and desired facing, rotation | engine | 69 | 14 | SDLLIB/wwstd, defines | aircraft, queue, turret, unit, building, drive, infantry, bullet +3 |
| `factory` | Production of one object | engine | 310 | 23 | stage, house, techno, heap, SDLLIB/wwstd | building, house, sidebar, ioobj, logic, scenario |
| `findpath` | Path search along edges | engine | 746 | 13 | defines, dialog, foot, SDLLIB/gbuffer, SDLLIB/wwstd, SDLLIB/drawbuff, SDLLIB/keyboard, abstract +8 | foot, drive, team |
| `flasher` | Flashing when chosen as target | engine | 36 | 3 | - | techno, building, unit |
| `fly` | `FlyClass::Physics`: position of what flies | engine | 53 | 5 | coord | aircraft, bullet |
| `foot` | `FootClass`: paths, destination, team membership, missions of everything that moves | engine | 908 | 43 | techno, house, target, radio, abstract, mission, ftimer, SDLLIB/wwstd +23 | unit, aircraft, drive, infantry, team, building, turret, findpath +11 |
| `ftimer` | Timers over a clock that is passed in: game frames or wall clock | engine | 38 | 11 | - | house, mission, building, team, foot, super, infantry, turret +10 |
| `function` | Prototypes and the include order | engine | 557 | 45 | SDLLIB/misc, const, face, rand, SDLLIB/dipthong, defines, vector | display, unit, building, aircraft +61 |
| `fuse` | When a projectile goes off | engine | 71 | 7 | SDLLIB/wwstd | bullet |
| `gadget` | Base class of buttons | browser | 315 | 24 | link, SDLLIB/keyboard, SDLLIB/mouse | list, edit, gauge, textbtn, sidebar, slider, msglist, goptions +19 |
| `gamedlg` | Speed settings | browser | 252 | 2 | slider, gadget, dialog, SDLLIB/gbuffer, SDLLIB/mouse, gauge, link, toggle +12 | goptions |
| `gauge` | Gauge | browser | 238 | 15 | gadget, SDLLIB/gbuffer, SDLLIB/mouse, control, coord, dialog, SDLLIB/drawbuff | slider, visudlg, gamedlg, list, sounddlg |
| `globals` | The globals: heaps, `Map`, `Logic`, `Frame`, `PlayerPtr`, options | engine | 436 | 0 | heap, vector, SDLLIB/drawbuff, SDLLIB/timer, queue, SDLLIB/keyboard, base, ccfile +6 | init, conquer, queue, saveload +89 |
| `goptions` | Menu in the game | browser | 425 | 4 | gadget, SDLLIB/gbuffer, toggle, conquer, loaddlg, gscreen, dialog, SDLLIB/font +21 | expand, mplayer, msgbox, confdlg, conquer, gamedlg, globals, loaddlg +4 |
| `gscreen` | Buttons, redraw flags, `Input` and `Render` | browser | 201 | 16 | SDLLIB/gbuffer, SDLLIB/drawbuff, gadget, msglist, vector, SDLLIB/mouse, display, link | display, sidebar, conquer, radar, queue, house, goptions, map +17 |
| `hdata` | House types: names, colours | engine | 184 | 4 | const, special | ini, house, teamtype, aircraft, base, building, infantry, init +4 |
| `heap` | `TFixedIHeapClass`: numbered slots; the first free one is reused; the active list keeps the order of creation | engine | 273 | 38 | vector | house, conquer, saveload, queue, trigger, event, teamtype, object +25 |
| `help` | Tooltips | browser | 186 | 11 | SDLLIB/timer, display, tab, SDLLIB/font, SDLLIB/drawbuff, SDLLIB/gbuffer, dialog, SDLLIB/mouse +3 | conquer, scroll, sidebar, power, radar, mouse |
| `house` | `HouseClass`: money, power, production, alliances, and the computer player | engine | 2317 | 64 | heap, ftimer, super, vector, abstract, display, sidebar, building +40 | building, trigger, techno, unit, queue, ini, cell, sidebar +28 |
| `idata` | Infantry types and the frames of each action | engine | 1718 | 9 | infantry, defines, house, mixfile, techno, building, ccfile, conquer +8 | infantry, teamtype, cell, display, init, iomap, type |
| `infantry` | Infantry: actions, fear, engineers, civilians, dinosaurs | both | 1577 | 54 | foot, techno, cell, abstract, audio, house, mission, vector +27 | building, unit, idata, house, ini, techno, aircraft, ioobj +7 |
| `ini` | `Read_Scenario_Ini`: reads a mission in a fixed order; places units and buildings; also makes the armies of a game of several | engine | 827 | 11 | house, conquer, map, profile, unit, SDLLIB/misc, techno, ccfile +22 | expand, init, mplayer, scenario, house, saveload |
| `init` | Start-up: heaps, types, random seed, archives. Menus go to the browser side | both | 1899 | 10 | ccfile, conquer, SDLLIB/mouse, mixfile, palette, SDLLIB/gbuffer, theme, heap +40 | options, conquer, expand, menus, goptions, loaddlg, mplayer |
| `internet` | Network | dropped | 422 | 7 | profile, SDLLIB/gbuffer, dialog, special, SDLLIB/drawbuff, ccfile, msgbox, init +7 | init, conquer |
| `interpal` | Doubling the size of films (`blit.ts`) | browser | 215 | 5 | SDLLIB/gbuffer, ccfile, SDLLIB/mouse, RA/winasm, SDLLIB/drawbuff_sdl, SDLLIB/wwstd, SDLLIB/misc | mapsel, score, ending, intro, RA/winasm, conquer, nondosstub, scenario |
| `intro` | Choice of a side | browser | 247 | 2 | WINVQ, score, SDLLIB/gbuffer, SDLLIB/audio, conquer, SDLLIB/mouse, SDLLIB/drawbuff, SDLLIB/timer +8 | init |
| `iomap` | Saving cells and map | engine | 263 | 29 | cell, vector, target, display, map, saveload, sidebar, aadata +11 | saveload |
| `ioobj` | Saving pointers of objects | engine | 555 | 92 | saveload, target, vector, house, stage, team, teamtype, anim +21 | saveload |
| `ipx` | Network | dropped | 546 | 1 | - | only what is dropped |
| `ipx95` | Network. | dropped | 39 | 5 | - | only what is dropped |
| `ipxaddr` | Network | dropped | 173 | 14 | - | conquer, globals, init |
| `ipxconn` | Network | dropped | 331 | 11 | - | only what is dropped |
| `ipxgconn` | Network | dropped | 176 | 8 | - | only what is dropped |
| `ipxmgr` | Network | dropped | 924 | 32 | - | conquer, house, globals, init, mplayer |
| `ipxstub` | Network | dropped | 148 | 11 | - | only what is dropped |
| `jshell` | Bit operations, `Bound`, `SmartPtr`. Fading and translucency tables and picture loading go to the browser side | both | 316 | 29 | SDLLIB/buffer, SDLLIB/keyboard, SDLLIB/iff, SDLLIB/mouse, SDLLIB/tile, SDLLIB/misc, ccfile, compat +1 | drive, techno, conquer, display +74 |
| `keyframe` | Unpacks the frames of a SHP; frame count, width and height of a shape, which the type classes ask for | both | 310 | 14 | RA/2keyfbuf, RA/lcwuncmp, SDLLIB/wsa | conquer, building, sidebar, terrain, anim, score, shapebtn, udata +8 |
| `layer` | `LayerClass`: ground, air and top; one bubble step per tick over the ground | engine | 62 | 5 | vector | display, unit, conquer, init, logic, object, scenario |
| `led` | Header only | dropped | 21 | not compiled | - | - |
| `link` | Doubly linked list, used by carried-over objects and by gadgets | engine | 133 | 15 | - | list, mixfile, sidebar, sounddlg, menus, visudlg, gadget, gamedlg +11 |
| `list` | List box | browser | 339 | 25 | gadget, vector, link, slider, control, SDLLIB/wwstd, dialog, SDLLIB/mouse +5 | expand, sounddlg, loaddlg, colrlist, cheklist |
| `loaddlg` | Load, save and delete | browser | 410 | 7 | vector, msgbox, list, conquer, SDLLIB/gbuffer, gadget, SDLLIB/mouse, saveload +10 | goptions, init |
| `logic` | `LogicClass::AI`: the order of a tick | engine | 138 | 1 | heap, house, techno, vector, ftimer, map, abstract, aircraft +6 | conquer |
| `map` | `MapClass`: cells, tiberium growth, sight, close objects | engine | 543 | 25 | cell, vector, ccfile, gscreen, special, SDLLIB/tile, house, overlay +8 | display, radar, unit, aircraft, ini, techno, building, reinf +17 |
| `mapeddlg` | Editor | dropped | 2240 | 0 | - | - |
| `mapedit` | Editor | dropped | 1098 | 0 | mouse | - |
| `mapedplc` | Editor | dropped | 908 | 0 | - | - |
| `mapedsel` | Editor. | dropped | 249 | not compiled | - | - |
| `mapedtm` | Editor | dropped | 1131 | 0 | - | - |
| `mapsel` | Map between missions, choice of the next one | browser | 1055 | 6 | score, SDLLIB/gbuffer, interpal, SDLLIB/wsa, SDLLIB/audio, options, SDLLIB/font, SDLLIB/drawbuff +11 | scenario, score |
| `memcheck` | Debugging | dropped | 1215 | not compiled | - | - |
| `menus` | Main menu | browser | 591 | 1 | textbtn, link, gadget, toggle, SDLLIB/mouse, SDLLIB/drawbuff, dialog, SDLLIB/misc +6 | init |
| `message` | Header only | dropped | 29 | not compiled | - | - |
| `mission` | `MissionClass`: the current order and its timer, and the table of missions | engine | 241 | 31 | ftimer, abstract | building, aircraft, queue, infantry, unit, foot, reinf, techno +10 |
| `mixfile` | `MixFileClass`: index and cache of MIX files | formats | 224 | 14 | ccfile, link, conquer | init, score, mapsel, display, conquer, bdata, aadata, udata +19 |
| `monoc` | Second, monochrome screen for debugging | dropped | 449 | 31 | - | queue, init, conquer, globals, jshell |
| `mouse` | Mouse pointer | browser | 176 | 10 | SDLLIB/mouse, SDLLIB/shape, SDLLIB/timer, scroll, help, mixfile, tab | conquer, scenario, init, radar, score, sidebar, special, globals +2 |
| `mplayer` | Dialogs of a game of several; also the taunts of the computer | browser | 790 | 8 | profile, vector, defines, ccfile, gadget, toggle, SDLLIB/misc, SDLLIB/shape +16 | init, conquer, goptions |
| `msgbox` | Box with a question | browser | 278 | 4 | SDLLIB/gbuffer, gadget, SDLLIB/mouse, dialog, toggle, SDLLIB/font, SDLLIB/timer, SDLLIB/drawbuff +6 | loaddlg, queue, init, scenario, conquer, gamedlg, goptions |
| `msglist` | Messages at the top; the engine adds to them | browser | 401 | 11 | gadget, txtlabel, SDLLIB/mouse, SDLLIB/timer, SDLLIB/font, dialog, link | conquer, house, gscreen, mplayer, display, event, globals, init +1 |
| `netdlg` | Network: dialogs | dropped | 2886 | 20 | vector, defines, list, dialog, gadget, SDLLIB/mouse, msglist, link +24 | conquer, init, queue |
| `nondosstub` | Title picture, focus, PCX reader | browser | 160 | 8 | ccfile, SDLLIB/buffer, SDLLIB/drawbuff, conquer, theme, SDLLIB/audio, SDLLIB/mouse, interpal +5 | WINVQ, conquer, init |
| `noseqcon` | Network. | dropped | 291 | 8 | - | only what is dropped |
| `nullconn` | Modem | dropped | 106 | 7 | - | only what is dropped |
| `nulldlg` | Modem dialogs | dropped | 4990 | 24 | gadget, defines, msgbox, SDLLIB/timer, dialog, list, textbtn, vector +25 | queue, init, conquer, mplayer |
| `nullmgr` | Modem | dropped | 1074 | 43 | msgbox, SDLLIB/gbuffer, dialog, defines, gadget, SDLLIB/font, SDLLIB/mouse, SDLLIB/misc +8 | score, conquer, init, queue, globals |
| `object` | `ObjectClass`: strength, limbo, marking the map, falling, damage, selection | both | 570 | 70 | abstract, heap, vector, display, foot, house, map, techno +17 | techno, building, unit, display +48 |
| `odata` | Overlay types | engine | 665 | 9 | overlay, display, conquer, const, defines, keyframe, mixfile | overlay, building, cell, display, init, iomap, radar, type |
| `options` | Settings of the player, sound and speed | both | 323 | 22 | profile, init, special, ccfile, coord, SDLLIB/shape, conquer, palette +3 | mapsel, visudlg, score, sounddlg, theme, audio, building, gamedlg +14 |
| `overlay` | Walls, tiberium, crates and fences, placed on a cell | engine | 202 | 16 | cell, profile, abstract, heap, vector, SDLLIB/shape, odata, const +2 | building, odata, ioobj, drive, map, ini, scenario |
| `palette` | Palette | browser | 46 | 2 | SDLLIB/palette, SDLLIB/timer, SDLLIB/drawbuff | init, ending, conquer, mapsel, score, scenario, options, intro +4 |
| `phone` | Modem: phone book | dropped | 28 | 8 | - | mplayer |
| `power` | Power bar | browser | 261 | 10 | radar, conquer, gadget, SDLLIB/gbuffer, house, gscreen, sidebar, help +3 | sidebar, building |
| `profile` | The INI reader: `WWGetPrivateProfileString` and its kin | engine | 232 | 6 | defines, support | mplayer, options, display, ini, house, teamtype, base, aircraft +9 |
| `queue` | Order queues. The part for one player is translated; the part for the network is dropped | engine | 2020 | 42 | event, heap, facing, house, techno, mission, SDLLIB/timer, msgbox +15 | display, sidebar, conquer, goptions, globals, init, map, aircraft +7 |
| `radar` | `Map_Cell`, jamming and whether radar is on. The picture goes to the browser side | both | 1050 | 35 | SDLLIB/gbuffer, display, SDLLIB/drawbuff, map, vector, cell, gscreen, gadget +19 | sidebar, power, techno, house, cell, help, map, scenario |
| `radio` | `RadioClass`: talk between two objects | engine | 118 | 10 | mission | building, aircraft, techno, unit, foot, infantry, drive, house +6 |
| `rand` | `Sim_Random` and `Sim_IRandom`: a second generator that only the music asks | engine | 78 | 2 | coord | function, init, mplayer |
| `rawfile` | Operating system files | dropped | 585 | 18 | - | saveload, ccfile, init, adata, bbdata, mouse, mixfile |
| `real` | An older function.h. Nothing includes it | dropped | 586 | not compiled | - | - |
| `region` | Threat per region of 4 by 4 cells | engine | 17 | 9 | - | house, map |
| `reinf` | Reinforcements and air strikes | engine | 333 | 3 | teamtype, techno, team, house, abstract, map, mission, display +10 | trigger, house, building |
| `savedlg` | Header only | dropped | 28 | not compiled | - | - |
| `saveload` | Saved games | engine | 651 | 13 | heap, conquer, ioobj, target, vector, display, base, house +9 | ioobj, iomap, loaddlg |
| `scenario` | Start of a mission, winning, losing, next mission. The boxes with text go to the browser side | both | 368 | 8 | SDLLIB/mouse, conquer, display, msgbox, audio, building, ccfile, palette +35 | conquer, goptions, ini, init, saveload |
| `score` | `ScoreClass`: counters for the score. The screens go to the browser side | both | 1611 | 44 | SDLLIB/gbuffer, SDLLIB/drawbuff, SDLLIB/timer, SDLLIB/wwstd, house, conquer, SDLLIB/font, mixfile +22 | mapsel, intro, ending, scenario, conquer |
| `screen` | Header only | dropped | 18 | not compiled | - | - |
| `scroll` | Scrolling at the edge | browser | 119 | 5 | SDLLIB/gbuffer, SDLLIB/timer, help, SDLLIB/wwstd, gscreen, options, display, face +2 | mouse, saveload |
| `sdata` | Smudge types | engine | 228 | 8 | smudge, conquer, const, defines, keyframe, mixfile | type, bdata, cell, display, init, iomap, smudge |
| `sdlstub` | Window and events of the SDL port | dropped | 123 | 7 | SDLLIB/gbuffer, SDLLIB/mouse, nondosstub, SDLLIB/drawbuff, SDLLIB/misc, SDLLIB/timer, SDLLIB/window, msgbox +3 | init, event, queue, conquer, scenario, keyframe, SDLLIB/window, anim +5 |
| `session` | Header that nothing includes | dropped | 314 | not compiled | - | - |
| `shapebtn` | Button with a picture | browser | 71 | 4 | gadget, toggle, SDLLIB/mouse, keyframe, SDLLIB/drawbuff, conquer, control | sidebar, list, slider, sounddlg |
| `sidebar` | What the player can build and in which factory; a finished object is ordered out here | both | 1459 | 41 | gscreen, conquer, house, gadget, display, shapebtn, radar, super +25 | house, radar, building, cell, tab, trigger, iomap, power +7 |
| `slider` | Slider | browser | 182 | 13 | gauge, gadget, SDLLIB/wwstd, SDLLIB/mouse, coord, control, dialog, link +3 | visudlg, gamedlg, list, sounddlg |
| `smudge` | Craters, scorch marks and the slabs under buildings | engine | 196 | 17 | cell, profile, vector, abstract, heap, SDLLIB/shape, SDLLIB/wwstd, map +1 | building, anim, sdata, ioobj, ini, scenario |
| `sounddlg` | Sound settings | browser | 310 | 6 | list, options, link, slider, theme, SDLLIB/gbuffer, dialog, textbtn +12 | gamedlg |
| `special` | `SpecialClass`: switches of a game; its dialog goes to the browser side | both | 251 | 2 | gadget, toggle, SDLLIB/misc, SDLLIB/mouse, conquer, dialog, gscreen, link +8 | init, options, drive, house, techno, unit, bdata, building +23 |
| `stage` | Animation stage and rate. Many rules wait for a stage | engine | 39 | 10 | - | building, factory, unit, techno, terrain, anim, door, ioobj +3 |
| `startup` | `main`, screen mode, exit | dropped | 482 | 5 | profile, SDLLIB/drawbuff, SDLLIB/timer, SDLLIB/gbuffer, SDLLIB/misc, SDLLIB/audio, SDLLIB/keyboard, SDLLIB/mouse +6 | init, ccfile, conquer, ini, jshell, mixfile, saveload, scenario |
| `stats` | Network: statistics | dropped | 381 | 3 | house, heap, SDLLIB/timer, ccfile, SDLLIB/shape, RA/packet, aircraft, building +7 | conquer, queue |
| `super` | Special weapons: charging and use | engine | 183 | 14 | ftimer, audio, coord | house, trigger, sidebar, cell |
| `support` | C++ for some of the assembly: `Conquer_Build_Fading_Table`, `Fat_Put_Pixel`, `strtrim` | both | 89 | 3 | SDLLIB/gbuffer | radar, profile, display, findpath, jshell |
| `tab` | Tabs at the top and flashing money | browser | 121 | 10 | SDLLIB/gbuffer, sidebar, conquer, credits, dialog, gscreen, SDLLIB/drawbuff, queue +1 | help, display, sidebar, credits, goptions, mouse, radar |
| `tarcom` | `TarComClass`: base of `UnitClass`: aims the turret at the target | engine | 91 | 5 | facing, turret, abstract, drive, foot, techno, audio, const | unit |
| `target` | `TARGET`: kind and number in one integer, and back to object, cell or coordinate | engine | 221 | 30 | heap, abstract | aircraft, building, unit, foot, ioobj, bullet, infantry, event +16 |
| `tcpip` | Network | dropped | 614 | 16 | SDLLIB/wwstd | init, conquer |
| `tdata` | Terrain types | engine | 804 | 7 | terrain, conquer, const, defines, keyframe, mixfile | terrain, display, iomap, type |
| `team` | `TeamClass`: recruiting, moving together, missions of a team | engine | 779 | 27 | foot, teamtype, abstract, heap, techno, ftimer, target, mission +9 | reinf, ioobj, teamtype, aircraft, foot, findpath, house, trigger +7 |
| `teamtype` | Team types: reading from the INI, which team to form next | engine | 459 | 20 | heap, profile, team, house, udata, SDLLIB/shape, aadata, hdata +4 | team, reinf, house, ioobj, trigger, findpath, ini, scenario |
| `techno` | `TechnoClass`: targets, threat, firing, cloaking, repair | both | 1663 | 82 | house, stage, radio, SDLLIB/gbuffer, abstract, map, vector, cargo +30 | building, foot, unit, aircraft, infantry, queue, reinf, drive +23 |
| `template` | Pieces of ground, placed on cells | engine | 179 | 17 | cell, profile, heap, abstract, SDLLIB/shape, vector, SDLLIB/tile, cdata +2 | cdata, ioobj, ini, scenario |
| `terrain` | Trees and blossom trees | both | 388 | 31 | stage, abstract, anim, heap, profile, cell, display, keyframe +11 | tdata, ioobj, radar, infantry, ini, map, scenario, unit |
| `textblit` | Header that nothing includes | dropped | 22 | 1 | - | score |
| `textbtn` | Button with text | browser | 160 | 9 | gadget, SDLLIB/font, toggle, dialog, SDLLIB/drawbuff, SDLLIB/mouse, control | menus, sounddlg, mplayer, expand, gamedlg, msgbox, confdlg, goptions +3 |
| `theme` | Music: list of songs and what plays next | browser | 254 | 17 | SDLLIB/audio, options, ccfile, special | init, conquer, sounddlg, score, nondosstub, mapsel, scenario, event +3 |
| `toggle` | Button that stays down | browser | 71 | 4 | gadget, control, SDLLIB/mouse | goptions, mplayer, visudlg, textbtn, menus, msgbox, sidebar, sounddlg +5 |
| `trigger` | `TriggerClass`: one event and one action; when it fires and what it does; reading from the INI | engine | 778 | 28 | house, heap, super, teamtype, vector, anim, sidebar, profile +10 | house, techno, building, ioobj, display, infantry, terrain, unit +7 |
| `turret` | `TurretClass`: base of `TarComClass`: turret and its reloading | engine | 229 | 11 | facing, drive, coord, foot, techno, defines, ftimer, SDLLIB/wwstd +2 | tarcom, unit, queue |
| `txtlabel` | Line of a message | browser | 40 | 3 | gadget, dialog | msglist |
| `type` | The type classes (`TechnoTypeClass` and heirs), with the static data of each object type | engine | 802 | 37 | sdata, aadata, adata, bbdata, cdata, idata, odata, tdata | techno, building, unit, bdata +49 |
| `udata` | Vehicle types | engine | 1485 | 13 | unit, mixfile, techno, SDLLIB/wwstd, house, building, conquer, heap +8 | house, cell, teamtype, unit, bdata, building, conquer, display +6 |
| `unit` | `UnitClass`: vehicles, harvesters, MCV, transports, gunboats | both | 1990 | 64 | foot, techno, drive, house, abstract, cell, stage, facing +36 | house, building, ini, cell, techno, udata, foot, anim +5 |
| `utracker` | Counts units per house, only for the statistics packet | dropped | 73 | 9 | - | house, techno, building, aircraft, cell, infantry, unit |
| `vector` | `VectorClass`, `DynamicVectorClass`, bit vectors | engine | 399 | 42 | - | display, heap, map, mplayer, base, conquer, drive, house +37 |
| `visudlg` | Picture settings | browser | 312 | 3 | options, slider, gadget, gauge, toggle, link, SDLLIB/gbuffer, SDLLIB/mouse +7 | gamedlg |
| `watcom` | Settings for the Watcom compiler | dropped | 14 | not compiled | - | - |
| `winstub` | Not compiled | dropped | 430 | not compiled | - | - |
| `wwalloc` | Allocation | dropped | 34 | not compiled | - | - |
| `wwfile` | Base class of files | dropped | 28 | 2 | - | saveload, iomap, jshell, base, fuse, ioobj |
| `SDLLIB/audio` | Sound | browser | 611 | 28 | ccfile, SDLLIB/wwstd | mapsel, score, audio, ending, theme, intro, init, conquer +3 |
| `SDLLIB/buffer` | Memory for pictures | browser | 45 | 5 | - | SDLLIB/gbuffer, jshell, SDLLIB/drawbuff, nondosstub, conquer, score |
| `SDLLIB/dipthong` | Text with common pairs of letters packed | formats | 14 | 1 | - | function |
| `SDLLIB/drawbuff` | `GraphicBufferClass` and `GraphicViewPortClass` | browser | 946 | 26 | SDLLIB/gbuffer, RA/2keyfbuf, SDLLIB/buffer, SDLLIB/font, SDLLIB/drawbuff_sdl | score, radar, SDLLIB/gbuffer, mapsel, conquer, globals, dialog, display +40 |
| `SDLLIB/drawbuff_sdl` | The same on SDL | browser | 92 | 7 | SDLLIB/gbuffer, SDLLIB/window | mapsel, interpal, SDLLIB/drawbuff, SDLLIB/gbuffer, SDLLIB/mouse, SDLLIB/palette |
| `SDLLIB/file` | Files, with handles | dropped | 244 | 12 | - | init, loaddlg |
| `SDLLIB/font` | Widths of letters | browser | 132 | 5 | - | score, mapsel, dialog, edit, textbtn, sidebar, SDLLIB/drawbuff, conquer +12 |
| `SDLLIB/gbuffer` | `GraphicBufferClass`: its declaration | browser | 350 | 40 | SDLLIB/drawbuff, SDLLIB/buffer, SDLLIB/drawbuff_sdl, SDLLIB/iconcach | SDLLIB/drawbuff, score, mapsel, radar, init, conquer, scroll, SDLLIB/drawbuff_sdl +38 |
| `SDLLIB/iconcach` | Cache of ground pieces | browser | 164 | 4 | SDLLIB/tile, SDLLIB/gbuffer | SDLLIB/gbuffer, cdata, nondosstub |
| `SDLLIB/iff` | Loading of pictures and unpacking | formats | 64 | 2 | RA/lcwuncmp | jshell |
| `SDLLIB/keyboard` | `WWKeyboardClass`: queue of keys and clicks | browser | 516 | 19 | SDLLIB/mouse, SDLLIB/window | score, init, ending, conquer, jshell, queue, display, findpath +4 |
| `SDLLIB/mem` | Memory | dropped | 37 | 6 | - | keyframe, findpath, SDLLIB/wsa, display, SDLLIB/audio, conquer, intro, radar +5 |
| `SDLLIB/memflag` | Memory | dropped | 38 | 3 | - | keyframe, SDLLIB/wsa, jshell, init, radar, sounddlg, SDLLIB/audio, SDLLIB/iff +4 |
| `SDLLIB/misc` | `IRandom`, `Get_Random_Mask`, `Random`; fading tables; `Delay` | both | 274 | 14 | SDLLIB/drawbuff, SDLLIB/timer | ini, function, init, mplayer, house, score, display, expand +21 |
| `SDLLIB/modemreg` | Modem | dropped | 22 | 8 | - | only what is dropped |
| `SDLLIB/mouse` | Mouse pointer | browser | 263 | 26 | SDLLIB/drawbuff, SDLLIB/shape, SDLLIB/drawbuff_sdl, RA/lcwuncmp | init, scenario, conquer, display, gauge, score, mapsel, intro +33 |
| `SDLLIB/net_select` | Network | dropped | 90 | 5 | - | SDLLIB/window |
| `SDLLIB/palette` | Palette | browser | 9 | 1 | SDLLIB/drawbuff, SDLLIB/drawbuff_sdl, SDLLIB/mouse | palette |
| `SDLLIB/playcd` | Music from the disc | dropped | 38 | 5 | - | conquer, init, globals |
| `SDLLIB/shape` | Drawing of shapes | browser | 76 | 3 | - | mplayer, mouse, SDLLIB/mouse, conquer, options, score, aircraft, building +12 |
| `SDLLIB/tile` | Header of an icon set | formats | 29 | 1 | - | SDLLIB/iconcach, jshell, map, cdata, template |
| `SDLLIB/timer` | `TimerClass`, `CountDownTimerClass`: 60 per second of the clock | both | 163 | 21 | - | score, queue, conquer, init, ending, help, scroll, globals +10 |
| `SDLLIB/wincomm` | Modem | dropped | 244 | 25 | - | only what is dropped |
| `SDLLIB/window` | Windows of text | browser | 52 | 4 | SDLLIB/drawbuff | SDLLIB/drawbuff_sdl, display, SDLLIB/keyboard |
| `SDLLIB/wsa` | Animations in WSA files | formats | 685 | 9 | ccfile, SDLLIB/gbuffer, RA/lcwuncmp, SDLLIB/wwstd | mapsel, score, intro, keyframe |
| `SDLLIB/ww_win` | Windows of text | browser | 37 | 0 | - | - |
| `SDLLIB/wwstd` | Colours and types | both | 70 | 8 | - | score, display, foot, radar, house, drive, queue, audio +32 |
| `WINVQ` | Player of films | formats | 6483 | 63 | RA/lcwuncmp, nondosstub, SDLLIB/drawbuff, SDLLIB/font | intro, init, conquer |
| `port` | C library functions that Watcom had | dropped | 139 | 8 | - | init, mplayer, bdata, conquer, aadata, idata, udata, odata +17 |
<!-- end -->

## Classes

<!-- derived:classes -->
```
AbstractClass  (abstract.h)
  ObjectClass  (object.h)
    AnimClass + StageClass  (anim.h)
    BulletClass + FlyClass + FuseClass  (bullet.h)
    MissionClass  (mission.h)
      RadioClass  (radio.h)
        TechnoClass + FlasherClass + StageClass + CargoClass + DoorClass + CrewClass  (techno.h)
          BuildingClass  (building.h)
          FootClass  (foot.h)
            AircraftClass + FlyClass  (aircraft.h)
            DriveClass  (drive.h)
              TurretClass  (turret.h)
                TarComClass  (tarcom.h)
                  UnitClass  (unit.h)
            InfantryClass  (infantry.h)
    OverlayClass  (overlay.h)
    SmudgeClass  (smudge.h)
    TemplateClass  (template.h)
    TerrainClass + StageClass  (terrain.h)
  TeamClass  (team.h)
AbstractTypeClass  (type.h)
  ObjectTypeClass  (type.h)
    AnimTypeClass  (type.h)
    BulletTypeClass  (type.h)
    OverlayTypeClass  (type.h)
    SmudgeTypeClass  (type.h)
    TechnoTypeClass  (type.h)
      AircraftTypeClass  (type.h)
      BuildingTypeClass  (type.h)
      InfantryTypeClass  (type.h)
      UnitTypeClass  (type.h)
    TemplateTypeClass  (type.h)
    TerrainTypeClass  (type.h)
  TeamTypeClass  (teamtype.h)
BufferClass  (SDLLIB/include/buffer.h)
CargoClass  (cargo.h)
CrewClass  (crew.h)
DoorClass  (door.h)
FixedHeapClass  (heap.h)
  FixedIHeapClass  (heap.h)
    TFixedIHeapClass  (heap.h)
  TFixedHeapClass  (heap.h)
FlasherClass  (flasher.h)
FlyClass  (fly.h)
FuseClass  (fuse.h)
GraphicViewPortClass  (SDLLIB/include/gbuffer.h)
  GraphicBufferClass + BufferClass  (SDLLIB/include/gbuffer.h)
LayerClass  (layer.h)
  LogicClass  (logic.h)
LinkClass  (link.h)
  GadgetClass  (gadget.h)
    ControlClass  (control.h)
      EditClass  (edit.h)
      GaugeClass  (gauge.h)
        SliderClass  (slider.h)
        TriColorGaugeClass  (gauge.h)
      ListClass  (list.h)
        CheckListClass  (cheklist.h)
        ColorListClass  (colrlist.h)
        EListClass  (expand.cpp)
        MusicListClass  (sounddlg.cpp)
      ToggleClass  (toggle.h)
        CheckBoxClass  (checkbox.h)
        ShapeButtonClass  (shapebtn.h)
        TextButtonClass  (textbtn.h)
    TextLabelClass  (txtlabel.h)
  MixFileClass  (mixfile.h)
OptionsClass  (options.h)
  GameOptionsClass  (goptions.h)
ScoreAnimClass  (score.h)
  MultiStagePrintClass  (score.h)
  ScoreCredsClass  (score.h)
  ScorePrintClass  (score.h)
  ScoreScaleClass  (score.h)
  ScoreTimeClass  (score.h)
StageClass  (stage.h)
  FactoryClass  (factory.h)
TimerClass  (SDLLIB/include/timer.h)
  CountDownTimerClass  (SDLLIB/include/timer.h)
```

Without a base and without heirs: AUDHeaderType, BaseClass, BaseNodeClass, BitmapClass, BooleanVectorClass, BoxStyleType, CCMessageBox, CellClass, ChannelState, CompHeaderType, ConfirmationClass, CreditClass, DoInfoStruct, DoStruct, DynamicVectorClass, EventClass, FacingClass, Fame, FileEntryClass, GameControlsClass, GlobalPacketType, GroundType, HouseClass, HouseTypeClass, IControl_Type, IControl_Type_Old, InfantryAnim, InitClass, KeyFrameHeaderType, Keyboard, LoadOptionsClass, MPlayerScoreType, MessageListClass, NewConfigType, NoInitClass, NodeNameTag, PathType, QueueClass, RegionClass, ScoreClass, SerialPacketType, SerialSettingsType, ShapeBlock_Type, ShapeHeaderType, Shape_Type, SoundControlsClass, SpecialClass, SuperClass, SurfaceMonitorClass, SysAnimHeaderType, TCountDownTimerClass, TLucentType, TPoint2D, TeamMissionTag, TheaterDataType, ThemeClass, TrapObjectType, TriggerClass, VectorClass, VisualControlsClass, WSA_FileHeaderType, WWKeyboardClass, WWMouseClass, WarheadTypeClass, WeaponTypeClass, WinTimerClass, countrylist, gdistats, nodstats, tIconSetType, tShapeHeaderType.
<!-- end -->

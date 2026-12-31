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

// Not part of the original. Starts a mission without menus, gives it orders from a file and writes its record.
// The record's format is in judge/format.ts. Everything here only reads the game, except the orders and -fault.

#include "function.h"
#include "judge.h"
#include <SDL.h>
#include <dirent.h>
#include <limits.h>
#include <sys/stat.h>
#include <unistd.h>
#include <utime.h>
#include <algorithm>
#include <fstream>
#include <iterator>
#include <string>
#include <type_traits>
#include <vector>

extern uint32_t RandNext;
extern "C" long RandNumb;
extern int SimRandIndex;

static char const *Mission = "SCG01EA";
static char const *Skirmish;				// side, colour, credits, bases, tiberium, crates, units, level, computers, as the dialog of a new network game leaves them
static int Level = 1;						// 0 easy, 1 normal, 2 hard
static int Ticks = 5000;
int Judge_Now = -1;						// the tick of the run. Frame is another one behind a game that was loaded
static int DetailTick = -2, DetailLast = -2;
static int DetailCell = -1;				// the one cell that is watched
static int FaultTick = -2;
static std::string Playback;				// what is in the file of -playback
static std::vector<std::vector<TARGET>> Selected;	// and what it has selected in each frame
static std::vector<std::string> Fault;		// "draw", or KIND id
static std::string Folder;					// where the game runs, with links to the data
static FILE *Record;
static FILE *Detail;
static FILE *Given;						// what came of the clicks

static int Draws;							// steps of rand() since the last tick was written
static std::string Events;
static bool Watching;						// Main_Loop is inside the tick that -detail names

struct OrderType {
	int Tick;
	std::vector<std::string> Word;
};
static std::vector<OrderType> Orders;
static int Next = -1;						// the order NEXT was given in this tick: the country on the map, from 0
static int Again = -1;						// or AGAIN: 1 to play the lost mission once more, 0 not to

// The files of a folder
static std::vector<std::string> Files(std::string const &folder)
{
	std::vector<std::string> names;
	DIR *dir = opendir(folder.c_str());
	while (dirent *entry = dir ? readdir(dir) : NULL) {
		if (entry->d_name[0] != '.') names.push_back(entry->d_name);
	}
	if (dir) closedir(dir);
	std::sort(names.begin(), names.end());
	return(names);
}

static void Finish(int code)
{
	if (Record) fclose(Record);
	if (Detail) fclose(Detail);
	if (Given) fclose(Given);
	fflush(stdout);
	if (!Folder.empty()) {
		for (std::string const &name : Files(Folder)) unlink((Folder + "/" + name).c_str());
		rmdir(Folder.c_str());
	}
	_exit(code);
}

static void Fail(char const *why, char const *what)
{
	fprintf(stderr, "judge: %s: %s (%s, tick %d)\n", why, what ? what : "", Mission, Judge_Now);
	Finish(3);
}


/*
**	What is recorded of each object. A field has the name that it has in the C++, with the class in front when it comes from another base than the first:
**	Cargo.Quantity. The port reads its fields by the same names. GET takes a member, BASE a member of another base, COUNT a counter that goes down by one in
**	each tick, and FIELD a name and what it is. Each Read() runs with Names to learn the fields, and then with Values, which alone looks at the object.
*/

struct Names {
	std::vector<std::string> List;
	template<class T> void operator()(std::string const &name, T const &) {List.push_back(name);}
};

struct Values {
	int *At;
	template<class T> void operator()(char const *, T const &get) {*At++ = get();}
};

#define FIELD(name, what) row(name, [&]() -> int {return(Value(what));})
#define GET(member) FIELD(#member, o->member)
#define BASE(name, member) FIELD(#name "." #member, o->member)
// The frame at which it runs out, so that it stands still while it counts
#define COUNT(name, member) FIELD(name, o->member ? (int)Frame + (int)o->member : 0)

template<class T> static typename std::enable_if<!std::is_pointer<T>::value && !std::is_class<T>::value, int>::type Value(T value) {return((int)value);}
static int Value(TCountDownTimerClass const &timer)
{
	int left = timer.Time();
	return(left ? (int)Frame + left : 0);
}

template<class T> static int Place(TFixedIHeapClass<T> const &heap, void const *object)
{
	long const at = (char const *)object - (char const *)heap.Buffer;
	return(object && at >= 0 && at < (long)heap.TotalCount * heap.Size ? at / heap.Size : -1);
}

// Which object it is, as a TARGET. It may be gone, so nothing in it is read. -1 is one outside the heaps, 0 none
static int Value(ObjectClass const *object)
{
	int id;
	if (!object) return(TARGET_NONE);
	if ((id = Place(Units, object)) >= 0) return(Build_Target(KIND_UNIT, id));
	if ((id = Place(Infantry, object)) >= 0) return(Build_Target(KIND_INFANTRY, id));
	if ((id = Place(Buildings, object)) >= 0) return(Build_Target(KIND_BUILDING, id));
	if ((id = Place(Aircraft, object)) >= 0) return(Build_Target(KIND_AIRCRAFT, id));
	if ((id = Place(Terrains, object)) >= 0) return(Build_Target(KIND_TERRAIN, id));
	if ((id = Place(Anims, object)) >= 0) return(Build_Target(KIND_ANIMATION, id));
	if ((id = Place(Bullets, object)) >= 0) return(Build_Target(KIND_BULLET, id));
	return(-1);
}

static int const KIND_FACTORY = 15;		// the game has none for it
static int Value(TriggerClass const *trigger) {return(trigger ? Build_Target(KIND_TRIGGER, Place(Triggers, trigger)) : TARGET_NONE);}
static int Value(TeamClass const *team) {return(team ? Build_Target(KIND_TEAM, Place(Teams, team)) : TARGET_NONE);}
static int Value(TeamTypeClass const *type) {return(type ? Build_Target(KIND_TEAMTYPE, Place(TeamTypes, type)) : TARGET_NONE);}
static int Value(FactoryClass const *factory) {return(factory ? Build_Target((KindType)KIND_FACTORY, Place(Factories, factory)) : TARGET_NONE);}

// And these the number of the type
static int Value(HouseTypeClass const *type) {return(type ? type->House : HOUSE_NONE);}
static int Value(HouseClass const *house) {return(house ? house->Class->House : HOUSE_NONE);}
template<class T> static int Type(T const *type) {return(type ? type->Type : -1);}

// Many numbers as one, for what differs seldom and is too long to be written
template<class T> static int Hash(T const *list, int count)
{
	uint32_t hash = 0;
	for (int i = 0; i < count; i++) hash = hash * 31 + (uint32_t)Value(list[i]);
	return((int)hash);
}

template<class R> static void Read_Stage(StageClass *o, R &row)
{
	BASE(Stage, Stage); COUNT("Stage.StageTimer", StageTimer); BASE(Stage, Rate);
}

template<class R, class T> static void Read_Object(T *o, R &row)
{
	FIELD("Class", Type(o->Class));
	GET(Coord); GET(Strength); GET(IsInLimbo); GET(IsDown); GET(IsToDisplay); GET(IsToDamage); GET(IsSelected); GET(IsAnimAttached); GET(Next); GET(Trigger);
}

template<class R, class T> static void Read_Techno(T *o, R &row)
{
	Read_Object(o, row);
	GET(House); GET(Mission); GET(SuspendedMission); GET(MissionQueue); GET(Status); FIELD("Timer", o->MissionClass::Timer); GET(LastMessage); GET(Radio);
	GET(IsTickedOff); GET(IsCloakable); GET(IsLeader); GET(IsALoaner); GET(IsLocked); GET(IsInRecoilState); GET(IsTethered); GET(IsOwnedByPlayer);
	GET(IsDiscoveredByPlayer); GET(IsDiscoveredByComputer); GET(IsALemon); GET(IsSecondShot);
	GET(Cloak); GET(CloakingDevice.Stage); COUNT("CloakingDevice.StageTimer", CloakingDevice.StageTimer); GET(CloakingDevice.Rate);
	GET(TarCom); GET(SuspendedTarCom); GET(PrimaryFacing.CurrentFacing); GET(PrimaryFacing.DesiredFacing);
	COUNT("Arm", Arm); GET(Ammo); GET(PurchasePrice); BASE(Flasher, FlashCount); BASE(Cargo, Quantity); BASE(Cargo, CargoHold); BASE(Crew, Kills);
	BASE(Door, State); BASE(Door, Stages); BASE(Door, Control.Stage); COUNT("Door.Control.StageTimer", Control.StageTimer); BASE(Door, Control.Rate);
	Read_Stage(o, row);
}

template<class R, class T> static void Read_Foot(T *o, R &row)
{
	Read_Techno(o, row);
	GET(IsInitiated); GET(IsNewNavCom); GET(IsPlanningToLook); GET(IsDeploying); GET(IsFiring); GET(IsRotating); GET(IsDriving); GET(IsUnloading);
	GET(Speed); GET(ArchiveTarget); GET(NavCom); GET(SuspendedNavCom); GET(Team); GET(Group); GET(Member);
	GET(Path[0]); GET(Path[1]); GET(Path[2]); GET(Path[3]); GET(Path[4]); GET(Path[5]); GET(Path[6]); GET(Path[7]); GET(Path[8]);
	GET(PathDelay); GET(TryTryAgain); GET(BaseAttackTimer); GET(HeadToCoord);
}

template<class R> static void Read(AircraftClass *o, R &row)
{
	Read_Foot(o, row);
	GET(SecondaryFacing.CurrentFacing); GET(SecondaryFacing.DesiredFacing); GET(IsLanding); GET(IsTakingOff); GET(IsHoming); GET(IsHovering);
	GET(Altitude); GET(SightTimer); GET(AttacksRemaining); BASE(Fly, SpeedAccum); BASE(Fly, SpeedAdd);
}

template<class R> static void Read(AnimClass *o, R &row)
{
	Read_Object(o, row);
	Read_Stage((StageClass *)o, row);
	GET(Object); GET(Owner); GET(Loops); GET(IsToDelete); GET(IsBrandNew); GET(IsAlternate); GET(IsInvisible); COUNT("Delay", Delay); GET(Accum);
}

template<class R> static void Read(BuildingClass *o, R &row)
{
	Read_Techno(o, row);
	GET(Factory); GET(ActLike); GET(IsReadyToCommence); GET(IsRepairing); GET(IsWrenchVisible); GET(IsGoingToBlow); GET(IsSurvivorless); GET(IsCharging);
	GET(IsCharged); GET(IsCaptured); GET(CountDown); GET(BState); GET(QueueBState); GET(WhoLastHurtMe); GET(WhomToRepay); GET(LastStrength); GET(PlacementDelay);
}

template<class R> static void Read(BulletClass *o, R &row)
{
	Read_Object(o, row);
	GET(Payback); GET(PrimaryFacing.CurrentFacing); GET(PrimaryFacing.DesiredFacing); GET(IsInaccurate); GET(IsToAnimate); GET(Altitude); GET(Riser);
	GET(TarCom); GET(IsLocked); BASE(Fly, SpeedAccum); BASE(Fly, SpeedAdd); COUNT("Fuse.Timer", Timer); COUNT("Fuse.Arming", Arming); BASE(Fuse, HeadTo);
	BASE(Fuse, Proximity);
}

template<class R> static void Read(InfantryClass *o, R &row)
{
	Read_Foot(o, row);
	GET(Doing); GET(Comment); GET(IsTechnician); GET(IsStoked); GET(IsProne); GET(IsBoxing); GET(Fear);
}

template<class R> static void Read(TerrainClass *o, R &row)
{
	Read_Object(o, row);
	Read_Stage(o, row);
	GET(IsOnFire); GET(IsCrumbling); GET(IsBlossoming); GET(IsBarnacled); GET(IsSporing);
}

template<class R> static void Read(UnitClass *o, R &row)
{
	Read_Foot(o, row);
	GET(Tiberium); GET(IsHarvesting); GET(IsReturning); GET(IsTurretLockedDown); GET(IsOnShortTrack); GET(SpeedAccum); GET(TrackNumber); GET(TrackIndex);
	GET(Reload); GET(SecondaryFacing.CurrentFacing); GET(SecondaryFacing.DesiredFacing); GET(Flagged);
}

template<class R> static void Read(FactoryClass *o, R &row)
{
	Read_Stage((StageClass *)o, row);
	GET(House); GET(Object); GET(SpecialItem); GET(IsSuspended); GET(IsDifferent); GET(Balance); GET(OriginalBalance);
}

template<class R> static void Read(TeamClass *o, R &row)
{
	GET(Class); GET(House); GET(IsForcedActive); GET(IsHasBeen); GET(IsFullStrength); GET(IsUnderStrength); GET(IsReforming); GET(IsLagging); GET(IsAltered);
	GET(IsMoving); GET(IsNextMission); GET(Suspended); GET(Center); GET(ObjectiveCenter); GET(MissionTarget); GET(Target); GET(Total); GET(Risk);
	GET(SuspendTimer); GET(CurrentMission); GET(TimeOut); GET(Member);
	GET(Quantity[0]); GET(Quantity[1]); GET(Quantity[2]); GET(Quantity[3]); GET(Quantity[4]);
}

template<class R> static void Read(TeamTypeClass *o, R &row)
{
	GET(IsRoundAbout); GET(IsLearning); GET(IsSuicide); GET(IsAutocreate); GET(IsMercenary); GET(IsPrebuilt); GET(IsReinforcable); GET(IsTransient);
	GET(RecruitPriority); GET(InitNum); GET(MaxAllowed); GET(Fear); GET(House); GET(MissionCount); GET(ClassCount);
	FIELD("Number", TeamClass::Number[TeamTypes.ID(o)]); FIELD("Success", TeamClass::Success[TeamTypes.ID(o)]);
}

template<class R> static void Read(TriggerClass *o, R &row)
{
	GET(Team); GET(IsPersistant); GET(AttachCount); GET(Event); GET(Action); GET(House); GET(Data); GET(DataCopy);
}

#define SUPER(weapon) GET(weapon.IsPresent); GET(weapon.IsOneTime); GET(weapon.IsReady); GET(weapon.IsSuspended); GET(weapon.Control); \
	GET(weapon.OldStage); GET(weapon.SuspendTime); GET(weapon.RechargeTime)

template<class R> static void Read(HouseClass *o, R &row)
{
	GET(Class); GET(ActLike); GET(IsActive); GET(IsHuman); GET(IsStarted); GET(IsAlerted); GET(IsDiscovered); GET(IsMaxedOut); GET(IsDefeated); GET(IsToDie);
	GET(IsToWin); GET(IsToLose); GET(IsCivEvacuated); GET(IsRecalcNeeded); GET(IsVisionary); GET(IsAirstrikePending); GET(NukePieces); GET(IsFreeHarvester);
	GET(FreeHarvester); SUPER(IonCannon); SUPER(AirStrike); SUPER(NukeStrike); GET(JustBuilt); GET(Blockage); GET(AlertTime); GET(BorrowedTime);
	GET(BScan); GET(ActiveBScan); GET(NewBScan); GET(NewActiveBScan); GET(UScan); GET(ActiveUScan); GET(NewUScan); GET(NewActiveUScan);
	GET(IScan); GET(ActiveIScan); GET(NewIScan); GET(NewActiveIScan); GET(AScan); GET(ActiveAScan); GET(NewAScan); GET(NewActiveAScan);
	GET(CreditsSpent); GET(HarvestedCredits); GET(CurUnits); GET(CurBuildings); GET(MaxUnit); GET(MaxBuilding); GET(Tiberium); GET(Credits);
	GET(InitialCredits); GET(Capacity); GET(Resigned); GET(IGaveUp); GET(AircraftFactories); GET(InfantryFactories); GET(UnitFactories);
	GET(BuildingFactories); GET(SpecialFactories); GET(Power); GET(Drain); GET(Edge); GET(AircraftFactory); GET(InfantryFactory); GET(UnitFactory);
	GET(BuildingFactory); GET(SpecialFactory); GET(FlagLocation); GET(FlagHome); GET(RemapColor); FIELD("UnitsKilled", Hash(o->UnitsKilled, HOUSE_COUNT));
	GET(UnitsLost); FIELD("BuildingsKilled", Hash(o->BuildingsKilled, HOUSE_COUNT)); GET(BuildingsLost); GET(WhoLastHurtMe);
	FIELD("Regions", Hash(&o->Regions[0].Threat, MAP_TOTAL_REGIONS)); GET(BlitzTime); GET(NukeDest); GET(Allies); GET(DamageTime); GET(TeamTime);
	GET(TriggerTime); GET(SpeakAttackDelay); GET(SpeakPowerDelay); GET(SpeakMoneyDelay); GET(SpeakMaxedDelay);
	FIELD("HouseTriggers", HouseTriggers[o->Class->House].Count() ? Hash(&HouseTriggers[o->Class->House][0], HouseTriggers[o->Class->House].Count()) : 0);
}

template<class R> static void Read(CellClass *o, R &row)
{
	GET(TType); GET(TIcon); GET(Overlay); GET(OverlayData); GET(Smudge); GET(SmudgeData); GET(Land); GET(Owner); GET(InfType); GET(IsMapped); GET(IsVisible);
	GET(IsTrigger); GET(IsWaypoint); GET(IsFlagged); FIELD("Flag", o->Flag.Composite); GET(OccupierPtr); GET(Overlapper[0]); GET(Overlapper[1]); GET(Overlapper[2]);
}

template<class R> static void Read(BaseNodeClass *o, R &row)
{
	GET(Type); GET(Coord);
}

template<class R> static void Read(MouseClass *o, R &row)
{
	FIELD("PlayerPtr", PlayerPtr); FIELD("GameSpeed", Options.GameSpeed); FIELD("Special", *(uint32_t const *)&Special); FIELD("BuildLevel", BuildLevel);
	FIELD("ScenarioInit", ScenarioInit); FIELD("EndCountDown", EndCountDown); FIELD("CrateCount", CrateCount); FIELD("CrateTimer", CrateTimer);
	FIELD("CrateMaker", CrateMaker); FIELD("SabotagedType", SabotagedType); FIELD("TempleIoned", TempleIoned);
	FIELD("MPlayerBlitz", MPlayerBlitz); FIELD("MPlayerCount", MPlayerCount); FIELD("MPlayerMaxAhead", MPlayerMaxAhead); FIELD("MPlayerObiWan", MPlayerObiWan);
	FIELD("Wins", MPlayerScore[0].Wins); FIELD("Kills", MPlayerScore[0].Kills[0]); FIELD("Overlays", Overlays.Count()); FIELD("Smudges", Smudges.Count()); FIELD("Templates", Templates.Count());
	GET(TotalValue); GET(TiberiumScan); GET(IsForwardScan); FIELD("TiberiumGrowth", Hash(o->TiberiumGrowth, o->TiberiumGrowthCount)); GET(TiberiumGrowthCount);
	FIELD("TiberiumSpread", Hash(o->TiberiumSpread, o->TiberiumSpreadCount)); GET(TiberiumSpreadCount); GET(TacticalCoord);
	FIELD("NKilled", Score.NKilled); FIELD("GKilled", Score.GKilled); FIELD("CKilled", Score.CKilled); FIELD("NBKilled", Score.NBKilled);
	FIELD("GBKilled", Score.GBKilled); FIELD("CBKilled", Score.CBKilled); FIELD("NHarvested", Score.NHarvested); FIELD("GHarvested", Score.GHarvested);
	FIELD("CHarvested", Score.CHarvested); FIELD("Began", Frame - Score.ElapsedTime / 4); FIELD("Frame", Frame - Judge_Now);
}

struct KindInfo {
	char const *Name;
	FixedIHeapClass *Heap;					// NULL for what is no heap
	int Slots;								// or how many there are, from 0
	void (*Learn)(Names &row);				// NULL for a list, which has no fields
	void (*Read)(void *object, Values &row);
	std::vector<std::string> Field;
	std::vector<int> Last;					// what was last seen in each slot, a row of Field.size()
	std::vector<char> Seen;
	std::vector<int> Order;					// the slots in use, in the order in which the game goes through them. A list: its TARGETs
	std::vector<char> Memory;				// -detail: what the slots looked like, so that only what changed is read again
};

#define KIND(name, heap, slots, T) {name, heap, slots, [](Names &row) {Read((T *)NULL, row);}, [](void *object, Values &row) {Read((T *)object, row);}}
#define LIST(name) {name, NULL, 0, NULL, NULL}

static KindInfo Kinds[] = {
	KIND("GAME", NULL, 1, MouseClass),
	KIND("NODE", NULL, 0, BaseNodeClass),
	KIND("HOUSE", &Houses, 0, HouseClass),
	KIND("TEAMTYPE", &TeamTypes, 0, TeamTypeClass),
	KIND("TRIGGER", &Triggers, 0, TriggerClass),
	KIND("TEAM", &Teams, 0, TeamClass),
	KIND("FACTORY", &Factories, 0, FactoryClass),
	KIND("BUILDING", &Buildings, 0, BuildingClass),
	KIND("UNIT", &Units, 0, UnitClass),
	KIND("INFANTRY", &Infantry, 0, InfantryClass),
	KIND("AIRCRAFT", &Aircraft, 0, AircraftClass),
	KIND("BULLET", &Bullets, 0, BulletClass),
	KIND("ANIM", &Anims, 0, AnimClass),
	KIND("TERRAIN", &Terrains, 0, TerrainClass),
	KIND("CELL", NULL, MAP_CELL_TOTAL, CellClass),
	LIST("LOGIC"),							// the objects in the order in which they act
	LIST("GROUND"), LIST("AIR"), LIST("TOP"),	// the layers of the map
	LIST("SELECTED"),
	LIST("LEFT"), LIST("RIGHT"),				// the sidebar: BuildableType * 256 + BuildableID
};
enum {AT_GAME, AT_NODE, AT_HOUSE, AT_TEAMTYPE, AT_CELL = 14, AT_LOGIC, AT_GROUND, AT_AIR, AT_TOP, AT_SELECTED, AT_LEFT, AT_RIGHT};

static void Get_Ready(void)
{
	for (KindInfo &kind : Kinds) {
		if (!kind.Learn) continue;
		if (kind.Heap) kind.Slots = kind.Heap->TotalCount;
		if (&kind == &Kinds[AT_NODE]) kind.Slots = Base.Nodes.Count();
		Names names;
		kind.Learn(names);
		kind.Field = names.List;
		kind.Last.resize(kind.Slots * kind.Field.size());
		kind.Seen.resize(kind.Slots);
	}
}

template<class T> static void Take(DynamicVectorClass<T *> const &from, std::vector<int> &order)
{
	for (int i = 0; i < from.Count(); i++) order.push_back(Value(from[i]));
}

static void In_Use(KindInfo const &kind, std::vector<int> &order)
{
	order.clear();
	int const list = &kind - Kinds;
	if (kind.Heap) {
		DynamicVectorClass<void *> const &active = kind.Heap->ActivePointers;	// not Count(), which is ahead of it for a moment
		for (int i = 0; i < active.Count(); i++) order.push_back(kind.Heap->ID(active[i]));
	} else if (list == AT_LOGIC) Take(Logic, order);
	else if (list >= AT_GROUND && list <= AT_TOP) Take(Map.Layer[LAYER_GROUND + list - AT_GROUND], order);
	else if (list == AT_SELECTED) Take(CurrentObject, order);
	else if (list == AT_LEFT || list == AT_RIGHT) {
		SidebarClass::StripClass const &strip = Map.Column[list - AT_LEFT];
		for (int i = 0; i < strip.BuildableCount; i++) order.push_back(strip.Buildables[i].BuildableType * 256 + strip.Buildables[i].BuildableID);
	}
}

static void *Slot(KindInfo const &kind, int id)
{
	if (kind.Heap) return((*kind.Heap)[id]);
	if (&kind == &Kinds[AT_CELL]) return(&Map[(CELL)id]);
	return(&kind == &Kinds[AT_NODE] ? (void *)&Base.Nodes[id] : &Map);
}


/*
**	The record.
*/

static int const MAX_FIELDS = 200;

static void Read_Row(KindInfo &kind, int id, int *to)
{
	Values row = {to};
	kind.Read(Slot(kind, id), row);
}

static void Write_Row(KindInfo &kind, int id)
{
	int now[MAX_FIELDS];
	int const count = kind.Field.size();
	int *last = &kind.Last[id * count];
	Read_Row(kind, id, now);
	bool const first = !kind.Seen[id];
	if (!first && memcmp(now, last, count * sizeof(int)) == 0) return;
	fprintf(Record, "%s %d", kind.Name, id);
	for (int i = 0; i < count; i++) {
		if (first || now[i] != last[i]) fprintf(Record, " %s=%d", kind.Field[i].c_str(), now[i]);
		last[i] = now[i];
	}
	fputc('\n', Record);
	kind.Seen[id] = true;
}

static void Write_Order(KindInfo &kind)
{
	std::vector<int> now;
	In_Use(kind, now);
	std::vector<int> const &old = kind.Order;
	size_t from = 0;
	while (from < now.size() && from < old.size() && now[from] == old[from]) from++;
	size_t same = 0;
	while (same < now.size() - from && same < old.size() - from && now[now.size() - 1 - same] == old[old.size() - 1 - same]) same++;
	if (from + same < now.size() || from + same < old.size()) {
		fprintf(Record, "%s order %d %d", kind.Name, (int)from, (int)(old.size() - from - same));
		for (size_t i = from; i < now.size() - same; i++) fprintf(Record, " %d", now[i]);
		fputc('\n', Record);
	}
	kind.Order.swap(now);
}

static void Write_Tick(int tick)
{
	// Another mission has another list of buildings for its base
	KindInfo &nodes = Kinds[AT_NODE];
	nodes.Slots = Base.Nodes.Count();
	if (nodes.Seen.size() < (size_t)nodes.Slots) {
		nodes.Seen.resize(nodes.Slots);
		nodes.Last.resize(nodes.Slots * nodes.Field.size());
	}
	fprintf(Record, "tick %d %d %d %d %d\n", tick, (int)RandNext, Draws, (int)RandNumb, SimRandIndex);
	Draws = 0;
	fputs(Events.c_str(), Record);
	Events.clear();
	for (KindInfo &kind : Kinds) {
		if (kind.Slots == 0 || kind.Heap) Write_Order(kind);
		if (kind.Heap) for (int id : kind.Order) Write_Row(kind, id);
		else for (int id = 0; id < kind.Slots; id++) Write_Row(kind, id);
	}
}

static void Write_Start(void)
{
	fprintf(Record, "record 1\nmission %s\nseed %d\ndifficulty %d\nticks %d\norders %d\n", Mission, CustomSeed, Level, Ticks, (int)Orders.size());
	if (Skirmish) fprintf(Record, "skirmish %s\n", Skirmish);
	for (KindInfo &kind : Kinds) {
		fprintf(Record, "fields %s", kind.Name);
		for (std::string const &field : kind.Field) fprintf(Record, " %s", field.c_str());
		fputc('\n', Record);
	}
	Write_Tick(-1);
}


/*
**	The detailed log of one tick. In a build with -finstrument-functions every function reports itself, so each change
**	of a recorded field can be put down to the function that made it: the one that was running when it changed.
*/

static void *Stack[10000];
static int Depth;
static bool Busy;

static void Write_Stack(void)
{
	fputs(" |", Detail);
	for (int i = Depth - 1; i >= 0 && i >= Depth - 24; i--) fprintf(Detail, " %lx", (unsigned long)Stack[i]);
	fputc('\n', Detail);
}

static void Look_At(KindInfo &kind, int id, bool write)
{
	// GAME, HOUSE and TEAMTYPE show what lies outside of the object too, and of the others only those that changed are read
	if (kind.Heap && &kind != &Kinds[AT_HOUSE] && &kind != &Kinds[AT_TEAMTYPE]) {
		if (kind.Memory.empty()) kind.Memory.resize(kind.Slots * kind.Heap->Size);
		char *memory = &kind.Memory[id * kind.Heap->Size];
		if (write && memcmp(memory, Slot(kind, id), kind.Heap->Size) == 0) return;
		memcpy(memory, Slot(kind, id), kind.Heap->Size);
	}
	int const count = kind.Field.size();
	int value[MAX_FIELDS];
	int *last = &kind.Last[id * count];
	Read_Row(kind, id, value);
	if (memcmp(value, last, count * sizeof(int)) == 0) return;
	for (int i = 0; i < count; i++) {
		if (value[i] == last[i]) continue;
		if (write) { fprintf(Detail, "write %s %d %s %d %d", kind.Name, id, kind.Field[i].c_str(), last[i], value[i]); Write_Stack(); }
		last[i] = value[i];
	}
}

// The objects that are in a list and not in the other one
static void Tell_Missing(char const *what, KindInfo const &kind, std::vector<int> const &list, std::vector<int> const &other)
{
	for (int id : list) {
		if (std::find(other.begin(), other.end(), id) == other.end()) { fprintf(Detail, "%s %s %d", what, kind.Name, id); Write_Stack(); }
	}
}

static void Look(bool write)
{
	static std::vector<int> _now;
	for (KindInfo &kind : Kinds) {
		if (kind.Slots == 0 || kind.Heap) {
			In_Use(kind, _now);
			if (_now != kind.Order) {
				if (write) {
					Tell_Missing("new", kind, _now, kind.Order);
					Tell_Missing("gone", kind, kind.Order, _now);
					if (_now.size() == kind.Order.size()) { fprintf(Detail, "order %s", kind.Name); Write_Stack(); }
				}
				kind.Order = _now;
			}
		}
		if (kind.Heap) for (int id : kind.Order) Look_At(kind, id, write);
		else if (&kind != &Kinds[AT_CELL]) for (int id = 0; id < kind.Slots; id++) Look_At(kind, id, write);
		else if (DetailCell >= 0) Look_At(kind, DetailCell, write);
	}
}

extern "C" __attribute__((no_instrument_function)) void __cyg_profile_func_enter(void *function, void *)
{
	if (Watching && !Busy) { Busy = true; Look(true); Busy = false; }
	if (!Busy) Stack[Depth++] = function;
}

extern "C" __attribute__((no_instrument_function)) void __cyg_profile_func_exit(void *, void *)
{
	if (Busy) return;
	if (Watching) { Busy = true; Look(true); Busy = false; }
	Depth--;
}

static void Write_Event(char const *format, int a, int b = 0, int c = 0)
{
	Busy = true;
	fprintf(Detail, format, a, b, c);
	Write_Stack();
	Busy = false;
}


/*
**	What the game calls.
*/

void Judge_Draw(int generator, long state)
{
	if (generator == 0) Draws++;
	if (Watching) Write_Event("draw %d %d", generator, (int)state);
}

void Judge_Pick(int minval, int maxval, int result)
{
	if (Watching) Write_Event("pick %d %d %d", minval, maxval, result);
}

void Judge_Spring(TriggerClass const *trigger)
{
	char line[100];
	sprintf(line, "event spring %d %.4s\n", Triggers.ID(trigger), trigger->Get_Name());
	Events += line;
	if (Watching) Write_Event("spring %d", Triggers.ID(trigger));
}

static bool Dialogs;						// -dialogs: what the player asks for opens
void Judge_Message(char const *text)
{
	if (!Dialogs && !Judge_Between()) Fail("a message box asks", text);
}


static int Number(std::string const &word)
{
	char *end;
	long number = strtol(word.c_str(), &end, 0);
	if (*end || end == word.c_str()) Fail("an order has no number", word.c_str());
	return(number);
}

// A target is its number, or KIND:id as in UNIT:3 or CELL:1234
static TARGET Target(std::string const &word)
{
	static struct { char const *Name; KindType Kind; } const _kinds[] = {
		{"CELL", KIND_CELL}, {"UNIT", KIND_UNIT}, {"INFANTRY", KIND_INFANTRY}, {"BUILDING", KIND_BUILDING}, {"TERRAIN", KIND_TERRAIN}, {"AIRCRAFT", KIND_AIRCRAFT}
	};
	size_t colon = word.find(':');
	if (colon == std::string::npos) return(Number(word));
	for (auto const &kind : _kinds) {
		if (word.compare(0, colon, kind.Name) == 0) return(Build_Target(kind.Kind, Number(word.substr(colon + 1))));
	}
	Fail("an order has an unknown target", word.c_str());
	return(TARGET_NONE);
}

static EventClass Event(std::vector<std::string> const &w)
{
	EventClass::EventType type = EventClass::EMPTY;
	for (int i = 0; i < EventClass::FRAMESYNC; i++) {		// those behind it are for the network
		if (w[0] == EventClass::EventNames[i]) type = (EventClass::EventType)i;
	}
	size_t words = 2;
	switch (type) {
		case EventClass::MEGAMISSION: words = 5; break;
		case EventClass::ANIMATION: words = 4; break;
		case EventClass::PRODUCE: case EventClass::PLACE: case EventClass::SPECIAL_PLACE: words = 3; break;
		case EventClass::DESTRUCT: case EventClass::DEPLOY: case EventClass::OPTIONS: case EventClass::EXIT: words = 1; break;
		default: break;
	}
	if (w.size() != words) Fail("an order has the wrong number of values", w[0].c_str());
	switch (type) {
		case EventClass::MEGAMISSION:
			return(EventClass(Target(w[1]), (MissionType)Number(w[2]), Target(w[3]), Target(w[4])));
		case EventClass::IDLE: case EventClass::SCATTER: case EventClass::PRIMARY: case EventClass::REPAIR: case EventClass::SELL:
			return(EventClass(type, Target(w[1])));
		case EventClass::ALLY: case EventClass::GAMESPEED:
			return(EventClass(type, Number(w[1])));
		case EventClass::PRODUCE:
			return(EventClass(type, (RTTIType)Number(w[1]), Number(w[2])));
		case EventClass::SUSPEND: case EventClass::ABANDON:
			return(EventClass(type, (RTTIType)Number(w[1]), 0));
		case EventClass::PLACE:
			return(EventClass(type, (RTTIType)Number(w[1]), (CELL)Number(w[2])));
		case EventClass::SPECIAL_PLACE:
			return(EventClass(type, Number(w[1]), (CELL)Number(w[2])));
		case EventClass::ANIMATION:
			return(EventClass((AnimType)Number(w[1]), (HousesType)Number(w[2]), (COORDINATE)Number(w[3])));
		case EventClass::DESTRUCT: case EventClass::DEPLOY: case EventClass::OPTIONS: case EventClass::EXIT:
			return(EventClass(type));
		case EventClass::SPECIAL: {
			uint32_t bits = Number(w[1]);
			SpecialClass special;
			memcpy((void *)&special, &bits, sizeof(bits));
			return(EventClass(special));
		}
		default:
			break;
	}
	Fail("an order has an unknown type", w[0].c_str());
	return(EventClass());
}

// What the player does without an order: selecting, and making a group (0 to 9) with action 2 of Handle_Team(). True when it was one of these.
extern void Handle_Team(int team, int action);
static bool Select(std::vector<std::string> const &w)
{
	if (w[0] == "SELECT" && w.size() == 2) {
		ObjectClass *object = As_Object(Target(w[1]));
		if (object && object->IsActive) object->Select();	// nobody can select what is gone, but clicks may have changed the game since the orders were made
	} else if (w[0] == "UNSELECT" && w.size() == 1) {
		Unselect_All();
	} else if (w[0] == "TEAM" && w.size() == 3) {
		Handle_Team(Number(w[1]), Number(w[2]));
	} else return(false);
	return(true);
}

// The left button goes up over this place on the map, as in TacticalClass::Action, with the keys 1 ctrl, 2 alt and 4 shift held down. Who is selected gets his order.
static void Click(COORDINATE coord, int keys)
{
	if (!CurrentObject.Count()) return;
	int const held = Stub_Player().mods;
	Stub_Player().mods = (keys & 1 ? KMOD_CTRL : 0) | (keys & 2 ? KMOD_ALT : 0) | (keys & 4 ? KMOD_SHIFT : 0);
	CELL cell = Coord_Cell(coord);
	ObjectClass *object = Map[cell].IsVisible ? Map.Close_Object(coord) : NULL;
	ActionType action = object ? CurrentObject[0]->What_Action(object) : CurrentObject[0]->What_Action(cell);
	Map.Mouse_Left_Release(cell, 0, 0, object, action);
	Stub_Player().mods = held;
}

static void Read_Orders(char const *name)
{
	FILE *file = fopen(name, "r");
	if (!file) Fail("cannot read the orders", name);
	char line[1000];
	while (fgets(line, sizeof(line), file)) {
		OrderType order;
		for (char *word = strtok(line, " \t\r\n"); word && *word != '#'; word = strtok(NULL, " \t\r\n")) order.Word.push_back(word);
		if (order.Word.empty()) continue;
		order.Tick = Number(order.Word[0]);
		order.Word.erase(order.Word.begin());
		if (order.Word.empty()) Fail("an order is only a tick", name);
		if (!Orders.empty() && order.Tick < Orders.back().Tick) Fail("the orders are not sorted by tick", name);
		Orders.push_back(order);
	}
	fclose(file);
}

// Makes the original go wrong on purpose, to prove that the comparison finds it.
static void Make_Fault(void)
{
	if (Fault[0] == "draw") {
		IRandom(0, 1);
		return;
	}
	for (KindInfo &kind : Kinds) {
		if (Fault[0] != kind.Name || Fault.size() != 2 || std::find(kind.Field.begin(), kind.Field.end(), "Strength") == kind.Field.end()) continue;
		int const id = Number(Fault[1]);
		if (std::find(kind.Order.begin(), kind.Order.end(), id) == kind.Order.end()) Fail("a fault for an object that is not there", Fault[1].c_str());
		((ObjectClass *)Slot(kind, id))->Strength--;
		return;
	}
	Fail("unknown fault", Fault[0].c_str());
}

/*
**	-clicks: a player at mouse and keyboard. A line is a sixtieth of a second, counted from the first tick on, and "move x y", "down key" or "up key", with the
**	numbers of the library's keys: 1 and 2 are the buttons of the mouse. -given: what came of it.
*/

struct ClickType {
	int Step;
	std::string What;
	int A, B;
};
static std::vector<ClickType> Clicks;
static size_t NextClick;
static int Step = -1;
static int OrdersGiven;

static void Read_Clicks(char const *name)
{
	FILE *file = fopen(name, "r");
	if (!file) Fail("cannot read the clicks", name);
	char what[20];
	ClickType click;
	while (fscanf(file, "%d %19s %d", &click.Step, what, &click.A) == 3) {
		click.What = what;
		if (click.What == "move" && fscanf(file, "%d", &click.B) != 1) Fail("a move needs x and y", name);
		Clicks.push_back(click);
	}
	if (!feof(file) || Clicks.empty()) Fail("a line of the clicks is wrong, or there is none", name);
	fclose(file);
}

static int PointerX = 240, PointerY = 200;

static int Do_Click(SDL_Event *event, ClickType const &click)
{
	StubPlayer &player = Stub_Player();
	bool const down = click.What == "down";
	if (click.What == "move") {
		event->type = SDL_MOUSEMOTION;
		event->motion.x = PointerX = click.A;
		event->motion.y = PointerY = click.B;
	} else if (click.A == KN_LMOUSE || click.A == KN_RMOUSE) {
		int const button = click.A == KN_LMOUSE ? SDL_BUTTON_LEFT : SDL_BUTTON_RIGHT;
		if (down) player.buttons |= SDL_BUTTON(button); else player.buttons &= ~SDL_BUTTON(button);
		event->type = down ? SDL_MOUSEBUTTONDOWN : SDL_MOUSEBUTTONUP;
		event->button.button = button;
		event->button.state = down ? SDL_PRESSED : SDL_RELEASED;
		event->button.x = PointerX;
		event->button.y = PointerY;
	} else {
		int const mod = click.A == KN_LSHIFT ? KMOD_SHIFT : click.A == KN_LCTRL ? KMOD_CTRL : click.A == KN_LALT ? KMOD_ALT : 0;
		if (down) player.mods |= mod; else player.mods &= ~mod;
		player.keys[click.A & 0xFF] = down;
		event->type = down ? SDL_KEYDOWN : SDL_KEYUP;
		event->key.state = down ? SDL_PRESSED : SDL_RELEASED;
		event->key.keysym.scancode = click.A;
	}
	return(1);
}

static int Next_Event(SDL_Event *event)
{
	if (NextClick >= Clicks.size() || Clicks[NextClick].Step > Step) return(0);
	return(Do_Click(event, Clicks[NextClick++]));
}

/*
**	NEXT n: the player goes on to the next mission. Behind the score he writes a name, and on the map he clicks on the n-th country, or behind the last mission
**	of Nod on the n-th target. This hand knows nothing of that: it does all of it over and over, one thing in each three sixtieths of a second, as judge/next.ts
**	does. When it begins depends on the tick of the victory: a player who sees all of the score is as good as one who cannot wait.
**
**	AGAIN 1 or 0: he answers yes or no when the game asks behind a lost mission whether to play it again. Behind RESTART he only waits.
*/
static std::vector<ClickType> Hand;
static size_t NextOfHand;
static int Turns;							// sixtieths of a second since the victory, less those in which the hand rests
static int Won;							// the tick of the victory, or of the defeat
static int RestX, RestY;					// where the pointer was then

static int Hand_Event(SDL_Event *event)
{
	if (Turns < 0 || NextOfHand >= (size_t)Turns / 3) return(0);
	return(Do_Click(event, Hand[NextOfHand++ % Hand.size()]));
}

bool Judge_Between(void)
{
	return(!Hand.empty() && GameActive);		// behind the last mission the menu comes
}

extern void Picture_Turn(bool dialog) __attribute__((weak));		// only the variant picture has it
void Judge_Turn(void)
{
	if (!Judge_Between()) return;
	if (Picture_Turn) Picture_Turn(false);
	Turns++;
	Stub_Player().waits = -100000;	// a key hurries the graphs of the score, which ask for it again and again. No time goes by for that
	Stub_Tick();
	_Kbd->Check();			// what the hand has done comes in
}

static void Start_Hand(void)
{
	RestX = Get_Mouse_X();
	RestY = Get_Mouse_Y();
	NextOfHand = 0;
	Turns = -(Frame % 1500);
	Stub_Player() = StubPlayer();		// he lets go of what he held down
	Stub_Player().Next = Hand_Event;
	Won = Judge_Now;
	Hand = {{0, "move", RestX, RestY}};
	if (!PlayerWins && !PlayerLoses) return;
	if (!PlayerWins) {
		int const key = Again ? KN_RETURN : KN_ESC;
		Hand.push_back({0, "down", key, 0});
		Hand.push_back({0, "up", key, 0});
		return;
	}
	bool const nod = PlayerPtr->Class->House == HOUSE_BAD;
	int x = 0, y = 0;
	if (Scenario == 13 && nod) {
		if (Next > 3) Fail("there are four targets", std::to_string(Next).c_str());
		x = Next == 0 || Next == 3 ? 240 : 80;
		y = Next < 2 ? 60 : 140;
	} else if (Scenario < 15 && ScenPlayer != SCEN_PLAYER_JP) {
		if (!Judge_Country(Next, x, y)) Fail("the map has no such country", std::to_string(Next).c_str());
	} else if (Next > 0) Fail("there is nothing to choose behind this mission", std::to_string(Next).c_str());
	Hand = {{0, "move", x * RESFACTOR, y * RESFACTOR}};
	for (int key : {KN_J, KN_U, KN_D, KN_G, KN_E, KN_BACKSPACE, KN_RETURN, KN_LMOUSE}) {
		Hand.push_back({0, "down", key, 0});
		Hand.push_back({0, "up", key, 0});
	}
}

// The next mission is loaded, or the same one again
static void Stop_Hand(void)
{
	Hand.clear();
	Stub_Player() = StubPlayer();
	Update_Mouse_Pos(PointerX = RestX, PointerY = RestY);
	_Kbd->Clear();
	Events += std::string("event mission ") + ScenarioName + "\n";
}

// No mission follows: the ending was shown, and the game goes back to its menu, or behind the dinosaurs to the system
void Judge_Over(void)
{
	if (Hand.empty()) return;
	if (Won + 1 < Ticks) Fail("no mission follows, but the run is longer", "");
	fprintf(Record, "end %d\n", Won);
	Finish(0);
}

// With a player at the mouse the game waits as long as it does on a PC, and goes on asking for his keys and clicks
bool Judge_Waits(void)
{
	return(!Clicks.empty());
}

void Judge_Step(void)
{
	if (!Hand.empty()) Stop_Hand();
	Step++;
	Stub_Player().Next = Next_Event;
	Stub_Player().waits = 0;
	Stub_Tick();
}

/*
**	-dialogs: the options and all that lies behind them open when the player asks for them, and his clicks go there. The game stands still meanwhile, also that of
**	several players. Each sixtieth of a second has a page, which counts down as those between two missions. Whoever leaves the mission comes to the main menu, and
**	goes on with a saved game.
**
**	td menu -clicks file -pages file: the main menu, its list of missions if there are additional ones, that of the saved games and some boxes, until the clicks
**	are over.
*/
static bool IsOpen, IsMenu;
static std::vector<std::string> GameNames;		// -games: the names of games that are there from the start, the newest first

// What comes behind the last tick was only to be seen
static void End_Run(void)
{
	if (Judge_Now + 1 < Ticks) return;
	fprintf(Record, "end %d\n", Ticks - 1);
	Finish(0);
}

void Judge_Open(bool open)
{
	End_Run();
	IsOpen = open;
	if (!SoundType) SoundType = SFX_SDL;	// or there are no dialogs for the sound
}

bool Judge_Is_Open(void)
{
	return(IsOpen);
}

// The list of saved games goes by the time of the file, which counts whole seconds
static void Date_Games(void)
{
	for (std::string const &name : Files(".")) {
		struct stat info;
		if (name.compare(0, 9, "SAVEGAME.") != 0 || stat(name.c_str(), &info) != 0 || info.st_mtime < 1000000000) continue;
		struct utimbuf now = {1000000 + Step, 1000000 + Step};
		utime(name.c_str(), &now);
	}
}

bool Judge_Dialog(void)
{
	if (!IsOpen) return(false);
	Date_Games();
	if (Picture_Turn) Picture_Turn(true);
	if (IsMenu && NextClick >= Clicks.size()) Finish(0);
	Judge_Step();
	return(true);
}

// Saves the game that has just begun under each of the names. Only the first time it is written by the game itself, whose clock goes on meanwhile
static void Save_Games(void)
{
	std::string game;
	for (int i = 0; i < (int)GameNames.size(); i++) {
		char name[20];
		sprintf(name, "SAVEGAME.%03d", i);
		if (i == 0) {
			if (!Save_Game(i, const_cast<char *>(GameNames[i].c_str()))) Fail("cannot save", GameNames[i].c_str());
			std::ifstream file(name, std::ios::binary);
			game.assign(std::istreambuf_iterator<char>(file), std::istreambuf_iterator<char>());
		} else {
			std::string text = GameNames[i] + "\r\n";
			text.resize(DESCRIP_MAX);
			std::ofstream(name, std::ios::binary) << text << game.substr(DESCRIP_MAX);
		}
		struct utimbuf then = {(time_t)(1000 - i), (time_t)(1000 - i)};
		utime(name, &then);
	}
}

extern void Load_Title_Page(int visible);
extern bool Expansion_Dialog(void);
static void Show_Menu(void)
{
	Load_Title_Page(true);
	Set_Palette(Palette);
	Update_Mouse_Pos(PointerX, PointerY);
	IsOpen = IsMenu = true;
	for (;;) {
		char buffer[128];
		switch (Main_Menu(0)) {
			case 1: if (CCFileClass("SCG20EA.INI").Is_Available()) Expansion_Dialog(); break;
			case 4: LoadOptionsClass(LoadOptionsClass::LOAD).Process(); break;
			// In place of what does not run here, boxes that the game shows elsewhere: behind a lost mission, when it begins anew or cannot be read, and for the other disc
			case 2: CCMessageBox().Process(TXT_TO_REPLAY, TXT_YES, TXT_NO); break;
			case 3: CCMessageBox().Process(TXT_RESTARTING, TXT_NONE); break;
			case 5: CCMessageBox().Process(TXT_UNABLE_READ_SCENARIO); break;
			case 6:
				sprintf(buffer, Text_String(TXT_CD_DIALOG_2), 1, "GDI");
				CCMessageBox().Process(buffer, TXT_OK, TXT_CANCEL);
				break;
		}
	}
}

// The orders that are new, and what the player sees and has selected if he did something
void Judge_Input(void)
{
	static size_t _seen = 0;
	if (!Dialogs) SpecialDialog = SDLG_NONE;		// the key R asks whether to give up
	if (!Given) return;
	for (; OrdersGiven < OutList.Count; OrdersGiven++) {
		EventClass const &event = OutList[OrdersGiven];
		fprintf(Given, "%d %s", Step, EventClass::EventNames[event.Type]);
		#define Print(format, ...) fprintf(Given, format, __VA_ARGS__); break
		switch (event.Type) {
			case EventClass::MEGAMISSION: Print(" %d %d %d %d", event.Data.MegaMission.Whom, event.Data.MegaMission.Mission, event.Data.MegaMission.Target, event.Data.MegaMission.Destination);
			case EventClass::IDLE: case EventClass::SCATTER: case EventClass::PRIMARY: case EventClass::REPAIR: case EventClass::SELL: Print(" %d", event.Data.Target.Whom);
			case EventClass::ALLY: case EventClass::GAMESPEED: Print(" %d", event.Data.General.Value);
			case EventClass::PRODUCE: Print(" %d %d", event.Data.Specific.Type, event.Data.Specific.ID);
			case EventClass::SUSPEND: case EventClass::ABANDON: Print(" %d", event.Data.Specific.Type);
			case EventClass::PLACE: Print(" %d %d", event.Data.Place.Type, event.Data.Place.Cell);
			case EventClass::SPECIAL_PLACE: Print(" %d %d", event.Data.Special.ID, event.Data.Special.Cell);
			case EventClass::ANIMATION: Print(" %d %d %d", event.Data.Anim.What, event.Data.Anim.Owner, (int)event.Data.Anim.Where);
			default: break;
		}
		#undef Print
		fputc('\n', Given);
	}
	if (_seen == NextClick) return;
	_seen = NextClick;
	fprintf(Given, "%d sees view=%d pointer=%d band=%d repair=%d sell=%d sidebar=%d selected=", Step, (int)Map.DesiredTacticalCoord, Map.CurrentMouseShape, Map.IsRubberBand, Map.IsRepairMode,
		Map.IsSellMode, Map.IsSidebarActive);
	for (int i = 0; i < CurrentObject.Count(); i++) fprintf(Given, "%s%d", i ? "," : "", CurrentObject[i]->As_Target());
	fputc('\n', Given);
}

void Judge_Orders(void)
{
	if (Judge_Waits()) {
		Judge_Step();
		_Kbd->Check();					// where the pointer is counts for the order CLICK
	}
	if (!Hand.empty()) Stop_Hand();
	End_Run();
	Judge_Now++;
	static size_t _next = 0;
	static bool _ready = false;
	if (!_ready) {
		_ready = true;
		Get_Ready();
		Write_Start();
		Save_Games();
	}
	if (Judge_Now < (int)Selected.size()) for (TARGET target : Selected[Judge_Now]) {
		ObjectClass const *object = As_Object(target);
		if (!object || !object->IsActive) Fail("the recording has selected what is gone here", std::to_string(target).c_str());
	}
	for (; _next < Orders.size() && Orders[_next].Tick <= Judge_Now; _next++) {
		std::vector<std::string> const &word = Orders[_next].Word;
		if (Orders[_next].Tick != Judge_Now || Select(word)) continue;
		if (word[0] == "WIN" && word.size() == 1) PlayerWins = true;
		else if (word[0] == "LOSE" && word.size() == 1) PlayerLoses = true;
		else if (word[0] == "RESTART" && word.size() == 1) PlayerRestarts = true;
		else if (word[0] == "CLICK" && word.size() == 3) Click(Number(word[1]), Number(word[2]));
		else if (word[0] == "NEXT" && word.size() == 2) Next = Number(word[1]);
		else if (word[0] == "AGAIN" && word.size() == 2) Again = Number(word[1]);
		else if (word[0] == "LEAVES" && word.size() == 3) {
			SabotagedType = (StructType)Number(word[1]);
			TempleIoned = Number(word[2]);
		}
		else if (word[0] == "SAVE" && word.size() == 2) Save_Game(Number(word[1]), const_cast<char *>("judge"));
		else if (word[0] == "LOAD" && word.size() == 2) {
			if (!Load_Game(Number(word[1]))) Fail("no such game is saved", word[1].c_str());
			Set_Palette(GamePalette);	// as the dialog does, since the game may be of another theater
		}
		else if (!OutList.Add(Event(word))) Fail("the queue of orders is full", "");
	}
	if (Judge_Now == FaultTick) Make_Fault();
	if (Judge_Now >= DetailTick && Judge_Now <= DetailLast) {
		fprintf(Detail, "tick %d\n", Judge_Now);
		Look(false);			// timers that ran out with the new frame
		Watching = true;
	}
}

void Judge_Tick(void)
{
	OrdersGiven = 0;
	Watching = false;
	if (!Dialogs) SpecialDialog = SDLG_NONE;		// the options, which nobody can close
	// How long a message stays goes by the clock, which only runs evenly when somebody is at the mouse. It marks the cells under it to be drawn.
	if (!Stub_Player().Next) Messages.Init(Map.TacPixelX, Map.TacPixelY, 6, MAX_MESSAGE_LENGTH, 6*Get_Resolution_Factor()+1);
	if (Detail && Judge_Now >= DetailLast) Finish(0);
	if (PlayerWins) Events += "event won\n";
	if (PlayerLoses) Events += "event lost\n";
	if (PlayerRestarts) Events += "event restarted\n";
	Write_Tick(Judge_Now);

	// Do_Win() goes on to the next mission, whose first tick is the next one, and Do_Lose() and Do_Restart() to the same one
	if (Next >= 0 || Again >= 0) {
		if (Next >= 0 && !PlayerWins) Fail("NEXT, but the mission is not won in this tick", "");
		if (Again >= 0 && (!PlayerLoses || PlayerWins)) Fail("AGAIN, but the mission is not lost in this tick", "");
		Start_Hand();
		Next = Again = -1;
		return;
	}

	// Or else the game would do so here, or ask whether to play again. Nobody answers, so the mission goes on until the last tick.
	PlayerWins = PlayerLoses = false;
	if (PlayerRestarts) {
		Start_Hand();
		return;
	}

	bool const left = !GameActive && !Dialogs;
	if (Judge_Now + 1 >= Ticks || left) {
		fprintf(Record, "end %d%s\n", Judge_Now, left ? " left" : "");
		Finish(0);
	}
}

// The missions in the data: GDI, Nod, dinosaurs, and the maps for several players, each with its variations. The checksums of two names can be the same:
// SCB05EL and SCG05EB are one file. So a name counts only when no other name before it has led to its place in the data
static void List_Missions(void)
{
	std::vector<std::pair<MixFileClass *, long>> places;
	for (char side : {'G', 'B', 'J', 'M'}) {
		for (int number = 1; number < 100; number++) {
			for (char direction : {'E', 'W'}) {
				for (char variation : {'A', 'B', 'C', 'D'}) {
					char name[20];
					sprintf(name, "SC%c%02d%c%c.INI", side, number, direction, variation);
					std::pair<MixFileClass *, long> place;
					if (!MixFileClass::Offset(name, NULL, &place.first, &place.second) || std::find(places.begin(), places.end(), place) != places.end()) continue;
					places.push_back(place);
					printf("%s %.7s\n", side == 'M' ? "map" : "mission", name);
				}
			}
		}
	}
	Finish(0);
}

template<class T> static void Write(T value) {RecordFile.Write(&value, sizeof(value));}

/*
**	A game that the original recorded, as RECORD.BIN in TRANSIT.MIX: a network game of one person against three computer players on SCM01EA. A version from
**	before C&C95 wrote it, whose Options were shorter and which did not save FrameSendRate and CommProtocol yet. The original's own code plays it. That reads
**	whole structures, so the file is written anew first with the layout that they have in this build. In the file nothing is aligned, and an event has 13 bytes.
**
**	It holds no checksums. But what it has selected was alive in that frame, so the run fails at the first frame in which that is not so. With the discs of
**	C&C95 this comes at frame 2454: their SCM01EA is not the map of the recording. The player's start place is another, and rock lies where a power plant stood.
*/
static void Write_Playback(void)
{
	size_t at = 0;
	auto take = [&](void *to, size_t size) {
		if (at + size > Playback.size()) Fail("the recording is cut short", "");
		memcpy(to, &Playback[at], size);
		at += size;
	};
	auto byte = [&]() -> int {signed char value; take(&value, 1); return(value);};
	auto number = [&]() -> int {int32_t value; take(&value, 4); return(value);};

	GameToPlay = (GameType)byte();
	ModemGameToPlay = (ModemGameType)byte();
	BuildLevel = number();
	take(MPlayerName, 12);
	MPlayerPrefColor = number();
	MPlayerColorIdx = number();
	MPlayerHouse = (HousesType)byte();
	MPlayerLocalID = byte();
	for (int *value : {&MPlayerCount, &MPlayerBases, &MPlayerCredits, &MPlayerTiberium, &MPlayerGoodies, &MPlayerGhosts, &MPlayerUnitCount}) *value = number();
	take(MPlayerID, 6);
	for (HousesType &house : MPlayerHouses) house = (HousesType)byte();
	Seed = number();
	Scenario = number();
	ScenPlayer = (ScenarioPlayerType)byte();
	ScenDir = (ScenarioDirType)byte();
	Whom = (HousesType)byte();
	take(&Special, 4);
	take(&Options, 18);

	RecordFile.Set_Name("PLAYBACK.BIN");		// RECORD.BIN would be found in TRANSIT.MIX
	if (!RecordFile.Open(WRITE)) Fail("cannot write", RecordFile.File_Name());
	Save_Recording_Values();
	int frames = 0;
	for (; at < Playback.size(); frames++) {
		Write((COORDINATE)number());
		int count = number();
		Write(count);
		Write((unsigned long)(uint32_t)number());
		std::vector<TARGET> selected(count);
		take(selected.data(), count * 2);
		for (TARGET target : selected) Write(target);
		Selected.push_back(selected);
		if (frames == 0) continue;				// a network game begins with a frame without orders
		count = number();
		Write(count);
		for (; count > 0; count--) {
			EventClass event;
			event.Type = (EventClass::EventType)byte();
			uint32_t const bits = number();
			event.Frame = bits & 0x7FFFFFF;
			event.ID = bits >> 27 & 15;
			event.MPlayerID = byte();
			char data[7];
			take(data, sizeof(data));
			auto word = [&](int from) {uint16_t value; memcpy(&value, data + from, 2); return(value);};
			memcpy(&event.Data, data, sizeof(data));
			if (event.Type == EventClass::MEGAMISSION) {
				event.Data.MegaMission.Whom = word(0);
				event.Data.MegaMission.Mission = (MissionType)(signed char)data[2];
				event.Data.MegaMission.Target = word(3);
				event.Data.MegaMission.Destination = word(5);
			} else if (event.Type == EventClass::ANIMATION) {
				event.Data.Anim.What = (AnimType)(signed char)data[0];
				event.Data.Anim.Owner = (HousesType)(signed char)data[1];
				memcpy(&event.Data.Anim.Where, data + 2, 4);
			} else if (event.Type == EventClass::PRODUCE || event.Type == EventClass::SUSPEND || event.Type == EventClass::ABANDON) {
				event.Data.Specific.Type = (RTTIType)(signed char)data[0];
				memcpy(&event.Data.Specific.ID, data + 1, 4);
			} else if (event.Type == EventClass::PLACE) {
				event.Data.Place.Type = (RTTIType)(signed char)data[0];
				event.Data.Place.Cell = (CELL)word(1);
			}
			Write(event);
		}
	}
	RecordFile.Close();
	if (frames < Ticks) Ticks = frames;

	// As the menu starts it
	CustomSeed = Seed;
	PlaybackGame = true;
	if (!RecordFile.Open(READ)) Fail("cannot read", RecordFile.File_Name());
	Load_Recording_Values();
	ScenVar = SCEN_VAR_NONE;					// the game draws it, and with it a random number
}

/*
**	A network game of one person against houses that the computer plays, as Net_New_Dialog() leaves it behind with -HANSOLO on the command line, and as the menu
**	goes on. There is no network: Ipx was never started, so it has no connections, sends nothing and never waits.
*/
static void Set_Skirmish(void)
{
	int side, colour, computers, flags = 0;
	if (sscanf(Skirmish, "%d %d %d %d %d %d %d %d %d %d", &side, &colour, &MPlayerCredits, &MPlayerBases, &MPlayerTiberium, &MPlayerGoodies, &MPlayerUnitCount,
		&BuildLevel, &computers, &flags) < 9) Fail("a skirmish takes nine numbers, or ten with capture the flag", Skirmish);
	if (ScenPlayer != SCEN_PLAYER_MPLAYER) Fail("a skirmish needs a map for several players", Mission);
	if (computers < 1 || computers > 5) Fail("a skirmish has 1 to 5 computers", Skirmish);
	MPlayerMax = computers + 1;			// 4, or 6 with the line Players in CONQUER.INI. Every house without a person is the computer's
	MPlayerGhosts = 1;
	Special.IsCaptureTheFlag = flags;	// the dialog has it only without computers
	Special.IsTGrowth = Special.IsTSpread = MPlayerTiberium;
	strcpy(MPlayerName, "Player");
	MPlayerHouse = (HousesType)side;
	MPlayerPrefColor = MPlayerColorIdx = colour;
	MPlayerCount = 1;
	MPlayerLocalID = MPlayerID[0] = Build_MPlayerID(MPlayerColorIdx, MPlayerHouse);
	strcpy(MPlayerNames[0], MPlayerName);
	MPlayerMaxAhead = MAX(Ipx.Global_Response_Time() / 8, 2);
	MetaPacket = new char[sizeof(EventClass) * MAX_EVENTS];		// Init_Network()
	ScenVar = SCEN_VAR_NONE;				// the game draws it
	GameToPlay = GAME_IPX;
}

// As the game's command line does: the pictures of the dinosaurs are loaded only when it is known by then
void Judge_Init_Game(void)
{
	Special.IsJurassic = AreThingiesEnabled = Mission[2] == 'J';
}

bool Judge_Select_Game(void)
{
	static bool _begun = false;
	Judge_Over();
	if (_begun) return(true);
	_begun = true;
	if (strcmp(Mission, "list") == 0) List_Missions();
	if (strcmp(Mission, "menu") == 0) Show_Menu();
	if (!Playback.empty()) { Write_Playback(); return(false); }

	// What the menus leave behind when the player starts a new game, or picks a mission of an expansion
	char side, direction, variation;
	if (sscanf(Mission, "SC%c%2d%c%c", &side, &Scenario, &direction, &variation) != 4 || strlen(Mission) != 7) Fail("no name of a mission", Mission);
	if (!CCFileClass((std::string(Mission) + ".INI").c_str()).Is_Available()) Fail("no such mission", Mission);
	ScenPlayer = side == 'G' ? SCEN_PLAYER_GDI : side == 'B' ? SCEN_PLAYER_NOD : side == 'J' ? SCEN_PLAYER_JP : SCEN_PLAYER_MPLAYER;
	ScenDir = direction == 'W' ? SCEN_DIR_WEST : SCEN_DIR_EAST;
	ScenVar = variation == 'L' ? SCEN_VAR_LOSE : (ScenarioVarType)(variation - 'A');
	Whom = side == 'B' && Scenario < 20 ? HOUSE_BAD : HOUSE_GOOD;
	CarryOverMoney = 0;
	BuildLevel = 1;
	GameToPlay = GAME_NORMAL;

	// The game takes them from its command line only
	Special.IsEasy = Level == 0;
	Special.IsDifficult = Level == 2;
	if (Skirmish) Set_Skirmish();
	return(false);
}

// The game reads its data from the folder that it runs in, and writes some files there. So each run gets a folder of its own, with links to the data.
static void Make_Folder(char const *data)
{
	char const *temporary = getenv("TMPDIR");
	Folder = std::string(temporary ? temporary : "/tmp") + "/judge-" + std::to_string(getpid());
	if (mkdir(Folder.c_str(), 0700) != 0) Fail("cannot make the folder", Folder.c_str());
	std::string folders = data;
	for (size_t at = 0; at <= folders.size(); at = folders.find(':', at) + 1) {
		char path[PATH_MAX];
		std::string const folder = folders.substr(at, folders.find(':', at) - at);
		if (!realpath(folder.c_str(), path)) Fail("no such folder", folder.c_str());
		for (std::string const &name : Files(path)) {
			std::string upper = name;
			std::transform(upper.begin(), upper.end(), upper.begin(), ::toupper);
			if (upper.size() < 5 || upper.compare(upper.size() - 4, 4, ".MIX") != 0) continue;
			std::string const from = std::string(path) + "/" + name;
			// The first folder wins. Only each disc has a GENERAL.MIX with the missions of its side, and the game also takes in every SC*.MIX that it finds
			if (symlink(from.c_str(), (Folder + "/" + upper).c_str()) != 0 && upper == "GENERAL.MIX") symlink(from.c_str(), (Folder + "/SC-GENERAL.MIX").c_str());
		}
		if (folders.find(':', at) == std::string::npos) break;
	}
	if (chdir(Folder.c_str()) != 0) Fail("cannot go to the folder", Folder.c_str());
}

// td list
// td <mission> [-seed n] [-difficulty 0..2] [-ticks n] [-orders file] [-data folder:folder] -record file
//    [-skirmish "side colour credits bases tiberium crates units level computers"]    with a map in place of the mission
//    [-clicks file] [-given file]                                 mouse and keys, and the file for the orders that come of them
//    [-dialogs on] [-games "name|name"]                           what he asks for opens, and these games are saved already
//    [-playback file]                                             the game in this recording, with its own mission, seed and orders
//    [-detail tick file | -detail first-last file] [-cell id]    the log of these ticks, and the cell to watch in it
//    [-fault tick draw | -fault tick UNIT id]                     one draw too many, or one point of health lost
void Judge_Command_Line(int argc, char *argv[])
{
	char const *data = getenv("TD_DATA");
	char const *record = NULL;
	CustomSeed = 1;
	for (int i = 1; i < argc; i++) {
		std::string option = argv[i];
		if (option[0] != '-') { Mission = argv[i]; continue; }
		if (i + 1 >= argc) Fail("an option has no value", argv[i]);
		char const *value = argv[++i];
		if (option == "-seed") CustomSeed = atoi(value);
		else if (option == "-difficulty") Level = atoi(value);
		else if (option == "-ticks") Ticks = atoi(value);
		else if (option == "-orders") Read_Orders(value);
		else if (option == "-skirmish") Skirmish = value;
		else if (option == "-clicks") Read_Clicks(value);
		else if (option == "-dialogs") Dialogs = true;
		else if (option == "-games") {
			std::string const names = value;
			for (size_t at = 0, end; at < names.size(); at = end + 1) {
				end = std::min(names.find('|', at), names.size());
				GameNames.push_back(names.substr(at, end - at));
			}
		}
		else if (option == "-given") {
			Given = fopen(value, "w");
			if (!Given) Fail("cannot write", value);
		}
		else if (option == "-playback") {
			FILE *file = fopen(value, "rb");
			if (!file) Fail("cannot read the recording", value);
			for (int byte; (byte = fgetc(file)) != EOF; ) Playback += (char)byte;
			fclose(file);
			Mission = "playback";
		} else if (option == "-data") data = value;
		else if (option == "-record") record = value;
		else if (option == "-detail" && i + 1 < argc) {
			DetailTick = DetailLast = atoi(value);
			if (strchr(value, '-')) DetailLast = atoi(strchr(value, '-') + 1);
			Detail = fopen(argv[++i], "w");
			if (!Detail) Fail("cannot write", argv[i]);
		} else if (option == "-cell") DetailCell = atoi(value);
		else if (option == "-fault") {
			FaultTick = atoi(value);
			while (i + 1 < argc && argv[i + 1][0] != '-') Fault.push_back(argv[++i]);
			if (Fault.empty()) Fail("a fault needs its kind", "");
		} else Fail("unknown option", option.c_str());
	}
	if (CustomSeed <= 0) Fail("the seed must be above 0", "");
	if (Level < 0 || Level > 2) Fail("the difficulty is 0, 1 or 2", "");
	Record = fopen(record ? record : "/dev/null", "w");
	if (!Record) Fail("cannot write", record);
	if (!data) Fail("where is the game's data?", "set TD_DATA or give -data");
	Make_Folder(data);
}

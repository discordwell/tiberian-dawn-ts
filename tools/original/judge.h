// What the changes in changes.patch call. See judge.cpp.
#ifndef JUDGE_H
#define JUDGE_H

#include <stdint.h>

class TriggerClass;

extern int Judge_Now;								// how many ticks have begun, from 0
void Judge_Command_Line(int argc, char *argv[]);	// main(): before anything else
void Judge_Init_Game(void);							// Init_Game(): before it loads anything
bool Judge_Select_Game(void);						// Select_Game(): in place of the menu. True when the menu comes, behind a mission that was left with -dialogs
void Judge_Orders(void);							// Main_Loop(): where the game reads its input
void Judge_Input(void);								// Main_Loop(), Sync_Delay(): after the game's answer to it
bool Judge_Waits(void);								// Sync_Delay(): whether the game waits for its clock
void Judge_Step(void);								// Sync_Delay(): the next sixtieth of a second
void Judge_Tick(void);								// Main_Loop(): after Queue_AI()
void Judge_Turn(void);								// wherever a screen between two missions waits for the clock: a sixtieth of a second goes by
void Judge_Over(void);								// Do_Win(): behind the last mission with dinosaurs the game leaves its menu out too
void Judge_Open(bool open);							// Main_Game(), Select_Game(): around the dialog that the player has asked for, and the menu
bool Judge_Is_Open(void);							// Restate_Mission(): whether the player has asked for it
bool Judge_Dialog(void);							// Call_Back(), Main_Loop(): whether a dialog waits for the player. Then a sixtieth of a second goes by
bool Judge_Between(void);							// whether there is such a screen, behind the order NEXT
bool Judge_Country(int n, int &x, int &y);			// mapsel.cpp: where the player clicks on the map to choose the n-th country
void Judge_Message(char const *text);				// CCMessageBox::Process(): nobody can answer, so the run fails, but with -dialogs
void Judge_Draw(int generator, long state);			// each step of a generator: 0 IRandom(), 1 Random(), 2 Sim_Random()
void Judge_Pick(int minval, int maxval, int result);	// IRandom(): what came of its steps
void Judge_Spring(TriggerClass const *trigger);		// TriggerClass::Spring(): before its action

// C++ leaves open which argument of a call is evaluated first. The compiler of the original took the last one first, as its program shows, and as gcc does.
// clang takes the first one. It matters where two arguments of one call draw a random number. In those 13 calls the order is spelled out here, so that
// every compiler builds the same game. As with a plain "new", no argument is evaluated when the heap is full.
#define New_Anim(type, coord, delay, loop) \
	(Anims.Avail() ? ({ int _loop = loop; int _delay = delay; COORDINATE _coord = coord; new AnimClass(type, _coord, _delay, _loop); }) : (AnimClass *)NULL)
#define New_Smudge(type, coord) \
	(Smudges.Avail() ? ({ COORDINATE _coord = coord; SmudgeType _type = type; new SmudgeClass(_type, _coord); }) : (SmudgeClass *)NULL)
#define XY_Cell_Last_First(x, y) ({ int _y = y; int _x = x; XY_Cell(_x, _y); })

#endif

// What the changes in changes.patch call. See judge.cpp.
#ifndef JUDGE_H
#define JUDGE_H

#include <stdint.h>

class TriggerClass;

void Judge_Command_Line(int argc, char *argv[]);	// main(): before anything else
void Judge_Select_Game(void);						// Select_Game(): in place of the menu
void Judge_Orders(void);							// Main_Loop(): where the game reads its input
void Judge_Tick(void);								// Main_Loop(): after Queue_AI()
void Judge_Message(char const *text);				// CCMessageBox::Process(): nobody can answer, so the run fails
void Judge_Draw(int generator, long state);			// each step of a generator: 0 IRandom(), 1 Random(), 2 Sim_Random()
void Judge_Pick(int minval, int maxval, int result);	// IRandom(): what came of its steps
void Judge_Spring(TriggerClass const *trigger);		// TriggerClass::Spring(): before its action

#endif

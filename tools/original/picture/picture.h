// What the changes in changes.patch of this folder call. See picture.cpp.
#ifndef PICTURE_H
#define PICTURE_H

void Picture_Command_Line(int &argc, char *argv[]);	// main(): takes its own options out
void Picture_Write(void);							// Main_Loop(): after Map.Render()
void Picture_Wait(void);							// Sync_Delay(): the tick is over, and is shown as long as the player's settings say

#endif

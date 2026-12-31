// What the changes in changes.patch of this folder call. See picture.cpp.
#ifndef PICTURE_H
#define PICTURE_H

void Picture_Command_Line(int &argc, char *argv[]);	// main(): takes its own options out
void Picture_Write(void);							// Main_Loop(): behind the logic, which draws a laser straight onto the screen
void Picture_Turn(bool dialog);					// Judge_Turn(), Judge_Dialog(): a page of what comes between two missions, or of a dialog

#endif

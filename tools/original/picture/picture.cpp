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

// Not part of the original. Writes what the game shows, for judge/picture.ts:
//
//    -pages file            a page for each tick: its number (32 bits), the palette (768 bytes) and 640 by 400 pixels
//    -every n               only for each n-th tick
//    -pixel "tick x y"      a fault to plant: this pixel is another one

#include "function.h"
#include "picture.h"
#include <SDL.h>
#include <string>

static int const WIDTH = 640, HEIGHT = 400;

static FILE *Pages;
static int Every = 1;
static int FaultTick = -1, FaultX, FaultY;

static void Fail(char const *why, char const *what)
{
	fprintf(stderr, "picture: %s: %s\n", why, what);
	exit(3);
}

// Nobody is there. The window gets its focus, and the pointer stands on the middle of the map. With somebody at the mouse the clock does not go on each time
// the game asks for events, but only when it waits for it, or in Picture_Wait().
static int Nobody(SDL_Event *event)
{
	static int _asked = 0;
	if (++_asked > 2) return(0);
	event->type = _asked == 1 ? SDL_WINDOWEVENT : SDL_MOUSEMOTION;
	if (_asked == 1) event->window.event = SDL_WINDOWEVENT_FOCUS_GAINED;
	else {
		event->motion.x = 240;
		event->motion.y = 200;
	}
	return(1);
}

void Picture_Command_Line(int &argc, char *argv[])
{
	int kept = 1;
	for (int i = 1; i < argc; i++) {
		std::string option = argv[i];
		if (option == "-pages" && i + 1 < argc) {
			Pages = fopen(argv[++i], "wb");
			if (!Pages) Fail("cannot write", argv[i]);
		}
		else if (option == "-every" && i + 1 < argc) Every = atoi(argv[++i]);
		else if (option == "-pixel" && i + 1 < argc) {
			if (sscanf(argv[++i], "%d %d %d", &FaultTick, &FaultX, &FaultY) != 3) Fail("not a tick, x and y", argv[i]);
		} else argv[kept++] = argv[i];
	}
	argc = kept;
	if (Every < 1) Fail("-every", "is a number from 1 on");
	Stub_Player().Next = Nobody;
}

void Picture_Write(void)
{
	if (!Pages || Frame % Every != 0) return;
	static unsigned char _page[HEIGHT][WIDTH];
	if (SeenBuff.Get_Width() != WIDTH || SeenBuff.Get_Height() != HEIGHT) Fail("the page", "has another size");
	SeenBuff.Lock();
	for (int y = 0; y < HEIGHT; y++) {
		memcpy(_page[y], SeenBuff.Get_Offset() + y * (WIDTH + SeenBuff.Get_XAdd() + SeenBuff.Get_Pitch()), WIDTH);
	}
	SeenBuff.Unlock();
	int32_t const tick = Frame;
	if (tick == FaultTick) _page[FaultY][FaultX] ^= 1;
	fwrite(&tick, sizeof(tick), 1, Pages);
	fwrite(CurrentPalette, 768, 1, Pages);
	fwrite(_page, sizeof(_page), 1, Pages);
	fflush(Pages);
}

void Picture_Wait(void)
{
	for (int step = 0; step < Options.GameSpeed || step < 1; step++) Stub_Tick();
	Stub_Player().waits = 0;
}


/*
**	What the assembly needs of the rest.
*/

extern "C" void MMX_Done(void) {}				// it is only for processors with MMX, and draws the same
extern "C" void _IPX_Initialise(void) {}
extern "C" void ModeX_Blit(GraphicBufferClass *) {}	// for a screen of 320 by 200


/*
**	Palettes are the library's again. The port to SDL fades in other steps.
*/

extern "C" {
	unsigned char CurrentPalette[768];

	void Set_Palette_Range(void *palette)		// PAL.ASM
	{
		memmove(CurrentPalette, palette, 768);
		Do_Set_Palette(palette);
	}
}

// Whoever waits for the clock there lets a sixtieth of a second go by each time that he looks at it.
static struct {
	unsigned long Time(void)
	{
		Stub_Tick();
		return(TickCount.Time());
	}
} Clock;

#define TickCount Clock
#define IBM 1
#define PRIVATE static
#define RGB_BYTES 3
#define PALETTE_BYTES 768
#define BOOL int
#include "fading.inc"		// WIN32LIB/PALETTE/PALETTE.CPP

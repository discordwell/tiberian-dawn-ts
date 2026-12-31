// A stand-in for SDL2 with no screen, no sound and no waiting. It holds only what the original calls.
//
// Time passes only when the game asks for events: each SDL_PollEvent runs every timer once. So the game's own 60 Hz
// counter goes on by one step for each poll, and every loop that waits for it ends after a few polls.
#pragma once
#include <stdint.h>
#include <stdlib.h>
#include <string.h>

typedef uint8_t Uint8;
typedef uint16_t Uint16;
typedef uint32_t Uint32;
typedef int SDL_bool;
#define SDL_FALSE 0
#define SDL_TRUE 1

#define SDL_INIT_TIMER 1
#define SDL_INIT_AUDIO 16
#define SDL_INIT_VIDEO 32
inline int SDL_Init(Uint32) { return 0; }
inline const char *SDL_GetError() { return "no sound in this build"; }

// events
enum {
	SDL_QUIT = 0x100, SDL_WINDOWEVENT = 0x200, SDL_KEYDOWN = 0x300, SDL_KEYUP, SDL_MOUSEMOTION = 0x400, SDL_MOUSEBUTTONDOWN,
	SDL_MOUSEBUTTONUP, SDL_USEREVENT = 0x8000
};
enum { SDL_WINDOWEVENT_FOCUS_GAINED = 12, SDL_WINDOWEVENT_FOCUS_LOST = 13 };
enum { SDL_RELEASED, SDL_PRESSED };
enum { SDL_BUTTON_LEFT = 1, SDL_BUTTON_MIDDLE, SDL_BUTTON_RIGHT };
#define SDL_BUTTON(n) (1 << ((n) - 1))
enum { KMOD_SHIFT = 3, KMOD_CTRL = 0xC0, KMOD_ALT = 0x300, KMOD_NUM = 0x1000, KMOD_CAPS = 0x2000 };
enum { SDLK_z = 'z' };
typedef int SDL_Scancode;
union SDL_Event {
	Uint32 type;
	struct { Uint32 type; int event; } window;
	struct { Uint32 type; int button, state, x, y; } button;
	struct { Uint32 type; int state; struct { int scancode; } keysym; } key;
	struct { Uint32 type; int x, y; } motion;
};
inline int SDL_PushEvent(SDL_Event *) { return 0; }
inline Uint32 SDL_RegisterEvents(int) { return SDL_USEREVENT; }
inline int SDL_GetKeyFromScancode(SDL_Scancode code)	// letters, digits, and what a name needs besides
{
	return code >= 4 && code < 30 ? 'a' + code - 4 : code >= 30 && code < 39 ? '1' + code - 30 : code == 39 ? '0' : code == 40 ? '\r' : code == 42 ? '\b' : code == 44 ? ' ' : 0;
}

// time
typedef Uint32 (*SDL_TimerCallback)(Uint32 interval, void *param);
typedef int SDL_TimerID;
struct StubClock {
	enum { TIMERS = 8 };
	Uint32 polls;
	struct { SDL_TimerCallback call; Uint32 interval; void *param; } timer[TIMERS];
};
inline StubClock &Stub_Clock() { static StubClock clock; return clock; }
inline void Stub_Tick()
{
	StubClock &clock = Stub_Clock();
	clock.polls++;
	for (int i = 0; i < StubClock::TIMERS; i++) {
		if (clock.timer[i].call && !clock.timer[i].call(clock.timer[i].interval, clock.timer[i].param)) clock.timer[i].call = NULL;
	}
}

// A player at mouse and keyboard, when judge.cpp has one. Then it runs the clock, and events come from Next.
struct StubPlayer {
	int (*Next)(SDL_Event *event);
	int waits;					// how often the game has asked for events since the clock went on
	Uint32 buttons;
	int mods;
	Uint8 keys[512];
};
inline StubPlayer &Stub_Player() { static StubPlayer player; return player; }
inline int SDL_GetModState() { return Stub_Player().mods; }
inline Uint32 SDL_GetMouseState(int *, int *) { return Stub_Player().buttons; }
inline const Uint8 *SDL_GetKeyboardState(int *count) { *count = 512; return Stub_Player().keys; }
inline SDL_TimerID SDL_AddTimer(Uint32 interval, SDL_TimerCallback call, void *param)
{
	StubClock &clock = Stub_Clock();
	for (int i = 0; i < StubClock::TIMERS; i++) {
		if (!clock.timer[i].call) {
			clock.timer[i].call = call;
			clock.timer[i].interval = interval;
			clock.timer[i].param = param;
			return i + 1;
		}
	}
	return 0;
}
inline SDL_bool SDL_RemoveTimer(SDL_TimerID id)
{
	if (id) Stub_Clock().timer[id - 1].call = NULL;
	return SDL_TRUE;
}
inline Uint32 SDL_GetTicks() { return Stub_Clock().polls * 16; }

// The first two polls give the window its focus and put the pointer on the bar above the map. There it does not
// scroll, and no help text comes up beside it, which would mark the cells under it when it goes.
inline int SDL_PollEvent(SDL_Event *event)
{
	StubClock &clock = Stub_Clock();
	StubPlayer &player = Stub_Player();
	memset(event, 0, sizeof(*event));
	if (player.Next) {
		if (++player.waits > 100) Stub_Tick();	// a loop that waits for the clock, as when the screen shakes
		return player.Next(event);
	}
	Stub_Tick();
	if (clock.polls == 1) {
		event->type = SDL_WINDOWEVENT;
		event->window.event = SDL_WINDOWEVENT_FOCUS_GAINED;
		return 1;
	}
	if (clock.polls == 2) {
		event->type = SDL_MOUSEMOTION;
		event->motion.x = 240;
		event->motion.y = 8;
		return 1;
	}
	return 0;
}

// pictures: the surfaces have memory, and nobody looks at it
struct SDL_Color { Uint8 r, g, b, a; };
struct SDL_Palette { int ncolors; SDL_Color *colors; };
struct SDL_PixelFormat { SDL_Palette *palette; };
struct SDL_Surface { SDL_PixelFormat *format; int w, h, pitch; void *pixels; };
struct SDL_Window;
struct SDL_Renderer;
struct SDL_Texture;
struct SDL_Cursor;
struct SDL_Rect;
#define SDL_WINDOWPOS_CENTERED 0
#define SDL_WINDOW_RESIZABLE 0
#define SDL_WINDOW_ALLOW_HIGHDPI 0
#define SDL_RENDERER_PRESENTVSYNC 0
#define SDL_PIXELFORMAT_RGB888 0
#define SDL_TEXTUREACCESS_STREAMING 0
#define SDL_DISABLE 0
#define SDL_ENABLE 1
inline SDL_Surface *SDL_CreateRGBSurfaceFrom(void *pixels, int w, int h, int, int pitch, Uint32, Uint32, Uint32, Uint32)
{
	SDL_Surface *surface = (SDL_Surface *)calloc(1, sizeof(SDL_Surface));
	surface->format = (SDL_PixelFormat *)calloc(1, sizeof(SDL_PixelFormat));
	surface->format->palette = (SDL_Palette *)calloc(1, sizeof(SDL_Palette));
	surface->format->palette->ncolors = 256;
	surface->format->palette->colors = (SDL_Color *)calloc(256, sizeof(SDL_Color));
	surface->w = w;
	surface->h = h;
	surface->pitch = pitch;
	surface->pixels = pixels;
	return surface;
}
inline SDL_Surface *SDL_CreateRGBSurface(Uint32, int w, int h, int, Uint32, Uint32, Uint32, Uint32)
{
	return SDL_CreateRGBSurfaceFrom(calloc(w, h), w, h, 8, w, 0, 0, 0, 0);	// lives as long as the program
}
inline void SDL_FreeSurface(SDL_Surface *surface)
{
	free(surface->format->palette->colors);
	free(surface->format->palette);
	free(surface->format);
	free(surface);
}
inline int SDL_LockSurface(SDL_Surface *) { return 0; }
inline void SDL_UnlockSurface(SDL_Surface *) {}
inline int SDL_BlitSurface(SDL_Surface *, const SDL_Rect *, SDL_Surface *, SDL_Rect *) { return 0; }
inline int SDL_SetPaletteColors(SDL_Palette *, const SDL_Color *, int, int) { return 0; }
inline SDL_Window *SDL_CreateWindow(const char *, int, int, int, int, Uint32) { return (SDL_Window *)&Stub_Clock(); }
inline void SDL_SetWindowGrab(SDL_Window *, SDL_bool) {}
inline SDL_Renderer *SDL_CreateRenderer(SDL_Window *, int, Uint32) { return NULL; }
inline int SDL_RenderSetLogicalSize(SDL_Renderer *, int, int) { return 0; }
inline int SDL_RenderSetIntegerScale(SDL_Renderer *, SDL_bool) { return 0; }
inline int SDL_RenderClear(SDL_Renderer *) { return 0; }
inline int SDL_RenderCopy(SDL_Renderer *, SDL_Texture *, const SDL_Rect *, const SDL_Rect *) { return 0; }
inline void SDL_RenderPresent(SDL_Renderer *) {}
inline SDL_Texture *SDL_CreateTexture(SDL_Renderer *, Uint32, int, int, int) { return NULL; }
inline int SDL_LockTextureToSurface(SDL_Texture *, const SDL_Rect *, SDL_Surface **surface) { *surface = NULL; return 0; }
inline void SDL_UnlockTexture(SDL_Texture *) {}
inline SDL_Cursor *SDL_CreateColorCursor(SDL_Surface *, int, int) { return NULL; }
inline void SDL_FreeCursor(SDL_Cursor *) {}
inline void SDL_SetCursor(SDL_Cursor *) {}
inline int SDL_ShowCursor(int) { return 0; }

// sound: no device opens, so the game plays none
typedef Uint32 SDL_AudioDeviceID;
typedef Uint16 SDL_AudioFormat;
struct SDL_AudioSpec {
	int freq;
	SDL_AudioFormat format;
	Uint8 channels, silence;
	Uint16 samples;
	Uint32 size;
	void (*callback)(void *userdata, Uint8 *stream, int len);
	void *userdata;
};
struct SDL_AudioStream;
#define AUDIO_U8 0x0008
#define AUDIO_S8 0x8008
#define AUDIO_S16 0x8010
#define SDL_AUDIO_BITSIZE(format) ((format) & 0xFF)
#define SDL_AUDIO_ALLOW_FREQUENCY_CHANGE 1
#define SDL_AUDIO_ALLOW_CHANNELS_CHANGE 4
#define SDL_AUDIO_ALLOW_SAMPLES_CHANGE 8
inline SDL_AudioDeviceID SDL_OpenAudioDevice(const char *, int, const SDL_AudioSpec *, SDL_AudioSpec *, int) { return 0; }
inline void SDL_CloseAudioDevice(SDL_AudioDeviceID) {}
inline void SDL_PauseAudioDevice(SDL_AudioDeviceID, int) {}
inline void SDL_LockAudioDevice(SDL_AudioDeviceID) {}
inline void SDL_UnlockAudioDevice(SDL_AudioDeviceID) {}
inline SDL_AudioStream *SDL_NewAudioStream(SDL_AudioFormat, Uint8, int, SDL_AudioFormat, Uint8, int) { return NULL; }
inline void SDL_FreeAudioStream(SDL_AudioStream *) {}
inline int SDL_AudioStreamPut(SDL_AudioStream *, const void *, int) { return 0; }
inline int SDL_AudioStreamGet(SDL_AudioStream *, void *, int) { return 0; }
inline int SDL_AudioStreamAvailable(SDL_AudioStream *) { return 0; }
inline int SDL_AudioStreamFlush(SDL_AudioStream *) { return 0; }
inline void SDL_AudioStreamClear(SDL_AudioStream *) {}

// Not part of the original. Runs its assembly for drawing.ts: reads calls from the standard input and writes what each did.
//
// A call: the number of the function, how many numbers and how many buffers it gets, the numbers, and each buffer as its size and its bytes.
// What it did: the number that came back, and the bytes of all its buffers. All numbers have 32 bits.

#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <vector>

struct ViewPort {
	uint8_t *Offset;
	int Width, Height, XAdd, XPos, YPos, Pitch;
	void *GraphicBuff;
};

extern "C" {
	void Buffer_Put_Pixel(void *, int, int, int);
	int Buffer_Get_Pixel(void *, int, int);
	void Buffer_Clear(void *, int);
	void Buffer_Fill_Rect(void *, int, int, int, int, int);
	void Buffer_Draw_Line(void *, int, int, int, int, int);
	void Buffer_Remap(void *, int, int, int, int, void *);
	int Buffer_To_Buffer(void *, int, int, int, int, void *, int);
	int Buffer_To_Page(int, int, int, int, void *, void *);
	int Linear_Blit_To_Linear(void *, void *, int, int, int, int, int, int, int);
	int Linear_Scale_To_Linear(void *, void *, int, int, int, int, int, int, int, int, int, void *);
	int Clip_Rect(int *, int *, int *, int *, int, int);
	int Confine_Rect(int *, int *, int, int, int, int);
	void Buffer_Draw_Stamp_Clip(void *, void *, int, int, int, void *, int, int, int, int);
	uint8_t *Buffer_Print(void *, char const *, int, int, int, int);
	void Set_Font_Palette_Range(void *, int, int);
	int Buffer_Frame_To_Page(int, int, int, int, void *, void *, int, ...);
	void *Build_Fading_Table(void *, void *, int, int);
	void *Conquer_Build_Fading_Table(void *, void *, int, int);
	void Fat_Put_Pixel(int, int, int, int, void *);
	void Asm_Interpolate(void *, void *, int, int, int);

	// What the assembly wants of the rest of the game
	void *FontPtr;
	int FontXSpacing, FontYSpacing;
	char *BigShapeBufferStart, *TheaterShapeBufferStart;
	int UseBigShapeBuffer, IsTheaterShape, MMXAvailable;
	void MMX_Done() {}
	uint8_t PaletteInterpolationTable[65536];
	void *InterpolationPalette;
	void _IPX_Initialise() {}
}

enum { SHAPE_FADING = 0x0100, SHAPE_PREDATOR = 0x0200, SHAPE_GHOST = 0x1000 };

struct ShapeHeader {
	int draw_flags;
	int shape_data;
	int shape_buffer;
	uint8_t lines[1024];
};

static bool Read(void *data, size_t size)
{
	return fread(data, 1, size, stdin) == size;
}

static int Number()
{
	int number;
	if (!Read(&number, 4)) exit(2);
	return number;
}

int main()
{
	static ShapeHeader _header;
	static uint8_t _noicons[32];
	static uint8_t _plain[] = {0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15};
	int function;
	while (Read(&function, 4)) {
		std::vector<int> a(Number());
		std::vector<std::vector<uint8_t>> b(Number());
		if (!a.empty() && !Read(a.data(), a.size() * 4)) return 2;
		for (auto &buffer : b) {
			buffer.resize(Number());
			if (!buffer.empty() && !Read(buffer.data(), buffer.size())) return 2;
		}

		// The first four numbers of each function that draws are a view port on the first buffer: where it begins, its width, height and XAdd
		ViewPort page = {}, other = {};
		if (a.size() >= 4 && !b.empty()) page = {&b[0][a[0]], a[1], a[2], a[3], 0, 0, 0, nullptr};
		auto Table = [&](size_t index) -> void * { return b.size() > index && !b[index].empty() ? b[index].data() : nullptr; };
		int result = 0;
		switch (function) {
			case 0: Buffer_Put_Pixel(&page, a[4], a[5], a[6]); break;
			case 1: result = Buffer_Get_Pixel(&page, a[4], a[5]); break;
			case 2: Buffer_Clear(&page, a[4]); break;
			case 3: Buffer_Fill_Rect(&page, a[4], a[5], a[6], a[7], a[8]); break;
			case 4: Buffer_Draw_Line(&page, a[4], a[5], a[6], a[7], a[8]); break;
			case 5: Buffer_Remap(&page, a[4], a[5], a[6], a[7], Table(1)); break;
			case 6: Buffer_To_Buffer(&page, a[4], a[5], a[6], a[7], Table(1), a[8]); break;
			case 7: Buffer_To_Page(a[4], a[5], a[6], a[7], Table(1), &page); break;
			case 8:		// from page to page, or on the same one when there is no second buffer
			case 9:
				other = {&b[Table(1) ? 1 : 0][a[4]], a[5], a[6], a[7], 0, 0, 0, nullptr};
				if (function == 8) Linear_Blit_To_Linear(&page, &other, a[8], a[9], a[10], a[11], a[12], a[13], a[14]);
				else Linear_Scale_To_Linear(&page, &other, a[8], a[9], a[10], a[11], a[12], a[13], a[14], a[15], a[16], Table(2));
				break;
			case 10: {
				int *rect = (int *)b[0].data();
				result = Clip_Rect(&rect[0], &rect[1], &rect[2], &rect[3], a[0], a[1]);
				break;
			}
			case 11: {
				int *rect = (int *)b[0].data();
				result = Confine_Rect(&rect[0], &rect[1], rect[2], rect[3], a[0], a[1]);
				break;
			}
			case 12:
				// It remembers the last set by its address
				Buffer_Draw_Stamp_Clip(&page, _noicons, 0, 0, 0, nullptr, 0, 0, 0, 0);
				Buffer_Draw_Stamp_Clip(&page, Table(1), a[4], a[5], a[6], Table(2), a[7], a[8], a[9], a[10]);
				break;
			case 13: {
				FontPtr = Table(1);
				FontXSpacing = a[8];
				FontYSpacing = a[9];
				Set_Font_Palette_Range(_plain, 0, 15);
				Set_Font_Palette_Range(Table(3), a[10], a[11]);
				uint8_t *next = Buffer_Print(&page, (char const *)Table(2), a[4], a[5], a[6], a[7]);
				result = next ? next - b[0].data() : 0;
				break;
			}
			case 14: {	// x, y, width, height, flags, count of fades, offset for the predator, big shape buffer, first draw with these flags (-1: none)
				int flags = a[8];
				int options[5], *option = options;
				if (flags & SHAPE_GHOST) *option++ = (int)Table(2);
				if (flags & SHAPE_FADING) { *option++ = (int)Table(3); *option++ = a[9]; }
				if (flags & SHAPE_PREDATOR) *option++ = a[10];
				void *source = Table(1);
				UseBigShapeBuffer = a[11];
				if (UseBigShapeBuffer) {
					_header.draw_flags = -1;
					_header.shape_data = 0;
					BigShapeBufferStart = (char *)source;
					source = &_header;
				}
				if (a[12] >= 0) {	// drawn once before, elsewhere
					std::vector<uint8_t> before(b[0]);
					ViewPort elsewhere = page;
					elsewhere.Offset = &before[a[0]];
					int first = a[12] & SHAPE_GHOST ? (int)Table(2) : (int)Table(3);
					if ((a[12] & (SHAPE_GHOST | SHAPE_FADING)) == (SHAPE_GHOST | SHAPE_FADING)) Buffer_Frame_To_Page(a[4], a[5], a[6], a[7], source, &elsewhere, a[12], Table(2), Table(3), 1, 0);
					else Buffer_Frame_To_Page(a[4], a[5], a[6], a[7], source, &elsewhere, a[12], first, 1, 0);
				}
				Buffer_Frame_To_Page(a[4], a[5], a[6], a[7], source, &page, flags, options[0], options[1], options[2], options[3], options[4]);
				break;
			}
			case 15: Build_Fading_Table(Table(0), Table(1), a[0], a[1]); break;
			case 16: Conquer_Build_Fading_Table(Table(0), Table(1), a[0], a[1]); break;
			case 17: Fat_Put_Pixel(a[4], a[5], a[6], a[7], &page); break;
			case 18:	// lines, width, bytes from each second line of the page to the next
				memcpy(PaletteInterpolationTable, Table(2), 65536);
				Asm_Interpolate(Table(0), Table(1), a[0], a[1], a[2]);
				break;
			default: return 2;
		}
		fwrite(&result, 4, 1, stdout);
		for (auto &buffer : b) fwrite(buffer.data(), 1, buffer.size(), stdout);
	}
	return 0;
}

# How the C++ is translated

The source is the folder `TD` of `https://github.com/Daft-Freak/CnC_and_Red_Alert` at `b181326e2b4228ca57c93e03a0c9db9c6d0bf70f`. Where that fork rewrote
assembly or changed a rule, Electronic Arts' release (`https://github.com/electronicarts/CnC_Tiberian_Dawn` at `e0d372dc582c053a699114942b984dad0457f9b3`) decides,
and where a compiler decides, the game's own program. Red Alert, which grew out of this C++, is translated in the same way in `https://github.com/discordwell/red-alert-ts`.

- One C++ file becomes one TypeScript file of the same name: `TD/drive.cpp` becomes `src/engine/drive.ts`. `docs/source-map.md` says for every file where it went.
- Classes, functions, fields and constants keep their C++ names, and functions their order in the file. Statements keep their order, above all calls that draw a random number.
- Each file starts with the original's copyright and GPL notice, and a line that says what was translated and changed. The library of the game, `WIN32LIB`, was only published with
  Red Alert, so its files have the notice of that game.
- `int` and `long` are 32 bits wide and wrap (`| 0`, `Math.imul`). Division truncates toward zero. `char` (it has a sign), `short`, enums and bit fields keep their widths.
- The engine runs in Node without a browser. It reads no clock, no `Math.random` and no DOM. Drawing, sound and input read its state or queue orders.
- No special case for a mission, a tick or an object. A difference from the original has a cause in the translation.
- Node runs the files as they are, so only TypeScript that can be stripped: no `enum`, no `namespace`, no parameter properties. Imports end in `.ts`.
- The game's data is never committed. Tools find it in the folder named by `TD_DATA`, or in `data/`.

Folders: `src/engine` the game, `src/formats` the file formats, `src/browser` drawing, sound and input, `judge` the comparison with the original.

## What is left out

- What a game of one person never calls: play over a network or a modem, the editor, the keys and displays for debugging, the recording of a game. A function that is missing here is one
  that nobody would call.
- Saving, loading and the debug dumps copy raw memory in the C++ and have no function in the classes: `Load`, `Save`, `Code_Pointers`, `Decode_Pointers`, `Write_INI`, `Debug_Dump` and
  `Validate`. `src/engine/saveload.ts` finds the state of the game by itself. So state belongs into a field, a static field or an exported object, not into a variable that a file keeps to itself.
- What stays although no game comes there says so in a comment, `// Never:` with the reason. What only the page comes to has `// Page:` with the test that looks at it.
  `judge/reach.ts` reads both, and lists everything else that no judged run has reached.

## Objects and memory

- `src/engine/defines.ts` holds every enum and numeric macro of the headers, used or not. `node tools/enums.ts <C++ folder>` writes it. Do not edit it by hand.
- An object lives at a fixed place in the heap of its class (`src/engine/heap.ts`). The first free place is given out again, and `ActivePointers` keeps the order of allocation.
  `Heap.ID(object)` is the place, `Heap.Ptr(i)` the i-th active object, `Heap.Raw_Ptr(place)` the object at a place, in use or not.
- A place keeps one JavaScript object for good. `Allocate` blanks it, as `memset` does. So an old pointer to a freed object sees the new one, as in the original.
- The blank object, `new XClass()` in TypeScript, is the memory after `memset`: every number 0, every flag false, every pointer null, every array filled with 0. What the C++ constructors set
  belongs into `Construct_X`, not into the initial values of the fields.
- `new InfantryClass(type, house)` is `InfantryClass.New(type, house)`: allocate, stop at `null`, set `IsActive`, then `Construct_Infantry(type, house)`. `delete p` is `p.Delete()`: `Destruct_Infantry()`,
  clear `IsActive`, free the place, in the order of the C++ `operator delete`.
- `Construct_X` calls its base's first and `Destruct_X` its base's last. The class is in the name because the parameters differ between base and heir.
- `new X(..., Random_Pick(...))` asks the heap for a place first. On a full heap the arguments are not evaluated, so nothing is drawn. Look at `Heap.Avail()` first where an argument draws.
- A pointer is a reference or `null`. A `TARGET` is the original's 16-bit number: the kind in the upper 4 bits, the value in the lower 12.
- Bit fields of one bit are booleans. A `COORDINATE` is kept as a signed 32-bit number: compare `a >>> 0` with `b >>> 0` where the C++ compares two of them. A `CELL` has 16 bits with a sign.
- The C++ writes past the end of some arrays and works with what lies behind them. Keep the effect if the game depends on it, and say so in a comment.
- The original's compiler evaluated the arguments of a call from the last to the first. Where two of them draw a random number or change something, draw for the last one first, each into a `const`.
- The original's compiler made an enum as narrow as its values allow. The comment above each enum in `defines.ts` has the width. It matters where a number from a file or a sum goes into one.
- Fractions are plain integers of which 256 make a whole: `Fixed_To_Cardinal(base, fixed)` and `Cardinal_To_Fixed(base, cardinal)` of `coord.ts`. There is no class for them.
- `Random_Pick` and `IRandom` draw from the C library's generator, `Random()` and `Sim_Random_Pick` from two others: `random.ts`. All three decide the game. A pick between two equal numbers still draws.

## Files and names

- Every engine file imports from `./all.ts` and from nowhere else in the engine. `all.ts` lists each class behind its base, since the classes refer to each other in circles.
  While a file is loading, it can only use what `all.ts` lists before it. Inside functions everything can be used.
- What decides the game is in `src/engine/X.ts`, and what only shows it in `src/browser/draw/X.ts`. The engine's class has a function that draws too, and it throws `Undrawn`. The file in
  `src/browser/draw` puts the real one in its place, on the prototype. Without the page nobody calls it. Where drawing changes the state of the game, the engine has that half, and the page the whole.
- What the C++ has from its language or its library and TypeScript has not is in `translation.ts`: `Ref`, `atoi`, `stricmp`, `sprintf`, and `Tokens` for `strtok`.
- A name with several signatures has the types of its parameters as an ending, in all classes that share the name: `What_Action_Object`, `What_Action_Cell`, `Occupy_List_Bool`, `Occupy_List_Void`. The
  ending is the type without `Class`, `*`, `&` and `const`, first letter large and the rest small: `Housestype`, `Coordinate`, `Target`, `Int`. One that nobody mistakes has none.
- A parameter that the C++ takes by reference and writes to is a `Ref`: `damage.Value`.
- Where a class has several bases, the first is the base and the others are members: `Flasher`, `Stage`, `Cargo`, `Door`, `Crew`, `Fly`, `Fuse`. `Set_Rate(1)` of a `TechnoClass` is `this.Stage.Set_Rate(1)`.
- A field that hides one of the base class has the class as an ending: `IsToRedraw_Radar`.
- `Map[cell]` is `Map.Cell(cell)`: the C++ does not check the number either, and a cell outside of the map is an empty one here. `Map[coord]` does not exist in this game.
- A type class keeps its objects in `Pointers`, and `As_Reference(type)` finds one. `Class` of an object is a reference to such an object, not a number.
- `operator X()` is spelled out: a timer is `timer.Time()`, a facing `facing.Current()`, an object as its type `object.Class.Type`, a house as its number `house.Class.House`.
- An order is made by one of the functions `EventClass_...` of `event.ts` and goes in with `OutList.Add(...)`.
- Text is a string of characters from 0 to 255. A function that fills a buffer returns the string. The text of an INI file is such a string too: `profile.ts` reads it. The C++ asks for the names of a section with
  `WWGetPrivateProfileString(section, NULL, ...)`, which is `WWGetPrivateProfileEntries(section, retlen, profile)`. Without a default an entry that is missing gives `null`: then the old value stays.
- Globals are in `src/engine/globals.ts`. Heaps and single objects are constants (`Infantry`, `Map`, `Base`); plain variables are fields of `G` (`G.PlayerPtr`, `G.GameActive`). `Frame` is in `ftimer.ts`.
- `static` variables of a function that keep a value between two calls are fields of an exported object in the same file: `ScenarioStatics` in `scenario.ts`.

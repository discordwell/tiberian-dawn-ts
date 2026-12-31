# Command & Conquer in TypeScript

The engine of Command & Conquer (1995, also called Tiberian Dawn), translated into TypeScript from the C++ that Electronic Arts published, to run in a browser.

It is not made or supported by Electronic Arts. The C++ is under the GPL v3 with additional terms (`LICENSE.md`), and so is this. The game's data is not in this repository.

How to play it stands [below the table](#play-it).

## How far it is

`judge/` runs each mission in the original and in this port, with the same random numbers and the same orders, and compares the whole state of the game after every tick: every object with all its
fields, the houses, teams, triggers, the 4096 cells of the map and the order of the lists. `judge/README.md` says how.

<!-- judge/table.ts writes from here -->

How many ticks each mission runs exactly like the original, of 5000, without orders from the player (seed 1, difficulty 1, 2026-12-31). Where it differs, the first field that does stands behind the number, with the C++ function that writes it.

**56 of 56 missions agree in every tick.**

| Mission | Without orders | With orders by chance | A won play | A lost play |
|---|---|---|---|---|
| SCB01EA | **all 5000** | - | - | - |
| SCB02EA | **all 5000** | - | - | - |
| SCB02EB | **all 5000** | - | - | - |
| SCB03EA | **all 5000** | - | - | - |
| SCB03EB | **all 5000** | - | - | - |
| SCB04EA | **all 5000** | - | - | - |
| SCB04EB | **all 5000** | - | - | - |
| SCB05EA | **all 5000** | - | - | - |
| SCB06EA | **all 5000** | - | - | - |
| SCB06EB | **all 5000** | - | - | - |
| SCB06EC | **all 5000** | - | - | - |
| SCB07EA | **all 5000** | - | - | - |
| SCB07EB | **all 5000** | - | - | - |
| SCB07EC | **all 5000** | - | - | - |
| SCB08EA | **all 5000** | - | - | - |
| SCB08EB | **all 5000** | - | - | - |
| SCB09EA | **all 5000** | - | - | - |
| SCB10EA | **all 5000** | - | - | - |
| SCB10EB | **all 5000** | - | - | - |
| SCB11EA | **all 5000** | - | - | - |
| SCB11EB | **all 5000** | - | - | - |
| SCB12EA | **all 5000** | - | - | - |
| SCB13EA | **all 5000** | - | - | - |
| SCB13EB | **all 5000** | - | - | - |
| SCB13EC | **all 5000** | - | - | - |
| SCG01EA | **all 5000** | - | - | - |
| SCG02EA | **all 5000** | - | - | - |
| SCG03EA | **all 5000** | - | - | - |
| SCG04EA | **all 5000** | - | - | - |
| SCG04WA | **all 5000** | - | - | - |
| SCG04WB | **all 5000** | - | - | - |
| SCG05EA | **all 5000** | - | - | - |
| SCG05EB | **all 5000** | - | - | - |
| SCG05WA | **all 5000** | - | - | - |
| SCG05WB | **all 5000** | - | - | - |
| SCG06EA | **all 5000** | - | - | - |
| SCG07EA | **all 5000** | - | - | - |
| SCG08EA | **all 5000** | - | - | - |
| SCG08EB | **all 5000** | - | - | - |
| SCG09EA | **all 5000** | - | - | - |
| SCG10EA | **all 5000** | - | - | - |
| SCG10EB | **all 5000** | - | - | - |
| SCG11EA | **all 5000** | - | - | - |
| SCG12EA | **all 5000** | - | - | - |
| SCG12EB | **all 5000** | - | - | - |
| SCG13EA | **all 5000** | - | - | - |
| SCG13EB | **all 5000** | - | - | - |
| SCG14EA | **all 5000** | - | - | - |
| SCG15EA | **all 5000** | - | - | - |
| SCG15EB | **all 5000** | - | - | - |
| SCG15EC | **all 5000** | - | - | - |
| SCJ01EA | **all 5000** | - | - | - |
| SCJ02EA | **all 5000** | - | - | - |
| SCJ03EA | **all 5000** | - | - | - |
| SCJ04EA | **all 5000** | - | - | - |
| SCJ05EA | **all 5000** | - | - | - |

<!-- to here -->

A skirmish is held against the original in the same way: it is the original's network game, with one person and the computer in the houses that are left. On all 16 maps for several players, against
one to five houses, with bases and without, with many seeds and other settings each, all battles agree for 12000 ticks, without orders and with those of a player who does things by chance.

## Play it

You need Node 24, pnpm (`npm install -g pnpm`), and the files of a copy of your own of Command & Conquer for Windows 95. Electronic Arts gave the game away in 2007. Any of these will do:

- the images of its two discs (`GDI95.ISO` and `NOD95.ISO`), or the discs themselves
- the folder of an installed game together with the MIX files of a disc
- a folder with all the MIX files

```sh
git clone https://github.com/discordwell/tiberian-dawn-ts
cd tiberian-dawn-ts
pnpm install
node tools/page.ts --serve 8000    # then open http://localhost:8000/ and choose the files
```

You can choose several files or folders, one after the other. The page says what is still missing, and starts when the game is complete. One disc is enough for the missions of its side and the first one of the other. The other disc can come later: with `Options` and `Game Files` in the menu, or when a campaign asks for it.

| From | Files | |
|---|---|---|
| each disc | `CONQUER`, `GENERAL`, `SOUNDS`, `DESERT`, `TEMPERAT`, `WINTER` `.MIX` | needed |
| an installed game, or `INSTALL/SETUP.Z` on each disc | `CCLOCAL`, `UPDATE`, `UPDATEC`, `SPEECH`, `TRANSIT`, `DESEICNH`, `TEMPICNH`, `WINTICNH` `.MIX` | needed, with the others 25 MB |
| each disc | `SCORES.MIX` | the music, 39 MB |
| each disc | `MOVIES.MIX` | the films of its side, 450 MB |
| The Covert Operations | `SC-000.MIX`, `SC-001.MIX` | more missions |

The files stay in your browser, and nothing is sent anywhere. With `--data FOLDER` the page takes them from a folder of this machine, such as a disc or the folder with both images. `node tools/page.ts` writes the page into `dist/`, for any web server. `--files ADDRESS` lets it take the game's files from an address; for the films that server has to answer requests for a part of a file.

It runs in Chrome, Firefox and Safari from 2023 or later. The tests run in Playwright's Chromium, Firefox and WebKit, the engine of Safari. Safari deletes what a page has kept, files and games, after seven days of use without a visit to it; a game that is saved to a file stays.

**The first start** shows the introduction, if its film is there, and then lets you choose your side, as in 1995. Escape ends the film and leads to the menu. From then on the film with the logo comes before the menu, and the introduction has a button there.

**The menu** is that of 1995, with other entries where the original has games over a network and the way out. `Start New Game` lets you choose the side. `Choose a Mission` starts any mission of either campaign, and the five with dinosaurs that the game hid. `Skirmish` is a battle against one to five houses of the computer, on the maps for several players. `Options` has the difficulty of a new game, the files and what the game of 1995 had not.

**Films.** They stay on your disk, and the page reads each while it plays. Chrome finds them again at the next start and asks you first. In Firefox and Safari choose them again, or let the browser keep a copy: the box in which you choose the files has a button for it. A film that is not there is passed over, and the briefing of a mission is then a text. `Restate` in the options shows the briefing again. A browser lets no page make a sound before the first click, so a box with one button may come before the film at the start.

**Saved games.** Games are saved in the browser or to a file, from the options. A game of an older version of the page goes on in a newer one. Those of the program of 1995 cannot be read. The page also saves by itself: when a mission begins, when the options are open, when the tab is hidden or closed, and every two minutes in play, or every six where it takes more than a twentieth of a second. To go on after closing the tab, choose `Load Mission` in the menu. Below the list of the saved games are the buttons for files.

**Mouse and keys** do what they did in 1995:

| | What it does |
|---|---|
| Click; drag | Selects, or gives an order to what is selected; selects all soldiers and vehicles in a box |
| Right click | Lets go of whatever is selected or about to be placed. In the sidebar it puts work on hold, and then cancels it |
| Mouse at the edge | Scrolls the map |
| Ctrl and click; alt and click | Fires at anything; moves there, also onto something |
| Ctrl, alt and click | Guards the area there |
| Shift and click | Adds to what is selected, or takes away from it |
| Escape, space | Options. The game stands still. In Firefox and Safari Escape also ends the full screen |
| Arrow keys, Enter, Escape in the menu and the options | Move from button to button, press one, go back. Tab reaches everything, also what the mouse alone could reach in 1995 |
| Escape in a film | Ends it |
| Tab; up, down | Opens and closes the sidebar; moves it |
| Ctrl and 1 to 9; the number; with shift; with alt | Makes a group; selects it; adds it to the selection; selects and shows it |
| S, G, X | Stop, guard the area, scatter |
| N; with shift | Selects and shows the next one; the previous one |
| H; Home | Selects and shows the construction yard; shows what is selected |
| Ctrl and F7 to F10; the key | Remembers a place; goes there. On a Mac with fn |
| R | Gives up |
| A | In a skirmish: offers or ends an alliance with the house of what is selected |

## What differs from 1995

The rules, the missions, the pictures and the order of the sounds are those of the original, tick for tick. Different are:

- The menu and the options are the original's, with a few buttons more. Only the box in which you choose the files, and one that tells of an error, are plain ones of the page.
- Easy, normal and hard can be chosen in the options of the menu. The program had them only on its command line.
- The dinosaurs need no secret word on the command line.
- A sound beside the view comes from its side. The Windows version reckoned the side and then played it in the middle.
- The original kept brightness and contrast in another unit than it read them, so that they changed with each start. Here they stay.
- In a few rare cases the original crashes or never comes back, such as when an unarmed vehicle explodes while 300 soldiers are on the map. Here the game goes on. `judge/README.md` lists them.
- In 1995 nothing ended the introduction at the first start. Here Escape does.
- While another window is in front the original was silent, and a film stood still. Here both go on, unless you choose otherwise in the options.
- There is no game over a network, by modem or cable.
- The missions of The Covert Operations were not at hand. Missions made in the same way (`SCG20EA.INI` and `SCG20EA.BIN` in a file `SC-000.MIX`) run: they stand in the list of missions under their own names, show their briefing as text and end with the score.
- Some files that the game asks for are on neither disc, and here as there nothing is heard: four sounds of the dinosaurs, that of the grenade when it is thrown, and one answer of the soldiers.

`More Options` offers what the game of 1995 had not. All of it is off until you switch it on, and none changes a rule of the game: the arrow keys scroll the map, the wheel moves the column of the sidebar under the pointer, the mouse stays in the window (for a second screen; Escape frees it and opens the options), the game pauses while another window is in use, and films lose the black lines that the original leaves between theirs.

## Work on it

```sh
node tools/data.ts GDI95.ISO NOD95.ISO                        # takes what the game needs out of the images of the discs, into data/
npx playwright install --with-deps chromium firefox webkit    # the browsers in which the page is tested
TD_DATA=data TD_DISCS=/folder/with/the/images pnpm test       # what is missing is skipped
pnpm check                                                    # the types
```

`judge/README.md` says how to compare a mission with the original, `docs/translating.md` how the C++ was translated, and `docs/source-map.md` what each file of it holds and where a straightforward translation goes wrong.

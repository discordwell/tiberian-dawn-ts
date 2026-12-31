# Command & Conquer in TypeScript

The engine of Command & Conquer (1995, also called Tiberian Dawn), translated into TypeScript from the C++ that Electronic Arts published, to run in a browser.

It is not made or supported by Electronic Arts. The C++ is under the GPL v3 with additional terms (`LICENSE.md`), and so is this. The game's data is not in this repository.

How to play it stands [below the table](#play-it).

## How far it is

`judge/` runs each mission in the original and in this port, with the same random numbers and the same orders, and compares the whole state of the game after every tick: every object with all its
fields, the houses, teams, triggers, the 4096 cells of the map and the order of the lists. `judge/README.md` says how.

<!-- judge/table.ts writes from here -->

How many ticks each mission runs exactly like the original, of 5000, without orders from the player (seed 1, difficulty 1, 2026-12-31). Where it differs, the first field that does stands behind the number, with the C++ function that writes it.

**56 of 56 missions agree in every tick.** With the orders of somebody who plays by chance, 56 of 56 do for 12000 ticks. Of the whole plays, won and lost, 179 of 179 agree from the first tick to the last.

| Mission | Without orders | With orders by chance | A won play | A lost play |
|---|---|---|---|---|
| SCB01EA | **all 5000** | **all 12000** | **all 3898** | **all 4201** |
| SCB02EA | **all 5000** | **all 12000** | **all 12015** | **all 13247** |
| SCB02EB | **all 5000** | **all 12000** | **all 18269** | **all 10543** |
| SCB03EA | **all 5000** | **all 12000** | **all 30755** | **all 9220** |
| SCB03EB | **all 5000** | **all 12000** | **all 15863** | **all 14739** |
| SCB04EA | **all 5000** | **all 12000** | **all 5154** | **all 6145** |
| SCB04EB | **all 5000** | **all 12000** | **all 6358** | **all 6936** |
| SCB05EA | **all 5000** | **all 12000** | **all 15994** | **all 6524** |
| SCB06EA | **all 5000** | **all 12000** | **all 3146** | **all 5891** |
| SCB06EB | **all 5000** | **all 12000** | **all 2195** | **all 7248** |
| SCB06EC | **all 5000** | **all 12000** | **all 4704** | **all 4748** |
| SCB07EA | **all 5000** | **all 12000** | **all 12005** | **all 32779** |
| SCB07EB | **all 5000** | **all 12000** | **all 22701** | **all 54512** |
| SCB07EC | **all 5000** | **all 12000** | **all 13054** | **all 9112** |
| SCB08EA | **all 5000** | **all 12000** | **all 36762** | **all 1062** |
| SCB08EB | **all 5000** | **all 12000** | **all 64452** | **all 675** |
| SCB09EA | **all 5000** | **all 12000** | **all 62764** | **all 13992** |
| SCB10EA | **all 5000** | **all 12000** | **all 7798** | **all 9438** |
| SCB10EB | **all 5000** | **all 12000** | **all 21891** | **all 3660** |
| SCB11EA | **all 5000** | **all 12000** | **all 132379** | **all 15637** |
| SCB11EB | **all 5000** | **all 12000** | **all 65869** | **all 3384** |
| SCB12EA | **all 5000** | **all 12000** | **all 13287** | **all 32919** |
| SCB13EA | **all 5000** | **all 12000** | **all 64392** | **all 19814** |
| SCB13EB | **all 5000** | **all 12000** | **all 90556** | **all 59229** |
| SCB13EC | **all 5000** | **all 12000** | **all 174482** | **all 36928** |
| SCG01EA | **all 5000** | **all 12000** | **all 2324** | **all 3546** |
| SCG02EA | **all 5000** | **all 12000** | **all 6614** | **all 3639** |
| SCG03EA | **all 5000** | **all 12000** | **all 22640** | **all 9952** |
| SCG04EA | **all 5000** | **all 12000** | **all 4428** | **all 8414** |
| SCG04WA | **all 5000** | **all 12000** | **all 2766** | **all 6664** |
| SCG04WB | **all 5000** | **all 12000** | **all 11184** | **all 5788** |
| SCG05EA | **all 5000** | **all 12000** | **all 40097** | **all 5486** |
| SCG05EB | **all 5000** | **all 12000** | **all 46696** | **all 41071** |
| SCG05WA | **all 5000** | **all 12000** | **all 13417** | **all 5697** |
| SCG05WB | **all 5000** | **all 12000** | **all 19852** | **all 3792** |
| SCG06EA | **all 5000** | **all 12000** | **all 5047** | **all 2861** |
| SCG07EA | **all 5000** | **all 12000** | **all 39334** | **all 11696** |
| SCG08EA | **all 5000** | **all 12000** | **all 11651** | **all 10017** |
| SCG08EB | **all 5000** | **all 12000** | **all 43707** | **all 9648** |
| SCG09EA | **all 5000** | **all 12000** | **all 14603** | **all 12689** |
| SCG10EA | **all 5000** | **all 12000** | **all 63136** | **all 16066** |
| SCG10EB | **all 5000** | **all 12000** | **all 53239** | **all 10788** |
| SCG11EA | **all 5000** | **all 12000** | **all 9085** | **all 5070** |
| SCG12EA | **all 5000** | **all 12000** | **all 4456** | **all 59763** |
| SCG12EB | **all 5000** | **all 12000** | **all 25859** | **all 46192** |
| SCG13EA | **all 5000** | **all 12000** | **all 2911** | **all 11410** |
| SCG13EB | **all 5000** | **all 12000** | **all 2996** | **all 11410** |
| SCG14EA | **all 5000** | **all 12000** | **all 17884** | **all 9295** |
| SCG15EA | **all 5000** | **all 12000** | **all 60556** | **all 13146** |
| SCG15EB | **all 5000** | **all 12000** | **all 120141** | **all 9383** |
| SCG15EC | **all 5000** | **all 12000** | **all 109588** | **all 22155** |
| SCJ01EA | **all 5000** | **all 12000** | **all 5328** | **all 5488** |
| SCJ02EA | **all 5000** | **all 12000** | **all 11971** | **all 466** |
| SCJ03EA | **all 5000** | **all 12000** | **all 22803** | **all 1833** |
| SCJ04EA | **all 5000** | **all 12000** | **all 38076** | **all 6082** |
| SCJ05EA | **all 5000** | **all 12000** | **all 14309** | **all 8018** |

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

**Saved games.** Games are saved in the browser or to a file, from the options. A game of an older version of the page goes on in a newer one. One that the player saved goes on as in the original, which forgets a few things ([`judge/README.md`](judge/README.md#saved-games)), such as the random numbers: a battle that is fought again may end otherwise. One that the page saved by itself keeps everything. Those of the program of 1995 cannot be read. The page also saves by itself: when a mission begins, when the options are open, when the tab is hidden or closed, and every two minutes in play, or every six where it takes more than a twentieth of a second. To go on after closing the tab, choose `Load Mission` in the menu. Below the list of the saved games are the buttons for files.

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

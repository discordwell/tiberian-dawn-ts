# Command & Conquer in TypeScript

The engine of Command & Conquer (1995, also called Tiberian Dawn), translated into TypeScript from the C++ that Electronic Arts published, to run in a browser.

It is not made or supported by Electronic Arts. The C++ is under the GPL v3 with additional terms (`LICENSE.md`), and so is this. The game's data is not in this repository.

## How far it is

`judge/` runs each mission in the original and in this port, with the same random numbers and the same orders, and compares the whole state of the game after every tick: every object with all its
fields, the houses, teams, triggers, the 4096 cells of the map and the order of the lists. `judge/README.md` says how.

<!-- judge/table.ts writes from here -->

How many ticks each mission runs exactly like the original, of 5000, without orders from the player (seed 1, difficulty 1, 2026-12-31). Where it differs, the first field that does stands behind the number, with the C++ function that writes it.

**64 of 64 missions agree in every tick.**

| Mission | Without orders | With orders by chance | A won play | A lost play |
|---|---|---|---|---|
| SCB01EA | **all 5000** | - | - | - |
| SCB02EA | **all 5000** | - | - | - |
| SCB02EB | **all 5000** | - | - | - |
| SCB03EA | **all 5000** | - | - | - |
| SCB03EB | **all 5000** | - | - | - |
| SCB04EA | **all 5000** | - | - | - |
| SCB04EB | **all 5000** | - | - | - |
| SCB04WL | **all 5000** | - | - | - |
| SCB05EA | **all 5000** | - | - | - |
| SCB05EL | **all 5000** | - | - | - |
| SCB05WL | **all 5000** | - | - | - |
| SCB06EA | **all 5000** | - | - | - |
| SCB06EB | **all 5000** | - | - | - |
| SCB06EC | **all 5000** | - | - | - |
| SCB07EA | **all 5000** | - | - | - |
| SCB07EB | **all 5000** | - | - | - |
| SCB07EC | **all 5000** | - | - | - |
| SCB08EA | **all 5000** | - | - | - |
| SCB08EB | **all 5000** | - | - | - |
| SCB08EL | **all 5000** | - | - | - |
| SCB09EA | **all 5000** | - | - | - |
| SCB10EA | **all 5000** | - | - | - |
| SCB10EB | **all 5000** | - | - | - |
| SCB10EL | **all 5000** | - | - | - |
| SCB11EA | **all 5000** | - | - | - |
| SCB11EB | **all 5000** | - | - | - |
| SCB12EA | **all 5000** | - | - | - |
| SCB12EL | **all 5000** | - | - | - |
| SCB13EA | **all 5000** | - | - | - |
| SCB13EB | **all 5000** | - | - | - |
| SCB13EC | **all 5000** | - | - | - |
| SCB13EL | **all 5000** | - | - | - |
| SCB15EL | **all 5000** | - | - | - |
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

## The data

The game was given away by its makers in 2007. From images of its two discs (Command & Conquer for Windows 95) `node tools/data.ts GDI95.ISO NOD95.ISO` takes what the game needs into `data/`.

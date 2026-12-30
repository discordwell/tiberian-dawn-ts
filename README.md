# Command & Conquer in TypeScript

The engine of Command & Conquer (1995, also called Tiberian Dawn), translated into TypeScript from the C++ that Electronic Arts published, to run in a browser.

It is not made or supported by Electronic Arts. The C++ is under the GPL v3 with additional terms (`LICENSE.md`), and so is this. The game's data is not in this repository.

## How far it is

`judge/` runs each mission in the original and in this port, with the same random numbers and the same orders, and compares the whole state of the game after every tick: every object with all its
fields, the houses, teams, triggers, the 4096 cells of the map and the order of the lists. `judge/README.md` says how.

<!-- judge/table.ts writes from here -->

<!-- to here -->

## The data

The game was given away by its makers in 2007. From images of its two discs (Command & Conquer for Windows 95) `node tools/data.ts GDI95.ISO NOD95.ISO` takes what the game needs into `data/`.

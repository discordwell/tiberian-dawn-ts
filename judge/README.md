# The judge

It runs a mission in the original and in the port, with the same seed and the same orders, and compares the whole state of the game after every tick. It names the first tick, object and
field in which they differ, and the C++ function that writes that field.

The original is the published C++, compiled without a screen by `tools/original/build.sh`, with a patch that brings back what the game's own program did where today's compilers or the port to
SDL do something else ([what it changes](#what-the-originals-build-changes)). `tools/original/judge.cpp` plays the mission in it, `port.ts` in the port. Both write the same kind of record
(`format.ts`), and `compare.ts` holds one against the other. A second pair does the same with the pictures.

## Set up

You need Linux, Node 24, the images of the game's two discs (the README of the repository says where they come from), and for the C++ clang with the 32-bit libraries (`g++-multilib` on
Ubuntu), CMake and Ninja. The pictures also need `python3`, `nasm` and a clone of Electronic Arts' own release, since its assembly is not in the other clone.

```sh
pnpm install
node tools/data.ts GDI95.ISO NOD95.ISO    # into data/, or the folder that TD_DATA names
git clone https://github.com/Daft-Freak/CnC_and_Red_Alert ../original-source
git clone https://github.com/electronicarts/CnC_Tiberian_Dawn ../release
tools/original/build.sh ../original-source build/original native
tools/original/build.sh ../original-source build/original detail
tools/original/build.sh ../original-source build/original picture ../release
```

`native` is the reference. `detail` is the same with a log of what each function draws and writes. `picture` also draws. `build.sh` lists the other variants. A build that is
older than the files in `tools/original` is refused. `TD_ORIGINAL` names the folder with the builds, if it is not `build/original`. `TD_DATA` may name several folders with `:` between
them. Where two have a file of one name, the first counts, but of `GENERAL.MIX`, which each disc has with the missions of its side, both are read. Each run works in a folder of its own with links
to the data, and writes nothing into it.

## Repeat the proof

In this order. The times are for a machine with 8 threads.

```sh
node judge/run.ts SCB01EA --port native --fault "77 draw"    # first the judge itself: one random number too many in tick 77 is found there
node judge/run.ts SCB01EA --port native --fault "77 UNIT 0"  # and one point of health less
node judge/run.ts                                            # every mission, 5000 ticks, without orders: a minute
node judge/run.ts --player 7 --ticks 5000                    # with orders by chance, from a player with this seed: a minute and a half
node judge/run.ts --plays                                    # every whole play in judge/orders, won and lost, both campaigns, and whether a person could have given its orders: half an hour
node judge/run.ts --clicker 7 --ticks 2000                   # a player with mouse and keyboard: what each click orders, selects and scrolls has to be the same too: a minute
node judge/run.ts --skirmish random --seed 4 --player 7      # a skirmish on each map for several players, with other settings for each map and seed: half a minute
node judge/run.ts --player 7 --saved "300 1000"              # the port saves before these ticks, plays another mission, and goes on with the saved game
node judge/picture.ts --player 7 --clicker 7                 # what both show, every pixel, for 1000 ticks
node judge/picture.ts --asker 7 --ticks 60                   # and in the dialogs
TD_DATA=data pnpm test                                       # what the judge cannot see
```

Another seed is another player, another skirmish and another hand at the mouse. A run that crashes, stops early or cannot load is reported as `FAILED`, never as an agreement.

These write the results behind the table in the README of the repository, and the table:

```sh
node judge/run.ts --out judge/results/port.json
node judge/run.ts --player 1 --ticks 12000 --out judge/results/orders.json
node judge/run.ts --plays --out judge/results/plays.json
node judge/table.ts
```

After a change of the patch or of `judge.cpp`, hold the original against other builds of itself (`--port gcc`, `native64` and `pattern`, also with `--plays`): where they differ, a compiler decides,
and not the C++.

## When something differs

`run.ts` prints the tick, the object, the field, both values, and who writes the field. `detail.ts` shows what the original does in that tick, function by function:

```sh
node judge/detail.ts SCB01EA 77               # each random number and each change of a field
node judge/detail.ts SCB01EA 77 INFANTRY 1    # only to this soldier
```

The first field that differs is often only the first that shows. When the random numbers differ, somebody drew one more or one less in that tick, and `detail.ts` names all who did.

## More runs

```sh
node judge/run.ts SCG01EA --ticks 500                      # one mission
node judge/run.ts SCB01EA --orders orders.txt              # with a file of orders: see parseOrders in format.ts
node judge/run.ts --player 7 --plan wild --keep ../plays   # he does what players rarely do, and looks for what stops the game. His orders stay in this folder
node judge/run.ts judge/orders/campaign-gdi.txt            # a whole campaign, from one mission to the next over the map
node judge/run.ts SCM01EA --skirmish "0 1 3000 1 0 1 6 7 3"      # GDI in red, 3000 credits, bases, no growth of Tiberium, crates, 6 units, level 7, against 3 computers
node judge/run.ts SCM01EA --skirmish "0 1 3000 1 0 1 6 7 3 1"    # a tenth number: capture the flag, which the original offers only without computers, and the page not at all
node judge/reach.ts --plays --missions                     # which lines of the engine none of these runs has ever reached
```

## Skirmish

The original has no battle against the computer in its menu. Its network game lets the computer play the houses that nobody has (`MPlayerGhosts`), and with `-HANSOLO` on the command line of a
test version one person could start it alone. `--skirmish` starts that game. `judge.cpp` leaves behind what the dialog of a new network game and the menu do, and nothing else is changed:
`Queue_AI_Multiplayer` runs as it is. The network was never started, so it has no connections: every wait ends at once and no packet goes out. What the network does to the rules stays. An
order is carried out two ticks after it was given (`MPlayerMaxAhead`, 2 at least), none is in the first tick, and the checksum that machines compare takes a random number in every tick.

The original's dialog only says whether the computer plays along. Then it has all the houses that are left: 3, or 5 with a line in `CONQUER.INI`. `--skirmish` sets that number (`MPlayerMax`), from 1 to 5.

A random number too many, planted with `--fault "300 draw"`, often changes nothing in a skirmish, not even the state of the generator: trees and hunting units draw until a number fits, and
the extra draw takes one that would have been thrown away. So use many seeds.

## Players

`plays/generate.ts` lets a player play a mission in the port and writes his orders into a file, which then runs in both. The players only do what a person can do in the original: they click
on what the pointer finds (`mouse.ts`), use keys and the sidebar, and ask `possible.ts` before each order. The clicks of those who do
things by chance stand in the file as they are (`CLICK`), so the original finds out for itself what lies there and what it orders; the general's stand there as the orders that come of them. Under the shroud they find nobody, only ground. How fast a hand is does not count.

```sh
node judge/plays/generate.ts SCG01EA -plan wild -player 7 -ticks 9000 -watch 1000 -out play.txt    # says every 1000 ticks how it goes
node judge/plays/generate.ts SCG01EA -play play.txt -plan nothing -ticks 3000 -look all -out part.txt    # the map as text in tick 3000, and who is on it
node judge/run.ts SCG01EA --orders play.txt --ticks 9000
node judge/plays/generate.ts SCG01EA -plan win -ticks 60000 -watch 2000 -out judge/orders/SCG01EA-won.txt    # the general, until the mission is won or lost
node judge/run.ts judge/orders/SCG01EA-won.txt                                                               # and both sides play it again
```

**The kept plays.** `orders/` holds whole plays, won and lost. The first line of each says which run it is and how it ends. All of them hold only orders that a person could have given, but
`campaign-ways-*`: these go through both campaigns and the dinosaurs by every way of the map, and win each mission after a few seconds with `WIN`. `again-gdi` and `again-dinosaurs` lose the first mission, play it again and win
it and the next one. `campaign-gdi` and `campaign-nod` are whole
campaigns, won mission by mission. Those that end with `done` are no whole games and only show something, such as `SCB13EB-edge.txt`, in which a tank drives around the corner of the map, and
`SCJ03EA-meal.txt`, in which a dinosaur dies of a soldier that it eats.

A file of orders does not say where the view stands. The original places reinforcements that come from the visible edge of the map by it, so with orders they always come as if the player
had never scrolled. With `--clicker` he does.

## Write a play

**A script for a mission.** The general (`plays/general.ts`) builds a base, harvests, gathers an army and leads it from one enemy to the next, until none is left. That wins many missions as it is. For
those that ask for something else, or that he loses, `plays/missions/` holds a script for each. To write one:

1. `node judge/plays/generate.ts SCG03EA -plan nothing -ticks 1 -look all -out /dev/null` prints the triggers (what wins, what loses, who comes when), the teams, the waypoints, and the map with everybody on it.
2. See how far the general comes: `-plan win -ticks 60000 -watch 2000`, with other seeds of his too (`-player 2` and so on: another size of his army, another base). Often one of them wins, and then no script is needed.
3. Write the script into a file of your own and try it with `-script my.ts`. It is a generator: what stands between two `yield` happens in one tick.

```ts
import type { General, Script } from './general.ts'
export default function* (g: General): Script {
  g.plan.wave = 20                                        // changes how the general goes about it: see `plan` in general.ts
  g.plan.goal = (foe) => nameOf(foe) === 'C10'            // whom he goes for
  const [engineer] = g.take(/^E6$/, 1)                    // from now on the script leads this one, and the general leaves him alone
  yield* g.walk([engineer], td.XY_Cell(40, 20), { fear: 1 })    // around the guns of the enemy
  yield* g.press([engineer], g.find(/^PROC$/)!)           // clicks on it until it is gone, or he is
  // yield* g.together(g.walk(some, here), g.walk(others, there))    // side by side, until both are done
}
```

   `g.hands` has the rest: `click`, `key`, `select`, and `give` for the sidebar. `g.fight` and `g.crush` give a group its orders for one tick of a battle: shoot, or drive over the soldiers. An order that nobody could give does not happen.
4. To go on from the middle of a play that went well: `-play good.txt -after 9000 -script my.ts -plan win`. `-look` with `-play good.txt -plan nothing -ticks 9000` shows the map at that moment.
5. Keep the script as `plays/missions/<mission>.ts`, keep the play as `judge/orders/<mission>-won.txt`, and run it with `judge/run.ts`: it has to agree to its last tick and to hold no order that nobody could give.
   A lost one comes from `-plan lose` (sells everything and runs into the guns) or `-plan quit` (plays well first), best with `-difficulty 2`.

**A campaign.** A mission of a campaign begins otherwise than by itself: with money of the one before, other random numbers, and ticks that go on. So the plays of single missions do not fit there, and
a campaign is played as a whole. `-next` goes on behind a won mission, and `-save` keeps the next one as it begins, so that it can be tried again and again:

```sh
node judge/plays/generate.ts SCB01EA -plan win -ticks 60000 -next 0 -save 2.json -out nod.txt
node judge/plays/generate.ts -load 2.json -plan win -player 3 -ticks 60000 -next 1 -save 3.json -out nod.txt    # nod.txt is the campaign so far
node judge/run.ts nod.txt
```

A script counts with `g.now` from the start of its mission, and not with `Frame`.

`-pause "9000 12000"` lets a player do nothing for two seconds from each of these ticks on. Up to the first one the play stays as it was, and behind it chance falls otherwise. So a play that went well until late can be given
another end, a script included: play a few dozen of them a little further, keep the one that stands best (`-watch` says what both sides are worth), and go on from there with one pause more.

**A changed mission.** Some things happen in no mission, or only by luck: an engineer in every kind of building, a helicopter whose pad was sold. A play for that says in its comments how its
mission differs from the one on the disc, as `# [UNITS] 900=GoodGuy,HTNK,256,1234,0,Guard,None`, and the judge changes the player's copy when it runs (`changed.ts`). Such plays end with `done`, and
the scripts that made them are in `plays/reach/`. Each names its command. Others were played by chance on their stage (`-play`, `-player`) and cut off behind the
first thing that nobody had shown before, which is in their name. With `-words all` the player has the
secret words in `CONQUER.INI`, which change rules of the game (the construction yard folds up again, cars turn in three points): in a play the order `SPECIAL` in its first tick stands for them. To find out what is still missing
(without what the engine marks with `// Never: reason`, since it cannot happen, or with `// Page: test`, since only the page does it):

```sh
node judge/reach.ts --plays --missions --out reached.json          # what was never reached, by function: the part of a line between « and »
node judge/reach.ts reached.json my-play.txt --only aircraft       # and what is left of aircraft.ts with this play
```

## Saved games

The orders `SAVE n` and `LOAD n` save the game under a number and load it, on both sides with their own function: the original reads the file that it wrote itself. The two games then have to go on
alike. The file of orders may stand beside `--player`, as above:

```sh
printf '1000 SAVE 1\n1600 LOAD 1\n2500 SAVE 2\n3000 LOAD 1\n3500 LOAD 2\n' > load.txt
node judge/run.ts --orders load.txt --player 7 --ticks 5000
node judge/picture.ts --asker 7 --ticks 100      # and in the dialogs of a mission, and from the main menu
```

`SAVELOAD.CPP` leaves some things out, and a game that is loaded gets those of the game that the player leaves:

- The three random generators. A battle that is fought again may end otherwise. From the menu they begin anew, with a number from the clock.
- `TeamClass::Number`, how many teams of each type there are. It is 0 then, although the teams come back. So the computer sends more of them than the mission allows, and when one of the old ones is gone the
  number turns to 255, and no more of that type come.
- What the sixth mission of GDI leaves to the seventh (`SabotagedType`), and how the temple fell (`TempleIoned`). Who saves behind the airstrip that he blew up, and loads in a new program, has to play the seventh.
- The difficulty and the speed. The first belongs to the command line there. Here the player chooses it with each mission, so it is saved.
- Orders of the last moment, buttons that are held, the memory of objects that are gone, and how many pictures a fire has, which the game counts when it makes the first of its type.
- Cells of which nothing is known but that they are a waypoint. This changes nothing.

Saving changes the game that goes on, too: a cell forgets soldiers, vehicles and aircraft that are gone, and the side of the player is set anew. A dinosaur mission that begins again behind that lets him build what his own
house can, and not what GDI can.

The port does the same with the games that the player saves and loads (`LOST` in `saveload.ts`). Those that the page saves by itself, which the original does not have, keep everything. That nothing is lost there shows
`--saved`: the port saves before the given ticks, plays another mission for a while, loads the game and goes on, and its record has to agree with the original that never stopped. `test/engine/saveload.test.ts`
also finds a new variable that a file of the engine keeps to itself, where `Save_Game` cannot see it.

## What both show

`picture.ts` compares the pictures of the variant `picture` with those of the page:

```sh
node judge/picture.ts                                    # every mission, the first 1000 ticks
node judge/picture.ts SCG01EA --ticks 5000 --save ../pages
node judge/picture.ts --player 7 --clicker 7             # with orders and clicks by chance
node judge/picture.ts --skirmish random --player 7       # the same in skirmishes
node judge/picture.ts --plays                            # every whole play, while somebody at the mouse follows it with the view (clicker.ts -plan look)
node judge/crowd.ts 1 ../crowded && TD_DATA=../crowded:$TD_DATA node judge/picture.ts --player 1 --plan wild --clicker 1    # one of everything at once
node judge/picture.ts --asker 7 --ticks 60               # somebody opens the options over and over, and uses what he finds there by chance
node judge/picture.ts menu --asker 7 --ticks 5000        # the main menu and the lists behind it, for so many sixtieths of a second
node judge/picture.ts --port picture                     # the original against itself
```

The page has 640 by 400 pixels. For the bar at the top, the field, the radar, the sidebar and the palette it names the first tick that differs, how many
pixels do, and the rectangle around them. Radar and sidebar are the places where these two open: while they are closed, the field goes on there. `--save`
writes both pages and their difference as PNG. They hold the game's art, so it refuses a folder inside the repository.

The variant `picture` plays the same game: `node judge/run.ts --port picture` holds it against `native`. It differs in this:

- **It draws with the original's own assembly.** The C++ is that of a port to SDL, whose author wrote anew what was assembly, and some of it draws something else: a table for fading, for
  example, takes the red of a color for its green and its blue too. `tools/original/picture/tasm2nasm.py` turns the assembly into a form that NASM takes, instruction for instruction: pixels,
  lines, rectangles, copies, scaling, icons, text, the frames of shapes, the tables for fading, the pointer, and the doubling and unpacking of pictures.
- Unpacked frames are kept, as on any PC with more than 16 MB.
- A cloaked unit shows what lies beside it or on the line below. On the last line of the screen the original reads behind its page. Here that is always black.

`picture.ts` always gives both sides somebody at the mouse, even if he does nothing. Then a tick lasts as many sixtieths of a second as the player's setting for the speed says, 4 if nobody
changed it, and the original goes on asking for clicks and drawing in each of them. The colors that move, the texts that go away and the help beside the pointer go by that clock.

The page is taken once in each tick, behind the game's logic, since that draws the laser of the obelisk straight onto the screen. The port to SDL gives the pointer to the system. Here the
library's assembly (`WWMOUSE.ASM`) draws it onto the page that is written, also in the first ticks, in which the game still hides it.

Behind `NEXT` there is a page for each sixtieth of a second, with numbers that count down from -1: the announcement, the score, the name, the map and the endings, but no films. The pointer
is on it while the player has it.

**The dialogs.** With `--asker` the options in a mission open, and what lies behind them: loading, saving and deleting, speed, sound, songs, colours, the briefing, and the questions whether to leave
or to give up. `plays/asker.ts` plays the mission in the port, asks for them again and again, uses every button, slider, list and key by chance, and moves the view in between. In place of a mission
`menu` stands for the main menu, the list of additional missions if the data has some, that of the saved games, and boxes that come elsewhere in the game. These pages count down from -1 too,
one for each sixtieth of a second. The page shows the same dialogs with a few buttons more (`src/browser/draw/goptions.ts`, `loaddlg.ts`, `menus.ts`, `msgbox.ts`). The asker begins the mission anew and loads games, and
when one is saved he also leaves the mission. Then the original's own menu comes (`Select_Game`), from which he goes on with a saved game. The pages of the fades around it are not compared.

On 2026-12-31 no page differed in any of these. Orders and clicks were by chance, but for the last two:

| What | Runs | Ticks of each |
|---|---|---|
| Every mission | 56 | 5,000, and with another player 10,000, every second page |
| Missions with one of everything, as `crowd.ts` makes them, four seeds | 224 | 3,000 to 4,000 |
| Skirmishes on all maps, two seeds, and one with one of everything | 48 | 4,000 to 6,000 |
| The whole plays in `judge/orders`, every third page | 75 | to their end |
| The campaigns from mission to mission (`campaign-ways-*`), with all pages between two missions | 9 | to their end |
| The dialogs in every mission, three seeds, and in skirmishes on all maps: 517,000 pages | 184 | 60 and 200, and what goes by in the dialogs |
| The main menu, with additional missions and without | 11 | 4,000 to 6,000 sixtieths of a second |
| The dialogs in every mission, three more seeds: begun anew, left for the main menu, and 545 games loaded in the mission and from the menu: 1,057,000 pages | 168 | 100 and 150 |
| Every mission lost, and not played again | 56 | 301 |
| Saved, loaded, lost, begun anew and won, and behind the next mission a game of the first one loaded, every third page | 49 | 6,000 |
| Every mission played again behind a defeat and begun anew, with orders and clicks, two seeds | 112 | 6,000 |

And every mission for 1,000 ticks with a page for each sixtieth of a second, for which both sides were changed. Not compared: the steps of the white flash of a nuclear explosion, for which the
game stands still. The campaigns need `MOVIES.MIX` in the data: the original asks whether a film is there.

`src/browser` has the same drawing in TypeScript. This holds each of its functions against the assembly, with calls and pages made by chance:

```sh
tools/original/build.sh ../original-source build/original drawing ../release
node tools/original/picture/drawing.ts build/original/drawing/drawing --cases 20000
```

## What the original's build changes

No rule of the game. There is no window, no sound and no clock: time passes when the game asks for events. No film is shown, and no menu or box with text opens, but with `-dialogs` and behind `AGAIN` and `RESTART`. The mission is
given with its variation, which the game else draws by chance. A mission that is won or lost goes on until the last tick, since nobody is there to be asked. The messages
that a battle against the computer shows are taken away at once, on both sides, when nobody is at the mouse: how long they stay goes by the clock.

**From one mission to the next.** The order `NEXT n` in the tick that wins a mission lets `Do_Win` run as it is, but for the films. A hand types a name behind the score and clicks on the n-th
country of the map, or behind the last mission of Nod on the n-th target. The score of Nod and the map draw from the game's random generators, and how often depends on when somebody presses a
key. So both sides count the time there in the same way, one sixtieth of a second for each page (`Judge_Turn`), and the hand does one thing in every third (`next.ts` is the same hand for the
port). When it begins depends on the tick of the victory, from at once to 25 seconds later. What a mission leaves to the next is in the record: money, pieces of the nuclear bomb, `SabotagedType`,
`TempleIoned` and the three generators. The best scores are kept for the run only.

**The same mission again.** The order `AGAIN 1` in the tick that loses a mission answers yes to the question whether to play it again, and `AGAIN 0` answers no, which ends the run. `RESTART` begins the mission anew, as the
button in the options does. `Do_Lose` and `Do_Restart` run as they are, and what the first try leaves behind is compared with everything else in the second one. A player by chance hardly ever loses. So `LOSE` loses at once, as `WIN` wins. With
`--orders` beside `--player` or `--clicker` these stand in a file of their own, for all missions:

```sh
printf '1500 LOSE\n1500 AGAIN 1\n3000 RESTART\n4500 WIN\n4500 NEXT 0\n' > again.txt
node judge/run.ts --orders again.txt --player 7 --ticks 6000        # not behind the last mission of a side, which has no next one
node judge/picture.ts --orders again.txt --player 7 --clicker 7 --ticks 6000
```

The C++ of the port to SDL is not quite the game of 1996: its author wrote anew what was assembly, and today's compilers read some places in another way than Watcom's did. The patch
puts these right. Where it says "the program", the instructions of the game's own `C&C95.EXE` were read.

- **The random generators.** `IRandom` draws from the `rand()` of Watcom's library, with a state of its own (`RandNext`). For a range of one number it draws until the lowest bit is 0.
  `Random` follows `RANDOM.ASM` with all its carries. `Shake_Screen` does nothing, as in the library: what the port to SDL has there drew numbers.
- **Assembly that is back in its own words:** `Desired_Facing256` (`FACINGFF.ASM`), `Cardinal_To_Fixed` with a base of 0, `Bound` and `Confine_Rect`.
- **Arguments.** 13 calls draw two or three random numbers in one list of arguments, and C++ leaves the order open. Watcom took the last argument first, and none when the heap is full.
- **Shifts.** `1L << type` with the types of 32 and more, the houses of villages, starts again at bit 0. The lists of cells in
  `findpath.cpp` begin with bit -1, which is bit 31.
- **Deleted objects.** The game goes on asking some of them for a moment. In the program they still answer, a building as a building, a soldier or vehicle as `FootClass`. The patch puts
  these functions back and takes out the nine checks that the port to SDL had put in their place, since those change the game.
- **A deleted soldier or vehicle that is asked for its class.** `FootClass` cannot answer that, and the program ends there ("pure virtual function called!"). It happens in an explosion that hurts
  several objects one after another: a grenadier in it blows up too and destroys the vehicle that fired, and the next one, a building or a harvester, wants to know how dangerous this attacker is. Or a dinosaur eats a soldier
  with a flamethrower, dies of the explosion, and is to gain health by its meal. The patch lets the object name the class that it had. So does the port.
- **The search for a way** (`Find_Path`) can go round in circles: who stands in a closed strip of land of a certain length and is to go to a place behind its wall is led along the wall, back, and along it again, for ever, and the
  original hangs. The patch ends a search after 250 turns with no way found. One that ends by itself had at most 64 turns, in 8 million maps made by chance. So does the port.
- **No room for one more soldier.** When 300 are there and an unarmed vehicle explodes, or the building that holds Dr. Moebius, the original writes to the one who gets out without looking whether there is one, and crashes.
  The patch looks. So does the port.
- **A helicopter for which there is no room.** When 30 aircraft are there, the one that a reinforcement comes with cannot be made. The original takes its first soldier for an aircraft and crashes. The patch lets nobody
  come. So does the port.
- **A crate with a vehicle, found by a civilian** in a game with several players. He may own none of these vehicles, and the original looks for one that he may, for ever. The patch gives money, as other crates do. So does the port. (Only what belongs to a person steps on crates on purpose, so hardly anybody has seen it.)
- **`Base_Is_Attacked`** compares with the number behind the end of a list of 6. For vehicles that is the loop's own counter. For soldiers it is chance, and here the comparison fails.
- **Waypoints that are none.** The teams of `SCG07EA` and `SCB04EA` go to the waypoints -14 to -16. In the program they are the ends of the lists of triggers in front, 10, 0 and 0. The plane that
  brings a vehicle takes the number of the airstrip for a waypoint, and finds the table of colours of the last film. Without films that is 0.
- **The computer's message.** In a skirmish it sometimes repeats what the player wrote last, with the words in another order. When he wrote nothing it takes the byte in front of the empty text for
  punctuation. In the program that is 0 and nothing happens. Here it was the end of a network address, and at the next time that counted as a word and drew numbers.
- Palettes fade as in the library (`WIN32LIB/PALETTE/PALETTE.CPP`), which decides how long that takes. `LCW_Uncompress` writes a long run no further than it goes, as `LCWUNCMP.ASM` does.
- Who typed the first letter of his name while the lines of the best scores were still being written waited for ever, and so did Nod's ending on a machine without a sound card. Both are put right.
- **The key 0** has the number before the 1 on Windows, so the program asks for the group -1, which nobody is in: the key only drops what is selected. The port to SDL has other numbers, and there it is a tenth group.
- **Boxes with a question.** Whoever chose `Cancel` when the game asked whether to abort the mission began it anew: `CCMessageBox::Process` keeps the number of the button in a `bool`, which was an `int`
  then, and the program writes a 2 there. In a box with one or two buttons the Escape key takes a number that was never set. In the patch it takes the last button. So does the port.
- **The keys of the main menu** never come to its last entry, since the released source has one more than the program, for the bonus missions, and goes on counting to 6. The patch counts to 7.
- **The control key.** The port to SDL asked for the shift key in its place, so nobody could force a shot.
- `Cell_Shadow` lets the lowest row of the map through and takes what lies outside of it as not mapped. `SOURCE_BEACH` without a free cell of beach gives 0.
- **What lies beside two tables.** A plane that brings a vehicle and is sent to hunt fires a weapon that it does not have, and a passenger who finds no free cell around his helicopter takes the ninth of eight directions.
  Both get what the program has in that place: a shot of 64 points and south.
- **A click on the radar map beside the edge of the map** gives an order, as in the program. The port to SDL took none there. The original even reads behind the last of its cells, and that is left out.
- **A vehicle without a track** in the middle of a curve, because it was just told to go where no way leads, turns and mirrors its last step as the byte in front of the table says: FFh.
- `strtrim` takes away blanks and tabs, but not the ends of lines (`SUPPORT.ASM`).
- **A cell outside of the map** is an empty one, and what is written to it is lost. A vehicle that comes in over the northern edge and turns, for example, marks a cell above the first row. The original reads and writes
  whatever lies beside its cells and beside the lists in which the search for a path marks them. Made into a target, such a cell runs into the bits for the kind of target and becomes a soldier with a number up to 4095. Nobody is there
  from the 300th on.
- **A cell that is saved** asks each object that it knows for its number, as in the program. The port to SDL forgot all that are deleted, also a building, which still answers.
- The byte in front of an empty path is 0, and so is what lies in `Path` behind its end. An entry goes out of the sidebar with `memmove`. A loaded house keeps its threats and its `BlitzTime`.

All builds of the patched source agree on all 56 missions of the two discs for 5000 ticks: 32 and 64 bits, clang and gcc, and with rubbish in every variable that the original forgot to set. They do so too
on every whole play of `judge/orders`, won and lost, and with the orders of a player who does things by chance, also under the sanitizers for addresses and undefined behaviour. What those still name changes nothing: a shift by 255, which the
processor takes modulo 32 as JavaScript does, the address of a weapon that a soldier does not have, and 16 bytes of colours behind the end of their table.

## The files

| File | What |
|---|---|
| `run.ts`, `picture.ts` | Compare the state and the pictures: all their options stand at their top |
| `original.ts`, `options.ts` | Run the original, or whatever takes the same command line, and read that command line |
| `port.ts` | Plays a mission in the port. It loads `clicks-port.ts` for the mouse, `dialogs-port.ts` for the dialogs, `next.ts` for what comes between two missions or two tries, and `picture-port.ts` for the pictures |
| `format.ts`, `compare.ts` | The record, and how two of them are compared |
| `detail.ts` | What happens in one tick of the original |
| `writers.ts` | Which function of the C++ writes a field. `find-writers.ts` makes it |
| `table.ts` | Writes the table of the README from `results/` |
| `reach.ts` | Which lines of the engine no run has reached |
| `mouse.ts` | Whom the player can select, and what a click on the field or on the radar map finds and orders |
| `possible.ts` | Why nobody could give an order now. `port.ts -impossible FILE` asks it about each order of a play. A question leaves the game as it was (`ask` in `mouse.ts`), although in the original the pointer itself changes a little of it where it rests |
| `changed.ts`, `crowd.ts` | Change the mission of a play, and write missions with one of everything |
| `plays/generate.ts` | Lets a player play, and writes down his orders |
| `plays/hands.ts` | The mouse and the keys of a player. Everything he does becomes a line of the file of orders |
| `plays/player.ts`, `plays/dice.ts` | What each player sees, and his random numbers |
| `plays/random.ts` | Does by chance whatever a player can do |
| `plays/wild.ts` | Does what players rarely do, often several things to one object in one tick. `-plan tinker`: the same with the base and the army of the general |
| `plays/general.ts` | Wants to win. `missions/` has his scripts for single missions, `paths.ts` finds his ways |
| `plays/loser.ts` | Wants to lose |
| `plays/reach/` | Scripts for changed missions, one for each thing to see. `stage.ts` has what they share |
| `plays/look.ts` | Shows the map as text, and the triggers and teams of a mission |
| `plays/clicker.ts` | Moves the mouse, clicks and presses keys by chance, mostly where something is: units, sidebar, radar, the edge of the screen |
| `plays/asker.ts` | Opens the options over and over, and uses everything in them |

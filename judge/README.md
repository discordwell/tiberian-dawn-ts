# The judge

It runs a mission in the original and in the port, with the same seed and the same orders, and names the first tick, object and field in which they
differ, and the C++ function that writes that field.

## Set up

The judge needs the game's data (the MIX files), the C++ and a compiler: clang and the 32-bit libraries (`g++-multilib` on Ubuntu), CMake, Ninja.

```sh
git clone https://github.com/Daft-Freak/CnC_and_Red_Alert ../original-source
tools/original/build.sh ../original-source build/original native
tools/original/build.sh ../original-source build/original detail
export TD_DATA=/folder/with/the/mix/files
```

`TD_DATA` may name several folders with `:` between them. Where two have a file of one name, the first counts, but of `GENERAL.MIX`, which each of the two
discs has with the missions of its side, both are read. Each run works in a folder of its own with links to the data, and writes nothing into it.

`build.sh` lists the other variants. `TD_ORIGINAL` names the folder with the builds, if it is not `build/original`. `native` is the reference. A build that
is older than the files in `tools/original` is refused.

## Use

```sh
node judge/run.ts                         # every mission, 5000 ticks, side by side
node judge/run.ts SCG01EA --ticks 500     # one
node judge/run.ts SCB01EA --orders orders.txt
node judge/run.ts --port gcc              # the original against another build of itself
node judge/run.ts SCB01EA --port native --fault "77 draw"    # one random number too many, or "77 UNIT 0": one point of health less
node judge/detail.ts SCB01EA 77           # what the original does in tick 77, function by function
node judge/detail.ts SCB01EA 77 UNIT 1    # and only to this vehicle
```

A run that crashes, stops early or cannot load is reported as `FAILED`, never as an agreement.

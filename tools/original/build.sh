#!/bin/bash
# Builds the original with its record, without a screen, sound or waiting.
#
#   tools/original/build.sh SOURCE OUT [VARIANT] [RELEASE]
#
# SOURCE is a clone of https://github.com/Daft-Freak/CnC_and_Red_Alert. It is copied to OUT/source and not changed.
# VARIANT is one of (the program is OUT/VARIANT/td):
#   native    32 bits, clang: the reference
#   detail    the same, and every function reports itself, for the log of one tick
#   native64  64 bits, to compare
#   gcc       32 bits, gcc, to compare: it evaluates arguments from right to left
#   pattern   32 bits, clang: what the original forgot to set holds rubbish and not 0
#   sanitize  32 bits, clang, with the checks for bad addresses and undefined behaviour
#   picture   native, and it draws with the original's own assembly and writes what it shows, for judge/picture.ts (needs python3 and nasm)
#   drawing   only that assembly, for tools/original/picture/drawing.ts. The program is OUT/drawing/drawing
# RELEASE is a clone of https://github.com/electronicarts/CnC_Tiberian_Dawn. The last two need it, since SOURCE has left this game's assembly out.
set -euo pipefail
export LC_ALL=C	# the order of the files in the stamp is the same everywhere, as judge/original.ts makes it
here=$(cd "$(dirname "$0")" && pwd)
source=$(cd "$1" && pwd)
mkdir -p "$2"
out=$(cd "$2" && pwd)
variant=${3:-native}

commit=b181326e2b4228ca57c93e03a0c9db9c6d0bf70f
released=e0d372dc582c053a699114942b984dad0457f9b3
stamp=$(cat "$here"/changes.patch "$here"/judge.h "$here"/judge.cpp "$here"/sdl/* | sha256sum | cut -c1-16)
tree=$out/source
if [ "$variant" = picture ] || [ "$variant" = drawing ]; then
	release=$(cd "${4:?needs a clone of the release of Electronic Arts, see above}" && pwd)
	for tool in python3 nasm; do command -v $tool > /dev/null || { echo "$tool is missing" >&2; exit 1; }; done
fi
if [ "$variant" = picture ]; then
	tree=$out/source-picture
	treestamp=$stamp-$(cat "$here"/picture/{changes.patch,picture.cpp,picture.h,tasm2nasm.py} "$here/build.sh" | sha256sum | cut -c1-16)
else
	treestamp=$stamp
fi

# assemble TREE FOLDER: the assembly that draws, turned into a form that NASM takes, instruction for instruction
assemble() {
	local lib=$1/WIN32LIB file name
	mkdir -p "$2"
	for file in "$lib"/DRAWBUFF/{BITBLIT,CLEAR,DRAWLINE,FILLRECT,GETPIX,PUTPIX,REMAP,SCALE,STAMP,TOBUFF,TOPAGE}.ASM "$lib"/MISC/{FADING,CLIPRECT}.ASM "$lib"/FONT/SETFPAL.ASM "$lib"/IFF/LCWUNCMP.ASM; do
		name=$(basename "${file%.*}")
		# With this name STAMP.INC has the header of this game's icon sets, and not Red Alert's
		python3 "$here/picture/tasm2nasm.py" -dNO_WAY_THIS_WILL_BE_DEFINED_HAHAHAHA "$file" "$2/${name,,}.asm" "$lib/DRAWBUFF" "$lib/INCLUDE"
	done
	python3 "$here/picture/tasm2nasm.py" "$lib/KEYBOARD/WWMOUSE.ASM" "$2/wwmouse.asm" "$lib/DRAWBUFF" "$lib/INCLUDE" "$lib/KEYBOARD"
	for name in KEYFBUFF TXTPRNT SUPPORT WINASM; do
		git -C "$release" show "$released:$name.ASM" > "$2/$name.ASM"
		python3 "$here/picture/tasm2nasm.py" "$2/$name.ASM" "$2/${name,,}.asm" "$lib/DRAWBUFF" "$lib/INCLUDE"
		rm "$2/$name.ASM"
	done
	sed -i 's/\bMemory_Error_Exit\b/&_Unused/' "$2/winasm.asm"	# the library's C++ has this variable too
}
if [ "$(cat "$tree/.stamp" 2>/dev/null)" != "$treestamp" ]; then
	rm -rf "$tree"
	mkdir -p "$tree"
	git -C "$source" archive "$commit" | tar -x -C "$tree"
	patch -s -p1 -d "$tree" < "$here/changes.patch"
	cp "$here"/judge.h "$here"/judge.cpp "$tree/TD/"
	cp -r "$here/sdl" "$tree/sdl"
	# the library's fading of palettes, for palette.cpp. It asks for a file of Watcom's. Between two missions its waiting is a turn like any other
	tr -d '\r\032' < "$tree/WIN32LIB/PALETTE/PALETTE.CPP" | grep -v '<mem.h>' | sed 's/while (TickCount.Time() < timer) {/& Judge_Turn();/; s/^extern "C" extern /extern "C" /' > "$tree/TD/fading.inc"
	if [ "$variant" = picture ]; then
		patch -s -p1 -d "$tree" < "$here/picture/changes.patch"
		cp "$here"/picture/picture.h "$here"/picture/picture.cpp "$tree/TD/"
		assemble "$tree" "$tree/asm"
	fi
	echo "$treestamp" > "$tree/.stamp"
fi

# What the compilers of 1996 did and the code counts on: integers wrap, a pointer may be cast, "this" may be NULL.
# Variables that the original forgot to set are 0, so that every build reads the same.
flags="-O2 -g1 -w -fwrapv -fno-strict-aliasing -fno-delete-null-pointer-checks -ftrivial-auto-var-init=zero"
native="$flags -no-pie -fno-pie -msse2 -mfpmath=sse"
if [ "$variant" = drawing ]; then
	rm -rf "$out/drawing"
	assemble "$tree" "$out/drawing"
	for file in "$out"/drawing/*.asm; do nasm -f elf32 "$file"; done
	clang++ $native -m32 -std=c++11 "$here/picture/drawing.cpp" "$out"/drawing/*.o -o "$out/drawing/drawing"
	echo "$out/drawing/drawing built"
	exit
fi
case $variant in
	native|picture) compiler=clang; flags="$native -m32" ;;
	detail)   compiler=clang; flags="$native -m32 -finline-hint-functions -finstrument-functions-after-inlining" ;;
	native64) compiler=clang; flags="$native" ;;
	gcc)      compiler=gcc; flags="$native -m32 -fno-lifetime-dse" ;;	# an object keeps what was in its memory before its constructor
	pattern)  compiler=clang; flags="${native/=zero/=pattern} -m32" ;;
	sanitize) compiler=clang; flags="$native -m32 -fno-omit-frame-pointer -fsanitize=address,undefined -fsanitize-recover=address -fno-sanitize=alignment,shift-base,vptr,function" ;;
	*) echo "unknown variant $variant" >&2; exit 1 ;;
esac
cxx=${compiler/clang/clang++}; cxx=${cxx/gcc/g++}
log=$out/$variant.log
cmake -G Ninja -S "$tree" -B "$out/$variant" -DSDL2_DIR="$tree/sdl" -DCMAKE_BUILD_TYPE=None -DCMAKE_C_COMPILER="$compiler" -DCMAKE_CXX_COMPILER="$cxx" \
	-DCMAKE_EXE_LINKER_FLAGS=-no-pie -DCMAKE_C_FLAGS="$flags" -DCMAKE_CXX_FLAGS="$flags" > "$log" 2>&1 || { tail -20 "$log"; exit 1; }
cmake --build "$out/$variant" --target tdsdl >> "$log" 2>&1 || { grep -m 20 -E "error|undefined" "$log" || tail -20 "$log"; exit 1; }
cp --remove-destination "$out/$variant/TD/tdsdl" "$out/$variant/td"
echo "$treestamp" > "$out/$variant/.stamp"
echo "$out/$variant built"

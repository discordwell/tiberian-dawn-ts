#!/bin/bash
# Builds the original with its record, without a screen, sound or waiting.
#
#   tools/original/build.sh SOURCE OUT [VARIANT]
#
# SOURCE is a clone of https://github.com/Daft-Freak/CnC_and_Red_Alert. It is copied to OUT/source and not changed.
# VARIANT is one of (the program is OUT/VARIANT/td):
#   native    32 bits, clang: the reference
#   detail    the same, and every function reports itself, for the log of one tick
#   native64  64 bits, to compare
#   gcc       32 bits, gcc, to compare: it evaluates arguments from right to left
#   pattern   32 bits, clang: what the original forgot to set holds rubbish and not 0
#   sanitize  32 bits, clang, with the checks for bad addresses and undefined behaviour
set -euo pipefail
export LC_ALL=C	# the order of the files in the stamp is the same everywhere, as judge/original.ts makes it
here=$(cd "$(dirname "$0")" && pwd)
source=$(cd "$1" && pwd)
mkdir -p "$2"
out=$(cd "$2" && pwd)
variant=${3:-native}

commit=b181326e2b4228ca57c93e03a0c9db9c6d0bf70f
stamp=$(cat "$here"/changes.patch "$here"/judge.h "$here"/judge.cpp "$here"/sdl/* | sha256sum | cut -c1-16)
tree=$out/source
if [ "$(cat "$tree/.stamp" 2>/dev/null)" != "$stamp" ]; then
	rm -rf "$tree"
	mkdir -p "$tree"
	git -C "$source" archive "$commit" | tar -x -C "$tree"
	patch -s -p1 -d "$tree" < "$here/changes.patch"
	cp "$here"/judge.h "$here"/judge.cpp "$tree/TD/"
	cp -r "$here/sdl" "$tree/sdl"
	echo "$stamp" > "$tree/.stamp"
fi

# What the compilers of 1996 did and the code counts on: integers wrap, a pointer may be cast, "this" may be NULL.
# Variables that the original forgot to set are 0, so that every build reads the same.
flags="-O2 -g1 -w -fwrapv -fno-strict-aliasing -fno-delete-null-pointer-checks -ftrivial-auto-var-init=zero"
native="$flags -no-pie -fno-pie -msse2 -mfpmath=sse"
case $variant in
	native)   compiler=clang; flags="$native -m32" ;;
	detail)   compiler=clang; flags="$native -m32 -finline-hint-functions -finstrument-functions-after-inlining" ;;
	native64) compiler=clang; flags="$native" ;;
	gcc)      compiler=gcc; flags="$native -m32" ;;
	pattern)  compiler=clang; flags="${native/=zero/=pattern} -m32" ;;
	sanitize) compiler=clang; flags="$native -m32 -fno-omit-frame-pointer -fsanitize=address,undefined -fno-sanitize=alignment,shift,vptr,function" ;;
	*) echo "unknown variant $variant" >&2; exit 1 ;;
esac
cxx=${compiler/clang/clang++}; cxx=${cxx/gcc/g++}
log=$out/$variant.log
cmake -G Ninja -S "$tree" -B "$out/$variant" -DSDL2_DIR="$tree/sdl" -DCMAKE_BUILD_TYPE=None -DCMAKE_C_COMPILER="$compiler" -DCMAKE_CXX_COMPILER="$cxx" \
	-DCMAKE_EXE_LINKER_FLAGS=-no-pie -DCMAKE_C_FLAGS="$flags" -DCMAKE_CXX_FLAGS="$flags" > "$log" 2>&1 || { tail -20 "$log"; exit 1; }
cmake --build "$out/$variant" --target tdsdl >> "$log" 2>&1 || { grep -m 20 -E "error|undefined" "$log" || tail -20 "$log"; exit 1; }
cp --remove-destination "$out/$variant/TD/tdsdl" "$out/$variant/td"
echo "$stamp" > "$out/$variant/.stamp"
echo "$out/$variant built"

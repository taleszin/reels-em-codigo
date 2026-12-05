#!/bin/bash
# uso: sheet.sh <cols> t1 t2 ... -> build/sheet.jpg (stills em ordem)
P="$(cd "$(dirname "$0")/.." && pwd)"; cd "$P"
COLS=$1; shift
rm -rf build/st; node ../../engine/v1/render.js . stills "$@"
i=0; mkdir -p build/st2; rm -f build/st2/*
for t in "$@"; do cp build/st/s_$t.jpg build/st2/$(printf %03d $i).jpg; i=$((i+1)); done
ffmpeg -hide_banner -loglevel error -y -i build/st2/%03d.jpg -vf "scale=360:640,tile=${COLS}x$(( (i+COLS-1)/COLS ))" -frames:v 1 build/sheet.jpg

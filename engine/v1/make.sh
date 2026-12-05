#!/bin/bash
# Pipeline: 2 segmentos em paralelo (render direto no ffmpeg) -> concat -> som -> loudnorm -14 LUFS -> mux -> folha de contato.
# Uso: engine/v1/make.sh <pasta-do-video>   (roda sob caffeinate -i)
# fora do macOS não existe caffeinate: roda o comando direto
command -v caffeinate >/dev/null || caffeinate() { shift; "$@"; }
set -e
ENG="$(cd "$(dirname "$0")" && pwd)"
P="$(cd "$1" && pwd)"; B="$P/build"; mkdir -p "$B"
NF=$(node "$ENG/render.js" "$P" info | awk '{print $2}')
H=$(( (NF + 1) / 2 ))
START=$(date +%s)
caffeinate -i node "$ENG/render.js" "$P" seg 0 $H "$B/seg1.mp4" & P1=$!
caffeinate -i node "$ENG/render.js" "$P" seg $H $NF "$B/seg2.mp4" & P2=$!
trap 'kill $P1 $P2 2>/dev/null || true' EXIT
wait $P1; wait $P2
trap - EXIT
printf "file '%s'\nfile '%s'\n" "$B/seg1.mp4" "$B/seg2.mp4" > "$B/concat.txt"
ffmpeg -y -hide_banner -loglevel error -f concat -safe 0 -i "$B/concat.txt" -c copy "$B/video.mp4"
node "$ENG/render.js" "$P" cues "$B/cues.json"
python3 "$ENG/audio.py" "$B/cues.json" "$B/mix.wav"
J=$(ffmpeg -hide_banner -i "$B/mix.wav" -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
MI=$(echo "$J" | python3 -c 'import json,sys;d=json.load(sys.stdin);print(f"measured_I={d["input_i"]}:measured_TP={d["input_tp"]}:measured_LRA={d["input_lra"]}:measured_thresh={d["input_thresh"]}:offset={d["target_offset"]}")')
ffmpeg -y -hide_banner -loglevel error -threads 4 -i "$B/video.mp4" -i "$B/mix.wav" \
  -af "loudnorm=I=-14:TP=-1.5:LRA=11:$MI:linear=true,aresample=48000" \
  -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart "$P/final.mp4"
node "$ENG/render.js" "$P" contact "$P/contact-sheet.jpg"
echo "pronto em $(( $(date +%s) - START ))s -> $P/final.mp4"

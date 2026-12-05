#!/bin/zsh
# uso: tools/montar.sh <saida.mp4> [voz|previa]   — mix + render (2 processos) + mux com loudnorm 2 passadas
# fora do macOS não existe caffeinate: roda o comando direto
command -v caffeinate >/dev/null || caffeinate() { shift; "$@"; }
set -e
OUT=${1:A}   # absoluto antes do cd
P="$(cd "$(dirname "$0")/.." && pwd)"; cd "$P"
MODE=${2:-voz}; TGT=$([[ $MODE == voz ]] && echo -14 || echo -16)
python3 tools/mix_ndq.py $MODE
NF=$(node -e "const s=require('./src/scene.js');console.log(Math.round(s.DUR*30))"); H=$((NF/2))
mkdir -p build/seg; rm -f build/seg/a.mp4 build/seg/b.mp4
caffeinate -i node ../../engine/render.js . seg 0 $H build/seg/a.mp4 > build/seg/a.log 2>&1 &
caffeinate -i node ../../engine/render.js . seg $H $NF build/seg/b.mp4 > build/seg/b.log 2>&1 &
wait
printf "file '%s'\nfile '%s'\n" $P/build/seg/a.mp4 $P/build/seg/b.mp4 > build/seg/concat.txt
J=$(ffmpeg -hide_banner -i build/mix.wav -af loudnorm=I=$TGT:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/{/,/}/p')
MI=$(python3 -c "import json,sys;j=json.loads(sys.argv[1]);print(f\"measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}\")" "$J")
ffmpeg -hide_banner -loglevel error -y -f concat -safe 0 -i build/seg/concat.txt -i build/mix.wav -map 0:v -map 1:a -c:v copy \
  -af "loudnorm=I=$TGT:TP=-1.5:LRA=11:${MI}:linear=true,aresample=48000" -c:a aac -b:a 192k -shortest -movflags +faststart -threads 4 "$OUT"
rm -rf build/seg build/frames 2>/dev/null || true
ffmpeg -hide_banner -i "$OUT" -af ebur128 -f null - 2>&1 | grep -E "^\s+I:" | tail -1
ffprobe -v error -show_entries format=duration -of csv=p=0 "$OUT"

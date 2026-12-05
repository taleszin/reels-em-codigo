#!/bin/zsh
# uso: tools/montar.sh <saida.mp4> [half]  — mix + render (1 processo, via fila pesado.sh) + mux com loudnorm 2 passadas
set -e
OUT=${1:A}   # absoluto antes do cd
P="$(cd "$(dirname "$0")/.." && pwd)"; cd "$P"
HALF=${2:-}
python3 tools/mix_ndq.py voz
NF=$(node -e "const s=require('./src/scene.js');console.log(Math.round(s.DUR*30))")
mkdir -p build/seg
../../ferramentas/pesado.sh node render.js seg 0 $NF build/seg/v.mp4 $HALF
J=$(ffmpeg -hide_banner -i build/mix.wav -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/{/,/}/p')
MI=$(python3 -c "import json,sys;j=json.loads(sys.argv[1]);print(f\"measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}\")" "$J")
../../ferramentas/pesado.sh ffmpeg -hide_banner -loglevel error -y -i build/seg/v.mp4 -i build/mix.wav -map 0:v -map 1:a -c:v copy \
  -af "loudnorm=I=-14:TP=-1.5:LRA=11:${MI}:linear=true,aresample=48000" -c:a aac -b:a 192k -shortest -movflags +faststart -threads 2 "$OUT"
ffprobe -v error -show_entries format=duration -of csv=p=0 "$OUT"

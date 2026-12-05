#!/bin/zsh
# uso: tools/montar.sh <saida.mp4>  — mix + render (1 processo, ffmpeg -threads 2) + mux com loudnorm -14 LUFS (2 passadas)
# cada passo pesado entra na fila global do lab (../../ferramentas/pesado.sh)
set -e
OUT=${1:A}   # absoluto antes do cd
P=${0:A:h:h}; cd $P; Q=$P/../../ferramentas/pesado.sh
[[ -f build/mix.wav && build/mix.wav -nt src/scene.js ]] || $Q python3 tools/mix.py
$Q node src/render.js video build/video.mp4
J=$($Q ffmpeg -hide_banner -threads 2 -i build/mix.wav -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/{/,/}/p')
MI=$(python3 -c "import json,sys;j=json.loads(sys.argv[1]);print(f\"measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}\")" "$J")
$Q ffmpeg -hide_banner -loglevel error -y -i build/video.mp4 -i build/mix.wav -map 0:v -map 1:a -c:v copy \
  -af "loudnorm=I=-14:TP=-1.5:LRA=11:${MI}:linear=true,aresample=48000" -c:a aac -b:a 192k -shortest -movflags +faststart -threads 2 "$OUT"
ffprobe -v error -show_entries format=duration -of csv=p=0 "$OUT"

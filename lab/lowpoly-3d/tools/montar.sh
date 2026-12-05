#!/bin/zsh
# uso: tools/montar.sh <saida.mp4> [escala=1] [voz.wav]
# render (1 Chromium) -> mix numpy -> mux com loudnorm 2 passadas (-14 LUFS). Passos pesados pela fila global do lab.
set -e
OUT=${1:A}   # absoluto antes do cd
P=${0:A:h:h}; cd $P
SC=${2:-1}; VOZ=${3:-$P/build/voz.wav}
Q=$P/../../ferramentas/pesado.sh
$Q node tools/render.mjs video build/video.mp4 $SC
python3 tools/mix_ndq.py $VOZ
J=$(ffmpeg -hide_banner -i build/mix.wav -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/{/,/}/p')
MI=$(python3 -c "import json,sys;j=json.loads(sys.argv[1]);print(f\"measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}\")" "$J")
$Q ffmpeg -hide_banner -loglevel error -y -i build/video.mp4 -i build/mix.wav -map 0:v -map 1:a -c:v copy \
  -af "loudnorm=I=-14:TP=-1.5:LRA=11:${MI}:linear=true,aresample=48000" -c:a aac -b:a 192k -shortest -movflags +faststart -threads 2 "$OUT"
ffprobe -v error -show_entries format=duration -of csv=p=0 "$OUT"

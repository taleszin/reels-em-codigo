#!/bin/zsh
# uso: tools/montar.sh <escala 0.5|1> <saida.mp4>   — mix + render (1 processo, ffmpeg -threads 2) + loudnorm -14 LUFS (2 passadas)
# Rodar SEMPRE via ferramentas/pesado.sh (fila global).
set -e
OUT=${2:A}   # absoluto antes do cd
P=${0:A:h:h}; cd $P
SC=$1
python3 tools/mix.py
NF=$(node render.js info | awk '{print $2}')
node render.js seg $SC 0 $NF build/video.mp4
J=$(ffmpeg -hide_banner -threads 2 -i build/mix.wav -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
MI=$(echo "$J" | python3 tools/ln.py)
ffmpeg -y -hide_banner -loglevel error -threads 2 -i build/video.mp4 -i build/mix.wav -map 0:v -map 1:a -c:v copy \
  -af "loudnorm=I=-14:TP=-1.5:LRA=11:${MI}:linear=true,aresample=48000" -c:a aac -b:a 192k -shortest -movflags +faststart "$OUT"
ffprobe -v error -show_entries format=duration -of csv=p=0 "$OUT"

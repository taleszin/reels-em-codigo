#!/bin/zsh
# folha de contato a partir de build/st/*.png -> $1 (4 colunas)
cd ${0:A:h:h}
ffmpeg -hide_banner -loglevel error -y -pattern_type glob -i 'build/st/*.png' -vf "scale=360:-1,tile=4x2:padding=6:color=white" -frames:v 1 -threads 2 ${1:-build/sheet.jpg}

#!/bin/zsh
# uso: tools/sync_voz.sh /caminho/da/narracao.mp3
# copia o mp3 (sem alterar tempo/tom), alinha com whisper, monta o vídeo sobre a voz real e roda o QA de sincronia.
set -e
P="$(cd "$(dirname "$0")/.." && pwd)"; cd "$P"
[[ -f "$1" ]] || { echo "mp3 não encontrado: $1"; exit 1; }
cp "$1" narracao.mp3
python3 tools/align_voz.py
OUT=$P/ndq-01-ganso-seguranca.mp4
zsh tools/montar.sh $OUT voz
python3 tools/qa_voz.py $OUT
node ../../engine/render.js . contact contact-sheet.jpg >/dev/null 2>&1 || true
rm -rf build/st build/st2 build/voz/c*.wav build/voz/c*.json build/voz/qa16.wav
echo "pronto: $OUT"

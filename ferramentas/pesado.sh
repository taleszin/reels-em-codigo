#!/bin/zsh
# uso: ferramentas/pesado.sh <comando...>  — roda um passo pesado (render/encode/whisper) com fila global entre agentes:
# só UM passo pesado por vez no Mac todo, com prioridade baixa. Espera a vez sozinho.
# fora do macOS não existe caffeinate: roda o comando direto
command -v caffeinate >/dev/null || caffeinate() { shift; "$@"; }
L=/tmp/ndq-lab-pesado.lock
until mkdir $L 2>/dev/null; do
  # trava órfã (processo dono morreu) é liberada
  [[ -f $L/pid ]] && ! kill -0 $(cat $L/pid) 2>/dev/null && rm -rf $L && continue
  sleep 3
done
echo $$ > $L/pid
trap 'rm -rf $L' EXIT INT TERM
nice -n 15 caffeinate -i "$@"

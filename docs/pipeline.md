# Pipeline

```
roteiro.md ─► tools/texto.py ─► narracao.txt ─► voz (ElevenLabs, edge-tts ou Piper)
                     │                                   │
                     │                                   ▼
                     │                     tools/align_voz.py (whisper.cpp)
                     │                                   │
                     ▼                                   ▼
               src/scene.js  ◄──────────  src/frases.json + src/words.json
                     │
       ┌─────────────┼───────────────────────┐
       ▼             ▼                       ▼
  stills/folha   render em 2 segmentos   tools/mix*.py (trilha + efeitos + voz com ducking)
                     │                       │
                     ▼                       ▼
                video.mp4               build/mix.wav
                     └──────────┬────────────┘
                                ▼
                 loudnorm 2 passadas (-14 LUFS) + mux ─► final.mp4
                                ▼
                     qa_voz.py (sincronia) + folha de contato
```

## 1. Roteiro

`roteiro.md` de cada exemplo segue a mesma forma: formato e duração, narração exata, plano a plano (tempo, o que se vê, fala, transição de saída), som, fatos com fonte e o que é tradição ou interpretação. O texto da narração tem uma única fonte, `tools/texto.py` (ou `el_texto.py` no PHC), com uma frase por item. O índice da frase é a chave que liga a voz aos planos.

## 2. Frases e tempos de palavra

A cena não guarda tempos fixos. Ela lê dois arquivos:

```json
// src/frases.json
{ "dur": 16.70, "estimado": false, "frases": [{ "i": 0, "txt": "Gato quase não mia pra outro gato.", "t0": 0.41, "t1": 2.91 }] }
// src/words.json
[{ "w": "Gato", "t0": 0.414, "t1": 1.034, "f": 0 }, { "w": "quase", "t0": 1.034, "t1": 1.274, "f": 0 }]
```

Há três formas de gerar esses arquivos:

| Origem | Ferramenta | Precisão | Quando |
|---|---|---|---|
| Estimativa | `tools/estimar.py` (5 sílabas/s, pausa de 0,18 a 0,75 s conforme a pontuação) | aproximada | prévia sem voz |
| TTS com marcas de palavra | `ferramentas/voz.py` (edge-tts, `WordBoundary`) | a do TTS | voz provisória dos labs |
| Voz gravada | `tools/align_voz.py` (whisper.cpp + DTW por trecho) | mediana ~20 ms, p90 ~60 ms no PHC #2 | voz final |

O alinhamento é descrito em `docs/legenda-karaoke.md`.

## 3. Cena

Ver `engine/README.md` para o contrato e `docs/reel-novo.md` para o passo a passo. Durante a escrita, a iteração é por stills:

```sh
node engine/render.js exemplos/ndq-02-gatos-miado stills 0.5 4.1 8.8 15.7
exemplos/ndq-02-gatos-miado/tools/sheet.sh 4 0.5 4.1 8.8 15.7   # junta numa folha 4 colunas
```

## 4. Render em segmentos

```sh
P=exemplos/ndq-02-gatos-miado
NF=$(node engine/render.js $P info | awk '{print $2}'); H=$((NF / 2))
node engine/render.js $P seg 0  $H  $P/build/a.mp4 &
node engine/render.js $P seg $H $NF $P/build/b.mp4 &
wait
printf "file '%s'\nfile '%s'\n" "$PWD/$P/build/a.mp4" "$PWD/$P/build/b.mp4" > $P/build/concat.txt
ffmpeg -f concat -safe 0 -i $P/build/concat.txt -c copy $P/build/video.mp4
```

Dois processos com `-threads 2` cada é o padrão do motor. Foi escolhido para uma máquina de 16 GB que continua sendo usada durante o render; com mais folga, dá para dividir em mais segmentos.

## 5. Mix

Cada exemplo narrado tem seu `tools/mix*.py`. Todos fazem o mesmo:

1. leem a voz e calculam o envelope de fala: RMS em janelas de 10 ms, limiar, e um seguidor com ataque rápido e liberação lenta;
2. sintetizam a trilha (pizzicato, violão, kalimba, marimba, chiptune ou piano esparso, conforme o reel) com ducking guiado por esse envelope;
3. sintetizam os poucos efeitos nos tempos que a cena exporta (`SFX`, `HONKS`), lidos com `node -e "require('./src/scene.js')"`;
4. gravam `build/mix.wav` a 48 kHz.

A voz entra sem alteração de tempo ou tom, só com passa-alta em 60 Hz.

## 6. Loudnorm e mux

Duas passadas: a primeira mede, a segunda aplica com os valores medidos e `linear=true`, o que evita o bombeamento da normalização dinâmica.

```sh
J=$(ffmpeg -hide_banner -i build/mix.wav -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/{/,/}/p')
MI=$(python3 -c "import json,sys;j=json.loads(sys.argv[1]);print(f\"measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}\")" "$J")
ffmpeg -i build/video.mp4 -i build/mix.wav -map 0:v -map 1:a -c:v copy \
  -af "loudnorm=I=-14:TP=-1.5:LRA=11:${MI}:linear=true,aresample=48000" \
  -c:a aac -b:a 192k -shortest -movflags +faststart final.mp4
```

-14 LUFS é a referência de loudness usada pelas plataformas de vídeo curto. `+faststart` põe o índice no começo do arquivo para o player começar antes do download terminar.

## 7. QA

- `tools/qa_voz.py final.mp4`: transcreve o áudio final com o whisper, sem prompt, e compara com `words.json`. Reporta mediana, p90 e as piores palavras.
- Folha de contato (`render.js contact`) e uma prancha do vídeo final a 2 fps: `ffmpeg -i final.mp4 -vf fps=2,scale=240:-1,tile=11x3 qa.jpg`.
- Loudness: `ffmpeg -i final.mp4 -af ebur128=peak=true -f null -`.
- Pisca: `python3 ferramentas/flicker.py final.mp4`.

Em `exemplos/ndq-*`, `tools/montar.sh` faz os passos 4 a 6, e `tools/sync_voz.sh narracao.mp3` faz 2 a 7 de uma vez.

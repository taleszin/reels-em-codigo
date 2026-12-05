# engine/

Motor de animação 2D dos exemplos. Desenha cada quadro em `@napi-rs/canvas` (Skia) a partir de um tempo `t`, sem estado entre quadros, e manda os pixels direto para o ffmpeg. O som é sintetizado em numpy a partir de uma lista de eventos exportada pela cena.

Saída: 1080×1920, 30 fps, H.264 (`-preset slow -crf 17`, yuv420p), AAC 192 kbps, -14 LUFS integrado, pico verdadeiro ≤ -1,5 dBTP.

## Arquivos

| Arquivo | Linhas | Papel |
|---|---:|---|
| `core.js` | 285 | `makeRenderer(scene)`: compõe planos, câmera, tremor de mão, transições, legenda, karaokê, selo e card. Exporta `W, H, FPS, SAFE, CAP, TWS, triskle`. |
| `render.js` | 58 | CLI: `info`, `stills`, `seg`, `cues`, `contact`. |
| `audio.py` | 300 | Efeitos e cama musical sintetizados (osciladores com varredura de frequência, ruído filtrado, Karplus-Strong). Lê `cues.json`, grava `mix.wav`. |
| `make.sh` | 27 | Pipeline completo para cenas sem narração: 2 segmentos em paralelo, concat, som, loudnorm em 2 passadas, mux, folha de contato. |
| `fontes.js` | 35 | Caminho das fontes tipográficas, com override por variável de ambiente. |
| `lib/ink.js` | 166 | Traço "à mão": espessura variável, tremor de baixa frequência, boil a 8 trocas/s, papel texturizado, `handText`, paleta `C`. |
| `lib/anim.js` | 76 | `EASE`, keyframes com merge parcial (`K`, `track`), `seg`, `pop`, `step`, `blink`, `shake`, `handheld`. |
| `lib/rig.js` | 363 | Boneco-palito com rosto de cartum: 19 expressões (`FACES`), 9 poses (`POSE`), roupas, chapéus, `walk(t)`. |
| `lib/creatures.js` | 140 | `cat`, `dog`, `horse`, `eye`. |
| `lib/props.js` | 292 | Adereços: mesa, micro-ondas, lâmpada, carimbo, `burst`, `speedLines`, `splat` etc. |
| `v1/` | | Versão anterior do motor, usada só por `exemplos/phc-01-disco-voador`. Ver "Versões" abaixo. |

## Contrato da cena

`render.js` faz `require(<projeto>/src/scene.js)`. A cena exporta um objeto:

```js
module.exports = {
  S,        // planos: [{ dur, cam, shakes?, still?, draw(ctx, tLocal, tGlobal) }]
  TRANS,    // transição entre S[i] e S[i+1]: 'push' | { type: 'dissolve', tw: 0.3 } ...
  CAPS,     // legenda por blocos: [t, 'TEXTO *DESTAQUE*', { size?, y?, until? }]
  KARA,     // legenda karaokê: [{ t0, t1, words: [{ w, t0, t1 }] }]; se existir, substitui CAPS
  CUES,     // efeitos para audio.py: [{ type, t, ... }]
  MUSIC,    // { bpm, transpose, prog, endBefore, breaths: [[t0, t1, nível]] }
  CARD, BADGE,   // card de CTA e selo da série (opcionais)
  OVER,     // (g, t) => desenha por cima de tudo, fora da câmera (títulos, selo, cartão)
  HAND,     // fator do tremor de mão (1 = padrão; os reels narrados usam 0,3)
  // usados pelas ferramentas de mix/alinhamento, não pelo core:
  B, DUR, FR, WORDS, at, wordT, SFX,
};
```

- `cam` é uma trilha de keyframes: `K({ x: 540, y: 960, z: 1 }, [[0, {}], [2.4, { z: 1.2 }, 'sine']])`. Cada chave herda os campos da anterior, então só se escreve o que muda.
- O `t` de `draw` é local ao plano. Para eventos atrelados à fala use `at(i, tGlobal)`, que converte para o tempo do plano `i`.
- `still` escolhe o instante do plano que vai para a folha de contato (padrão: 62% da duração).
- A duração total é a soma de `S[i].dur`. Nos reels narrados, `B` (inícios de plano) e `DUR` saem dos tempos da voz; ver `docs/legenda-karaoke.md`.

## Transições

Meia-duração em segundos (`core.TWS`):

| Tipo | Meia-duração | Uso |
|---|---:|---|
| `dissolve` | 0,22 | padrão |
| `push`, `pushR`, `pushUp` | 0,24 | crossfade com deslocamento de 150 px |
| `drift` | 0,28 | crossfade com leve aproximação |
| `whip`, `whipUp`, `whipR` | 0,13 | chicote com motion blur; só nas viradas de ato, 2 a 3 por vídeo |
| `zoom` | 0,15 | zoom com blur e flash claro curto |
| `cut` | 0 | corte seco |

`{ type, tw }` sobrescreve a meia-duração.

## CLI

```sh
node engine/render.js <projeto> info                     # duração e número de quadros
node engine/render.js <projeto> stills 1.0 4.2 9.8       # JPEGs em <projeto>/build/st/
node engine/render.js <projeto> seg 0 270 out.mp4        # quadros [0, 270) direto no ffmpeg
node engine/render.js <projeto> cues build/cues.json     # eventos + música para audio.py
node engine/render.js <projeto> contact contact-sheet.jpg
engine/make.sh <projeto>                                 # vídeo completo (cenas sem narração)
```

O modo `seg` não grava PNG intermediário. Os quadros RGBA vão pelo stdin do ffmpeg (`-f rawvideo`), o que evita encher o disco com frames quando há mais de um render rodando.

## Tempos medidos

Num MacBook Pro Intel com 16 GB, dividindo a máquina com outros processos:

- still 1080×1920: < 1 s;
- reel de 40 s (11 planos), 2 segmentos em paralelo com `-threads 2` cada: ~2 min;
- `audio.py` para 60 s: alguns segundos.

## Versões

`v1/` é o motor como estava no primeiro reel (`phc-01-disco-voador`). A versão principal mudou depois disso, e a cena do 01 depende do comportamento antigo:

| | `v1/` | principal |
|---|---|---|
| Transições | `slide`, `slideUp`, `whip`, `dissolve`, meia-duração fixa 0,13 s | tabela acima, por tipo |
| `EASE.back` / `spring` | overshoot ~11% | overshoot 3–5%; os fortes viraram `backHard` e `punch` |
| `shake` | amplitude 22, decai em 0,5 s | 16, decai em 0,6 s |
| Legenda | só `CAPS` | `CAPS` ou `KARA` |
| Trilha (`audio.py`) | baião (zabumba, bacalhau, triângulo, sanfona dente-de-serra), 116 bpm | pizzicato Karplus-Strong, 112 bpm; efeitos `ufo`, `paper`, `click`, `cricket`, `honk` saíram |
| Encode | `-g 30 -keyint_min 30` | GOP padrão do x264 |
| `rig.js` | sem `tunic` e `galea` | com túnica e elmo romano (usados no NDQ #01 do ganso) |

As cópias do motor dentro de cada projeto original eram idênticas entre si, exceto por essas duas linhas do tempo. A principal é a dos projetos do Natureza do Quintal, que é um superconjunto da usada no PHC #2 e #3.

# Arquitetura

## Princípio: o quadro é função do tempo

Toda cena, no motor principal e nos labs, segue a mesma regra: o quadro `f` é desenhado a partir de `t = f / 30` e de nada mais. Não há `requestAnimationFrame`, relógio de parede nem estado acumulado entre quadros. O acaso vem de `hash(n)` e de ruído de valor com semente fixa (`vnoise(x, seed)`).

Consequências práticas:

- **Qualquer quadro sai isolado.** `stills 12.4` desenha só aquele instante, em menos de 1 s. A iteração é feita olhando stills e folhas de contato, não renderizando o vídeo.
- **Render em paralelo sem coordenação.** `seg 0 540` e `seg 540 1080` rodam em processos separados e o concat (`-c copy`) junta os dois sem costura.
- **Resultado reproduzível.** O mesmo commit gera os mesmos pixels. O ruído do Piper é a exceção, por isso as frases narradas ficam em cache (ver `docs/licoes.md`).

## Camadas

```
src/scene.js  ──►  core.makeRenderer(scene)  ──►  renderFrame(t) ──► RGBA 1080×1920
   │                  │                                                  │
   │                  ├─ por plano: papel + câmera (K/track) + tremor    ▼
   │                  ├─ transição entre planos (2 canvases + blend)   ffmpeg (rawvideo → x264)
   │                  └─ por cima: CARD, BADGE, OVER, legenda/karaokê
   │
   └─ CUES, MUSIC, B, DUR, SFX  ──►  audio.py / tools/mix*.py  ──►  mix.wav  ──►  loudnorm + mux
```

### Plano

Cada plano (`S[i]`) é desenhado em espaço de mundo. O `core` aplica a câmera do plano (`x`, `y`, `z`, `r` interpolados por `track`), o tremor de mão (`handheld`, ruído de baixa frequência, escalado por `scene.HAND`) e o tremor de impacto (`shake`, só nos instantes listados em `shakes`). O fundo de papel é um padrão gerado uma vez (`makePaper`) e repetido.

### Transição

Durante a meia-duração de uma transição, os dois planos são desenhados em canvases separados (`cA`, `cB`) e combinados num terceiro (`cT`). As suaves (`dissolve`, `push`, `drift`) são crossfade com deslocamento ou escala. As bruscas (`whip`, `zoom`) deslocam os dois quadros e aplicam box blur direcional em `ImageData`. O blur é a parte cara do motor, e é um dos motivos para usar whip só 2 ou 3 vezes por vídeo.

### Traço

`ink.stroke` reamostra a polilinha, aplica tremor de baixa frequência (amplitude em px, por `vnoise`) e desenha uma faixa com espessura variável e pontas afinadas. O padrão do tremor muda `INK.boilFps` vezes por segundo (8 por padrão), o que dá o "boil" de animação desenhada. Oito trocas por segundo é deliberado: a 30 trocas o traço ferve e cansa a vista.

### Legenda

Dois modos, mutuamente exclusivos:

- `CAPS`: blocos com tempo fixo e uma palavra destacada (`*PALAVRA*`). Usado no reel sem narração (PHC #1).
- `KARA`: blocos de 1 a 4 palavras derivados de `words.json`; a palavra falada acende. Usado em todos os reels narrados. Detalhes em `docs/legenda-karaoke.md`.

### Som

O motor não usa samples. `audio.py` sintetiza efeitos e uma cama musical a partir de `CUES` e `MUSIC`. Nos reels narrados, cada projeto tem o seu `tools/mix*.py`, que lê a voz, gera a trilha com ducking pelo envelope real da fala e grava `build/mix.wav`. A normalização final é sempre `loudnorm` em duas passadas (medição, depois aplicação linear) para -14 LUFS.

## Os labs

Os cinco estilos em `lab/` reaproveitam as ideias, não o código do motor:

| Lab | Desenho | Profundidade | Render |
|---|---|---|---|
| `vetor-25d` | vetores com gradiente, rim light e sombra de contato | 6 camadas a distâncias fixas; escala `d/(d - Z)` | canvas, ~1 processo |
| `pixel-25d` | 180×320 ampliado 6×, materiais com rampa de 24 cores, light map, Bayer 4×4 | parallax por fator, sem zoom | canvas, 0,05–0,1 s/quadro |
| `papel-25d` | peças de papel com borda, fibra e sombra; rig com pinos e IK de 2 ossos | 7 planos em perspectiva real, desfoque por distância ao foco | canvas |
| `lowpoly-3d` | three.js, `flatShading`, sombra PCF 4096 | câmera de 14°, quase ortográfica | Chromium headless, 1–2 s/quadro |
| `massinha` | campo de altura por pixel, smooth max, AO por cavidade, digitais | 2.5D, sombra projetada por alfa borrado | canvas, 2–8 s/pose, 12 poses/s |

O `lowpoly-3d` é o único que roda num navegador. A página expõe `window.frame(t)`, e o Node chama `frame(i / 30)` quadro a quadro: é o mesmo princípio de tempo explícito, aplicado ao WebGL.

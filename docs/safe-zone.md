# Safe zone

No Reels, no TikTok e no Shorts, a interface cobre partes do vídeo: barra do perfil e legenda do post embaixo, botões de curtir, comentar e compartilhar à direita, e cabeçalho em cima. As medidas abaixo são as que o motor usa (topo 10%, base 18%, direita 14%). São uma margem conservadora, não uma especificação oficial das plataformas, que muda de tempos em tempos.

Quadro: 1080×1920.

```
y=0     ┌──────────────────────────────┐
        │  cabeçalho do app            │
y=192   ├──────────────────────────────┤  SAFE.top     (10%)
        │  selo da série (y 210–270)   │
        │                              │
        │  área livre                  │
        │                        ┌─────┤  x=929  SAFE.right (14% livre à direita)
        │                        │botões│
        │  legenda (centro 1355) │  do  │
y=1574  ├────────────────────────┴─────┤  SAFE.bottom  (18%)
        │  perfil, legenda do post     │
y=1920  └──────────────────────────────┘
        x=48 SAFE.left
```

```js
// engine/core.js
const SAFE = { top: 192, bottom: 1574, left: 48, right: 929 };
const CAP  = { x: (SAFE.left + 14 + SAFE.right) / 2, y: 1355, size: 112, maxW: 820 };
```

## Regras

- Nada que precise ser lido acima de y=192 ou abaixo de y=1574.
- Nada importante à direita de x=929 entre y≈900 e y≈1700, a faixa dos botões.
- A legenda fica centrada em x≈495, não em 540, para compensar a coluna de botões.
- Nos labs do Natureza do Quintal, o cartão final ocupa y 1300–1470 e os 250 px de baixo ficam livres.
- O selo da série fica em `SAFE.top + 18`, no canto esquerdo.
- Em zoom de câmera, confira se rótulo, placa ou manchete não sai pela borda. Esse é o defeito mais comum na folha de contato.

## Como conferir

Renderize stills nos momentos de texto e sobreponha as linhas da safe zone:

```sh
node engine/render.js <projeto> stills 1.0 6.5 12.0
ffmpeg -i <projeto>/build/st/s_6.5.jpg \
  -vf "drawbox=y=192:w=iw:h=2:color=red,drawbox=y=1574:w=iw:h=2:color=red,drawbox=x=929:w=2:h=ih:color=red" \
  -frames:v 1 safe.jpg
```

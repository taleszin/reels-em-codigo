# Como fazer um reel novo

O caminho mais curto é copiar o exemplo narrado mais simples (`ndq-02-gatos-miado`, 323 linhas de cena) e trocar o conteúdo.

```sh
cp -r exemplos/ndq-02-gatos-miado exemplos/meu-reel
rm -rf exemplos/meu-reel/build
```

Todos os comandos abaixo partem da raiz do repositório.

## 1. Roteiro

Escreva `exemplos/meu-reel/roteiro.md` antes de qualquer código. A estrutura que funcionou nos exemplos:

- **Gancho no quadro 0.** Título grande na tela e a primeira frase dizendo o fato, sem introdução. O loop aberto tem que estar no primeiro 1,5 s.
- **Uma frase por plano**, e cada plano causa o seguinte. Leia a narração inteira em sequência: se uma frase não puxa a próxima, falta um plano ou sobra uma frase.
- **15 a 25 s** para curiosidade (Natureza do Quintal), **40 a 75 s** para história com virada (PHC).
- **CTA em duas camadas:** uma pergunta que dá para responder nos comentários e a assinatura do perfil.
- **Último plano com a mesma câmera e o mesmo cenário do primeiro**, para o loop.
- **Fatos com fonte.** O que não fecha com fonte vira "dizem que" ou sai. Separe no roteiro o que é documentado do que é tradição.

## 2. Texto da narração

`tools/texto.py` é a fonte única. Um item por frase; o índice é a chave usada pela cena.

```python
FR = [
 'Gato quase não mia pra outro gato. Só pra você.',
 'O miado começa no filhote, chamando a mãe.',
 ...
]
VOICE_OFFSET = 0.4
```

```sh
python3 exemplos/meu-reel/tools/texto.py      # gera narracao.txt para colar no TTS
python3 exemplos/meu-reel/tools/estimar.py    # frases.json e words.json estimados, para começar sem voz
```

A pontuação controla as pausas da voz gerada: `...` longa, `.` e `?` média, `,` e `:` curta.

## 3. Cena

Em `src/scene.js`, os tempos vêm da fala:

```js
const F  = i => FR[i].t0;      // início da frase i
const FE = i => FR[i].t1;      // fim da frase i
const wordT = (fi, re) => { const w = WORDS.find(x => x.f === fi && re.test(x.w)); return w ? w.t0 : F(fi); };
const CUT = (i, d = 0.2) => Math.max(FE(i - 1) + 0.03, F(i) - d);   // corte 0,2 s antes da frase i

const B = [0, CUT(1), CUT(2), CUT(3)];          // início de cada plano
const DUR = Math.round((FE(4) + 1.8) * 30) / 30; // fim: última frase + 1,8 s de respiro, alinhado a quadro
B.push(DUR);
const at = (i, tg) => tg - B[i];                 // tempo global -> tempo local do plano i

const T_RABO = wordT(2, /rabo/);                 // um evento preso a uma palavra
```

Cada plano é um objeto em `S`, e as durações saem de `B` no fim:

```js
S.push({
  cam: K({ x: 540, y: 960, z: 1 }, [[0, {}], [at(2, T_RABO), { z: 1.15 }, 'sine']]),
  draw(ctx, t) { /* cenário, personagens, adereços em espaço de mundo */ },
});
S.forEach((s, i) => { s.dur = B[i + 1] - B[i]; s.shakes = s.shakes || []; });
```

Assim, trocar a voz reencaixa cortes, câmera, efeitos e legenda sem editar tempo nenhum à mão.

Peças disponíveis em `engine/lib/`: boneco (`drawStick` com `FACES`, `POSE`, roupas e chapéus), bichos (`cat`, `dog`, `horse`), adereços (`props.js`) e o traço (`stroke`, `shape`, `ell`, `rrect`, `handText`). Texto de tela e selo vão em `OVER(g, t)`, fora da câmera.

## 4. Iterar com stills

```sh
node engine/render.js exemplos/meu-reel stills 0.5 3.2 7.9
exemplos/meu-reel/tools/sheet.sh 3 0.5 3.2 7.9         # build/sheet.jpg
node engine/render.js exemplos/meu-reel contact exemplos/meu-reel/contact-sheet.jpg
```

Olhe a folha de contato inteira antes de renderizar vídeo. Ela pega personagem cortado, texto fora da safe zone, legenda sobre rosto e borda de cenário aparecendo em zoom.

## 5. Voz

Três opções, da mais rápida à final:

- **Sem voz:** `estimar.py` e `tools/montar.sh prévia.mp4 previa` (a trilha faz ducking pelos tempos estimados).
- **Provisória:** `python3 ferramentas/voz.py frases.txt build/voz` (edge-tts, com tempos de palavra do próprio TTS).
- **Final:** grave `narracao.txt` no serviço de voz e rode `tools/sync_voz.sh caminho/narracao.mp3`. O script alinha com o whisper, monta o vídeo e roda o QA de sincronia.

## 6. Montar

```sh
zsh exemplos/meu-reel/tools/montar.sh exemplos/meu-reel/final.mp4 voz
```

Gera `final.mp4` com o vídeo em 2 segmentos, a mix do `tools/mix_ndq.py` e o loudnorm em -14 LUFS. Ajuste a trilha e os efeitos no `mix_ndq.py` do seu reel (tempos lidos de `SFX` na cena).

## 7. Antes de publicar

- [ ] Folha de contato e prancha a 2 fps do vídeo final conferidas.
- [ ] `qa_voz.py`: p90 da sincronia abaixo de ~100 ms.
- [ ] Loudness: -14 LUFS integrado, pico abaixo de -1,5 dBTP.
- [ ] `ferramentas/flicker.py final.mp4`: pior bloco com no máximo ~2 flashes/s (o limite da WCAG 2.3.1 é 3).
- [ ] Fatos do roteiro com fonte, e as ressalvas escritas no `roteiro.md`.
- [ ] Apague `build/`.

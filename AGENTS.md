# AGENTS.md

Instruções para agentes de código (Claude Code, Codex e similares) que forem trabalhar neste repositório. Leia este arquivo inteiro antes de editar uma cena.

## O que é o repositório

Reels verticais 1080×1920 a 30 fps, desenhados em código. O motor 2D fica em `engine/`, os reels publicados em `exemplos/`, os testes de estilo em `lab/` e as ferramentas compartilhadas em `ferramentas/`. Documentação em `docs/`. Todo texto (código comentado, docs, roteiros, legendas) é em português do Brasil.

## Como o motor funciona

- O quadro `f` é desenhado a partir de `t = f / 30`. Não use `Date`, `performance.now`, `Math.random` nem estado que acumula entre quadros. Para acaso, use `hash(n)` e `vnoise(x, seed)` de `engine/lib/ink.js`.
- `engine/render.js` carrega `<projeto>/src/scene.js` e chama `core.makeRenderer(scene)`. Cada plano é desenhado em espaço de mundo; o core aplica câmera, tremor, transição e, por cima, legenda, selo e `OVER`.
- O modo `seg` manda RGBA pelo stdin do ffmpeg. Não grave frames em disco.
- Som: `engine/audio.py` (cenas sem voz) ou `tools/mix*.py` de cada projeto (cenas narradas), sempre sintetizado em NumPy, sem samples.

O contrato completo está em `engine/README.md`. O resumo:

```js
module.exports = {
  S,      // planos: [{ dur, cam, shakes?, still?, draw(ctx, tLocal, tGlobal) }]
  TRANS,  // transição entre S[i] e S[i+1]: 'dissolve' | 'push' | 'drift' | 'whip' | 'zoom' | 'cut' | { type, tw }
  CAPS,   // legenda por blocos (reel sem voz)
  KARA,   // legenda karaokê; se existir, substitui CAPS
  OVER,   // (g, t) => desenha por cima, fora da câmera
  B,      // início de cada plano (segundos), com DUR no fim
  DUR,    // duração total, alinhada a quadro
  // e, conforme o projeto: CUES, MUSIC, CARD, BADGE, HAND, FR, WORDS, at, wordT, SFX
};
```

## Tempos presos à fala

Nos reels narrados, nenhum tempo é digitado à mão. Tudo sai de `src/frases.json` e `src/words.json`:

```js
const F  = i => FR[i].t0;
const FE = i => FR[i].t1;
const wordT = (fi, re) => { const w = WORDS.find(x => x.f === fi && re.test(x.w)); return w ? w.t0 : F(fi); };
const CUT = (i, d = 0.2) => Math.max(FE(i - 1) + 0.03, F(i) - d);   // corta 0,2 s antes da frase i

const B = [0, CUT(1), CUT(2), CUT(3)];
const DUR = Math.round((FE(3) + 1.8) * 30) / 30;
B.push(DUR);
const at = (i, tg) => tg - B[i];   // tempo global -> tempo local do plano i
S.forEach((s, i) => { s.dur = B[i + 1] - B[i]; });
```

Um evento preso a uma palavra usa `wordT(frase, /regex/)`. Dentro de `draw`, converta com `at(i, T)`.

## Reel novo, passo a passo

1. `cp -r exemplos/ndq-02-gatos-miado exemplos/<nome>` e apague `build/`.
2. Escreva `roteiro.md`: gancho no quadro 0, uma frase por plano, fatos com fonte, ressalvas separadas.
3. Ponha as frases em `tools/texto.py` e rode `python3 exemplos/<nome>/tools/texto.py` (gera `narracao.txt`).
4. Sem voz ainda: `python3 exemplos/<nome>/tools/estimar.py` gera tempos estimados. Com voz provisória: `python3 ferramentas/voz.py frases.txt build/voz` e copie `frases.json` e `words.json` para `src/`.
5. Escreva os planos em `src/scene.js` usando `CUT`, `wordT` e `at`.
6. Itere com stills e folha de contato (comandos abaixo). Não renderize vídeo para descobrir defeito visual.
7. Com a voz final: `zsh exemplos/<nome>/tools/sync_voz.sh caminho/narracao.mp3` (alinha, monta e roda o QA).

Detalhes em `docs/reel-novo.md`.

## Comandos

```sh
node engine/render.js exemplos/<nome> info
node engine/render.js exemplos/<nome> stills 1.0 4.2 9.8                  # build/st/*.jpg
node engine/render.js exemplos/<nome> contact exemplos/<nome>/build/contact.jpg

# vídeo em 2 segmentos + concat
P=exemplos/<nome>; NF=$(node engine/render.js $P info | awk '{print $2}'); H=$((NF / 2))
node engine/render.js $P seg 0 $H $P/build/a.mp4 & node engine/render.js $P seg $H $NF $P/build/b.mp4 & wait

# mix + render + loudnorm + mux (exemplos ndq-*)
zsh exemplos/<nome>/tools/montar.sh exemplos/<nome>/build/final.mp4 voz      # ou "previa", sem voz

# QA
python3 exemplos/<nome>/tools/qa_voz.py exemplos/<nome>/build/final.mp4
python3 ferramentas/flicker.py exemplos/<nome>/build/final.mp4
ffmpeg -i exemplos/<nome>/build/final.mp4 -af ebur128=peak=true -f null -
```

Loudnorm em duas passadas, alvo `I=-14:TP=-1.5:LRA=11`, segunda passada com `linear=true` (comando completo em `docs/pipeline.md`).

Render, encode e whisper são pesados. Numa máquina compartilhada, rode cada um por `ferramentas/pesado.sh <comando>`, que deixa um por vez.

## Safe zone

Quadro 1080×1920. `SAFE = { top: 192, bottom: 1574, left: 48, right: 929 }` em `engine/core.js`.

- Nada que precise ser lido acima de y=192 ou abaixo de y=1574.
- Nada importante à direita de x=929 entre y≈900 e y≈1700 (botões do app).
- Legenda centrada em x≈495, y=1355, largura máxima 820 px.
- Em zoom de câmera, confira se texto desenhado no mundo não sai pela borda.

Ver `docs/safe-zone.md`.

## Regras de qualidade

- **Sem pisca-pisca.** Nenhum elemento grande alterna claro/escuro mais de ~2 vezes por segundo. Flash de transição com opacidade ≤ 0,22 e ≤ 80 ms. Meça com `ferramentas/flicker.py`.
- **Textura não ferve quadro a quadro.** Boil do traço a 8 trocas/s (`INK.boilFps`), massinha a 12 poses/s. Nunca 30.
- **Karaokê com 1 a 4 palavras por bloco**, alvo ~14 caracteres, no máximo 2 linhas. Use o `blocks()` existente; não escreva outro.
- **Folha de contato antes de entregar.** Confira personagem cortado, texto fora da safe zone, legenda sobre rosto, borda de cenário em zoom.
- **Ritmo.** `punch`, `shake` e `whip` só nos 2 ou 3 picos do vídeo. Depois de cada surpresa, segure 0,4 a 0,8 s.
- **Tema trágico sem caricatura no momento da tragédia.** O cartum pode montar o cenário antes. A tragédia é sugerida, sem explosão nem queda caricata, sem sorriso, sem onomatopeia, sem zoom em rosto de vítima.
- **A voz não é editada** (tempo, corte de sílaba, tom). A cena se ajusta à voz.
- **Fato na tela só com fonte.** O que não tem fonte vira "dizem que" ou sai. Ver `docs/formato-phc.md`.

## Armadilhas conhecidas

- `GlobalFonts.registerFromPath` com caminho errado não dá erro; o texto sai na fonte padrão. Registre fontes só por `require('../../../engine/fontes').fonte(nome)`.
- O DTW do whisper deriva ao longo do arquivo. Alinhe por trecho (cortes no silêncio), como em `tools/align_voz.py`.
- Número falado por extenso ("mil novecentos e quarenta e dois") vira um token e atrasa ~1 s. Corrija em `build/voz/fix.json`.
- `exemplos/phc-01-disco-voador` usa `engine/v1/`. Não troque para o motor atual: as transições e as molas mudaram.
- `exemplos/phc-03-rua-do-aviao` desenha placeholder no lugar das páginas de jornal; as imagens não são do repositório.
- O `roteiro.md` do `ndq-02-gatos-miado` traz a narração antiga. Vale `tools/texto.py`.
- Piper gera áudio diferente a cada chamada; as frases ficam em cache em `build/fr/`.
- No three.js atual, `PCFSoftShadowMap` não existe mais; use `PCFShadowMap` com `shadow.radius`.
- Scripts calculam o próprio diretório. Não coloque caminho absoluto em código.

## O que não commitar

Vídeo, áudio, `build/`, frames, `node_modules`, modelos (onnx, bin, ggml), fontes, imagens de acervo de terceiros, `.env` ou qualquer chave. O `.gitignore` cobre esses casos; não o afrouxe. Chave de API só por variável de ambiente (`ELEVENLABS_API_KEY`).

# NDQ lab — vetor 2.5D: formiga anda em fila porque segue um cheiro

Teste de estilo: motion design vetorial com profundidade (2.5D). Reel vertical 1080×1920, 30 fps, ~18,9 s.
Versões: v2 com voz neural Francisca via `ferramentas/voz.py`, com tempos reais de palavra (aprovada), e v1 com Piper. Os vídeos não estão neste repositório.
Todos os tempos de cena saem de `src/frases.json` (F/FE), então trocar a voz reencaixa o vídeo sozinho.

## Narração (colar na ElevenLabs; fonte: `tools/texto.py` → `narracao.txt`)
Formiga não anda em fila à toa. Ela segue um cheiro. A que acha comida volta pro ninho marcando o chão com feromônio. As outras seguem com as antenas, e cada uma reforça o rastro. Já seguiu uma fila dessas até o fim?

São 43 palavras. Voz v2: `python3 ../../ferramentas/voz.py build/voz2/frases.txt build/voz2`, depois copie `frases.json` e `words.json` para `src/` e `voz.wav` para `build/voz-final.wav`. O `mix.py` não aplica filtro nenhum na voz.

## Planos (uma câmera contínua, sem corte)
1. **Gancho (0–4,0 s).** Quintal no fim da tarde, visto de lado como um terrário: céu, morros, cerca, gramado e o chão em corte, com o formigueiro à esquerda e o biscoito à direita. A fila vai e volta pela trilha, que brilha fraco. A câmera avança devagar e o título entra com mola: **"FORMIGA SEGUE UM CHEIRO"**.
2. **"A que acha comida…" (4,0–8,3 s).** A câmera mergulha (zoom de 1,36× para 3,7×) e atravessa o capim do primeiro plano até a formiga que está no biscoito. Ela pega a migalha (anel amarelo e verde de "achei!"), vira com mola e volta pro ninho de abdome encostado no chão. Atrás dela fica um rastro de feromônio verde-menta, aceso e soltando fiapos de cheiro.
3. **"As outras seguem com as antenas…" (8,3–12,8 s).** A câmera acompanha a heroína e abre aos poucos. Na pista de trás, as formigas que vão abaixam as antenas e tocam o rastro, que fica mais forte a cada uma que passa. A heroína entra no ninho.
4. **CTA (12,9–18,9 s).** A câmera recua e atravessa de novo o capim até o plano aberto do começo (fecha o loop). A trilha inteira brilha. Na tela: "JÁ SEGUIU UMA FILA DESSAS ATÉ O FIM?" e o cartão @naturezadoquintal.

**Som:** marimba suave com pad (Ré pentatônico, 84 bpm), baixa e com ducking sob a voz, e 3 efeitos: whoosh no mergulho, sininhos quando ela começa a marcar e sininho no cartão.

## Fatos e fontes
- **Marcação na volta da comida.** Em muitas espécies, a operária que acha comida deposita feromônio de trilha no caminho de volta ao ninho, e as companheiras seguem essa trilha até a comida (recrutamento).
  - E. O. Wilson (1962), "Chemical communication among workers of the fire ant *Solenopsis saevissima*", *Animal Behaviour* 10: 134–164. É o trabalho clássico que mostrou a trilha química de recrutamento.
  - E. D. Morgan (2009), "Trail pheromones of ants", *Physiological Entomology* 34: 1–17 (revisão).
  - Revisão citada na busca: https://pmc.ncbi.nlm.nih.gov/articles/PMC3291321
- **"Com as antenas".** A formiga detecta o feromônio pelos receptores olfativos das antenas. Ao seguir a trilha, ela a varre com as antenas (Morgan 2009).
- **"Cada uma reforça o rastro".** As formigas que voltam da comida também depositam feromônio. Quanto mais formigas usam a trilha, mais forte ela fica, e quando a comida acaba ela evapora e some.
  - Modelo contínuo de forrageio com feromônio: https://arxiv.org/pdf/1402.5611
  - Insectes Sociaux (2024): https://link.springer.com/10.1007/s00040-024-00995-y
- **"Marcando o chão".** A ponta do abdome toca o substrato para depositar o feromônio, que sai de glândulas do abdome (a glândula varia com a espécie: Dufour, de veneno ou intestino posterior). Por isso a heroína anda de abdome abaixado.
- **Ressalva honesta.** Isso vale para as formigas que recrutam por trilha, que são a maioria das que se veem em fila no quintal. Algumas espécies forrageiam sozinhas, guiadas pela visão. O texto diz "formiga anda em fila", e essa fila é justamente o caso da trilha química.

## Técnica (como o estilo foi feito e o que dá pra reaproveitar)
**Ferramentas:** Node com `@napi-rs/canvas`, desenhando quadro a quadro com tempo determinístico (`t = quadro/30`) e mandando os pixels direto ao ffmpeg (`-threads 2`). Não usei Remotion nem Motion Canvas: as duas ideias que importavam (mola física e trilha de keyframes) cabem em ~40 linhas em `src/motion.js`.

- **Câmera 2.5D de verdade (`layer()` em `src/scene.js`).** Cada camada fica a uma distância `d`, e a câmera tem posição `(X, Y, Z)`. A escala da camada é `d/(d − Z)` e o pan é `X·1000/d`, então o parallax sai da geometria e não precisa ser ajustado camada por camada. São 6 camadas:
  - céu (fixo);
  - morros e casa (d = 6000);
  - cerca e arbustos (d = 2200);
  - chão (d = 1000);
  - capim da frente (d = 430);
  - poeira e bokeh (d = 260).
  
  Quando `Z` passa de `d`, a câmera atravessou a camada: é o zoom-through, sem corte.
- **Zoom contínuo.** O zoom é interpolado em escala log (`track(ZK)`, Catmull-Rom C1), então a velocidade nunca dá degrau entre as chaves. O enquadramento segue a heroína por um peso `smoother()` que entra e sai suave.
- **Movimento.** `spring()` é a mola amortecida em forma fechada (a mesma física da `spring()` do Remotion e do Reanimated). Ela faz a virada da formiga (squash e escala X passando por zero), o título, a legenda e o cartão.
- **Volume no vetor (`solid()`).** Cada elipse ganha um crescente de rim light no alto (a forma clara por baixo e a do gradiente deslocada 1 px por cima), um gradiente linear e um brilho especular. Debaixo de cada personagem vai uma sombra de contato radial achatada.
- **Profundidade de campo barata.**
  - Céu e morros são desenhados em 1/3 da resolução e ampliados, o que já os deixa macios.
  - Cerca e arbustos saem em 1/2 da resolução, com um `blur()` que cresce com o zoom.
  - O capim da frente sai borrado e some por alfa quando a câmera chega perto.
- **Feromônio.** Sprite radial verde-menta em modo `lighter` (aditivo) ao longo da trilha, com intensidade = base + rastro fresco da heroína (decai em 3,2 s) + reforço atrás de cada formiga. Os fiapos de cheiro são partículas determinísticas (hash por índice).
- **Acabamento.**
  - Grão de filme em `overlay` a 9%, com 4 texturas alternadas, contra o banding dos gradientes.
  - Vinheta e vazamento de luz do sol em `screen`.
  - Encode com `-tune grain` para o grão não virar blocos.
- **O que dá pra reaproveitar.**
  - `src/motion.js` inteiro.
  - O sistema `layer()` com camadas por distância.
  - `solid()` e `contactShadow()` para qualquer bicho geométrico.
  - O padrão "uma câmera contínua seguindo o personagem, mergulho no começo e recuo pro plano aberto no fim" (fecha o loop).
  - A formiga `ant()` (6 patas em tripé alternado, antenas que farejam, abdome que marca).
  - A legenda karaokê, o selo e o cartão.

**Comandos (sempre pela fila `ferramentas/pesado.sh`):**
- Prévia de quadros: `node render.js sheet 0.5 4 build/sheet.jpg 0.8 4.5 …`
- Final: `tools/montar.sh 1 build/final.mp4`

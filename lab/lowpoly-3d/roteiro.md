# NDQ lab — sapo engole com os olhos (estilo: diorama 3D low-poly)

Teste de estilo. Reel vertical 1080×1920, 30 fps, ~18,6 s. Um pedaço de quintal flutuando como maquete (bloco octogonal de terra com corte lateral: grama, terra, barro e pedra, com pedrinhas e uma minhoca no corte), com poça e vitória-régia, vaso de barro tombado, cogumelos, margaridas e capim. Câmera quase ortográfica (perspectiva de 14°) orbitando e aproximando devagar.

## Narração (colar na ElevenLabs; a fonte é tools/texto.py, que gera narracao.txt)
O sapo usa os olhos pra engolir. Quando pega um inseto, os olhos afundam pra dentro da boca. Lá dentro, eles empurram a comida pra garganta. Sem esse empurrão, ele precisa engolir quase o dobro de vezes. Já viu um sapo fazendo essa cara?

São 44 palavras. A voz do vídeo de teste é provisória: Francisca neural via `ferramentas/voz.py` (prosódia por frase, timbre casado com a ElevenLabs), com tempos de palavra reais vindos do TTS. Entrada: `frases.txt`.

## Planos (história linear, sempre no mesmo sapo)
1. **Gancho** ("O sapo usa os olhos pra engolir."): a maquete inteira, a câmera orbita devagar, o sapo respira e pisca e uma mosca voa na frente dele. Na tela: "O SAPO ENGOLE / COM OS OLHOS".
2. **Bote** ("Quando pega um inseto, os olhos afundam pra dentro da boca."): a câmera aproxima. Em "pega", a língua sai em 0,08 s e a mosca some na boca. Em "afundam", os olhos descem e as pálpebras fecham ("cara de esforço").
3. **Por dentro** ("Lá dentro, eles empurram a comida pra garganta."): a câmera gira pra vista lateral e um plano de corte atravessa o sapo, como o corte da maquete, mostrando o miolo rosado e a boca por dentro. Em "empurram", o olho desce e a comida escorrega do céu da boca para a garganta. Etiquetas presas no 3D: OLHO, COMIDA e GARGANTA.
4. **Sem o empurrão** ("Sem esse empurrão, ele precisa engolir quase o dobro de vezes."): volta à vista 3/4, com os olhos parados no alto e o papo engolindo 4 vezes. Um quadro "GOLES POR INSETO" mostra "com o empurrão" com 2 bolinhas e "sem" com 4, que acendem a cada gole.
5. **CTA** ("Já viu um sapo fazendo essa cara?"): close no rosto. Em "cara", os olhos afundam de novo. Na tela: "JÁ VIU ESSA CARA?" e "conta aqui ↓". A câmera abre para a maquete inteira e entra o cartão @naturezadoquintal.

**Som:** pizzicato com kalimba em Fá maior, 92 bpm, baixo e com ducking pela voz. Há 2 tipos de efeito: o "tlec" da língua e o "glup" do olho afundando (no bote, no empurrão e no CTA).

## Fatos e fontes
- **Estudo base:** Levine, R. P., Monroy, J. A. & Brainerd, E. L. (2004). *Contribution of eye retraction to swallowing performance in the northern leopard frog, Rana pipiens.* Journal of Experimental Biology 207(8): 1361–1368. doi:10.1242/jeb.00885 (https://journals.biologists.com/jeb/article/207/8/1361/14876).
  - **Raio-X:** o vídeo de raio-X mostra os olhos descendo para dentro da boca, encostando na presa e empurrando-a para a faringe. A eletromiografia mostra o músculo *retractor bulbi* ativo nessa hora.
  - **Nervos cortados:** com os nervos desse músculo cortados, o sapo ainda engole, mas precisa de mais goles por grilo: de ~2,3 para ~4 (daí o "quase o dobro" e as 2 contra 4 bolinhas).
  - **Papel do olho:** os autores o chamam de mecanismo acessório. A língua continua sendo o principal; o olho ajuda, sobretudo com presas médias. Por isso o texto diz "ajuda a empurrar" e não "engole só com os olhos". O título "O SAPO ENGOLE COM OS OLHOS" é o gancho, e a narração qualifica com "usa os olhos pra engolir".
- **Divulgação que confirma:** Discover Magazine, "Frogs use their eyes to push food down while swallowing", e Mental Floss, "Frogs eat their eyes, literally".
- **Ressalva:** o estudo é com rã-leopardo, que no Brasil o povo também chama de "sapo". Retrair os olhos é comum nos anuros em geral, e por isso o vídeo diz "o sapo" de forma genérica. Se o post quiser ser rigoroso, a legenda pode dizer "sapos e rãs".

## Legendas para o post
1. o sapo afunda os olhos pra empurrar a comida 🐸 é sério, tem até raio-X disso (Levine et al., 2004) #sapo #ra #curiosidades #quintal #natureza
2. por que o sapo fecha os olhos quando come? 👀 #sapo #curiosidadesanimais #naturezadoquintal

## Técnica
**Pipeline:** `frases.txt` → `ferramentas/voz.py` → `build/voz.wav` + `src/frases.json`/`words.json` → `tools/render.mjs` (three.js no Chromium headless) → `tools/mix_ndq.py` → `tools/montar.sh` (mux + loudnorm -14 LUFS).

- **Render determinístico ("seek-safe"):** a cena não tem `requestAnimationFrame` nem relógio. `window.frame(t)` posiciona tudo a partir de `t`, renderiza, compõe e devolve o quadro. O Node chama `frame(i/30)` e manda cada JPEG (q 0,95) por pipe pro ffmpeg (`image2pipe` → x264 CRF 17, `-threads 2`). É a mesma ideia do "virtual time" (timecut, puppeteer-capture, CCapture), só que mais simples: em vez de enganar o relógio do navegador, o tempo vira um parâmetro explícito. Isso funciona porque a cena é toda nossa.
- **GPU:** Chromium headless shell 1243 com `--use-angle=metal`, que dá a Intel UHD 630 e MSAA 8×. O SwiftShader (o padrão) é CPU pura e fica lento com o Mac carregado. Um servidor HTTP local serve `three`, a cena e as fontes do sistema (Arial Rounded Bold e Marker Felt).
- **Visual:**
  - **Material e luz:** `MeshStandardMaterial` com `flatShading`, luz hemisférica quente + sol pêssego + preenchimento azulado fraco, `NeutralToneMapping`.
  - **Sombra:** `PCFShadowMap` 4096 com `radius` (o `PCFSoftShadowMap` foi removido no three atual). Um `ShadowMaterial` embaixo da maquete faz a sombra de "flutuar".
  - **Câmera:** perspectiva de 14° (quase ortográfica) em órbita (az/el/zoom/alvo por keyframes com ease) + `setViewOffset` pra deslocar a maquete na vertical sem mexer no ângulo.
- **Corte lateral do sapo:** um `THREE.Plane` de recorte (`clippingPlanes`, `localClippingEnabled`) atravessa o sapo. Em `onBeforeCompile`, toda face de trás (`!gl_FrontFacing`) vira cor chapada sem luz, e assim o miolo parece sólido sem stencil. Com outra cor, o mesmo truque desenha a boca e o esôfago.
- **2D por cima:** canvas 2D com selo, títulos, karaokê (o mesmo algoritmo de blocos de 1–4 palavras do 02-gatos-miado), etiquetas presas a pontos 3D (`Vector3.project`), contador de goles e cartão final.

**O que dá pra reaproveitar:**
- **Sem mudança:** `tools/render.mjs` (servidor + 1 Chromium + pipe ffmpeg, modos `stills` e `video`), `tools/montar.sh` e `tools/mix_ndq.py` (lê `build/timeline.json`, que a própria cena exporta).
- **Copiando trechos de `src/scene.js`:**
  - **Maquete:** a função `layer()` (camadas com corte), `jitter()`, os props (vaso, cogumelo, margarida, capim, poça).
  - **Sapo:** olhos com pálpebra, cílio e brilho.
  - **Câmera e corte:** `K()` para keyframes de câmera e o truque do corte.
- **Bicho novo:** troca o grupo `frog` e a função `animate()`.

**Custos:** ~1–2 s por quadro em 1080×1920 com o Mac carregado, então ~10–15 min de render pra 18 s. Os stills em 540×960 saem em segundos.

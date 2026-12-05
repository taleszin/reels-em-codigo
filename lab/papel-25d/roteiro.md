# NDQ lab: papel recortado 2.5D. A lagartixa solta o rabo

Formato NDQ: curiosidade real de bicho de quintal contada direto. Reel vertical 1080×1920, 30 fps, 18,8 s.
Estilo de teste: **diorama de papel recortado em 2.5D**, com camadas de papel, dolly com parallax real, desfoque de profundidade e bonecos de papel articulados com pinos.
Elenco (original): uma lagartixa de parede cor de areia com pintas, vista de cima, com olhos amarelos de pupila em fenda, e um gato malhado laranja de focinho creme.

## Narração (colar na ElevenLabs; fonte: tools/texto.py → narracao.txt)
A lagartixa solta o próprio rabo pra fugir. E o rabo fica se mexendo no chão, distraindo quem ia pegar ela. Depois ele cresce de novo, mas diferente: sem ossinhos, só um tubo de cartilagem. Já viu um rabo desses pulando aí?

(42 palavras. Voz provisória: `ferramentas/voz.py`, com a voz neural Francisca e timbre casado com o da ElevenLabs. Os tempos reais de cada palavra saem do próprio TTS e ficam em `build/vozf/` → `src/frases.json` e `src/words.json`. A entrada é `build/frases.txt`, com uma frase por linha. `tools/narra.py` (Piper com tempos proporcionais) ficou só como alternativa offline.)

## Planos (história linear)
1. **Gancho (0–3,5 s)**: título em tiras de papel, "A LAGARTIXA SOLTA / O PRÓPRIO RABO". A lagartixa anda no muro amarelo e a pata do gato desce do canto. No "rabo", o rabo se solta (estalo) e cai. No "fugir", ela dispara para a esquerda. A câmera faz um dolly lento para a frente.
2. **"E o rabo fica se mexendo no chão, distraindo quem ia pegar ela." (3,5–8,0 s)**: a câmera desce e se aproxima do chão, e o foco passa para o plano do rabo. O rabo serpenteia a ~3 Hz e dá dois pulos com giro (no "mexendo" e no "pegar"). O gato entra pela direita e os olhos dele seguem o rabo. No "pegar", a pata tenta pegar. Ao fundo, a lagartixa sem rabo sobe o muro e escapa.
3. **"Depois ele cresce de novo, mas diferente…" (8,0–14,0 s)**: entra com dissolve e a tira "semanas depois…", numa luz mais quente. A lagartixa está parada no muro e o rabo novo cresce (liso, mais cinzento, sem faixas). No "diferente", entra um cartão de papel: ANTES: ossinhos (vértebras) / AGORA: tubo de cartilagem (a 2ª linha aparece no "tubo").
4. **CTA (14,0–18,8 s)**: dolly para trás, que abre o diorama inteiro (céu, casas, árvores, muro, chão e plantas da frente). O gato espia da esquerda, olhando pra ela lá em cima. Na tela: "JÁ VIU UM RABO / DESSES PULANDO AÍ?", e depois o cartão @naturezadoquintal.

Som: kalimba leve e baixa (Fá maior, 92 bpm, com ducking sob a voz) e três efeitos de papel: o estalo quando o rabo solta, petelecos nos pulos do rabo e o deslize do cartão.

## Fatos e fontes
- **Autotomia caudal:** a lagartixa solta o rabo para escapar de predador, e o pedaço solto continua se mexendo sozinho. A medição foi feita em lagartixa-leopardo, com rabos amputados: movimentos rítmicos de 4 a 8 por segundo, mais saltos e giros complexos logo depois da soltura. Os autores defendem que o movimento imprevisível distrai o predador enquanto o bicho foge. O comando vem de circuitos na própria cauda, sem o cérebro. Fonte: Higham & Russell (2010), *Biology Letters*, "Flip, flop and fly: modulated motor control and highly variable movement patterns of autotomized gecko tails" ([Nat Geo](https://www.nationalgeographic.com/science/article/the-dance-of-the-disembodied-gecko-tail), [Scientific American](https://www.scientificamerican.com/blog/news-blog/tails-win-gecko-tails-dance-to-avoi-2009-09-14/), [EurekAlert](https://www.eurekalert.org/news-releases/497434)).
- **O rabo cresce de novo, mas não igual:** o original tem vértebras, e o regenerado tem um tubo único de cartilagem, sem segmentos, com fibras musculares longas. Por isso é menos flexível. Fontes: Arizona State University (2012), estudo com anólis-verde ([ASU News](https://news.asu.edu/20121008_lizard_research)); NIH Research Matters, "Lizard tails give clues to cartilage formation" ([NIH](https://www.nih.gov/news-events/nih-research-matters/lizard-tails-give-clues-cartilage-formation)); revisão de 2016 sobre regeneração em lagartos, segundo a qual os tubos de cartilagem não formam planos de fratura ([PMC5484412](https://pmc.ncbi.nlm.nih.gov/articles/PMC5484412/)). Tese de Leiden com a lagartixa-tokay (*Gekko gecko*) descreve o mesmo padrão.
- **Cuidados:**
  - Ficou de fora o "por até 30 minutos": aparece em reportagem secundária, não no artigo. A narração diz só "fica se mexendo".
  - "Semanas depois" é a ordem de grandeza da regeneração (semanas a meses, conforme a espécie).
  - A cor diferente do rabo novo é observação comum, mas não achei fonte primária. Por isso ela está só no desenho (rabo mais liso e cinzento), não na fala.
  - "Sem ossinhos" é a tradução popular de "sem vértebras".

## Legendas para o post
1. ela larga o rabo pra trás e o rabo continua pulando sozinho 🦎 depois cresce outro, mas sem osso nenhum. já viu um desses? #lagartixa #natureza #curiosidades #quintal
2. o rabo novo da lagartixa não tem vértebra: é um tubo de cartilagem #lagartixa #biologia #curiosidadesanimais
3. por que o rabo da lagartixa fica se mexendo depois que solta? pra distrair quem ia pegar ela 🦎 #natureza #quintal

## Técnica (como o estilo foi feito, e o que reaproveitar)
Tudo é código: Node + @napi-rs/canvas desenha, numpy sintetiza o som e ffmpeg monta. Não tem imagem externa.

- **`src/paper.js`: a peça de papel (reaproveitável inteira).** `piece(g, pontos, cor, opções)` desenha um polígono com:
  1. sombra curta (`shadowBlur`/`offset`, luz vinda da esquerda);
  2. borda branca de recorte (o traço largo por baixo do preenchimento);
  3. cor;
  4. gradiente lateral de luz;
  5. textura de fibra presa à peça (pattern recortado no polígono, para ela andar junto quando a peça gira).

  `blob()` e `smooth()` (Catmull-Rom) geram contornos orgânicos com um tremor determinístico de tesoura. `pin()` é o pino de latão das juntas.
- **`src/bichos.js`: rig cut-out.** A lagartixa é uma cadeia cinemática 2D: tronco traseiro → tronco dianteiro → cabeça, rabo de 10 segmentos e 4 patas (braço, antebraço, pé com 5 dedos). Cada parte é uma peça; o movimento é só rotação nos pinos. A marcha alterna os pares diagonais e põe uma onda S no corpo e no rabo. O rabo solto reaproveita a mesma cadeia, com onda senoidal a 3,2 Hz (o rabo real faz de 4 a 8 movimentos por segundo) e pulos com giro. A pata do gato usa IK de 2 ossos (lei dos cossenos) para alcançar um alvo.
- **`src/cenario.js` + `src/render.js`: o diorama 2.5D.**
  - **Planos:** 7 planos estáticos (céu z=1500, casas 950, árvores 560, muro 230, chão 150, plantas da frente −260, folhas na lente −560) mais 2 ou 3 planos dinâmicos (lagartixa 200, rabo 200→140, gato 40–185). Cada plano estático é desenhado uma vez num canvas em cache.
  - **Câmera:** `{x, y, z, f}` em perspectiva real, com escala do plano = 1000/(z_plano − z_câmera). O dolly (mexer o z) gera o parallax verdadeiro: o perto cresce e anda mais que o longe.
  - **Sombra projetada de plano sobre plano:** o offset e o blur são proporcionais à distância até o plano de trás.
  - **Desfoque de profundidade:** o raio do blur é ∝ |escala do plano − escala do plano em foco|, aplicado com `ctx.filter = blur()`. O foco muda de plano ao longo do vídeo (muro → chão).
  - **Fade e névoa:** os planos muito perto da lente somem suavemente, e os distantes recebem névoa atmosférica.
  - **Luz:** quente lateral, com um gradiente soft-light esquerda→direita, um brilho de sol em "screen" vindo do canto superior esquerdo e uma vinheta.
- **Texto na tela:**
  - Os títulos são tiras de papel com borda irregular e sombra.
  - O cartão comparativo é desenhado com as mesmas peças.
  - A legenda karaokê segue o formato NDQ: blocos de 1 a 4 palavras com a palavra atual em amarelo, em y=1478, com 250 px livres embaixo.
- **Reaproveitar em outro vídeo:**
  - `paper.js` e `render.js` servem para qualquer bicho, sem mudança.
  - Troque `cenario.js` (os planos) e `bichos.js` (o rig).
  - `scene.js` define, para cada plano, `state(t) → {cam, dyn, warm}` e as transições.
- **Comandos:**
  - Stills: `node src/render.js stills 0.5 1.2 4.5` (em 540×960).
  - Folha de contato: `node src/render.js contact 0.5 contact-sheet.jpg`.
  - Vídeo final: `tools/montar.sh saida.mp4 1 [voz.wav]`.
  - Todo passo pesado vai pela fila `ferramentas/pesado.sh`.
- **Voz final:** gravar `narracao.txt` na ElevenLabs. Todos os tempos da cena (planos, câmera, estalo, pulos, cartão, karaokê) vêm de `src/frases.json` e `src/words.json`, buscados por palavra (`wordT`). Basta gerar esses dois arquivos no mesmo formato a partir da gravação nova e rodar `tools/montar.sh saida.mp4 1 caminho/voz.wav`. O mix não aplica filtro na voz, só ganho.

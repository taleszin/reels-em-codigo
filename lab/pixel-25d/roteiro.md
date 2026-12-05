# NDQ lab: pixel art 2.5D noturna. O vaga-lume pisca pra paquerar

Teste de estilo. Reel vertical 1080x1920, 30 fps, cerca de 17 s. A cena é desenhada em 180x320 e ampliada 6x sem suavização. A voz é provisória (Piper faber); a final vai ser gravada na ElevenLabs.

## Narração (colar na ElevenLabs; a fonte é `tools/texto.py`, que gera `narracao.txt`)
Vaga-lume pisca pra paquerar. O macho voa piscando num ritmo que só a espécie dele usa. A fêmea fica no mato e, se reconhece o código, responde no tempo certo. Aí ele desce até ela. Já viu vaga-lume no seu quintal?

São 41 palavras.

## Planos
1. **Gancho** (0 a 2,3 s): quintal à noite com céu estrelado, lua, casa com a janela acesa, moitas, névoa e vários vaga-lumes piscando no gramado. A câmera desliza de lado em parallax. O título pixelado "VAGA-LUME / PISCA PRA / PAQUERAR" entra linha a linha.
2. **"O macho voa piscando num ritmo…"** (2,3 a 5,4 s): dissolve pontilhado para o macro no mato. O macho voa com os élitros abertos e as asas batendo, e pisca o código (2 piscadas curtas). A luz deixa um rastro tracejado no ar, como foto de longa exposição. Ao fundo, fora de foco, há vaga-lumes de outras espécies, cada um no seu ritmo: âmbar com brilho longo e verde com 3 piscadas rápidas.
3. **"A fêmea fica no mato… responde no tempo certo"** (5,4 a 10,2 s): a câmera desce do céu até o capim, com as 6 camadas em parallax, e revela a fêmea pousada numa folha larga. O macho repete o código lá em cima. A fêmea espera um atraso fixo e responde com uma piscada mais longa, e a luz dela acende a folha e o capim em volta.
4. **"Aí ele desce até ela"** (10,2 a 12,1 s): ele desce em arco e pousa na folha de frente pra ela, e os dois ficam acesos.
5. **CTA "Já viu vaga-lume no seu quintal?"** (12,1 s ao fim): dissolve de volta para o quintal. A câmera sobe do capim até a casa e o céu, com o gramado cheio de luzinhas. Depois entra o cartão @naturezadoquintal.

**Tela:** selo "NATUREZA DO QUINTAL" no topo (y de 210 a 270) e legenda karaokê em Arial Rounded Bold com a palavra atual em amarelo (y ≈ 1390). A primeira frase não tem legenda, porque é o próprio título pixelado. O cartão final fica em y de 1300 a 1470, e os 250 px de baixo ficam livres.

**Som:**
- Chiptune de ninar baixinho: Lá menor, 80 bpm, baixo triangular, arpejo de pulso a 12,5% e melodia a 25%.
- Grilos bem ao fundo.
- 3 efeitos: blip agudo em cada piscada do macho, blip mais grave e longo na resposta da fêmea, e um brilho curto nas 2 trocas de mundo.

## Fatos e fontes
- **Código por espécie:** em *Photinus* (os vaga-lumes "comuns" das Américas), o macho voa emitindo um padrão de flashes próprio da espécie, com número de pulsos, duração e intervalo definidos. Lewis, S. M. & Cratsley, C. K. (2008). Flash signal evolution, mate choice, and predation in fireflies. *Annual Review of Entomology* 53: 293–321. Também Lloyd, J. E. (1966), *Studies on the flash communication system in Photinus fireflies*, Univ. Michigan Misc. Publ. 130.
- **A fêmea responde no tempo certo:** a fêmea fica pousada na vegetação e responde com um flash depois de um atraso característico da espécie, por exemplo cerca de 2 s em *P. aquilonius* e menos de 1 s em *P. marginellus*. O macho usa esse atraso para reconhecer a parceira e se aproxima, e o diálogo se repete até ele chegar. Fontes: Lewis & Wang (1991), *Psyche* 98 (https://groups.csail.mit.edu/mac/projects/psyche/98/98-293.html), e a revisão "Flash Communication in Fireflies", *Quarterly Review of Biology* (https://www.journals.uchicago.edu/doi/10.1086/414564), onde o atraso da resposta da fêmea é o sinal que orienta o macho.
- **A fêmea escolhe:** a fêmea responde mais a certos flashes dos machos. Cratsley & Lewis (2003), *Behavioral Ecology* 14: 135–140.
- **Ressalvas (para não virar mito):**
  - O padrão "2 piscadas" do vídeo é estilizado e não reproduz uma espécie real.
  - No vídeo o atraso da fêmea é encurtado para caber no ritmo.
  - Existem espécies sincronizadas (*P. carolinus*), e fêmeas de *Photuris* imitam o código de outras espécies para caçar machos. Isso fica para outro vídeo.
  - O desenho do bicho segue o visual de *Photinus*: escudo (pronoto) rosado com mancha escura, élitros escuros com borda clara e lanterna nos últimos segmentos do abdômen.

## Técnica (o que dá pra reaproveitar)
- **Material + luz em vez de cor** (`src/pix.js`):
  - Cada pixel guarda uma rampa de material (céu, mato, madeira, corpo, rosa, névoa…), um brilho-base e a resposta à luz.
  - As luzes (vaga-lumes, janela) somam um light map aditivo.
  - O brilho final escolhe o degrau da rampa com dithering Bayer 4x4.
  - O resultado sai sempre dentro da paleta de 24 cores, sem pixel borrado, e a luz de um vaga-lume "acende" o capim e o corpo do outro.
- **Bloom pontilhado:** cada luz tem um halo de raio menor, quantizado na rampa de brilho (verde-limão a creme) e aplicado só onde clareia. O efeito é um glow suave, ainda em pixel duro. A janela usa um halo âmbar separado.
- **Parallax 2.5D sem zoom:**
  - Cada mundo tem 6 camadas (céu, horizonte, casa ou bokeh, moitas ou capim do meio, palco e capim da frente), deslocadas por fator de profundidade (0,05 a 1,7).
  - A câmera só translada, então o pixel tem sempre o mesmo tamanho.
  - Para "aproximar" usa-se um segundo mundo em outra escala (macro) e troca-se de mundo com dissolve Bayer 8x8.
- **Atmosfera procedural:** a névoa é ruído 2D com dithering entre as camadas e também é iluminada pelos vaga-lumes. As estrelas cintilam por hash, e o capim é uma curva com afinamento e balanço senoidal.
- **Bicho como mapa ASCII de materiais** (`src/sprite.js`): o sprite é desenhado à mão em 1:1, mas cada letra é um material, então o motor ilumina e quantiza. Tem duas poses: pousado, e voando com asas translúcidas em xadrez batendo em 4 quadros.
- **Título pixelado:** o texto é rasterizado em 22 px na grade de 180x320, com limiar de alfa e contorno de 1 px, e entra com dissolve Bayer.
- **Render:** Node + @napi-rs/canvas, um processo, quadros brutos direto no ffmpeg (`-threads 2`, `-tune animation`). Cada quadro sai em cerca de 0,05 a 0,1 s.
- **Para reaproveitar:** copie `src/pix.js` (motor), `src/render.js` (ampliação, selo, karaokê e cartão) e `tools/mix.py` (chiptune). Para cada tema novo, troque `scene.js` e `sprite.js`.

## Como rodar
- `python3 tools/texto.py`: gera narracao.txt.
- `python3 tools/narra.py`: gera a voz Piper e os tempos das palavras (proporcionais ao tamanho da palavra).
- `node src/render.js sheet build/x.jpg 1.0 3.0 …`: folha de contato rápida.
- `tools/montar.sh saida.mp4`: mix, render e mux a −14 LUFS, tudo pela fila `../../ferramentas/pesado.sh`.
- **Voz final:** gravar a ElevenLabs, salvar em build/voz.wav, reajustar os tempos em `src/frases.json` e `src/words.json` e rodar `montar.sh` de novo.

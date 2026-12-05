# Referências

Esta lista traz só o que é citado nos arquivos do repositório ou foi usado de fato. O detalhe de cada fonte factual, com a ressalva correspondente, está no `roteiro.md` do vídeo.

## Bibliotecas e programas

| O quê | Uso aqui | Onde |
|---|---|---|
| @napi-rs/canvas | Canvas 2D no Node (Skia), base do motor e dos labs 2D | https://github.com/Brooooooklyn/canvas |
| FFmpeg | Encode H.264, concat, `silencedetect`, `loudnorm`, `ebur128`, folha de contato | https://ffmpeg.org |
| NumPy | Síntese da trilha e dos efeitos, mix e ducking | https://numpy.org |
| whisper.cpp | Transcrição com tempo por token (`--dtw`) para alinhar a legenda | https://github.com/ggml-org/whisper.cpp |
| Modelos ggml do Whisper | `ggml-small.bin` e `ggml-medium-q5_0.bin` | https://huggingface.co/ggerganov/whisper.cpp |
| Piper | TTS local, voz provisória | https://github.com/rhasspy/piper |
| Vozes do Piper | `pt_BR-faber-medium` | https://huggingface.co/rhasspy/piper-voices |
| edge-tts | TTS com tempo por palavra, usado em `ferramentas/voz.py` | https://github.com/rany2/edge-tts |
| three.js | Cena 3D do `lab/lowpoly-3d` | https://threejs.org |
| Playwright | Chromium headless que roda a cena do three.js quadro a quadro | https://playwright.dev |

## Técnicas

- **Captura determinística.** O quadro é função do tempo (`frame(t)`), sem relógio. Ferramentas como timecut, puppeteer-capture e CCapture resolvem o mesmo problema falsificando o relógio do navegador. Aqui a página expõe `window.frame(t)` e o tempo nunca corre sozinho.
- **Molas e keyframes.** A mola em forma fechada segue a ideia das molas do Remotion e do Reanimated; a trilha de keyframes, a do Motion Canvas. Nenhuma dessas bibliotecas é usada: o motor reimplementa as duas ideias em poucas linhas (`engine/lib/anim.js`).
- **Catmull-Rom.** Interpolação C1 entre keyframes de câmera no `lab/vetor-25d` (a velocidade não dá degrau em cada chave) e contornos de papel recortado no `lab/papel-25d`.
- **Dithering ordenado (Bayer 4×4 e 8×8).** Sombreamento e transições do `lab/pixel-25d`.
- **Karplus-Strong** (Karplus & Strong, "Digital Synthesis of Plucked-String and Drum Timbres", *Computer Music Journal* 7(2), 1983). Corda dedilhada sintetizada para o pizzicato das trilhas.
- **Normalização de loudness em duas passadas.** Filtro `loudnorm` do FFmpeg (EBU R128), alvo -14 LUFS e -1,5 dBTP.
- **WCAG 2.3.1, "Three Flashes or Below Threshold".** Critério usado como teto para pisca-pisca: https://www.w3.org/WAI/WCAG21/Understanding/three-flashes-or-below-threshold.html
- **Massinha procedural.** Citadas no código como referência de aparência (heightfield, junção por *smooth max*, oclusão ambiente): o add-on Clay D'oh para Blender, o clay shader de joebinns para Unity ShaderGraph, o relatório "ClayRendering" de zar67 e o artigo da revista Digital Production sobre clay shaders procedurais. Nenhum código delas foi copiado.

## Fontes dos fatos

### Natureza do Quintal

**Ganso (`exemplos/ndq-01-ganso-seguranca`)**
- Tito Lívio, *Ab Urbe Condita* 5.47; Plutarco, *Vida de Camilo* 27; Plínio, *História Natural* 10.51.
- N. Horsfall, sobre o episódio como lenda etiológica.
- Os gansos-vigia da Ballantine's em Dumbarton, Escócia (1959–2012).

**João-de-barro (`exemplos/ndq-01-joao-de-barro`)**
- Portal São Francisco (lenda da fêmea emparedada; abelhas que selam ninho abandonado, fonte única e de divulgação).
- Estudo de Rosendo M. Fraga sobre a divisão da construção pelo casal, via Olhar Digital.
- Banda B (parede interna do ninho; só no desenho).

**Gatos (`exemplos/ndq-02-gatos-miado`)**
- ASPCA, "Meowing and Yowling".
- Nicastro, N. (2004), miado de gato doméstico comparado ao do gato selvagem.
- Cafazzo, S. & Natoli, E. (2009), *Behavioural Processes*, rabo em pé como cumprimento.

**Formiga (`lab/vetor-25d`)**
- Wilson, E. O. (1962), *Animal Behaviour* 10: 134–164.
- Morgan, E. D. (2009), "Trail pheromones of ants", *Physiological Entomology* 34: 1–17.
- Revisão: https://pmc.ncbi.nlm.nih.gov/articles/PMC3291321
- Modelo contínuo de forrageio: https://arxiv.org/pdf/1402.5611
- *Insectes Sociaux* (2024): https://link.springer.com/10.1007/s00040-024-00995-y

**Vaga-lume (`lab/pixel-25d`)**
- Lewis, S. M. & Cratsley, C. K. (2008), *Annual Review of Entomology* 53: 293–321.
- Lloyd, J. E. (1966), estudos sobre a comunicação por flashes em *Photinus*.
- Lewis & Wang (1991), *Psyche* 98: https://groups.csail.mit.edu/mac/projects/psyche/98/98-293.html
- "Flash Communication in Fireflies", *Quarterly Review of Biology*: https://www.journals.uchicago.edu/doi/10.1086/414564
- Cratsley, C. K. & Lewis, S. M. (2003), *Behavioral Ecology* 14: 135–140.

**Lagartixa (`lab/papel-25d`)**
- Higham, T. E. & Russell, A. P. (2010), "Flip, flop and fly: modulated motor control and highly variable movement patterns of autotomized gecko tails", *Biology Letters*. Reportagens: https://www.nationalgeographic.com/science/article/the-dance-of-the-disembodied-gecko-tail, https://www.eurekalert.org/news-releases/497434, https://www.scientificamerican.com/blog/news-blog/tails-win-gecko-tails-dance-to-avoi-2009-09-14/
- Arizona State University (2012): https://news.asu.edu/20121008_lizard_research
- NIH Research Matters: https://www.nih.gov/news-events/nih-research-matters/lizard-tails-give-clues-cartilage-formation
- Revisão sobre regeneração em lagartos: https://pmc.ncbi.nlm.nih.gov/articles/PMC5484412/

**Sapo (`lab/lowpoly-3d`)**
- Levine, R. P., Monroy, J. A. & Brainerd, E. L. (2004), *Journal of Experimental Biology* 207(8): 1361–1368, doi:10.1242/jeb.00885: https://journals.biologists.com/jeb/article/207/8/1361/14876
- Divulgação: Discover Magazine e Mental Floss.

**Beija-flor (`lab/massinha`)**
- Ehrlich, Dobkin & Wheye, *The Birder's Handbook*, ensaio "Hovering Flight": https://web.stanford.edu/group/stanfordbirds/text/essays/Hovering_Flight.html
- Sapir, N. & Dudley, R. (2012), *Journal of Experimental Biology* 215: 3603–3611, doi:10.1242/jeb.073114: https://research.si.edu/publication-details/?id=113081 e https://www.sciencedaily.com/releases/2012/09/120927091924.htm
- Warrick, D. R., Tobalske, B. W. & Powers, D. R. (2005), *Nature*.

### Portal da História do Ceará

Os fatos e as manchetes vêm do acervo digitalizado do Portal da História do Ceará; as referências exatas (jornal, mês, página) estão em cada `roteiro.md`.

**Disco voador (`exemplos/phc-01-disco-voador`)**
- O Nordeste (1947, 1948, 1949) e Correio do Ceará (1948).
- *Datas e Fatos para a História do Ceará* (registro de 30/05/1950).

**Vaia ao sol (`exemplos/phc-02-vaia-ao-sol`)**
- Nirez, *Cronologia Ilustrada de Fortaleza*.
- Correio do Ceará e Unitário, janeiro de 1942.
- *Revista da Academia Cearense de Letras* (1982).
- Gilmar de Carvalho, *O Dia em Que Vaiaram o Sol na Praça do Ferreira* (1983).
- Vermelho (2012): https://vermelho.org.br/?p=242508
- O Povo (web story, 2021): https://www.opovo.com.br/web-stories/quando-o-cearense-vaiou-o-sol/quem-tem-boca-vaia-o-sol.html
- Diário do Nordeste: https://diariodonordeste.verdesmares.com.br/opiniao/colunistas/silvero-pereira/a-forca-da-vaia-cearense-1.3124359

**Rua do avião (`exemplos/phc-03-rua-do-aviao`)**
- Nirez, *Cronologia Ilustrada de Fortaleza*.
- Correio do Ceará (22/10/1973), Unitário (21/10/1973), O Povo (22/10/1973), páginas do arquivo do Pirambu Pensante. As imagens dessas páginas não estão no repositório.
- Diário do Nordeste (2022): https://diariodonordeste.verdesmares.com.br/ceara/queda-de-aviao-marcou-tragicamente-inauguracao-de-avenida-de-fortaleza-ha-47-anos-saiba-detalhes-1.3259097

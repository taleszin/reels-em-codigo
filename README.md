# reels-em-codigo

Reels verticais (1080×1920, 30 fps) feitos inteiramente em código. O traço, os personagens, a câmera e a legenda saem de um motor em Node + @napi-rs/canvas. A trilha e os efeitos são sintetizados em NumPy, a legenda karaokê é alinhada à voz com whisper.cpp, e o ffmpeg faz encode, mix e normalização de loudness.

Aqui estão o código dos reels do Portal da História do Ceará (PHC) e do Natureza do Quintal (NDQ), cinco testes de estilo e a documentação do processo.

## Galeria

Folhas de contato geradas pelo próprio motor (`render.js contact`). Tudo nelas é desenhado em código.

| | |
|---|---|
| ![PHC #1, disco voador](docs/galeria/phc-01-disco-voador.jpg) | ![PHC #2, vaia ao sol](docs/galeria/phc-02-vaia-ao-sol.jpg) |
| `exemplos/phc-01-disco-voador`: manchetes de 1947–1950 sobre discos voadores, sem narração | `exemplos/phc-02-vaia-ao-sol`: a vaia ao sol na Praça do Ferreira, 1942 |
| ![NDQ, joão-de-barro](docs/galeria/ndq-01-joao-de-barro.jpg) | ![NDQ, gatos](docs/galeria/ndq-02-gatos-miado.jpg) |
| `exemplos/ndq-01-joao-de-barro`: a lenda e o que se sabe do ninho | `exemplos/ndq-02-gatos-miado`: gato adulto mia para gente, não para gato |
| ![Lab vetor 2,5D](docs/galeria/lab-vetor-25d.jpg) | ![Lab pixel 2,5D](docs/galeria/lab-pixel-25d.jpg) |
| `lab/vetor-25d`: formiga e trilha de feromônio | `lab/pixel-25d`: vaga-lume e o código de flashes |
| ![Lab papel 2,5D](docs/galeria/lab-papel-25d.jpg) | ![Lab low-poly 3D](docs/galeria/lab-lowpoly-3d.jpg) |
| `lab/papel-25d`: lagartixa solta o rabo | `lab/lowpoly-3d`: sapo usa os olhos para engolir |

## Conteúdo

| Pasta | O que é |
|---|---|
| `engine/` | Motor 2D (~1.400 linhas de JS e 300 de Python): planos, câmera por keyframes, transições, traço com boil, boneco, bichos, legenda karaokê, render direto no ffmpeg. `engine/v1/` é a versão usada no primeiro reel. |
| `exemplos/` | Seis reels com cena, tempos da fala, roteiro com fontes e ferramentas. Ver [`exemplos/README.md`](exemplos/README.md). |
| `lab/` | Cinco testes de estilo: vetor 2,5D, pixel art 2,5D, papel recortado, low-poly 3D e massinha. Experimentais; `lowpoly-3d` e `massinha` em andamento. Ver [`lab/README.md`](lab/README.md). |
| `ferramentas/` | Voz provisória, análise de voz, medidor de pisca-pisca e fila de processos pesados. Ver [`ferramentas/README.md`](ferramentas/README.md). |
| `docs/` | Documentação (lista abaixo). |
| `AGENTS.md` | Instruções para agentes de código que forem trabalhar no repositório. |

## Arquitetura

O quadro `f` é desenhado a partir de `t = f / 30` e de nada mais: sem relógio, sem estado entre quadros, acaso por hash com semente fixa. Daí vêm três propriedades usadas o tempo todo:

- qualquer instante renderiza isolado, em menos de 1 s, então a iteração é feita com stills e folhas de contato;
- o vídeo é dividido em segmentos renderizados em processos separados e juntados com `ffmpeg -c copy`, sem costura;
- o mesmo commit gera os mesmos pixels.

A cena é um módulo que exporta planos e eventos. Nos reels narrados, os cortes, a câmera e a legenda são calculados a partir dos tempos reais de cada frase e palavra (`frases.json`, `words.json`). Trocar a voz reencaixa o vídeo sem editar tempo à mão.

```
roteiro.md ─► tools/texto.py ─► narracao.txt ─► voz (TTS ou gravação)
                                                  │
                     whisper.cpp por trecho ◄─────┘
                                │
              src/frases.json + src/words.json
                                │
src/scene.js ─► engine/render.js seg (2 processos, RGBA ─► x264) ─► concat
      │                                                               │
      └─► SFX, B, DUR ─► tools/mix*.py (trilha + ducking) ─► mix.wav  │
                                                              │       │
                                     loudnorm 2 passadas + mux ◄──────┘
                                                │
                                           final.mp4
```

Detalhes em [`docs/arquitetura.md`](docs/arquitetura.md) e [`docs/pipeline.md`](docs/pipeline.md).

## Números

| Medida | Valor |
|---|---|
| Still 1080×1920 (motor 2D) | < 1 s |
| Reel de 40 s, 2 segmentos em paralelo, `-threads 2` cada | ~2 min num MacBook Pro Intel de 16 GB |
| Lab low-poly 3D (Chromium headless, GPU integrada) | 1–2 s por quadro, ~10–15 min para 18 s |
| Lab pixel art | 0,05–0,1 s por quadro |
| Sincronia da legenda, PHC #2 (64 s, 143 palavras) | mediana 20 ms, p90 60 ms; era 79/166 ms com o whisper no arquivo inteiro |
| Loudness | -14 LUFS integrado, pico ≤ -1,5 dBTP |
| Encode | H.264 `-preset slow -crf 17`, AAC 192 kbps, `+faststart` |
| Boil do traço | 8 trocas por segundo (massinha: 12 poses/s) |
| Pisca-pisca | no máximo ~2 inversões claro-escuro por segundo em elemento grande (WCAG 2.3.1 permite 3) |

## Instalação

Requisitos:

- Node 22 ou mais novo
- ffmpeg com libx264
- Python 3 com NumPy
- Opcional, para alinhar voz: [whisper.cpp](https://github.com/ggml-org/whisper.cpp) (`whisper-cli`) e um modelo ggml (`ggml-small.bin` ou `ggml-medium-q5_0.bin`) de [huggingface.co/ggerganov/whisper.cpp](https://huggingface.co/ggerganov/whisper.cpp), em `~/.local/share/whisper-models/` ou em `WHISPER_MODEL`
- Opcional, voz local: [Piper](https://github.com/rhasspy/piper) com `pt_BR-faber-medium` de [rhasspy/piper-voices](https://huggingface.co/rhasspy/piper-voices), em `modelos/piper/` ou em `PIPER_MODEL`
- Opcional, voz neural com tempo por palavra: `pip install edge-tts`
- Opcional, lab 3D: `npx playwright install chromium`

```sh
npm install
node engine/render.js exemplos/ndq-02-gatos-miado info
node engine/render.js exemplos/ndq-02-gatos-miado stills 1.0 8.0 15.0
node engine/render.js exemplos/ndq-02-gatos-miado contact exemplos/ndq-02-gatos-miado/build/contact.jpg
```

Os stills vão para `exemplos/ndq-02-gatos-miado/build/st/`. Para o vídeo, ver [`docs/pipeline.md`](docs/pipeline.md).

As fontes tipográficas não estão no repositório. `engine/fontes.js` usa as do macOS (Arial Rounded MT Bold, Times New Roman Bold, Georgia Italic, Marker Felt). Em outro sistema, aponte cada uma com `REELS_FONTE_CAP`, `REELS_FONTE_JORNAL`, `REELS_FONTE_JORNAL_ITALICO` e `REELS_FONTE_MARKER`. Se o arquivo não existir, o motor avisa no console e o texto sai na fonte padrão.

O código foi escrito e testado no macOS. Os scripts de shell usam zsh e chamam `caffeinate` só quando ele existe.

## Documentação

| Documento | Assunto |
|---|---|
| [`docs/arquitetura.md`](docs/arquitetura.md) | Princípio do tempo explícito, camadas do motor, transições, traço, legenda, som, labs |
| [`docs/pipeline.md`](docs/pipeline.md) | Do roteiro ao `final.mp4`, com os comandos |
| [`docs/reel-novo.md`](docs/reel-novo.md) | Passo a passo para um reel novo, com checklist |
| [`docs/safe-zone.md`](docs/safe-zone.md) | Áreas cobertas pela interface do Reels/TikTok/Shorts |
| [`docs/legenda-karaoke.md`](docs/legenda-karaoke.md) | Quebra em blocos e alinhamento palavra a palavra |
| [`docs/licoes.md`](docs/licoes.md) | O que deu errado e a regra que ficou |
| [`docs/formato-phc.md`](docs/formato-phc.md) | Diretrizes editoriais e visuais do PHC |
| [`docs/referencias.md`](docs/referencias.md) | Bibliotecas, técnicas e fontes dos fatos |
| [`engine/README.md`](engine/README.md) | Contrato da cena, CLI, diferenças entre `v1` e a versão atual |

## Limitações

- Testado só no macOS. Os caminhos padrão de fonte e de Chromium são do macOS.
- Não há testes automatizados. A verificação é visual (folha de contato) e por medida (sincronia, loudness, pisca).
- O motor 2D é síncrono e usa um núcleo por processo. Paralelismo vem de dividir o vídeo em segmentos.
- Os labs não compartilham código com o motor nem entre si; cada um tem o seu CLI.
- O `roteiro.md` é escrito à mão e pode ficar para trás. O texto narrado de verdade é o de `tools/texto.py`.

## O que não está aqui

- Vídeos, narrações, mixes e amostras de voz.
- Modelos de TTS e de transcrição.
- Páginas de jornal digitalizadas. O `phc-03-rua-do-aviao` usa páginas do arquivo do Pirambu Pensante, que não são redistribuídas; a cena desenha um placeholder no lugar (ver `exemplos/phc-03-rua-do-aviao/acervo/README.md`).
- Fontes tipográficas.

## Licença e créditos

Código sob licença MIT (ver `LICENSE`), de Tales Santiago.

Os nomes e marcas Portal da História do Ceará e Natureza do Quintal, os roteiros e as narrações pertencem ao autor e não estão cobertos pela licença MIT. Material de acervo de terceiros não está incluído. As páginas de 1973 usadas no PHC #3 são do arquivo do Pirambu Pensante. As fontes dos fatos estão em cada `roteiro.md` e em [`docs/referencias.md`](docs/referencias.md).

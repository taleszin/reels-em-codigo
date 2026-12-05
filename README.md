# reels-em-codigo

Reels verticais (1080×1920, 30 fps) feitos inteiramente em código. O traço, os personagens, a câmera e a legenda saem de um motor em Node + @napi-rs/canvas. A trilha e os efeitos são sintetizados em NumPy, a legenda karaokê é alinhada à voz com whisper.cpp, e o ffmpeg faz encode, mix e normalização de loudness.

Aqui estão o código dos reels do Portal da História do Ceará e do Natureza do Quintal, cinco testes de estilo e a documentação do processo.

![Folha de contato do reel sobre a vaia ao sol](docs/galeria/phc-02-vaia-ao-sol.jpg)

Mais folhas de contato em [`docs/galeria/`](docs/galeria/).

## Conteúdo

| Pasta | O que é |
|---|---|
| `engine/` | Motor: cena, câmera por keyframes, transições, traço com boil, boneco, bichos, legenda karaokê, render direto no ffmpeg. `engine/v1/` é a versão usada no primeiro reel. |
| `exemplos/` | Seis reels com cena, tempos da fala, roteiro com fontes e ferramentas. Ver [`exemplos/README.md`](exemplos/README.md). |
| `lab/` | Testes de estilo: vetor 2,5D, pixel art 2,5D, papel recortado, low-poly 3D (three.js) e massinha. Experimentais; `lowpoly-3d` e `massinha` estão em andamento. |
| `ferramentas/` | Voz provisória com edge-tts (`voz.py`), análise de timbre, medidor de pisca-pisca (`flicker.py`) e fila de processos pesados (`pesado.sh`). |
| `docs/` | Arquitetura, pipeline, reel novo, safe zone, legenda karaokê, lições, formato do PHC e referências. |

## Instalação

Requisitos:

- Node 22 ou mais novo
- ffmpeg com libx264
- Python 3 com NumPy
- Opcional: [whisper.cpp](https://github.com/ggml-org/whisper.cpp) (`whisper-cli`) e um modelo ggml de [huggingface.co/ggerganov/whisper.cpp](https://huggingface.co/ggerganov/whisper.cpp), em `~/.local/share/whisper-models/` ou em `WHISPER_MODEL`
- Opcional: [Piper](https://github.com/rhasspy/piper) com a voz `pt_BR-faber-medium` de [rhasspy/piper-voices](https://huggingface.co/rhasspy/piper-voices), em `modelos/piper/` ou em `PIPER_MODEL`
- Opcional: `pip install edge-tts` para `ferramentas/voz.py`

```sh
npm install
node engine/render.js exemplos/ndq-02-gatos-miado stills 1.0 8.0 15.0
```

Os stills vão para `exemplos/ndq-02-gatos-miado/build/st/`. O passo a passo completo está em [`docs/pipeline.md`](docs/pipeline.md) e [`docs/reel-novo.md`](docs/reel-novo.md).

As fontes tipográficas não estão no repositório. `engine/fontes.js` usa as do macOS (Arial Rounded Bold, Times New Roman, Georgia, Marker Felt). Em outro sistema, aponte cada uma com `REELS_FONTE_CAP`, `REELS_FONTE_JORNAL`, `REELS_FONTE_JORNAL_ITALICO` e `REELS_FONTE_MARKER`.

## O que não está aqui

- Vídeos, narrações, mixes e amostras de voz.
- Modelos de TTS e de transcrição.
- Páginas de jornal digitalizadas. O `phc-03-rua-do-aviao` usa páginas do arquivo do Pirambu Pensante, que não são redistribuídas; a cena desenha um placeholder no lugar (ver `exemplos/phc-03-rua-do-aviao/acervo/README.md`).
- Fontes tipográficas.

## Licença e créditos

Código sob licença MIT (ver `LICENSE`), de Tales Santiago.

Os nomes e marcas Portal da História do Ceará e Natureza do Quintal, os roteiros e as narrações pertencem ao autor e não estão cobertos pela licença MIT. Material de acervo de terceiros não está incluído. As fontes dos fatos estão em cada `roteiro.md` e em [`docs/referencias.md`](docs/referencias.md).

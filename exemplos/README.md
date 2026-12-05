# Exemplos

Seis reels publicados ou prontos para publicar, com a cena, os tempos da fala e as ferramentas de cada um. O áudio (narração e mix) não está no repositório, e os vídeos também não. Os tempos em `src/frases.json` e `src/words.json` são os da narração final, então a cena renderiza com o mesmo encaixe do vídeo publicado, só que sem som.

| Pasta | Perfil | Duração | Motor | Linhas de cena | Observação |
|---|---|---|---|---|---|
| `phc-01-disco-voador` | Portal da História do Ceará | ~40 s | `engine/v1` | 467 | Primeiro reel; usa a versão antiga do motor |
| `phc-02-vaia-ao-sol` | Portal da História do Ceará | ~64 s | `engine` | 632 | Modelo de roteiro com fato documentado separado de tradição |
| `phc-03-rua-do-aviao` | Portal da História do Ceará | ~75 s | `engine` | 642 | As páginas de jornal da época saem como placeholder (ver abaixo) |
| `ndq-01-ganso-seguranca` | Natureza do Quintal | ~22 s | `engine` | 430 | Sem folha de contato publicada |
| `ndq-01-joao-de-barro` | Natureza do Quintal | ~24 s | `engine` | 439 | |
| `ndq-02-gatos-miado` | Natureza do Quintal | ~18 s | `engine` | 323 | O exemplo mais curto; ponto de partida recomendado |

## Estrutura de cada exemplo

```
<exemplo>/
  roteiro.md        roteiro, planos, fontes dos fatos e ressalvas
  src/scene.js      a cena (contrato em engine/README.md)
  src/frases.json   início e fim de cada frase da narração
  src/words.json    início e fim de cada palavra (legenda karaokê)
  tools/            texto, alinhamento, mix, montagem e QA desse reel
```

## Rodar

Da raiz do repositório, depois do `npm install`:

```sh
node engine/render.js exemplos/ndq-02-gatos-miado info                  # duração e número de quadros
node engine/render.js exemplos/ndq-02-gatos-miado stills 1.0 8.0 15.0   # build/st/*.jpg
node engine/render.js exemplos/ndq-02-gatos-miado contact exemplos/ndq-02-gatos-miado/build/contact.jpg
```

O `phc-01` usa o motor antigo:

```sh
node engine/v1/render.js exemplos/phc-01-disco-voador stills 12.0
```

Vídeo sem voz, com trilha sintetizada (só os `ndq-*`):

```sh
zsh exemplos/ndq-02-gatos-miado/tools/montar.sh exemplos/ndq-02-gatos-miado/build/previa.mp4 previa
```

Com voz própria, grave o texto de `narracao.txt` (gerado por `tools/texto.py`) e rode `tools/sync_voz.sh caminho/da/narracao.mp3`. O processo completo está em `docs/pipeline.md`.

Um still sai em menos de 1 s. O vídeo inteiro de 18 s, em 2 processos, leva alguns minutos numa máquina de 16 GB; os tempos medidos estão em `engine/README.md`.

## Notas

- **`phc-03-rua-do-aviao/acervo/`.** As páginas de jornal de 1973 vieram do arquivo do Pirambu Pensante e não podem ser redistribuídas. Sem elas, a cena desenha um placeholder com o nome da página no lugar de cada uma. `acervo/README.md` explica como colocar suas próprias imagens.
- **Narração do `ndq-02-gatos-miado`.** O `roteiro.md` ainda traz o texto da primeira versão. O texto que foi narrado é o de `tools/texto.py`.
- **Ferramentas `tools/el*.py`.** Clientes da API da ElevenLabs. Leem a chave de `ELEVENLABS_API_KEY`. No plano gratuito a API recusa vozes da biblioteca, por isso as narrações finais foram geradas no site; os scripts ficam como referência.
- **Piper e whisper.** Os scripts procuram o modelo do Piper em `modelos/piper/pt_BR-faber-medium.onnx` (ou em `PIPER_MODEL`) e o do whisper em `~/.local/share/whisper-models/` (ou em `WHISPER_MODEL`). Links no README principal.
- **Fontes tipográficas.** Não estão no repositório. `engine/fontes.js` usa as fontes do macOS por padrão e aceita `REELS_FONTE_<NOME>` para apontar outra.

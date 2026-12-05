# Ferramentas

Scripts usados por mais de um projeto.

| Arquivo | Para quê |
|---|---|
| `voz.py` | Voz provisória com edge-tts e tempo real por palavra |
| `voz_analise.py` | Mede ritmo, pausas, F0 e espectro médio de uma voz |
| `ref-timbre.json` | Medidas de referência usadas por `voz.py` para casar o timbre |
| `flicker.py` | Mede pisca-pisca num vídeo pronto |
| `pesado.sh` | Fila global para passos pesados (render, encode, whisper) |

## voz.py

```sh
python3 ferramentas/voz.py frases.txt build/voz [--voz pt-BR-FranciscaNeural] [--rate -6] [--pausa 0.32] [--offset 0.4]
```

`frases.txt` tem uma frase por linha; o número da linha é o índice que a cena usa. Uma linha terminada em `||0.8` ganha 0,8 s de pausa extra.

Saída: `voz.wav` (48 kHz, mono), `frases.json` e `words.json`, no mesmo formato que o alinhamento com whisper produz. Os tempos de palavra vêm do próprio TTS (eventos `WordBoundary`), então a legenda fica sincronizada sem transcrição.

O áudio passa pelo mesmo tratamento da narração final: EQ, de-esser, compressor e um ambiente curto. Se `--ref` aponta para um `ref-timbre.json`, a EQ aproxima o espectro médio da voz gerada ao da referência. `--ref ""` desliga.

Precisa de `pip install edge-tts` e de rede. As vozes testadas foram `pt-BR-FranciscaNeural` (padrão), `pt-BR-ThalitaMultilingualNeural` e `pt-BR-AntonioNeural`.

## voz_analise.py

```sh
python3 ferramentas/voz_analise.py narracao.wav 44          # 44 = número de palavras
python3 ferramentas/voz_analise.py narracao.wav 44 --json
```

Mede palavras por segundo de fala, número e duração das pausas, F0 (mediana, desvio e faixa p5–p95 em semitons, velocidade de variação), dinâmica de energia e o espectro médio em bandas de 1/3 de oitava de 100 Hz a 6,3 kHz. Só usa NumPy e ffmpeg. Foi o que gerou `ref-timbre.json`, que guarda só esses números, sem áudio.

## flicker.py

```sh
python3 ferramentas/flicker.py final.mp4
```

Reduz o vídeo a 90×160 em cinza, divide em blocos de 15×16 px (~1/60 da tela) e conta, em qualquer janela de 1 s, quantas inversões claro → escuro → claro com variação acima de 10% de luminância cada bloco faz. Também mede a variação de brilho médio da tela inteira de um quadro para o outro.

O limite da WCAG 2.3.1 é 3 flashes por segundo. Os reels deste repositório miram no máximo 2. É uma checagem aproximada, não um laudo de fotossensibilidade.

## pesado.sh

```sh
ferramentas/pesado.sh node engine/render.js exemplos/ndq-02-gatos-miado seg 0 270 a.mp4
```

Roda o comando com `nice -n 15`, e só um por vez na máquina toda. A trava é um diretório em `/tmp` criado com `mkdir`, que é atômico: quem não consegue criar espera 3 s e tenta de novo. Se o processo dono da trava morreu, ela é liberada. No macOS o comando roda sob `caffeinate -i` para a máquina não dormir no meio do render.

Existe porque vários renders e transcrições ao mesmo tempo deixaram uma máquina de 16 GB sem resposta.

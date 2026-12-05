# Legenda karaokê

A legenda mostra 1 a 4 palavras por vez, e a palavra que está sendo falada acende em amarelo. Ela é gerada a partir dos tempos reais de cada palavra, então a qualidade depende quase toda do alinhamento.

## Formato

```js
// KARA, exportado pela cena e desenhado por core.drawKaraoke
[{ t0: 0.35, t1: 1.62, words: [{ w: 'GATO', t0: 0.414, t1: 1.034 }, { w: 'QUASE', t0: 1.034, t1: 1.274 }] }]
```

- `t0` do bloco = início da primeira palavra - 60 ms. Ler um pouco antes de ouvir é mais confortável do que o contrário.
- `t1` do bloco = início do próximo bloco, se a pausa for menor que 0,7 s; senão, fim da fala + 0,45 s. Isso evita a legenda piscar em pausas curtas e não deixa texto parado sobre silêncio longo.
- Entrada: escala de 95% para 100% e fade de 0,12 s. Saída: fade de 0,12 s. Nada de pulo nem rotação.
- Posição: centro em `CAP.y = 1355` no motor (os labs usam entre 1390 e 1478), largura máxima 820 px, no máximo 2 linhas.

## Quebra em blocos

`blocks()` em cada `scene.js` narrado (por exemplo `exemplos/ndq-02-gatos-miado/src/scene.js`):

1. Agrupa as palavras por frase (`f`).
2. Corta em orações na pontuação (`, . ? ! : ...`). Uma oração de uma palavra só, sem ponto final, é colada na seguinte.
3. Dentro de cada oração, escolhe os cortes por programação dinâmica, com blocos de 1 a 4 palavras e este custo:
   - `0,15 · (caracteres - 14)²`: o alvo é ~14 caracteres por bloco;
   - +400 se passar de 22 caracteres;
   - +60 se o bloco terminar em palavra funcional (`DE`, `QUE`, `PRA`, `O`, `A`...), para não deixar "O MIADO DE" pendurado;
   - +60 para bloco de uma palavra quando a oração tem mais de uma;
   - +5 por bloco, o que favorece blocos maiores quando o resto empata.

## Alinhamento com a voz

`tools/align_voz.py` (NDQ) e `tools/align_nel.py` (PHC) fazem o mesmo processo:

1. Normalizam o início: a fala passa a começar em `VOICE_OFFSET` (0,4 s), cortando ou inserindo silêncio, sem mexer em tempo ou tom.
2. Cortam o áudio nas pausas (`silencedetect` a -40 dB, pausas ≥ 0,2 s). O início de cada trecho é o fim de uma pausa medida no áudio, ou seja, é exato.
3. Rodam o `whisper-cli` em cada trecho, com `--dtw` (tempos por token) e um `--prompt` com os nomes próprios do texto.
4. Corrigem o viés do DTW ancorando a primeira palavra de cada trecho no início medido no passo 2.
5. Casam as palavras ouvidas com o texto conhecido (`difflib`), para que a legenda use a grafia do roteiro e não a do whisper.
6. Aplicam correções manuais opcionais de `build/voz/fix.json`: `[[frase, "palavra", t0], ...]`.

### Por que por trecho

Com uma única passada do whisper no arquivo inteiro, o atraso do DTW deriva ao longo do áudio. No PHC #2 (64 s), esse atraso variou de +0,09 a +0,47 s entre trechos. Com viés global, o erro palavra a palavra ficou com mediana de 79 ms e p90 de 166 ms. Com viés por trecho, a mediana caiu para 20 ms, o p90 para 60 ms, e 97% das 143 palavras ficaram a até 100 ms.

### Onde o whisper erra

- Números falados por extenso ("mil novecentos e quarenta e dois") viram um token só ("1942"), e o DTW empurra o tempo para frente (~1 s no PHC #2). Esses pontos são medidos na energia do áudio e vão para `fix.json`.
- Fricativas no início de palavra ("sol") e palavras logo depois de pausa curta saem atrasadas.
- Uma transcrição de referência também tem erro. Antes de corrigir a legenda, confira o início da palavra no áudio.

## QA

`tools/qa_voz.py final.mp4` transcreve o áudio do vídeo pronto (sem prompt, arquivo inteiro), remove o viés e compara palavra a palavra com `words.json`. Os números de referência do PHC #2: bloco aparece em média 46 ms antes da fala (máximo 60 ms) e a palavra acende em média 16 ms depois do início (máximo 33 ms).

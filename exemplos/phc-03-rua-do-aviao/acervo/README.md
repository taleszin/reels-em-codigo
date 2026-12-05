# acervo/ (vazio de propósito)

O reel original usa 14 fotos de páginas de jornal de outubro de 1973 (Correio do Ceará, O Povo e Unitário) do arquivo do Pirambu Pensante. Elas são material de terceiros e não estão neste repositório.

Sem elas, `src/scene.js` desenha um placeholder no lugar de cada página (papel com linhas cinzas e o texto `PÁGINA A02`). O enquadramento, o marcador laranja e os créditos continuam funcionando, então dá para renderizar e estudar a cena inteira.

## Como usar as suas imagens

1. Salve cada imagem como `a01.jpg` ... `a14.jpg` nesta pasta, ou em outra pasta apontada por `ACERVO_DIR`:

   ```sh
   ACERVO_DIR=/caminho/das/paginas node engine/render.js exemplos/phc-03-rua-do-aviao stills 39.5
   ```

2. Cada chamada `photo(ctx, 'a02', [x, y, w, h], {...})` recorta a imagem em frações `[x, y, largura, altura]` (0 a 1). O destaque laranja (`hl`) usa as mesmas frações. Com outra imagem, ajuste esses números olhando um still.

3. Use só imagens que você tem direito de publicar, e credite a origem no campo `cap` de cada página.

O `.gitignore` ignora tudo nesta pasta, exceto este arquivo.

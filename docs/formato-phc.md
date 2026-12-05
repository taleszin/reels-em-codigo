# Formato do Portal da História do Ceará

Diretrizes editoriais e visuais dos reels do PHC, consolidadas a partir do guia usado na produção. Os reels de divulgação do acervo (contador, capas batendo, parede de páginas, celular com o portal) foram feitos com outro motor, em HTML + Playwright, que não está neste repositório. A série "Histórias do Acervo" (`exemplos/phc-*`) usa o motor deste repositório. As regras abaixo valem para as duas.

## Estrutura

- **Reel de divulgação, ~30 s, 5–6 cenas:** gancho numérico (0–3 s), capas batendo com o ano grande (3–7 s), escala do acervo (7–10 s), três histórias com zoom e marcador na manchete (10–21 s), o portal no celular (21–26 s), fechamento com CTA (26–30 s).
- **Curto, 15–25 s:** 1 ou 2 páginas e uma virada. Gancho legível no primeiro segundo (a manchete ou a frase impressa), o detalhe que vira a história, fecho de uma linha, marca em 2 s.
- **História, 40–75 s:** uma história com começo, virada e desfecho documentados. É o formato da série "Histórias do Acervo".
- Outros formatos que funcionaram: "o dia em que" (um fato só), linha do tempo (5–8 marcos), antes e depois, e "a cidade já discutia isso" (tema de hoje espelhado numa página antiga, sem opinar sobre o presente).

## Visual

- Destaque em laranja `#e07a3c`: é o marcador desenhado em volta da manchete, o recurso mais reconhecível da série.
- Recorte de jornal recriado em código: fonte serifada, papel amarelado, borda irregular, corpo da matéria como linhas cinzas ilegíveis. O texto que aparece legível é só o da manchete, nunca um corpo inventado.
- Páginas reais entram com moldura de papel, tom sépia leve e crédito da origem colado embaixo.
- Um recurso de movimento marcante por reel (carimbo, recorte que se destaca com parallax, dobra de página, régua de tempo). Legibilidade vence efeito.

## Checagens

- Nada importante na faixa direita entre y 900 e 1700 (botões do app).
- Selo ou etiqueta nunca sobre a manchete marcada.
- Legenda de cena com no máximo ~3 palavras por segundo de tela.
- Nome de pessoa que não deve ser identificada também não pode ficar legível de relance num zoom: desfoque na imagem.
- Número na tela só se conferido na fonte. Prefira "as páginas de março de 1950 estão no acervo" a "o jornal inteiro está no acervo".
- Imagem gerada por IA, quando usada, entra só como ilustração e com o selo "ilustração gerada por IA" visível.

## Texto

- Factual e curto: data, lugar, o fato. Aspas só para o que está impresso na folha.
- Proibido: "você sabia", "imagine", "não é X, é Y", adjetivo de efeito ("incrível", "chocante", "fascinante"), emoji, exclamação que a fonte não tem, métrica ou depoimento simulado.
- Imersão vem de precisão. Abra na cena ("Fortaleza, 4 de abril de 1955. Nove da noite."), use o detalhe concreto que a página dá (a hora, o preço, a frase de quem estava lá) e deixe a palavra impressa carregar o peso: marcador, meio segundo de silêncio, batida.
- Interpretar e sintetizar é permitido, desde que cada fato tenha fonte e a interpretação não apareça como citação.
- No roteiro, separe "documentado" de "tradição, versão ou interpretação". O `roteiro.md` do PHC #2 é o modelo.

## Tema sensível

Ver "Tema trágico sem caricatura" em `docs/licoes.md`. No PHC #3, a collab com o arquivo que guardou as páginas é dita na voz, no crédito de cada página e no card final.

# Histórias do Acervo #3: "A Rua do Avião"

**Formato:** 1080×1920, 30 fps, cerca de 75 s com a voz final. É a mesma série e o mesmo motor do #2 (vaia ao sol): narração conduzindo, legenda karaokê, traço de cartum e páginas reais com marcador laranja.

**Parceria:** collab com @PirambuPensante. As páginas de outubro de 1973 vêm do arquivo deles, e o vídeo diz isso em voz, nos créditos de cada página e no card final.

**Tom:** sóbrio. O cartum só monta o cenário (a avenida, o palanque, os jatos e a rua). A queda não é desenhada: o jato some atrás dos telhados e o quadro escurece. Da explosão em diante, só aparecem as páginas da época. Ninguém sorri, nenhum rosto de vítima recebe zoom e o corpo carbonizado (a08) não entra.

## v2 (04/12, noite): texto novo, queda em cartum, CTA novo
- **Texto para o ElevenLabs:** `narracao-11labs-v2.txt` (frases e índices em `tools/el_texto.py`). A v1 está em `tools/el_texto.v1.py`, `src/scene.v1.js` e `tools/mix.v1.py`.
- **Queda (plano 7):** agora é cartum de verdade. O jato balança, solta fumaça preta e rodopia de bico atrás dos telhados. Vêm o clarão, a bola de fogo, as telhas voando e o fogo nos telhados, enquanto o povo se assusta e corre. Não entram onomatopeia, piloto desenhado nem rosto de vítima.
- **CTA (plano 15):** o neto pergunta "Vó, onde a senhora tava naquele sábado?", a lembrança da avó aparece num balão e sobe o card "Onde a sua família estava nesse dia?". Assinatura: "E segue o Portal da História do Ceará pra não perder a próxima."
- **Prévia com a voz Piper:** a legenda foi cronometrada por estimativa, porque o Mac estava sem fôlego para o whisper. Com o mp3 final, `python3 tools/align_nel.py` refaz o alinhamento real.

## Narração v1 (texto exato para o ElevenLabs: `narracao-11labs.txt`)

| # | Fala | O que se vê |
|---|---|---|
| 0 | No Pirambu, tem uma rua que muita gente chama de Rua do Avião. | Título "A RUA DO AVIÃO" desde o 1º quadro; placa "R. GOMES PARENTE" e a tabuleta pintada; a sombra de um jato cruza a parede |
| 1 | O motivo saiu na capa dos jornais, em outubro de mil novecentos e setenta e três. | Três capas batendo (Unitário, O Povo, Correio) + "1973" |
| 2 | Era sábado, vinte de outubro, e Fortaleza inaugurava a Avenida Leste-Oeste. | Foto da avenida recebendo tráfego (Correio) + "SÁBADO · 20 DE OUTUBRO" |
| 3 | No palanque, ministro, governador e prefeito. Na rua, o povo do bairro olhando para o céu. | Palanque com bandeirolas; a câmera desce até o povo, que olha para cima |
| 4 | Quatro jatos Xavante da Base Aérea abriam a festa com acrobacias. | Quatro jatos em formação sobre as casas |
| 5 | Dez e vinte da manhã. | Relógio marcando 10h20; a música cala |
| 6–7 | Um deles saiu da formação, e caiu de bico sobre as casas da Rua Gomes Parente. | Um jato sai da formação e some atrás dos telhados; fumaça e escuro |
| 8 | Veio a explosão, e depois o fogo. | Foto do Unitário: bombeiros nos escombros |
| 9 | Quase duas mil pessoas e quase mil carros se misturavam na rua, e o socorro mal conseguia chegar. | Foto de O Povo: a multidão em volta dos destroços, recortada sem o medalhão com o rosto da vítima |
| 10 | No domingo, o Unitário contava doze mortos. | Capa do Unitário de 21/10; zoom e marcador em "XAVANTE MATA DOZE NA QUEDA" |
| 11 | Na segunda, o Correio do Ceará e O Povo já falavam em treze. | Correio de 22/10 com marcador em "AVIÃO MATA 13 NO PIRAMBU"; O Povo entra com "ELEVA-SE A 13 O NÚMERO DE MORTOS" |
| 12 | Entre eles, uma família inteira: pai, mãe e quatro filhos. | Página "FAMÍLIA INTEIRA MORTA", escurecida e sem zoom |
| 13 | E o piloto, um jovem tenente, casado havia seis meses. | Retrato do piloto (Correio) |
| 14 | A inauguração foi suspensa. | Palanque vazio, fita caída, carimbo "SUSPENSA" |
| 15 | A avenida ficou. E a Gomes Parente ganhou, no bairro, outro nome: Rua do Avião. | A rua do gancho (loop); marcador na tabuleta |
| 16 | Essas páginas são do arquivo do Pirambu Pensante. | Os volumes encadernados "CORREIO DO CEARÁ OUT 1973 / O POVO OUT 1973" + "@PirambuPensante" |
| 17 | Se a sua família lembra desse dia, conta pra gente nos comentários. | Uma avó conta a história na calçada; balão de comentário |
| 18 | Portal da História do Ceará. | A rua + card "em parceria com @PirambuPensante" |

**Voz sugerida:** a mesma do #2, Nelton (`EIkHVdkuarjkYUyMnoes`), com `eleven_multilingual_v2` e stability 0,5 · similarity 0,75 · style 0,1. Para este tema, um style mais baixo (0 a 0,05) evita dramatizar demais.

## Fontes

| Fato | Fonte |
|---|---|
| A inauguração da 1ª etapa da Av. Leste-Oeste e do Kartódromo Gov. César Cals em 20/10/1973, com o Ministro do Interior Costa Cavalcante; o avião "se projeta sobre três casas na Rua Gomes Parente, no Pirambu"; o piloto era o tenente Pedro Rangel Molinos, gaúcho | Acervo do PHC: fato **8071** (Nirez, *Cronologia Ilustrada de Fortaleza*) e fato **13192** |
| A queda às 10h30 de sábado, "quando das acrobacias antecipando a solenidade de inauguração"; os 13 mortos e a família inteira; "o Xavante caiu de bico provocando uma explosão acompanhada de incêndio"; "quase duas mil pessoas se misturavam a quase mil veículos dificultando o acesso"; o piloto "casado há apenas seis meses" | Correio do Ceará, **segunda-feira, 22/10/1973**, nº 17.850, capa (a02) |
| Os 12 mortos; os Xavantes "abriam oficialmente" as solenidades às 10h20; "TUDO SUSPENSO" (ministro, governador e prefeito transferiram as solenidades *sine die*) | Unitário, **domingo, 21/10/1973** (a06) |
| "ELEVA-SE A 13 O NÚMERO DE MORTOS" | O Povo, segunda-feira, 22/10/1973 (a10) |
| "FAMÍLIA INTEIRA MORTA": pai, mãe e quatro filhos | Correio do Ceará (a01); o Unitário cita os "quatro filhos menores" |
| 10h20, quatro AT-26 Xavante, festividades suspensas pelo prefeito, "ao menos 15" mortos contando o piloto | Diário do Nordeste, 23/07/2022: [Queda de avião marcou tragicamente inauguração de avenida de Fortaleza](https://diariodonordeste.verdesmares.com.br/ceara/queda-de-aviao-marcou-tragicamente-inauguracao-de-avenida-de-fortaleza-ha-47-anos-saiba-detalhes-1.3259097) |

**Lacuna do nosso acervo:** o PHC tem o Correio do Ceará de 1973 de janeiro a julho e dezembro, mas não de agosto a novembro (conferido no acervo em 04/12). Por isso as páginas do acidente vêm do Pirambu Pensante. O acervo tem a construção da avenida ("AVENIDA LESTE-OESTE JÁ ENGOLIU MIL CASAS", maio de 1973) e, em dezembro, o Kartódromo já em uso.

## O que confirmar antes de postar
1. **"Rua do Avião":** vem do texto do Pirambu Pensante. Não achei outra fonte escrita (o Diário do Nordeste não cita o apelido). Como a collab é com eles, peça a confirmação; se não confirmarem, troque a frase 0 por "No Pirambu, uma rua guarda a memória de um avião."
2. **Número de mortos:** o vídeo para em 13, como nos jornais de segunda-feira. O Pirambu Pensante e o Diário do Nordeste falam em pelo menos 15; a legenda do post explica isso.
3. **Idade do piloto:** o Unitário dá 1947 (26 anos) e o Diário do Nordeste diz 24. O vídeo diz só "jovem tenente".
4. **Datas das páginas:** as legendas do arquivo dizem "20 de outubro", mas o Unitário é de 21/10 e o Correio e O Povo são de 22/10. O vídeo usa as datas impressas nas páginas.

## Legendas do post (3 opções)
1. Sábado, 20 de outubro de 1973, 10h20. Quatro jatos Xavante abriam a inauguração da Avenida Leste-Oeste quando um deles caiu sobre as casas da Rua Gomes Parente, no Pirambu. Os jornais de segunda falavam em 13 mortos; registros posteriores chegam a pelo menos 15, contando o piloto. Páginas do arquivo do @PirambuPensante. Se a sua família lembra desse dia, conta pra gente. #pirambu #fortaleza #historiadoceara #avenidaleste-oeste #1973
2. No Pirambu, tem uma rua que muita gente chama de Rua do Avião. O motivo está nas capas de outubro de 1973, guardadas pelo @PirambuPensante. #pirambu #fortalezaantiga #historiadoceara #memoria
3. "Tragédia enluta a cidade", dizia o Unitário no domingo. Na segunda, o Correio do Ceará estampava: "Avião mata 13 no Pirambu". Em memória das vítimas de 20 de outubro de 1973. #pirambu #fortaleza #historiadoceara

## Como refazer com a voz final
1. Salve o mp3 do ElevenLabs como `narracao-11labs.mp3` nesta pasta.
2. `python3 tools/align_nel.py` regera `src/frases.json` e `src/words.json` com os tempos reais (whisper medium por trecho). Confira `build/nel/align.txt`.
3. `node ../../engine/render.js . contact build/contact.jpg` (dentro da pasta do exemplo) e olhe a prancha.
4. Render em 2 segmentos (comandos em `docs/pipeline.md`), depois `VOZ=narracao-11labs.mp3 python3 tools/mix.py` e o mux com loudnorm -14 LUFS.

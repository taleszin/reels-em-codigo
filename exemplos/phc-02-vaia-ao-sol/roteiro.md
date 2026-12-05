# Histórias do Acervo #2 — "O dia em que Fortaleza vaiou o sol"

1080×1920 · 30 fps · 60,0 s · **com narração** (voz sintética local, Piper `pt_BR-faber-medium`) · legenda karaokê sincronizada à fala · stick figure cartum
Selo: "HISTÓRIAS DO ACERVO #2" com triskle. Assinatura final: card "PORTAL DA HISTÓRIA DO CEARÁ · o acervo dos jornais antigos" sobre a mesma praça do 1º plano (loop).
Tom: contador de história, calmo. Nenhuma gíria, sotaque ou expressão regional usada como piada. O humor vem do próprio episódio (o povo vaiando o sol, o sol que não vai embora).

## VERSÃO NELTON (ElevenLabs) — (versão principal)

1080×1920 · 30 fps · **64,0 s** · H.264 CRF 17 yuv420p +faststart · AAC 192k · **-14,0 LUFS**, pico -1,4 dBFS. Folha de contato: `docs/galeria/phc-02-vaia-ao-sol.jpg`.
A versão anterior, com voz Piper, não foi incluída neste repositório; a seção "(Versão Piper)" abaixo fica como registro.

**Voz:** "Nelton – Deep, Smooth and Consistent" (pt-BR, voice_id `EIkHVdkuarjkYUyMnoes`), `eleven_multilingual_v2`, stability 0,5 · similarity 0,75 · style 0,1 · speaker boost on.
Gerada no site da ElevenLabs (o plano gratuito recusa voz de biblioteca pela API: HTTP 402 `paid_plan_required`), com o texto exato de `tools/el_texto.py`. O mp3 não foi acelerado nem editado; no mix entra só um passa-alta em 60 Hz. A fala começa no quadro 0, e há ~1,1 s de respiro final com a assinatura. O áudio não está neste repositório.

### Gancho novo (primeiros 3 s)
Tela, desde o quadro 0: **"FORTALEZA JÁ / VAIOU O SOL"** grande no alto, o sol de carinha leva o susto e os "UUUU" sobem. Fala:
> Uma multidão em Fortaleza já vaiou o sol. Parece lenda, mas saiu no jornal. E o final é a melhor parte.

"Saiu no jornal" = nota do O Povo do mesmo dia ("alegres circunstantes", via Gilmar de Carvalho). "O final" = o sol fica e a multidão vai embora. Nada de "única cidade do mundo".

### Texto final falado
1. Uma multidão em Fortaleza já vaiou o sol.
2. Parece lenda, mas saiu no jornal. E o final é a melhor parte.
3. Era trinta de janeiro de mil novecentos e quarenta e dois, e o dia amanheceu chovendo.
4. No Ceará, chuva é boa notícia.
5. Naquele mês, os jornais festejavam o inverno, a estação das chuvas.
6. Na Praça do Ferreira, muita gente olhava para o céu.
7. O sol tentou aparecer.
8. Uma vez.
9. Outra vez.
10. E as nuvens voltavam.
11. Até que ele venceu as nuvens, e brilhou.
12. E a praça respondeu,
13. com uma vaia.
14. Um repórter do jornal O Povo passava por ali.
15. No mesmo dia, chamou a multidão de alegres circunstantes.
16. E o sol?
17. Não foi embora.
18. Quem foi embora foi a multidão.
19. E é por isso que, até hoje, Fortaleza é lembrada como a cidade que vaiou o sol.
20. E na sua cidade, qual é a história que todo mundo conta?
21. Conte pra gente nos comentários.
22. Portal da História do Ceará.

A transcrição (whisper medium) bate com o texto: nenhuma palavra trocada ou pulada (só grafias do whisper: "Mais" por "mas", "1942" em algarismo).

### Mudanças de montagem
- Plano 1 virou o sol vaiado com o título do gancho; a praça "FORTALEZA · 1942" passou para o plano 2. O ano agora é falado no plano do calendário.
- Cortes saem dos tempos de fala (`CUT()` em `src/scene.js`). A pausa natural depois de "vaia" é só 0,43 s (na Piper eu tinha posto 1,36 s), então o plano da vaia vai até 1,5 s depois da palavra: "Um repórter" começa ainda sobre a praça, e o corte cai em "do jornal O Povo". A vaia sintetizada ficou mais curta (1,5 s) e com ducking forte sob a voz.
- Mix: `tools/mix_nel.py` (voz na frente; trilha ~13 dB abaixo, com ducking; loudnorm em 2 passadas).

### Sincronia medida (whisper medium + DTW sobre o áudio extraído do mp4 final)
- Tempos de palavra: `tools/align_nel.py`. O áudio é cortado nas pausas (≥ 0,2 s, -40 dB); o início de cada trecho é o fim da pausa medido no áudio; o whisper+DTW por trecho dá os tempos internos. Quatro pontos onde o DTW falha foram medidos na energia/cruzamentos por zero: "mil novecentos…" (o whisper junta num token "1942" e o DTW o empurrava ~1 s pra frente: a legenda "1942," acenderia atrasada), "sol." do gancho (fricativa em 2,54 s), "ali." (40,76 s) e "muita" (23,78 s, já certo).
- **Início de frase/trecho:** bloco aparece em média 46 ms antes da fala (máx. 60 ms); palavra acende em média +16 ms (máx. 33 ms).
- **Palavra a palavra × whisper independente no arquivo inteiro, viés removido por trecho de fala:** mediana 20 ms, **p90 60 ms**, 97% ≤ 100 ms (143 palavras). Os 3 piores (muita 320 ms, sol 270 ms, ali 266 ms) são erros da referência: conferi o início dessas palavras no áudio e a legenda está no som.
- Com só um viés global, os números ficam piores (mediana 79 ms, p90 166 ms, máx. 346 ms), porque o atraso do DTW de referência deriva ao longo dos 64 s (nos trechos isolados variou de +0,09 a +0,47 s). Por isso o número que vale é o de viés por trecho.

---

## (Versão Piper) Narração (texto exato, como foi falado)

> Em mil novecentos e quarenta e dois, Fortaleza fez uma coisa que pouca gente acredita.
> A cidade vaiou o sol.
> Era trinta de janeiro, e o dia amanheceu chovendo.
> No Ceará, chuva é boa notícia.
> Naquele mês, os jornais festejavam o inverno, a estação das chuvas.
> Na Praça do Ferreira, muita gente olhava para o céu.
> O sol tentou aparecer. Uma vez. Outra vez. E as nuvens voltavam.
> *(pausa)*
> Até que ele venceu as nuvens, e brilhou.
> E a praça respondeu, com uma vaia.
> *(vaia da multidão, 1,4 s)*
> Um repórter do jornal O Povo passava por ali.
> Na edição daquele mesmo dia, chamou a multidão de "alegres circunstantes".
> E o sol? Não foi embora. Quem foi embora foi a multidão.
> E é por isso que, até hoje, Fortaleza é lembrada como a cidade que vaiou o sol.
> E na sua cidade, qual é a história que todo mundo conta? Conte pra gente nos comentários.
> Portal da História do Ceará.

154 palavras em 60 s, 2,57 palavras/s contando as pausas. Teste de coerência (lido em sequência): gancho (o quê) → quando e como estava o tempo → por que a chuva importa → onde (a praça) → a tensão (o sol tenta, as nuvens voltam) → a virada (o sol vence) → a reação (a vaia) → quem registrou → o desfecho cômico (o sol fica, o povo sai) → o significado → a pergunta para quem assiste → assinatura. Cada frase puxa a seguinte; nenhum personagem entra sem explicação. O repórter aparece só depois que a vaia já foi mostrada, e o jornal dele vem logo em seguida.

## Planos (tempos reais do vídeo)

| # | Tempo | O que se vê | Fala | Saída |
|---|---|---|---|---|
| 1 | 0,0–5,5 | Praça do Ferreira de longe, em 1942: Coluna da Hora, casario, bancos, dois passantes. Letreiro "FORTALEZA · 1942". Câmera empurra devagar | "Em 1942, Fortaleza fez uma coisa que pouca gente acredita." | dissolve |
| 2 | 5,5–7,7 | O sol de carinha sobre o casario; "UUUU" sobe até ele e ele se assusta | "A cidade vaiou o sol." | dissolve |
| 3 | 7,7–10,9 | Chuva na praça; folhinha "30 · JANEIRO · 1942" no poste; senhor abre o guarda-chuva | "Era trinta de janeiro, e o dia amanheceu chovendo." | dissolve |
| 4 | 10,9–13,3 | Gente feliz na chuva (senhora de braços erguidos, menino pulando, planta brotando) | "No Ceará, chuva é boa notícia." | push |
| 5 | 13,3–17,8 | Recortes recriados: Correio do Ceará e Unitário de janeiro de 1942; marcador laranja na manchete do Correio | "Naquele mês, os jornais festejavam o inverno, a estação das chuvas." | dissolve |
| 6 | 17,8–21,4 | Cinco frequentadores da praça olham pro céu nublado; a chuva para | "Na Praça do Ferreira, muita gente olhava para o céu." | dissolve |
| 7 | 21,4–27,6 | Plano longo do céu: o sol abre uma fresta "uma vez", "outra vez", e as nuvens fecham. Música some antes da virada | "O sol tentou aparecer. Uma vez. Outra vez. E as nuvens voltavam." | drift |
| 8 | 27,6–30,6 | As nuvens se abrem, o céu esquenta, o sol brilha orgulhoso | "Até que ele venceu as nuvens, e brilhou." | push |
| 9 | 30,6–34,3 | PICO ÚNICO: a multidão põe as mãos em concha e vaia (rosto risonho, não bravo); leve aproximação e um tremor pequeno; a câmera sobe com o "UUUU" até o sol, que leva um susto | "E a praça respondeu, com uma vaia." + vaia | dissolve |
| 10 | 34,3–37,0 | O repórter passa, para e anota; ao fundo a multidão ainda vaiando | "Um repórter do jornal O Povo passava por ali." | pushUp |
| 11 | 37,0–41,7 | Página de O Povo de 30/01/1942 recriada SEM manchete inventada: só cabeçalho, data e o trecho citado "…alegres circunstantes…" circulado | "Na edição daquele mesmo dia, chamou a multidão de 'alegres circunstantes'." | dissolve |
| 12 | 41,7–46,7 | Close no sol, que fica com cara de satisfeito; a câmera desce e mostra a praça esvaziando (passos) | "E o sol? Não foi embora. Quem foi embora foi a multidão." | dissolve |
| 13 | 46,7–52,0 | A mesma praça; a placa "1942" vira "HOJE"; gente de hoje rindo pro sol, que pisca | "E é por isso que, até hoje, Fortaleza é lembrada como a cidade que vaiou o sol." | drift |
| 14 | 52,0–57,5 | Avô contando a história à neta num banco (balão com o sol vaiado); aparece o balão de comentário | "E na sua cidade, qual é a história que todo mundo conta? Conte pra gente nos comentários." | dissolve |
| 15 | 57,5–60,0 | A praça do 1º plano (loop) + card do Portal | "Portal da História do Ceará." | fim |

Ritmo: 15 planos de 2,2 a 6,2 s (média 4 s), câmera só com easing senoidal, tremor de mão reduzido a 35%. Transições todas suaves (dissolve 0,3–0,4 s, drift, push); nenhum whip. Um único pico (a vaia, plano 9).
Som: violão dedilhado + pad sintetizados (72 bpm, Ré maior, Ré–Si menor–Sol–Lá), com ducking de ~8,5 dB sob a voz; a música cala antes da virada (fim de "E as nuvens voltavam") e baixa durante a vaia. Efeitos discretos: relógio da Coluna da Hora no gancho, vaia distante curtinha no gancho, chuva (planos 3–7), papel nos recortes, burburinho, brilho do sol, a vaia (sintetizada: 40 vozes em "u" descendente), lápis do repórter, passos, sino na assinatura. Voz a ~14 dB acima da trilha. Mix final -14 LUFS.

## Sincronia medida (QA)

- Tempos por palavra: whisper.cpp medium (DTW) frase a frase, com o início de cada frase conhecido (fui eu que colei os áudios), então o início de frase é exato.
- Início de frase: o bloco de legenda aparece em média 44 ms antes da fala (máx. 60 ms); a palavra acende em média +16 ms (máx. 32 ms).
- Palavra a palavra, contra uma transcrição independente do arquivo inteiro (whisper DTW, viés removido): mediana 48 ms, p90 102 ms, 89% ≤ 100 ms, pior caso 339 ms ("comentários", "vez", "Outra"). Parte desse erro é do próprio DTW de referência.
- Áudio final: -14,5 LUFS integrado, pico -1,9 dBFS; voz ~14 dB acima da música.

## Fontes

### Acervo do Portal da História do Ceará (consulta de 01/12/2026)

| O que | Registro | Onde |
|---|---|---|
| O fato e a data | fato **4396**: "1942 - janeiro - 30 - Ocorre um fato inusitado. O dia amanheceu chovoso e por várias vezes o sol tentou aparecer, mas foi coberto por nuvens de chuva. Após várias 'tentativas', por fim o sol apareceu nos céus e os presentes na Praça do Ferreira o saudaram com uma ruidosa vaia que ficou famosa." | fatos do acervo, fonte = obra 3, *Cronologia Ilustrada de Fortaleza*, Nirez (2005) |
| "Jornais festejavam o inverno" | manchete **1793309**: "População Celebra Inverno com Grande Satisfação" | Correio do Ceará, janeiro de 1942, `correio_do_ceara_1942_01_0056.jpg` |
| idem (recorte de trás) | manchete **979032**: "O Inverno como Eixo da Economia Cearense: Alegria com os prenúncios da estação chuvosa" | Unitário, janeiro de 1942, `Unitario_1942_01_0049.jpg` (na mesma página, id 979030: "Inverno de 1942: Chuvas no Maranhão e Piauí garantem fartura; Interior do Estado já recebe água") |
| A vaia como traço lembrado | artigo **4743**, "Elegia a Fortaleza", Mozart Soriano Aderaldo: "A crítica mordaz de tua gente, / que até vaiou o Sol numa invernada" | Revista da Academia Cearense de Letras, 1982 (obra 5202) |
| idem | artigo **4734**, "O Pão - da Padaria Espiritual": "Fortaleza inventou a vaia ao sol e outras vaias não menos desrespeitosas" (e chama "Ceará-Moleque" de "designação nada pejorativa") | Revista da Academia Cearense de Letras, 1982 |
| A peça | fato **31538**: Gilmar de Carvalho, autor da comédia *O Dia em Que Vaiaram o Sol na Praça do Ferreira* (1983) | fatos do acervo |

O que o acervo NÃO tem: nos três jornais digitalizados (Correio do Ceará, O Nordeste, Unitário), o índice de manchetes de janeiro e fevereiro de 1942 não traz nada sobre a vaia (busquei vaia, sol, astro, apupo, céu, nublado, Praça do Ferreira e li as ~1.280 manchetes de 23/jan a 5/fev). O registro da época é de **O Povo**, que não está digitalizado no PHC. A cronologia da *Revista do Instituto do Ceará* de 1962 (fato 20541, 30/01/1942) também não cita a vaia, o que bate com a observação de Gilmar de Carvalho de que a fama do episódio é recente.

Cuidado com o texto das manchetes: a coluna de manchetes do acervo é um índice/resumo feito sobre OCR, não a grafia da folha. "População Celebra Inverno com Grande Satisfação" pode não ser a manchete literal impressa (a ortografia de 1942 seria outra). Antes de publicar, abrir `correio_do_ceara_1942_01_0056.jpg` no portal e conferir; se o título impresso for diferente, trocar o texto do recorte do plano 5 em `src/scene.js` (`COR42`).

### Web
- Vermelho, "70 anos: O dia em que o cearense vaiou o sol" (2012, texto com Gilmar de Carvalho): https://vermelho.org.br/?p=242508 . Dá a data 30/01/1942, o repórter não identificado de O Povo, a **edição vespertina do mesmo dia**, a expressão **"alegres circunstantes"**, e que o sol "venceu a disputa, dispersando os vaiadores". Conta também que Gilmar achava que era lenda urbana até uma aluna lhe mostrar a cópia do jornal.
- O Povo (web story, 2021), "Quem tem boca vaia o sol": https://www.opovo.com.br/web-stories/quando-o-cearense-vaiou-o-sol/quem-tem-boca-vaia-o-sol.html . Atribui a O Povo o título "O sol recebeu tremenda vaia" e o trecho "uma demonstração estrondosa, vaiando o astro, num grito uníssono de várias bôcas". Mas diz "fevereiro de 1942" no texto e "janeiro" na legenda da imagem.
- Diário do Nordeste, coluna "A força da vaia cearense": https://diariodonordeste.verdesmares.com.br/opiniao/colunistas/silvero-pereira/a-forca-da-vaia-cearense-1.3124359 (diz que o Ceará vivia uma seca).

## Fato × tradição oral

**Documentado (fonte nomeada):**
- A data 30/01/1942, a praça, o dia chuvoso, o sol que tentou aparecer várias vezes e, quando apareceu, levou uma vaia (Nirez, fato 4396).
- Janeiro de 1942 foi mês de chuva comemorada pelos jornais (manchetes 1793309 e 979032).
- Um repórter de O Povo registrou a cena na edição do mesmo dia, sem assinar, e chamou o povo de "alegres circunstantes" (via Gilmar de Carvalho/Vermelho; eu não vi a página de O Povo).

**Tradição, versão ou interpretação (o vídeo não afirma como fato):**
- Por que vaiaram. A narração põe lado a lado "chuva é boa notícia" e a vaia ao sol, o que SUGERE o motivo, mas não o afirma. Nenhuma fonte de época que eu tenha visto explica a vaia. As versões divergem: umas falam em seca braba, com o povo pedindo trégua ao sol; outras em chuva forte havia dois ou três dias. Em fevereiro, O Nordeste reclamava que na capital as "chuvas não querem cair" (manchete 419862), o que sugere que a chuva em Fortaleza era irregular.
- "Quem foi embora foi a multidão": segue a versão do texto de 2012 ("dispersando os vaiadores"). É detalhe de tradição, contado com humor.
- O título "O sol recebeu tremenda vaia" aparece só no web story de 2021, por isso não entrou no vídeo. A página de O Povo do plano 11 é uma recriação: tem só cabeçalho, data e o trecho citado, com o corpo em linhas cinzas de propósito.
- O gancho "uma coisa que pouca gente acredita" se apoia no próprio Gilmar, que achava que era lenda. Evitei "nenhuma outra cidade fez", porque não dá para provar.
- Mês: a maioria das fontes dá janeiro, e o web story de O Povo diverge.
- Cenário: a Coluna da Hora existia (inaugurada em 1933). O casario e o prédio alto (o Excelsior Hotel, de 1931) são cartum, sem pretensão de retrato fiel.

## Legendas do post (3 opções)
1. 30 de janeiro de 1942: o dia amanheceu chovendo, o sol tentou aparecer e, quando conseguiu, a Praça do Ferreira respondeu com uma vaia. E na sua cidade, qual é a história que todo mundo conta? #fortaleza #ceara #historiadoceara #pracadoferreira #vaiaaosol
2. Um repórter de O Povo viu a cena e chamou aquela multidão de "alegres circunstantes". O sol não foi embora. Quem foi embora foi o povo. #historiadoceara #fortalezaantiga #1942 #jornaisantigos #ceara
3. Em janeiro de 1942 os jornais de Fortaleza festejavam o inverno. Aí o sol apareceu e levou uma vaia. Essa história está no acervo do Portal da História do Ceará. #fortaleza #historia #pracadoferreira #curiosidades #ceara

## Como refazer
- Narração: `python3 tools/narra.py` (frases em cache em `build/fr/`; o Piper tem ruído aleatório, então apague só a frase que quer refazer) → `narracao.wav` e `src/frases.json`.
- Tempos de palavra: `python3 tools/align2.py` (whisper medium com DTW frase a frase, viés corrigido pelo início conhecido de cada frase) → `src/words.json`.
- Quadros de teste: `tools/sheet.sh 5 1.0 4.2 ...`. Vídeo: `node ../../engine/render.js . seg ...` (ver `docs/pipeline.md`). Som: `python3 tools/mix.py`.

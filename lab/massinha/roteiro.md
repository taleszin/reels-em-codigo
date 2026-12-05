# NDQ lab — massinha: beija-flor voa de ré

Teste de ESTILO (stop-motion de massinha simulado, 2.5D). Reel vertical 1080×1920, 30 fps, ~18,6 s.
Elenco: um beija-flor de massinha verde, peito creme, garganta rosa-avermelhada, bico preto comprido; uma planta de flores vermelhas em tubo, cravada na grama de feltro, na frente de uma cartolina azul com sol e nuvens de massa.

## Narração (colar na ElevenLabs — fonte: tools/texto.py → narracao.txt)
Beija-flor voa de ré. A asa bate umas quarenta vezes por segundo. O ombro gira, e a asa empurra o ar na ida e na volta. Ele para, bebe da flor e sai de costas. Já viu um de ré aí no seu quintal?

(44 palavras. A voz do vídeo é a provisória **Francisca** (neural), gerada por `ferramentas/voz.py` a partir de `tts/frases.txt`, com tempos de palavra reais do TTS (`tts/fran/` copiados para `src/frases.json` e `src/words.json`). O mix não aplica filtro nenhum na voz. A primeira versão usava o Piper com tempos estimados (`tools/narra.py`, obsoleto).)

## Planos (cada frase vira um plano, ilustrado ao pé da letra)
1. **Gancho (0–2,4 s)** — aberto: o beija-flor está com o bico na flor e sai de ré, com o corpo mais em pé; seta de massinha "←". Título em letras de massa: "BEIJA-FLOR / VOA DE RÉ" (entra em 3 poses, com "plop").
2. **"quarenta vezes por segundo" (2,4–5,8 s)** — close: pairando, asa em duas poses alternadas + leque de borrão de massa (smear). Contador de massa 0→40× que fecha em "40×" na palavra "quarenta"; depois "POR SEGUNDO".
3. **"o ombro gira… na ida e na volta" (5,8–9,9 s)** — close no ombro: a asa torce no lugar (mostra o lado de baixo, mais claro); depois a ponta da asa desenha um 8 deixando uma cobrinha de massa: amarela na ida, laranja na volta, com os rótulos IDA / VOLTA.
4. **"ele para, bebe da flor e sai de costas" (9,9–13,4 s)** — aberto: chega voando, para no ar, enfia o bico na flor, bebe e sai de ré (seta "←").
5. **CTA (13,4 s–fim)** — pairando perto da flor; título de massa "JÁ VIU UM / DE RÉ?"; cartão @naturezadoquintal em 16,4 s.

Som: kalimba leve e baixa; 3 efeitos discretos sintetizados: zumbido das asas (planos 2, 4 e 5), "plop" de massa no título, golinho na flor.

## Fatos e fontes
- **Batidas por segundo:** a faixa típica é de 20 a 80 batidas por segundo, dependendo da espécie (as menores batem mais rápido). Fonte: Ehrlich, Dobkin & Wheye, *The Birder's Handbook*, ensaio "Hovering Flight" (Stanford): https://web.stanford.edu/group/stanfordbirds/text/essays/Hovering_Flight.html
- **"Umas quarenta":** no estudo de voo de ré, o beija-flor-de-anna bateu as asas a 39,7 Hz voando pra frente e 43,8 Hz voando de ré. Fonte: Sapir, N. & Dudley, R. (2012), "Backward flight in hummingbirds employs unique kinematic adjustments and entails low metabolic cost", *Journal of Experimental Biology* 215: 3603–3611, doi:10.1242/jeb.073114 (resumo em https://research.si.edu/publication-details/?id=113081 e https://www.sciencedaily.com/releases/2012/09/120927091924.htm). Número seguro: está no meio da faixa típica.
- **Voo de ré:** o mesmo estudo mostra voo de ré sustentado, com corpo mais em pé, e custo de energia parecido com o do voo pra frente (e menor que pairar). Os autores sugerem que isso ajuda a sair da flor depois de beber.
- **Ombro que gira / ida e volta / o 8:** o ombro muito móvel torce a asa para gerar sustentação na ida e na volta; na volta a asa fica "de cabeça pra baixo"; a ponta da asa descreve um 8. Fonte: o mesmo ensaio de Stanford. (Nuance: a volta sustenta menos que a ida, cerca de 25% contra 75%, segundo Warrick, Tobalske & Powers, *Nature* 2005, por isso o texto diz só "empurra o ar", sem dizer "igual".)

## Técnica
**Escolha:** Node com `@napi-rs/canvas` e shading por pixel em JS, sem three.js nem Chromium. Assim cada peça é massa "esculpida" num campo de altura (2.5D), o que dá mais controle do que uma malha 3D genérica e não ocupa a GPU nem roda Chromium num Mac já carregado.

**Como funciona (`src/clay.js`, reaproveitável sem mudanças):**
1. **Peças.** Cada objeto é uma lista de primitivas em coordenadas locais: elipsoide `e` e cápsula afunilada `c`. Cada pixel recebe uma altura (perfil de esfera).
   - Peças do mesmo objeto se juntam por *smooth max*, então a junção fica arredondada como massa apertada.
   - `mode:'on'` cola um pedaço achatado por cima, como a barriga, a garganta, o olho e a nervura da folha. Com `hz` negativo vira buraco (a boca da flor).
2. **Relevo no espaço local da peça** (a textura anda junto com a peça):
   - calombos (fbm), grão fino e risco de espátula;
   - **digitais** em arcos parciais concêntricos, com o centro levemente afundado e um brilho oleoso mais forte por cima.
3. **Boiling.**
   - A cada pose muda uma parte dos calombos, o grão e um *domain warp* de ~1,3 px na borda. A silhouette treme como massa refeita à mão, mas a forma não muda.
   - A animação roda em **12 poses/s**. O vídeo sai em 30 fps repetindo cada pose 2–3 vezes. Só a legenda karaokê anda a 30 fps.
4. **Luz.**
   - **Normal** por diferença central da altura.
   - **AO** por cavidade: altura borrada (2 raios) menos a altura. Escurece as junções e o pé de cada peça sobreposta.
   - **Luz:** chave quente vinda de cima à esquerda (*wrap lighting*), preenchimento frio da direita e *rim light* de trás. O especular é largo e fraco, porque massa é fosca.
   - **Sombra:** a parte sombreada fica mais saturada (*bounce* da própria massa).
5. **Sombra projetada.** O alfa de cada objeto é borrado, deslocado e multiplicado no que já está atrás. A sombra do pássaro cai na cartolina e na planta.
6. **Cenário de mesa** (pré-renderizado uma vez por plano):
   - cartolina com gradiente de *sweep* e fibra de papel, mais sol e nuvens de massa colados nela;
   - feltro em fileiras serrilhadas, com sombra de contato forte e textura de fibra;
   - margaridas e pedrinhas de massa espetadas no feltro.
   - Profundidade: a cartolina tem paralaxe e **desfoque proporcional ao zoom**; o feltro tem desfoque menor.
7. **Câmera e luz instáveis.**
   - **Tripé:** micro-tremor de ±1,6 px por pose.
   - **Lâmpada:** oscila ±4,5% por pose, aplicada na intensidade da luz chave, na vinheta e numa leve dominante quente ou fria.
8. **Letras de massa** (`clayText`): a máscara do texto é borrada e vira altura, depois passa pelo mesmo relevo, luz e sombra. Entram em 3 poses (55% → 110% → 100%), como num pop de stop-motion.
9. **Asa rápida.** O que segura a leitura:
   - 2 poses alternadas (cima e trás), uma por pose;
   - um **leque translúcido de massa esfregada** (*smear*) atrás, como se faz no stop-motion de verdade.
   - Assim a asa nunca some.

**O que dá pra reaproveitar:**
- `clay.js` inteiro (`place`, `drawGroup`, `clayText`);
- `bird()` e `plant()` como modelo de "personagem de primitivas";
- `bgFor()` (mesa, cartolina e feltro);
- `render.js`, com pose a 12/s, texto a 30 fps, tremor e flicker;
- `tools/mix_ndq.py`, com trilha de kalimba e efeitos de zumbido, plop e gole.

**Custo:** ~2–8 s por pose em 1080×1920, num processo só. O vídeo tem ~224 poses, então o render inteiro leva uns 15–20 min. Prévia rápida: `node render.js seg 0 N out.mp4 half`, mas o custo está no shading, não no encode.

**Referências consultadas:** shaders procedurais de massinha (Clay D'oh para Blender; clay shader de joebinns em Unity ShaderGraph; relatório "ClayRendering" de zar67; artigo da Digital Production sobre clay shaders procedurais). Todos usam a mesma receita aplicada aqui: digital no normal mais brilho, ruído de deslocamento e variação por quadro para o boiling. Nada de código copiado.

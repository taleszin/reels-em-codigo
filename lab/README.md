# Labs de estilo

Cinco testes de estilo para o Natureza do Quintal, cada um com um bicho, uma curiosidade com fonte e cerca de 18 s. Todos são **experimentais**: servem para decidir qual estilo vira série, não para publicação direta. `lowpoly-3d` e `massinha` estão **em andamento**.

Nenhum usa imagem externa. Tudo é desenhado em código, e a trilha é sintetizada em NumPy.

| Lab | Tema | Duração | Técnica | Render | Situação |
|---|---|---:|---|---|---|
| `vetor-25d` | formiga segue a trilha de feromônio | 18,9 s | vetores com gradiente e rim light; 6 camadas a distâncias fixas, escala `d/(d − Z)`, zoom que atravessa camadas | canvas, 1 processo | experimental, voz provisória aprovada |
| `pixel-25d` | vaga-lume pisca para paquerar | ~17 s | 180×320 ampliado 6×; materiais com rampa de 24 cores, light map aditivo, Bayer 4×4 | canvas, 0,05–0,1 s/quadro | experimental |
| `papel-25d` | lagartixa solta o rabo | 18,8 s | peças de papel com borda, fibra e sombra; rig com pinos; 7 planos em perspectiva real com desfoque por distância ao foco | canvas | experimental |
| `lowpoly-3d` | sapo usa os olhos para engolir | 18,6 s | three.js com `flatShading`, sombra PCF 4096, câmera de 14°, plano de corte para mostrar o interior | Chromium headless, 1–2 s/quadro | experimental / em andamento |
| `massinha` | beija-flor voa de ré | 18,6 s | campo de altura por pixel, junção por smooth max, AO por cavidade, digitais, 12 poses/s | canvas, 2–8 s/pose | experimental / em andamento |

O detalhe de cada técnica, com o que dá para reaproveitar, está na seção "Técnica" do `roteiro.md` de cada lab.

## Rodar

Cada lab tem o seu CLI, porque cada um foi escrito para testar uma coisa. Cada linha abaixo parte da raiz do repositório:

```sh
cd lab/vetor-25d   && node render.js stills 0.5 2.0 9.0          # escala 0,5 = 540×960
cd lab/pixel-25d   && node src/render.js stills 2.0 9.0
cd lab/papel-25d   && node src/render.js stills 0.5 1.2 4.5      # 0,5 = qualidade de prévia
cd lab/massinha    && node render.js stills 3.0 9.0
cd lab/lowpoly-3d  && node tools/render.mjs stills 0.5 3.0 9.0   # escala 0,5; precisa de playwright-core e three
```

Saída em `build/st/` (o `pixel-25d` grava PNG). O vídeo completo sai com `tools/montar.sh <saida.mp4>` (os argumentos variam; estão no comentário da primeira linha de cada script). Os passos pesados passam por `ferramentas/pesado.sh`, que deixa um render por vez na máquina.

O `lowpoly-3d` precisa de um Chromium. `render.mjs` usa `CHROMIUM_PATH` e, sem ela, o headless shell que o Playwright instala no cache do macOS (`npx playwright install chromium`; o caminho padrão é o da build 1243 para x64). A flag `--use-angle=metal` liga a GPU no macOS; em outro sistema, troque pelo backend local ou aceite o SwiftShader, que é bem mais lento.

## Voz

As vozes dos labs são provisórias. `vetor-25d`, `lowpoly-3d` e `massinha` usam `ferramentas/voz.py` (edge-tts, com tempo real por palavra). `pixel-25d` e `papel-25d` usam Piper, com o tempo de cada palavra estimado pelo tamanho. O `tools/narra.py` da massinha ficou só como registro.

Os tempos já gerados estão em `src/frases.json` e `src/words.json`, então a cena renderiza sem gerar voz nenhuma.

## Medidas de pisca

O `pixel-25d` foi o lab em que o problema de pisca-pisca apareceu primeiro: vaga-lume piscando em fundo escuro é exatamente o caso que a WCAG 2.3.1 limita. `ferramentas/flicker.py` nasceu ali e mede, por bloco de ~1/60 da tela, quantas inversões claro-escuro acontecem em qualquer janela de 1 s.

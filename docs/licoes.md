# Lições aprendidas

O que deu errado ou quase deu errado nos reels deste repositório, e a regra que ficou.

## Imagem

**Ritmo: equilibrar, nunca brusco o tempo todo.** O primeiro reel usava mola forte, whip e tremor em quase todo plano. Ficou cansativo. A versão atual do motor reduziu o overshoot das molas padrão para 3–5% e separou os fortes (`punch`, `backHard`). Regra: `punch`, `shake` e `whip` só nos 2 ou 3 picos do vídeo. Depois de cada surpresa, segure a imagem por 0,4 a 0,8 s com drift lento de câmera.

**Sem pisca-pisca.** Nenhum elemento grande deve alternar entre claro e escuro mais de ~2 vezes por segundo. A referência é o critério de três flashes da WCAG 2.3.1, com margem. Flash de transição: opacidade ≤ 0,22 e ≤ 80 ms. O `ferramentas/flicker.py` mede isso por blocos de ~1/60 da tela.

**Textura não ferve quadro a quadro.** O boil do traço troca de padrão 8 vezes por segundo, e a massinha, 12. A 30 trocas por segundo, o tremor vira ruído e o olho cansa. Grão de filme, quando existe, é sutil (overlay a 9% no `vetor-25d`) e alterna entre poucas texturas.

**A folha de contato antes do vídeo.** Todo defeito visual encontrado nos exemplos apareceu primeiro na folha de contato ou numa prancha de stills: personagem cortado na borda, rótulo saindo do quadro no zoom, legenda sobre rosto, borda do cenário aparecendo. Renderizar o vídeo para descobrir isso custa minutos; o still custa um segundo.

**Tema trágico sem caricatura no momento da tragédia.** No PHC #3 (queda de um avião sobre casas em 1973), o cartum monta o cenário antes do acidente. A queda é sugerida (o jato some atrás dos telhados, fumaça ao longe), e dali em diante só entram as páginas da época. Ninguém sorri, nenhum rosto de vítima recebe zoom, não há onomatopeia, e a página com imagem mais forte foi deixada de fora.

**Legenda acrescenta, não descreve.** Se a imagem mostra o sol, a legenda não diz "o sol". No modo karaokê, a fala é a legenda; o que se escreve na tela além disso (título, placar, rótulo) tem que trazer informação que a imagem sozinha não dá.

## Áudio

**Alinhamento por trecho, não no arquivo inteiro.** O atraso do DTW do whisper deriva ao longo do áudio (de +0,09 a +0,47 s em 64 s). Cortar nas pausas e ancorar cada trecho no início medido reduziu o p90 da sincronia de 166 ms para 60 ms. Detalhes em `docs/legenda-karaoke.md`.

**Número por extenso engana o DTW.** "Mil novecentos e quarenta e dois" vira o token "1942", e o tempo sai ~1 s atrasado. Meça esses pontos na energia do áudio e corrija em `fix.json`.

**A voz não é editada.** Nada de acelerar, cortar sílaba ou mudar o tom para caber no vídeo. A cena se ajusta à voz (`CUT`, `wordT`), não o contrário.

**Piper tem ruído aleatório.** A mesma frase sai diferente a cada geração. `narra.py` guarda cada frase em cache (`build/fr/`); para refazer uma, apague só aquela.

**API de voz no plano gratuito.** A ElevenLabs recusa vozes da biblioteca pela API no plano gratuito (HTTP 402 `paid_plan_required`). A narração final dos reels do PHC foi gerada no site, e o alinhamento entra depois. Os clientes em `tools/el*.py` leem a chave só de `ELEVENLABS_API_KEY`.

**Pico depois do AAC.** Com `loudnorm` em TP=-1,5 a medição antes do encode fica certa, mas o AAC pode passar disso por alguns décimos. Meça no arquivo final: `ffmpeg -i final.mp4 -af ebur128=peak=true -f null -`.

**Ducking pelo envelope real.** Na prévia sem voz, o ducking segue os tempos estimados das palavras. Com a voz pronta, o envelope passa a vir do próprio áudio (RMS a cada 10 ms, ataque rápido e liberação lenta), que acompanha pausas e finais de frase que a estimativa não prevê.

**Silêncio antes do clímax.** De 0,5 a 0,8 s sem música antes da virada (`breaths` com nível 0) faz mais efeito do que qualquer som.

## Máquina

**Um passo pesado por vez.** Render, encode e whisper competem por CPU e memória. Com vários processos ao mesmo tempo numa máquina de 16 GB, ela fica sem resposta. `ferramentas/pesado.sh` é uma fila global (trava por `mkdir`, que é atômico) com `nice -n 15`.

**Sem pasta de frames.** Gravar PNG por quadro encheu o disco quando havia mais de um render. O motor manda RGBA direto para o stdin do ffmpeg.

**`-threads 2` no x264.** Com dois segmentos em paralelo, deixa núcleo livre para o resto do sistema.

**WebGL headless sem GPU é lento.** O Chromium headless usa SwiftShader (CPU) por padrão. No `lowpoly-3d`, `--use-angle=metal` liga a GPU integrada e o MSAA 8×.

**`PCFSoftShadowMap` saiu do three.js atual.** Use `PCFShadowMap` com `shadow.radius`.

## Código

**Caminho de fonte que não existe falha em silêncio.** `GlobalFonts.registerFromPath` com caminho errado não lança erro: o texto sai na fonte padrão. O `papel-25d` original apontava para um caminho inexistente do Marker Felt e foi renderizado assim sem ninguém notar. `engine/fontes.js` agora avisa no console.

**Cópia de ferramenta com caminho absoluto.** Ao copiar `tools/` de um reel para outro, scripts com o caminho do projeto antigo fixo no código continuavam lendo e escrevendo no projeto antigo. No repositório, todo script calcula o próprio diretório (`os.path.dirname(__file__)`, `$(dirname "$0")`).

**Uma fonte de verdade para o texto.** `tools/texto.py` gera `narracao.txt`, e a legenda vem do alinhamento, então voz e legenda não divergem. O `roteiro.md` é escrito à mão e pode ficar para trás: o do `ndq-02-gatos-miado` ainda traz a narração da primeira versão. Na dúvida, vale o `texto.py`.

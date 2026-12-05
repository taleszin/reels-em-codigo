"""Texto final da narração (fonte única). Cada item = uma frase; o índice é usado pelos planos em src/scene.js.
Pausas marcadas na PONTUAÇÃO, para a ElevenLabs respeitar: '...' = pausa dramática longa; '.' '?' = pausa média; ',' ':' = curta.
narracao.txt (para colar na ElevenLabs) é gerado daqui: python3 tools/texto.py"""
FR = [
 'Você já deve ter ouvido essa: quando a fêmea trai, o joão-de-barro tranca ela dentro de casa e fecha a porta com barro.',
 'Não é verdade.',
 'Os dois constroem a casa juntos.',
 'E os ninhos que aparecem fechados?',
 'Quem fechou foi uma abelha, que se mudou pra casa abandonada.',
 'Já viu um ninho fechado por aí?',
]
VOICE_OFFSET = 0.4   # a voz entra logo no começo
TEXT = ' '.join(FR)
if __name__ == '__main__':
    import os
    P = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    open(P + '/narracao.txt', 'w').write(TEXT + '\n')
    print(len(TEXT), 'caracteres,', len(TEXT.split()), 'palavras')

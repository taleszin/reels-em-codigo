"""Texto final da narração (fonte única). Cada item = uma frase; o índice é usado pelos planos em src/scene.js.
Pausas pela PONTUAÇÃO (a ElevenLabs respeita): '.' '?' = pausa média; ',' = curta.
narracao.txt (para colar na ElevenLabs) é gerado daqui: python3 tools/texto.py"""
FR = [
 'Beija-flor voa de ré.',
 'A asa bate umas quarenta vezes por segundo.',
 'O ombro gira, e a asa empurra o ar na ida e na volta.',
 'Ele para, bebe da flor e sai de costas.',
 'Já viu um de ré aí no seu quintal?',
]
TEXT = ' '.join(FR)
if __name__ == '__main__':
    import os
    P = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    open(P + '/narracao.txt', 'w').write(TEXT + '\n')
    print(len(TEXT), 'caracteres,', len(TEXT.split()), 'palavras')

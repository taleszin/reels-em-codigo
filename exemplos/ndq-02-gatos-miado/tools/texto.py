"""Texto final da narração (fonte única). Cada item = uma frase; o índice é usado pelos planos em src/scene.js.
Pausas marcadas na PONTUAÇÃO, para a ElevenLabs respeitar: '...' = pausa dramática longa; '.' '?' = pausa média; ',' ':' = curta.
narracao.txt (para colar na ElevenLabs) é gerado daqui: python3 tools/texto.py"""
FR = [
 'Gato quase não mia pra outro gato. Só pra você.',
 'O miado começa no filhote, chamando a mãe.',
 'Depois de grande, entre gatos é rabo em pé e nariz com nariz.',
 'O miado fica pra gente.',
 'Conta aqui: o seu mia pedindo o quê?',
]
VOICE_OFFSET = 0.4   # a voz entra logo no começo
TEXT = ' '.join(FR)
if __name__ == '__main__':
    import os
    P = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    open(P + '/narracao.txt', 'w').write(TEXT + '\n')
    print(len(TEXT), 'caracteres,', len(TEXT.split()), 'palavras')

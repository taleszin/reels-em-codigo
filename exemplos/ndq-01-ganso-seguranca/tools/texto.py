"""Texto final da narração (fonte única). Cada item = uma frase; o índice é usado pelos planos em src/scene.js.
Pausas marcadas na PONTUAÇÃO, para a ElevenLabs respeitar: '...' = pausa dramática longa; '.' '?' = pausa média; ',' ':' = curta.
narracao.txt (para colar na ElevenLabs) é gerado daqui: python3 tools/texto.py"""
FR = [
 'Gente, o ganso aqui de casa acha que é segurança.',
 'Passa o carteiro... ele grita.',
 'Cai uma folha... ele grita.',
 'Bate um vento... ele grita.',
 'E isso vem de longe: dizem que, em Roma, uns gansos acordaram os soldados quando o inimigo subiu de noite.',
 'Os cachorros?... Dormiram.',
 'O seu também é desses?',
]
VOICE_OFFSET = 0.5   # a voz entra logo depois do grasnado do quadro 0
TEXT = ' '.join(FR)
if __name__ == '__main__':
    import os
    P = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    open(P + '/narracao.txt', 'w').write(TEXT + '\n')
    print(len(TEXT), 'caracteres,', len(TEXT.split()), 'palavras')

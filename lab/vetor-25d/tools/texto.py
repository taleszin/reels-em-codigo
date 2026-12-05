"""Texto final da narração (fonte única). Cada item = uma frase; o índice é usado em src/scene.js.
narracao.txt (para colar na ElevenLabs) é gerado daqui: python3 tools/texto.py"""
FR = [
 'Formiga não anda em fila à toa. Ela segue um cheiro.',
 'A que acha comida volta pro ninho marcando o chão com feromônio.',
 'As outras seguem com as antenas, e cada uma reforça o rastro.',
 'Já seguiu uma fila dessas até o fim?',
]
TEXT = ' '.join(FR)
if __name__ == '__main__':
    import os
    P = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    open(P + '/narracao.txt', 'w').write(TEXT + '\n')
    print(len(TEXT), 'caracteres,', len(TEXT.split()), 'palavras')

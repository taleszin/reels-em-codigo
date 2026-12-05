"""Texto final da narração (fonte única). Cada item = uma frase. narracao.txt sai daqui: python3 tools/texto.py"""
FR = [
 'Vaga-lume pisca pra paquerar.',
 'O macho voa piscando num ritmo que só a espécie dele usa.',
 'A fêmea fica no mato e, se reconhece o código, responde no tempo certo.',
 'Aí ele desce até ela.',
 'Já viu vaga-lume no seu quintal?',
]
TEXT = ' '.join(FR)
if __name__ == '__main__':
    import os
    P = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    open(P + '/narracao.txt', 'w').write(TEXT + '\n')
    print(len(TEXT), 'caracteres,', len(TEXT.split()), 'palavras')

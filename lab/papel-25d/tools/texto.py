"""Texto final da narração (fonte única). Cada item = uma frase = um plano em src/scene.js.
narracao.txt (para colar na ElevenLabs) é gerado daqui: python3 tools/texto.py"""
FR = [
 'A lagartixa solta o próprio rabo pra fugir.',
 'E o rabo fica se mexendo no chão, distraindo quem ia pegar ela.',
 'Depois ele cresce de novo, mas diferente: sem ossinhos, só um tubo de cartilagem.',
 'Já viu um rabo desses pulando aí?',
]
TEXT = ' '.join(FR)
if __name__ == '__main__':
    import os
    P = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    open(P + '/narracao.txt', 'w').write(TEXT + '\n')
    print(len(TEXT), 'caracteres,', len(TEXT.split()), 'palavras')

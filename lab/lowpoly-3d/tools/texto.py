"""Texto final da narração (fonte única). Cada item = uma frase; o índice é usado pelos planos em src/scene.js.
narracao.txt (para colar na ElevenLabs) é gerado daqui: python3 tools/texto.py"""
FR = [
 'O sapo usa os olhos pra engolir.',
 'Quando pega um inseto, os olhos afundam pra dentro da boca.',
 'Lá dentro, eles empurram a comida pra garganta.',
 'Sem esse empurrão, ele precisa engolir quase o dobro de vezes.',
 'Já viu um sapo fazendo essa cara?',
]
TEXT = ' '.join(FR)
if __name__ == '__main__':
    import os
    P = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    open(P + '/narracao.txt', 'w').write(TEXT + '\n')
    print(len(TEXT), 'caracteres,', len(TEXT.split()), 'palavras')

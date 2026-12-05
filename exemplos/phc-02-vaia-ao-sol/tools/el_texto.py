# texto final da versão ElevenLabs (frase i = mesmo papel nos planos da versão Piper; 0–1 = gancho novo)
FR = [
 "Uma multidão em Fortaleza já vaiou o sol.",
 "Parece lenda, mas saiu no jornal. E o final é a melhor parte.",
 "Era trinta de janeiro de mil novecentos e quarenta e dois, e o dia amanheceu chovendo.",
 "No Ceará, chuva é boa notícia.",
 "Naquele mês, os jornais festejavam o inverno, a estação das chuvas.",
 "Na Praça do Ferreira, muita gente olhava para o céu.",
 "O sol tentou aparecer.",
 "Uma vez.",
 "Outra vez.",
 "E as nuvens voltavam.",
 "Até que ele venceu as nuvens, e brilhou.",
 "E a praça respondeu,",
 "com uma vaia.",
 "Um repórter do jornal O Povo passava por ali.",
 "No mesmo dia, chamou a multidão de alegres circunstantes.",
 "E o sol?",
 "Não foi embora.",
 "Quem foi embora foi a multidão.",
 "E é por isso que, até hoje, Fortaleza é lembrada como a cidade que vaiou o sol.",
 "E na sua cidade, qual é a história que todo mundo conta?",
 "Conte pra gente nos comentários.",
 "Portal da História do Ceará.",
]
TEXT = ' '.join(FR)
VOICE = 'EIkHVdkuarjkYUyMnoes'  # Nelton (pt-BR), voz de biblioteca da ElevenLabs
MODEL = 'eleven_multilingual_v2'
SETTINGS = {'stability': 0.5, 'similarity_boost': 0.75, 'style': 0.1, 'use_speaker_boost': True}
if __name__ == '__main__':
    print('caracteres:', len(TEXT), 'palavras:', len(TEXT.split()))

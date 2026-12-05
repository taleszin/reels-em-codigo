# texto da narração (ElevenLabs), v3: sem explosão nem 'morte' na fala; CTA abre com Pirambu. Frase i = papel fixo nos planos (scene.js usa os índices).
FR = [
 "Tem uma rua no Pirambu que o pessoal chama de Rua do Avião.",
 "E o nome não é à toa.",
 "No sábado, vinte de outubro de mil novecentos e setenta e três, Fortaleza inaugurava a Avenida Leste-Oeste.",
 "Tinha ministro, governador e prefeito no palanque, e o bairro inteiro na rua pra ver a festa.",
 "Pra abrir a solenidade, quatro jatos Xavante da Base Aérea faziam acrobacias por cima das casas.",
 "Eram dez e vinte da manhã,",
 "quando um deles saiu da formação",
 "e caiu sobre as casas da Rua Gomes Parente.",
 "O fogo tomou conta das casas.",
 "Tinha tanta gente e tanto carro em volta que o socorro quase não conseguia passar.",
 "Os jornais de segunda-feira contaram treze vítimas.",
 "Numa das casas, uma família inteira se foi: o pai, a mãe e os quatro filhos.",
 "O piloto também não sobreviveu.",
 "Era um tenente novo, casado fazia seis meses.",
 "A inauguração foi suspensa ali mesmo.",
 "Hoje muita gente passa pela Leste-Oeste sem conhecer essa história. No Pirambu, ninguém esqueceu, e a Gomes Parente ficou conhecida como a Rua do Avião.",
 "Essas páginas de jornal são do arquivo do Pirambu Pensante.",
 "Se você é do Pirambu, pergunta pra alguém mais velho da sua família onde estava naquele sábado de manhã, e conta aqui nos comentários o que ouviu.",
 "E segue o Portal da História do Ceará pra não perder a próxima.",
]
TEXT = ' '.join(FR)
if __name__ == '__main__':
    print('caracteres:', len(TEXT), 'palavras:', len(TEXT.split()))
    print(TEXT)

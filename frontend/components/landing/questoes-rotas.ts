/* Cinco questões reais do banco, cada uma resolvida por três caminhos. Gabaritos refeitos à mão em 12/2026. */
export interface Passo {
  nome: string;
  /** A pergunta que a ajuda faria neste ponto. */
  pergunta: string;
  conta: string;
}
export interface QuestaoComRotas {
  id: number;
  fonte: string;
  enunciado: string;
  resposta: string;
  /** Aprender, concurso, curiosidade. */
  rotas: [Passo[], Passo[], Passo[]];
}

export const QUESTOES_COM_ROTAS: QuestaoComRotas[] = [
  {
    id: 610,
    fonte: "Colégio Naval 2019",
    enunciado: "O número '$E$' é obtido pela expressão formada pela soma de todas as potências naturais do número $2$, desde $0$ até $2019$, ou seja, $E = 2^0 + 2^1 + 2^2 + 2^3 + 2^4 + \\dots + 2^{2018} + 2^{2019}$. O resto da divisão de '$E$' por $7$ é:",
    resposta: "$1$",
    rotas: [
      [
        { nome: "Os primeiros restos", pergunta: "Quais são os restos de 1, 2, 4, 8 e 16 na divisão por 7?", conta: "Os restos de $2^0, 2^1, 2^2, 2^3, \\dots$ são $1, 2, 4, 1, 2, 4, \\dots$" },
        { nome: "Por que repete", pergunta: "Por que a lista volta ao começo depois de três?", conta: "Como $2^3 = 8 = 7 + 1$, multiplicar por $8$ não muda o resto." },
        { nome: "Grupos de três", pergunta: "Quanto somam três restos seguidos?", conta: "$1 + 2 + 4 = 7$. Cada grupo de três some na divisão." },
        { nome: "O que sobra", pergunta: "De 0 até 2019 são quantos termos? Quantos grupos de três cabem?", conta: "São $2020 = 3 \\cdot 673 + 1$ termos. Sobra um, com resto $1$." },
      ],
      [
        { nome: "Soma da PG", pergunta: "Que progressão é essa, e quanto dá a soma dela?", conta: "$E = 2^{2020} - 1$" },
        { nome: "Potência que vira 1", pergunta: "Qual é a menor potência de 2 que deixa resto 1 por 7?", conta: "$2^3 \\equiv 1 \\pmod 7$" },
        { nome: "Reduza o expoente", pergunta: "O que sobra quando você divide 2020 por 3?", conta: "$2020 = 3 \\cdot 673 + 1$, então $E \\equiv 2^1 - 1 = 1$" },
      ],
      [
        { nome: "Escreva em binário", pergunta: "Como fica, em binário, uma soma de potências de 2 seguidas?", conta: "Em binário, $E$ é $111\\dots1$, com $2020$ algarismos." },
        { nome: "O 7 também é só 1", pergunta: "E o 7, como fica em binário?", conta: "$7 = 111_2$. O número $E$ é feito de pedaços de $7$." },
        { nome: "Corte de três em três", pergunta: "Corte os 2020 algarismos em blocos de três, da direita para a esquerda. O que sobra?", conta: "São $673$ blocos $111$ e um $1$ sozinho na frente." },
        { nome: "Prova dos noves, com 7", pergunta: "Por que somar os blocos conserva o resto? Compare com a prova dos noves.", conta: "Na base $8$, somar algarismos conserva o resto por $7$. Fica $673 \\cdot 7 + 1$, e o resto é $1$." },
      ],
    ],
  },
  {
    id: 2223,
    fonte: "EsPCEx 2023",
    enunciado: "Qual o valor da soma das raízes da equação $(x^2 + 2) + 2 + \\frac{4}{x^2 + 2} + \\frac{8}{(x^2 + 2)^2} + \\dots = 8$ ?",
    resposta: "$0$",
    rotas: [
      [
        { nome: "Ache o padrão", pergunta: "De um termo para o outro, por quanto se multiplica?", conta: "Com $a = x^2 + 2$, os termos formam uma PG de razão $\\frac{2}{a}$." },
        { nome: "Some a PG inteira", pergunta: "Se a razão fica entre menos 1 e 1, a soma infinita tem valor. Qual?", conta: "$S = \\frac{a}{1 - \\frac{2}{a}} = \\frac{a^2}{a - 2}$" },
        { nome: "Iguale a 8", pergunta: "Que equação aparece quando a soma vale 8?", conta: "$a^2 - 8a + 16 = 0$, então $a = 4$." },
        { nome: "Volte ao x", pergunta: "Com o valor de a, quantos valores de x aparecem?", conta: "$x^2 = 2$, então $x = \\pm\\sqrt{2}$ e a soma é $0$." },
      ],
      [
        { nome: "Só existe x²", pergunta: "Em que lugar o x aparece sem estar ao quadrado?", conta: "O $x$ só aparece como $x^2$." },
        { nome: "Raízes aos pares", pergunta: "Se um número é raiz, o que dizer do oposto dele?", conta: "Se $r$ é raiz, $-r$ também é. Cada par soma $0$." },
        { nome: "Garanta que existe", pergunta: "Falta só garantir que há uma raiz. Que valor de x² dá para testar?", conta: "Com $x^2 = 2$: $4 + 2 + 1 + \\dots = 8$. Existe, e a soma é $0$." },
      ],
      [
        { nome: "Troque o 8 por S", pergunta: "E se 8 fosse outro número? Chame a soma de S.", conta: "Com $a = x^2 + 2$, a soma vira $S(a) = \\frac{a^2}{a - 2}$." },
        { nome: "Desenhe a curva", pergunta: "Quando a cresce, a soma cresce sempre?", conta: "Perto de $a = 2$ ela explode, e longe também cresce. No meio há um fundo." },
        { nome: "Ache o fundo", pergunta: "Qual é o menor valor que essa soma alcança?", conta: "$S - 8 = \\frac{(a-4)^2}{a-2} \\ge 0$. O fundo é $8$, em $a = 4$." },
        { nome: "A escolha da banca", pergunta: "Por que a banca escolheu justamente o 8?", conta: "No fundo só cabe um $a$. Sobra $x = \\pm\\sqrt{2}$, com soma $0$." },
      ],
    ],
  },
  {
    id: 713,
    fonte: "EEAR 2017",
    enunciado: "Ao somar o número de diagonais e o número de lados de um dodecágono obtém-se",
    resposta: "$66$",
    rotas: [
      [
        { nome: "Um vértice só", pergunta: "Parado em um vértice, para quantos outros dá para traçar uma diagonal?", conta: "De cada vértice saem $12 - 3 = 9$ diagonais. Ele mesmo e os dois vizinhos não contam." },
        { nome: "Todos os vértices", pergunta: "São 12 vértices. O que acontece se você só multiplicar?", conta: "$12 \\cdot 9 = 108$, mas cada diagonal entrou pelas duas pontas." },
        { nome: "Metade", pergunta: "Quantas vezes cada diagonal entrou na conta?", conta: "$108 \\div 2 = 54$ diagonais." },
        { nome: "Junte os lados", pergunta: "O enunciado pede só as diagonais?", conta: "$54 + 12 = 66$" },
      ],
      [
        { nome: "Fórmula das diagonais", pergunta: "Qual é a fórmula das diagonais de um polígono de n lados?", conta: "$d = \\frac{n(n-3)}{2}$" },
        { nome: "Troque o n", pergunta: "Um dodecágono tem quantos lados?", conta: "$d = \\frac{12 \\cdot 9}{2} = 54$" },
        { nome: "Releia a pergunta", pergunta: "Antes de marcar, veja o que o enunciado pede. O que falta?", conta: "$54 + 12 = 66$" },
      ],
      [
        { nome: "Esqueça o polígono", pergunta: "E se só existissem 12 pontos, sem lado nem diagonal?", conta: "Todo lado e toda diagonal ligam dois dos $12$ pontos." },
        { nome: "Todo par serve", pergunta: "Existe algum par de pontos que não seja lado nem diagonal?", conta: "Cada par é um lado ou uma diagonal, nunca os dois." },
        { nome: "Conte os pares", pergunta: "De quantos jeitos se escolhem 2 pontos entre 12?", conta: "$\\binom{12}{2} = 66$, sem separar nada." },
        { nome: "O mesmo problema", pergunta: "Em uma festa com 12 pessoas, quantos apertos de mão acontecem?", conta: "É a conta dos apertos de mão em uma festa com $12$ pessoas." },
      ],
    ],
  },
  {
    id: 2680,
    fonte: "IME 2018",
    enunciado: "Os ângulos $\\theta_1, \\theta_2, \\theta_3, \\dots, \\theta_{100}$ são os termos de uma progressão aritmética na qual $\\theta_{11} + \\theta_{26} + \\theta_{75} + \\theta_{90} = \\frac{\\pi}{4}$. O valor de $\\text{sen}\\left(\\sum_{i=1}^{100} \\theta_i\\right)$ é:",
    resposta: "$\\frac{\\sqrt{2}}{2}$",
    rotas: [
      [
        { nome: "Some os índices", pergunta: "Some 11 com 90 e 26 com 75. O que aparece?", conta: "$11 + 90 = 26 + 75 = 101$, igual a $1 + 100$." },
        { nome: "Pares iguais", pergunta: "Em uma PA, o que acontece com termos à mesma distância das pontas?", conta: "Esses pares têm a mesma soma que $\\theta_1 + \\theta_{100}$." },
        { nome: "Quanto vale um par", pergunta: "Dois pares iguais somam π/4. Quanto vale cada um?", conta: "Cada par vale $\\frac{\\pi}{8}$." },
        { nome: "Todos os pares", pergunta: "Cem termos formam quantos pares? Onde a soma para no círculo?", conta: "$50 \\cdot \\frac{\\pi}{8} = 6\\pi + \\frac{\\pi}{4}$, com seno $\\frac{\\sqrt{2}}{2}$." },
      ],
      [
        { nome: "Todos iguais", pergunta: "E se a razão fosse zero? Ainda seria uma PA.", conta: "Com razão $0$, os quatro termos dão $\\theta = \\frac{\\pi}{16}$." },
        { nome: "Some os cem", pergunta: "Cem ângulos iguais. Qual é a soma?", conta: "$100 \\cdot \\frac{\\pi}{16} = \\frac{25\\pi}{4}$" },
        { nome: "Tire as voltas", pergunta: "Quantas voltas inteiras cabem nessa soma?", conta: "$\\frac{25\\pi}{4} - 6\\pi = \\frac{\\pi}{4}$, com seno $\\frac{\\sqrt{2}}{2}$." },
      ],
      [
        { nome: "A média manda", pergunta: "Em uma PA, a média dos termos é a média de quais dois?", conta: "Na PA, a média de todos é a média das pontas." },
        { nome: "O centro dos índices", pergunta: "Qual é a média de 11, 26, 75 e 90?", conta: "Dá $50{,}5$, o centro exato de $1$ a $100$." },
        { nome: "Do pedaço ao todo", pergunta: "A média desses quatro termos diz algo sobre os cem?", conta: "A média dos quatro é a média dos cem: $\\frac{\\pi}{16}$." },
        { nome: "Enrole no círculo", pergunta: "Quantas voltas a soma dá antes de parar?", conta: "$\\frac{25\\pi}{4}$ dá três voltas e para em $\\frac{\\pi}{4}$: seno $\\frac{\\sqrt{2}}{2}$." },
      ],
    ],
  },
  {
    id: 1677,
    fonte: "EPCAR 2024",
    enunciado: "Seja $P$ a soma das raízes de $f(x) = ax^2 + bx + c$ e $S$ a soma das raízes de $f(x - 1)$. Então, a diferença $S - P$ é igual a:",
    resposta: "$2$",
    rotas: [
      [
        { nome: "Veja o gráfico andar", pergunta: "O gráfico de f(x − 1) é o de f andando para que lado?", conta: "O gráfico anda $1$ para a direita, sem mudar de forma." },
        { nome: "Siga uma raiz", pergunta: "Se r zera f, que número zera f(x − 1)?", conta: "De $x - 1 = r$ vem a raiz nova: $r + 1$." },
        { nome: "Siga as duas", pergunta: "São duas raízes andando. E a soma?", conta: "$S = (r_1 + 1) + (r_2 + 1) = P + 2$" },
        { nome: "Compare", pergunta: "O enunciado quer S, P ou a distância entre os dois?", conta: "$S - P = 2$, para quaisquer $a$, $b$ e $c$." },
      ],
      [
        { nome: "A parábola mais fácil", pergunta: "A resposta não depende de a, b e c. Qual é a parábola mais simples?", conta: "Vale para toda parábola. Teste $f(x) = x^2$: $P = 0$." },
        { nome: "Desloque", pergunta: "Quais são as raízes de (x − 1)²?", conta: "$(x-1)^2$ tem raízes $1$ e $1$: $S = 2$." },
        { nome: "Subtraia", pergunta: "S menos P, nessa ordem. Quanto fica?", conta: "$S - P = 2 - 0 = 2$" },
      ],
      [
        { nome: "Olhe o meio", pergunta: "Onde fica o ponto médio das raízes no gráfico?", conta: "O meio das raízes é o eixo da parábola, e $P$ é o dobro dele." },
        { nome: "Empurre o eixo", pergunta: "Se o gráfico anda 1, quanto anda o eixo?", conta: "O eixo anda $1$, então a soma anda $2$." },
        { nome: "Aumente o grau", pergunta: "E se fosse uma função de grau 3?", conta: "Com três raízes, a soma andaria $3$." },
        { nome: "Regra geral", pergunta: "Grau n e deslocamento k: quanto anda a soma?", conta: "A soma anda $n \\cdot k$. Aqui, $2 \\cdot 1 = 2$." },
      ],
    ],
  },
];

import type { LemaVitrine } from "./dados";

export interface No {
  x: number;
  y: number;
  nome: string;
  /** Onde o nome fica, sempre fora do caminho dos traços. O padrão é à direita. */
  lado?: "esquerda" | "cima" | "cimaDireita" | "cimaEsquerda" | "baixo";
  lema?: LemaVitrine;
}
export interface Constelacao {
  pergunta: string;
  nos: [No, No, No, No];
  dicas: [string, string, string, string];
  resposta: number;
  erros: Record<number, string>;
}

type Lugar = Omit<No, "nome" | "lema">;
/* Quatro desenhos. Em todos, o traço nunca passa por cima de um nome. */
const SOBE: Lugar[] = [{ x: 0.3, y: 0.58 }, { x: 0.41, y: 0.33, lado: "cima" }, { x: 0.63, y: 0.42, lado: "cimaDireita" }, { x: 0.72, y: 0.7, lado: "esquerda" }];
const VOLTA: Lugar[] = [{ x: 0.66, y: 0.27, lado: "cima" }, { x: 0.36, y: 0.36, lado: "cimaEsquerda" }, { x: 0.52, y: 0.56 }, { x: 0.33, y: 0.74 }];
const DESCE: Lugar[] = [{ x: 0.33, y: 0.3, lado: "cima" }, { x: 0.66, y: 0.3, lado: "cima" }, { x: 0.46, y: 0.55, lado: "esquerda" }, { x: 0.6, y: 0.77 }];
const VALE: Lugar[] = [{ x: 0.3, y: 0.38, lado: "cima" }, { x: 0.41, y: 0.68, lado: "baixo" }, { x: 0.52, y: 0.52 }, { x: 0.71, y: 0.28, lado: "cima" }];

const comeco = (deOnde: string) => `Cada ponto do mapa é um lema, um resultado pronto. Comece ${deOnde}: toque no ponto que pulsa.`;

const montar = (lugares: Lugar[], dados: string, um: LemaVitrine, dois: LemaVitrine): Constelacao["nos"] => [
  { ...lugares[0], nome: dados },
  { ...lugares[1], nome: um[0], lema: um },
  { ...lugares[2], nome: dois[0], lema: dois },
  { ...lugares[3], nome: "Sua conta" },
];

/* Uma questão por matéria, escritas para o mapa. O aluno liga os dados a dois lemas e faz a última conta. */
export const CONSTELACOES: Constelacao[] = [
  {
    pergunta: "Um triângulo tem lados 13, 14 e 15. Qual é o raio do círculo inscrito?",
    nos: montar(
      SOBE,
      "13, 14 e 15",
      ["Fórmula de Heron", "Geometria Plana", "Quando você conhece os três lados do triângulo.", "$$A = \\sqrt{p(p-a)(p-b)(p-c)}$$", "A área sai só dos lados e do semiperímetro p."],
      ["Área pelo raio inscrito", "Geometria Plana", "Quando aparece o círculo que toca os três lados.", "$$A = p \\cdot r$$", "Ligue o centro do círculo aos vértices: são três triângulos de altura r."],
    ),
    dicas: [
      comeco("pelos dados"),
      "Só com os três lados já sai uma medida do triângulo inteiro. Qual?",
      "A mesma área também se escreve usando o raio. Como?",
      "Duas formas para a mesma área. O último traço é seu.",
    ],
    resposta: 4,
    erros: {
      2: "Você dividiu por 42? Esse é o perímetro inteiro. O que é o p da fórmula?",
      8: "Deu o dobro. Confira se a área entrou inteira ou se sobrou um 2.",
      84: "84 é a área. Falta usar essa área para achar o raio.",
      21: "21 é o semiperímetro. Ele entra na conta, mas não é o raio.",
    },
  },
  {
    pergunta: "Um preço subiu 25%. Que desconto, em %, faz ele voltar ao valor de antes?",
    nos: montar(
      DESCE,
      "Subiu 25%",
      ["Aumento percentual", "Matemática Básica", "Quando um valor sobe uma porcentagem dele mesmo.", "$$V_{\\text{novo}} = V\\left(1 + \\frac{p}{100}\\right)$$", "O valor antigo continua ali, e soma-se a parte que subiu.", "LEMA-2797"],
      ["Desconto percentual", "Matemática Básica", "Quando um valor cai uma porcentagem dele mesmo.", "$$V_{\\text{novo}} = V\\left(1 - \\frac{p}{100}\\right)$$", "Do valor inteiro, tira-se a parte que caiu.", "LEMA-2798"],
    ),
    dicas: [
      comeco("pelo dado"),
      "Subir 25% é multiplicar o preço por quanto?",
      "O desconto age sobre o preço novo. Por quanto ele precisa multiplicar para desfazer o aumento?",
      "Os dois fatores, multiplicados, têm que dar 1. O último traço é seu.",
    ],
    resposta: 20,
    erros: {
      25: "25% do preço novo é mais que 25% do antigo. Teste com R$ 100.",
      80: "80% é o que sobra do preço. De quanto foi o desconto?",
      0.2: "A taxa está certa. Escreva em porcentagem.",
      0.8: "0,8 é o fator que desfaz o aumento. Que desconto ele representa?",
      75: "75% é o que sobra depois de tirar 25%. Teste com R$ 100: volta?",
    },
  },
  {
    pergunta: "As raízes de x³ − 6x² + 11x − 6 são a, b e c. Quanto vale a² + b² + c²?",
    nos: montar(
      VOLTA,
      "6, 11 e 6",
      ["Relações de Girard", "Polinômios e Complexos", "Quando você precisa da soma ou do produto das raízes, sem achar cada uma.", "$$a + b + c = 6, \\quad ab + bc + ca = 11$$", "Abra (x − a)(x − b)(x − c) e compare os coeficientes."],
      ["Quadrado da soma de três termos", "Álgebra", "Quando você tem a soma e quer a soma dos quadrados.", "$$(a+b+c)^2 = a^2+b^2+c^2+2(ab+bc+ca)$$", "Multiplique a soma por ela mesma e junte os termos iguais."],
    ),
    dicas: [
      comeco("pelos coeficientes"),
      "Dá para saber a soma das raízes sem achar nenhuma. Como?",
      "Eleve essa soma ao quadrado. O que aparece além dos quadrados?",
      "O que sobrou também está nos coeficientes. O último traço é seu.",
    ],
    resposta: 14,
    erros: {
      36: "Esse é o quadrado da soma. O que sobra nele além de a², b² e c²?",
      25: "Você tirou ab + bc + ca uma vez. Quantas vezes eles aparecem no quadrado?",
      58: "O sinal trocou. O que sobra sai ou entra?",
    },
  },
  {
    pergunta: "Com 4 homens e 3 mulheres, quantas comissões de 3 pessoas têm pelo menos uma mulher?",
    nos: montar(
      VALE,
      "4 e 3",
      ["Contar o contrário", "Probabilidade e Combinatória", "Quando a pergunta traz “pelo menos um” e os casos são muitos.", "$$n(A) = n(U) - n(\\overline{A})$$", "Todo caso ou serve ou não serve. Tire do total os que não servem."],
      ["Combinação simples", "Probabilidade e Combinatória", "Quando você escolhe um grupo e a ordem não importa.", "$$C_{n,k} = \\frac{n!}{k!\\,(n-k)!}$$", "Conte as filas e divida pelas trocas de lugar dentro do grupo."],
    ),
    dicas: [
      comeco("pelos dados"),
      "Pelo menos uma mulher: são vários casos. Qual é o único caso que não serve?",
      "Falta contar as comissões todas e as só de homens. A ordem das pessoas importa?",
      "Todas menos as que não servem. O último traço é seu.",
    ],
    resposta: 31,
    erros: {
      35: "35 são todas as comissões. Quais delas não servem?",
      4: "4 são as comissões só de homens. O que fazer com elas?",
      39: "Você somou as que não servem. Elas entram ou saem?",
      45: "Fixar uma mulher e completar conta a mesma comissão mais de uma vez.",
      186: "Aqui a ordem entrou na conta. Ana, Bia e Caio são a mesma comissão que Caio, Ana e Bia.",
    },
  },
  {
    pergunta: "Se sen x + cos x = 1,2, quanto vale sen 2x?",
    nos: montar(
      SOBE,
      "Soma 1,2",
      ["Relação fundamental", "Trigonometria", "Quando aparecem seno e cosseno do mesmo ângulo ao quadrado.", "$$\\operatorname{sen}^2 x + \\cos^2 x = 1$$", "É o teorema de Pitágoras no círculo de raio 1."],
      ["Seno do arco duplo", "Trigonometria", "Quando você tem o produto de seno por cosseno, ou quer o ângulo dobrado.", "$$\\operatorname{sen} 2x = 2 \\operatorname{sen} x \\cos x$$", "É o seno da soma, com os dois ângulos iguais.", "LEMA-2211"],
    ),
    dicas: [
      comeco("pelo dado"),
      "Eleve a soma ao quadrado. Que parte dela você já sabe quanto vale?",
      "Sobrou duas vezes o seno vezes o cosseno. Isso tem nome. Qual?",
      "Tire o que você já conhece do quadrado da soma. O último traço é seu.",
    ],
    resposta: 0.44,
    erros: {
      1.44: "1,44 é o quadrado da soma. O que ele tem além do sen 2x?",
      0.22: "Esse é o seno vezes o cosseno. Falta o 2 do arco duplo.",
      2.4: "Dobrar a soma não dobra o ângulo. Experimente elevar ao quadrado.",
      2.44: "O 1 da relação fundamental entra ou sai?",
    },
  },
  {
    pergunta: "Qual é o último algarismo de 7²⁰²⁶?",
    nos: montar(
      DESCE,
      "7 e 2026",
      ["Potências que se repetem", "Teoria dos Números", "Quando você só precisa do resto de uma potência enorme.", "$$7^4 = 2401 \\equiv 1 \\pmod{10}$$", "Quando uma potência termina em 1, a lista de finais volta ao começo."],
      ["Divisão com resto", "Teoria dos Números", "Quando algo se repete e você quer saber em que ponto da volta parou.", "$$n = 4q + r, \\quad 0 \\le r < 4$$", "Cada volta completa não muda o final. Só o resto importa."],
    ),
    dicas: [
      comeco("pelos dados"),
      "Escreva os finais de 7, 7², 7³ e 7⁴. O que acontece depois?",
      "Os finais dão uma volta a cada quatro. Em que ponto da volta está o 2026?",
      "Já dá para trocar 2026 por um expoente pequeno. O último traço é seu.",
    ],
    resposta: 9,
    erros: {
      7: "7 é o primeiro da lista. Qual é o resto de 2026 por 4?",
      3: "3 é o terceiro da lista. Confira o resto de 2026 por 4.",
      1: "Daria 1 se 2026 fosse múltiplo de 4. É?",
      49: "7² é 49, e a pergunta quer só o último algarismo.",
      2: "2 é o resto. Ele vai no expoente do 7.",
    },
  },
  {
    pergunta: "Uma circunferência de centro (5, 5) toca a reta 3x + 4y − 10 = 0 em um só ponto. Qual é o raio?",
    nos: montar(
      VOLTA,
      "Centro e reta",
      ["Raio no ponto de tangência", "Geometria Plana", "Quando uma reta toca a circunferência em um ponto só.", "$$r = d(C, t)$$", "O raio até o ponto de contato é perpendicular à reta, e por isso é a menor distância."],
      ["Distância de ponto a reta", "Geometria Analítica", "Quando você tem um ponto e a equação de uma reta.", "$$d = \\frac{|a x_0 + b y_0 + c|}{\\sqrt{a^2 + b^2}}$$", "Mede o caminho perpendicular do ponto até a reta.", "LEMA-1954"],
    ),
    dicas: [
      comeco("pelos dados"),
      "A reta só encosta na circunferência. Que distância é igual ao raio?",
      "Você tem o centro e a equação da reta. Como medir de um até a outra?",
      "É só trocar os números. O último traço é seu.",
    ],
    resposta: 5,
    erros: {
      25: "25 é a parte de cima da fração. Por quanto ela é dividida?",
      1: "Você dividiu por 3² + 4²? Falta uma raiz embaixo.",
      7: "Confira o −10 da reta: ele também entra na conta.",
      9: "O 10 entra com o sinal dele. Confira.",
    },
  },
  {
    pergunta: "Um retângulo tem perímetro 40. Qual é a maior área que ele pode ter?",
    nos: montar(
      VALE,
      "Perímetro 40",
      ["Perímetro do retângulo", "Geometria Plana", "Quando você quer escrever um lado a partir do outro.", "$$a + b = \\frac{P}{2}$$", "O contorno passa duas vezes por cada medida."],
      ["Vértice da parábola", "Funções", "Quando você procura o maior ou o menor valor de uma função do segundo grau.", "$$x_v = -\\frac{b}{2a}$$", "A parábola é simétrica, e o topo fica no meio das duas raízes."],
    ),
    dicas: [
      comeco("pelo dado"),
      "Se um lado mede x, quanto mede o outro?",
      "A área virou uma função do segundo grau. Onde fica o topo dela?",
      "Com o lado que dá o topo, falta a área. O último traço é seu.",
    ],
    resposta: 100,
    erros: {
      10: "10 é o lado que dá a maior área. E a área?",
      400: "20 é a soma dos dois lados, não cada um.",
      1600: "40 é o contorno inteiro. Quanto sobra para cada lado?",
      96: "96 dá, com 12 e 8. Dá para crescer mais?",
      99: "99 dá, com 11 e 9. Falta pouco.",
      75: "75 dá, com 15 e 5. Aproxime os lados e veja o que acontece.",
    },
  },
  {
    pergunta: "Qual é a inclinação da reta tangente à curva y = x² · ln x no ponto em que x = 1?",
    nos: montar(
      SOBE,
      "x² · ln x",
      ["Regra do produto", "Cálculo", "Quando duas funções estão multiplicadas.", "$$(fg)' = f'g + fg'$$", "Cada fator muda enquanto o outro espera, e as duas mudanças se somam.", "LEMA-2762"],
      ["Derivada de ln x", "Cálculo", "Quando o logaritmo natural aparece dentro da derivada.", "$$\\frac{d}{dx}(\\ln x) = \\frac{1}{x}$$", "Quanto maior o x, mais devagar o logaritmo cresce.", "LEMA-2067"],
    ),
    dicas: [
      comeco("pela função"),
      "São duas funções multiplicadas. Como se deriva um produto?",
      "Falta a derivada de um dos fatores. Qual é a de ln x?",
      "Junte as duas parcelas e ponha x = 1. O último traço é seu.",
    ],
    resposta: 1,
    erros: {
      0: "ln 1 é 0, mas isso só apaga uma das duas parcelas.",
      2: "2 é a derivada de x² em x = 1. E o ln x, que também muda?",
      3: "Quanto vale ln 1? Isso apaga uma das parcelas.",
    },
  },
  {
    pergunta: "Quanto vale log₂ 3 · log₃ 8?",
    nos: montar(
      DESCE,
      "Bases 2 e 3",
      ["Mudança de base", "Álgebra", "Quando os logaritmos têm bases diferentes.", "$$\\log_a x = \\frac{\\log_b x}{\\log_b a}$$", "Escreva x como potência de a e tire o logaritmo dos dois lados.", "LEMA-2179"],
      ["Logaritmo da potência", "Álgebra", "Quando o número de dentro é uma potência.", "$$\\log_a (x^r) = r \\log_a x$$", "Multiplicar r vezes por dentro é somar r vezes por fora.", "LEMA-2178"],
    ),
    dicas: [
      comeco("pelas bases"),
      "As bases são diferentes. Como escrever log₃ 8 usando só a base 2?",
      "O log₂ 3 some com o de baixo. O que dizer do 8, em base 2?",
      "Sobrou um logaritmo só. O último traço é seu.",
    ],
    resposta: 3,
    erros: {
      8: "8 é o número de dentro. A que potência o 2 vira 8?",
      24: "3 vezes 8 junta os números de dentro, e isso só vale para soma de logaritmos de mesma base.",
      4: "2 vezes 4 dá 8. Aqui a pergunta é outra: 2 elevado a quanto dá 8?",
    },
  },
  {
    pergunta: "A diagonal de um cubo mede 5√3 cm. Qual é o volume dele, em cm³?",
    nos: montar(
      VOLTA,
      "Diagonal 5√3",
      ["Diagonal do cubo", "Geometria Espacial", "Quando a medida atravessa o cubo de um vértice ao oposto.", "$$d = a\\sqrt{3}$$", "É Pitágoras duas vezes: na face e depois dentro do cubo.", "LEMA-2324"],
      ["Volume do cubo", "Geometria Espacial", "Quando você já sabe a aresta.", "$$V = a^3$$", "Empilhe camadas de a² cubinhos até a altura a.", "LEMA-2322"],
    ),
    dicas: [
      comeco("pelo dado"),
      "Que medida do cubo sai da diagonal?",
      "Com a aresta na mão, como se chega ao volume?",
      "Falta só elevar. O último traço é seu.",
    ],
    resposta: 125,
    erros: {
      5: "5 é a aresta. E o volume?",
      25: "25 é a área de uma face. Falta uma dimensão.",
      75: "75 é a diagonal ao quadrado. Primeiro ache a aresta.",
      150: "150 é a área das seis faces. A pergunta é o volume.",
      15: "Elevar ao cubo não é multiplicar por 3.",
    },
  },
  {
    pergunta: "A é uma matriz 3 × 3 com det A = 2. Quanto vale det(2A⁻¹)?",
    nos: montar(
      VALE,
      "det A = 2",
      ["Determinante da inversa", "Álgebra Linear", "Quando a matriz inversa aparece dentro do determinante.", "$$\\det(A^{-1}) = \\frac{1}{\\det A}$$", "A vezes a inversa dá a identidade, que tem determinante 1.", "LEMA-2713"],
      ["Número vezes matriz", "Álgebra Linear", "Quando um número multiplica a matriz inteira.", "$$\\det(kA) = k^n \\det A$$", "O número multiplica cada uma das n linhas, e sai uma vez de cada uma."],
    ),
    dicas: [
      comeco("pelo dado"),
      "Primeiro só a inversa. Qual é o determinante dela?",
      "O 2 multiplica a matriz inteira. Quantas vezes ele sai do determinante?",
      "Junte os dois resultados. O último traço é seu.",
    ],
    resposta: 4,
    erros: {
      1: "O 2 multiplica as três linhas, não uma só.",
      16: "16 seria det(2A). E a inversa?",
      0.5: "Esse é o determinante da inversa. Falta o 2 que multiplica a matriz.",
      8: "8 é o que sai do 2. Falta o determinante da inversa.",
    },
  },
];

const CHAVE = "lemmas-questao-do-mapa";

/** Cada visita abre a questão seguinte; só repete depois de passar por todas. Sem memória no navegador, vai no sorteio. */
export function proximaQuestao(guardada: string | null, total: number, sorteio = Math.random): number {
  const ultima = guardada === null || !/^\d+$/.test(guardada) ? -1 : Number(guardada);
  return ultima >= 0 && ultima < total ? (ultima + 1) % total : Math.floor(sorteio() * total);
}

export function abrirQuestao(): number {
  let guardada: string | null = null;
  try {
    guardada = localStorage.getItem(CHAVE);
  } catch {}
  const n = proximaQuestao(guardada, CONSTELACOES.length);
  try {
    localStorage.setItem(CHAVE, String(n));
  } catch {}
  return n;
}

/**
 * Retrato do banco em 23/12/2026, antes da nova classificação: [matéria, questões, ligadas a enchimento, sem lema].
 * Um lema conta como enchimento quando o título é um nome numerado, como "Padrão #103".
 * É uma medida com data, e por isso não vem do banco ao vivo.
 */
export const RETRATO: [string, number, number, number][] = [
  ["Geometria Plana", 4827, 3544, 1],
  ["Probabilidade e Combinatória", 4291, 3381, 0],
  ["Álgebra", 4021, 3053, 0],
  ["Teoria dos Números", 3464, 3234, 0],
  ["Polinômios e Complexos", 1321, 1197, 0],
  ["Funções", 1021, 748, 0],
  ["Trigonometria", 543, 389, 0],
  ["Cálculo", 529, 0, 219],
  ["Geometria Espacial", 471, 76, 1],
  ["Geometria Analítica", 440, 63, 0],
  ["Matemática Básica", 295, 185, 0],
  ["Álgebra Linear", 221, 1, 44],
];

const somar = (coluna: 1 | 2 | 3) => RETRATO.reduce((soma, linha) => soma + linha[coluna], 0);
export const TOTAL = somar(1);
export const ENCHIMENTO = somar(2);
export const SEM_LEMA = somar(3);

type Sugestoes = [nome: string, nota: number][];
export interface Partida {
  nome: string;
  /** nDCG@3 médio dos cinco avaliadores */
  texto: number;
  lemas: number;
  /** Nota média de 0 a 3 */
  peloTexto: Sugestoes;
  /** Só existe quando os lemas mudaram a lista */
  pelosLemas?: Sugestoes;
}

/** Piloto de questões próximas, de 24/11/2026: 8 partidas, 65 pares, duas pessoas e três IAs. */
export const PILOTO: Partida[] = [
  {
    nome: "Desigualdade com três raízes",
    texto: 0.92,
    lemas: 0.92,
    peloTexto: [["Desigualdade com soma de raízes", 2.5], ["Triângulo com ângulo dobrado", 0.0], ["Limites em várias variáveis", 0.2]],
  },
  {
    nome: "Hexágonos em pontos de grade",
    texto: 0.877,
    lemas: 0.877,
    peloTexto: [["Quatro estações no espaço", 1.2], ["Triângulos dentro do equilátero", 1.2], ["Ângulo entre retas na caixa", 1.4]],
  },
  {
    nome: "2013 números na circunferência",
    texto: 0.823,
    lemas: 0.823,
    peloTexto: [["Números nos vértices do cubo", 1.6], ["Desigualdade com soma de raízes", 1.5], ["Sistema com parâmetro k", 0.0]],
  },
  {
    nome: "Matrizes inversas",
    texto: 0.984,
    lemas: 0.984,
    peloTexto: [["Determinante por triangularização", 2.0], ["Bases de matrizes triangulares", 1.4], ["Sistema com parâmetro k", 1.6]],
  },
  {
    nome: "Subespaços do plano",
    texto: 0.985,
    lemas: 0.985,
    peloTexto: [["Subespaços do espaço", 2.8], ["Subespaço de matrizes", 2.6], ["Bases de matrizes triangulares", 1.4]],
  },
  {
    nome: "Planos tangentes pela origem",
    texto: 0.217,
    lemas: 0.878,
    peloTexto: [["Continuidade de duas funções", 0.6], ["Gradiente e derivada direcional", 1.4], ["Continuidade em um ponto", 0.6]],
    pelosLemas: [["Plano tangente pelo gradiente", 2.6], ["Regra da cadeia", 1.8], ["Diferencial e variação aproximada", 1.6]],
  },
  {
    nome: "Domínio em duas variáveis",
    texto: 1.0,
    lemas: 1.0,
    peloTexto: [["Domínio com raiz e logaritmo", 2.8], ["Domínio com módulo e raiz", 2.8], ["Imagem de funções", 1.8]],
  },
  {
    nome: "Continuidade em um ponto",
    texto: 0.933,
    lemas: 0.933,
    peloTexto: [["Continuidade de duas funções", 2.8], ["Derivadas na origem", 1.8], ["Limites e regra da cadeia", 2.0]],
  },
];

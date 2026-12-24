/**
 * Planos de estudo a partir de documentos oficiais: a grade de um curso ou o edital de uma prova.
 * Aqui nenhuma questão é classificada. Só ligamos cada item do documento às etiquetas (matéria, tópico e
 * subtópico) que a questão já tem no banco. Quando a classificação melhorar lá, o plano melhora junto.
 */

export interface Etiquetas {
  id: number;
  banca?: string | null;
  ano?: number | null;
  categoria_banca?: string | null;
  materia?: string | null;
  topico?: string | null;
  subtopico?: string | null;
}

interface Regra {
  /** Nomes de matéria aceitos. Sem isto, vale qualquer uma. */
  materias?: string[];
  /** Procurado em "tópico > subtópico", sem acento e em minúsculas. */
  texto?: RegExp;
  menos?: RegExp;
}

export interface Assunto {
  nome: string;
  ids: number[];
}

const semAcento = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

const serve = (q: Etiquetas, r: Regra) => {
  if (r.materias && !r.materias.includes(q.materia ?? "")) return false;
  const texto = semAcento(`${q.topico ?? ""} > ${q.subtopico ?? ""}`);
  return (!r.texto || r.texto.test(texto)) && !r.menos?.test(texto);
};

/** Cada questão entra no primeiro assunto que serve, então nenhuma é contada duas vezes. */
function repartir(questoes: Etiquetas[], regras: [string, Regra][]) {
  const assuntos: Assunto[] = regras.map(([nome]) => ({ nome, ids: [] }));
  const sobra: number[] = [];
  for (const q of questoes) {
    const i = regras.findIndex(([, r]) => serve(q, r));
    (i < 0 ? sobra : assuntos[i].ids).push(q.id);
  }
  return { assuntos, sobra };
}

const maisNovasAntes = (a: Etiquetas, b: Etiquetas) => (b.ano ?? 0) - (a.ano ?? 0) || a.id - b.id;

/* ---------- Edital da EEAR ---------- */

export const EDITAL_EEAR = {
  nome: "EEAR, Curso de Formação de Sargentos",
  documento: "Portaria DIRENS/1DCR nº 1.068, de 13 de maio de 2026 (CFS 2/2027), item 4 do conteúdo programático",
  prova: "22/11/2026",
};

const GEO = ["Geometria Plana"];
const ESPACO = ["Geometria Espacial"];
const ANALITICA = ["Geometria Analítica"];
const TRIGO = ["Trigonometria"];

/** A ordem importa: o mais específico vem antes. O bloco é o título que está no edital. */
const REGRAS_EEAR: [bloco: string, nome: string, regra: Regra][] = [
  ["Estatística", "Média, moda e mediana", { texto: /> .*(media|moda|mediana|tendencia central)/, menos: /potencia|pontos medios|ponto medio|geometrica/ }],
  ["Estatística", "Tabelas, gráficos e frequência", { texto: /estatistica/, menos: /dispersao|> estatistica$/ }],
  ["Trigonometria", "Leis dos senos e dos cossenos", { texto: /lei dos (co)?ssenos|lei dos senos/ }],
  ["Trigonometria", "Equações e inequações trigonométricas", { materias: TRIGO, texto: /equac/ }],
  ["Trigonometria", "Identidades, soma e arco duplo", { materias: TRIGO, texto: /identidade|relac|transformac/ }],
  ["Trigonometria", "Arcos, ciclo e funções trigonométricas", { materias: TRIGO }],
  ["Geometria analítica", "Circunferência", { materias: ANALITICA, texto: /circunferencia/ }],
  ["Geometria analítica", "Reta", { materias: ANALITICA, texto: /reta/ }],
  ["Geometria analítica", "Ponto, distância e baricentro", { materias: ANALITICA }],
  ["Geometria espacial", "Cilindro, cone e esfera", { materias: ESPACO, texto: /cilindro|cone|esfera|revolucao/ }],
  ["Geometria espacial", "Prisma e pirâmide", { materias: ESPACO, texto: /prisma|piramide|tetraedro|cubo/ }],
  ["Geometria espacial", "Poliedros", { materias: ESPACO }],
  ["Geometria plana", "Áreas", { materias: GEO, texto: /area/ }],
  ["Geometria plana", "Circunferência e círculo", { materias: GEO, texto: /circunferencia|potencia de ponto/ }],
  ["Geometria plana", "Triângulos e semelhança", { materias: GEO, texto: /triangulo|semelhanca|tales/ }],
  ["Geometria plana", "Ângulos, polígonos e quadriláteros", { materias: GEO }],
  ["Álgebra III", "Números complexos", { texto: /complexos$|numeros complexos|potencias de i/, menos: /> (polinomios|teorema|equac|divisao)/ }],
  ["Álgebra III", "Equações polinomiais", { materias: ["Polinômios e Complexos"], texto: /> equac/ }],
  ["Álgebra III", "Polinômios", { texto: /> .*(polinomio|teorema do resto)/ }],
  ["Álgebra II", "Probabilidade", { texto: /> probabilidade$/ }],
  ["Álgebra II", "Análise combinatória", { texto: /combinatoria > / }],
  ["Álgebra II", "Matrizes e determinantes", { texto: /matriz|determinante/ }],
  ["Álgebra II", "Sistemas lineares", { texto: /sistemas lineares/ }],
  ["Álgebra I", "Progressões", { texto: /progress|sequencia/ }],
  ["Álgebra I", "Exponencial e logaritmo", { texto: /exponencial|logaritmo/ }],
  ["Álgebra I", "Função quadrática", { texto: /quadratica/ }],
  ["Álgebra I", "Equações, inequações e sistemas", { texto: /equac/ }],
  ["Álgebra I", "Funções", { materias: ["Funções"] }],
];

const BLOCOS_EEAR = ["Álgebra I", "Geometria plana", "Trigonometria", "Álgebra II", "Estatística", "Geometria espacial", "Geometria analítica", "Álgebra III"];

export interface PlanoEdital {
  blocos: { nome: string; total: number; assuntos: Assunto[] }[];
  total: number;
  anos: [number, number] | null;
  /** Questões cuja etiqueta não corresponde a nenhum item do edital. */
  sobra: number[];
}

export function planoDoEdital(acervo: Etiquetas[]): PlanoEdital {
  const questoes = acervo.filter((q) => q.banca === "EEAR").sort(maisNovasAntes);
  const { assuntos, sobra } = repartir(questoes, REGRAS_EEAR.map(([, nome, regra]) => [nome, regra]));
  const blocos = BLOCOS_EEAR.map((nome) => {
    const dele = assuntos.filter((_, i) => REGRAS_EEAR[i][0] === nome).sort((a, b) => b.ids.length - a.ids.length);
    return { nome, total: dele.reduce((n, a) => n + a.ids.length, 0), assuntos: dele };
  });
  const anos = questoes.flatMap((q) => (q.ano ? [q.ano] : []));
  return { blocos: blocos.sort((a, b) => b.total - a.total), total: questoes.length, anos: anos.length ? [Math.min(...anos), Math.max(...anos)] : null, sobra };
}

/* ---------- Grade da UFF no CEDERJ ---------- */

export const GRADE_UFF = {
  nome: "Licenciatura em Matemática, UFF e UNIRIO no CEDERJ",
  documento: "Matriz curricular 2023.1 (matriz nova), Fundação Cecierj",
  endereco: "https://www.cecierj.edu.br/wp-content/uploads/2023/02/Matriz-Matematica-UFF-UNIRIO-2023.1-Nova.pdf",
};

const doEdital = (bloco: string) => REGRAS_EEAR.filter(([b]) => b === bloco).map(([, nome, regra]): [string, Regra] => [nome, regra]);

interface Cadeira {
  codigo: string;
  nome: string;
  periodo: number | null;
  /** Assuntos das questões do CEDERJ. */
  cederj?: [string, Regra][];
  /** Questões de outras provas sobre a mesma matéria: `de` diz quais servem, `em` separa por assunto. */
  outras?: { de: Regra; em?: [string, Regra][] };
}

const C3 = ["Cálculo 3"];
const AL1 = ["Álgebra Linear I"];
const INTEGRAL = /> .*(integra|area|volume|comprimento de arco|equac(ao|oes) diferencia)/;
const GENERICA = /^geral/;

const FUNCOES: [string, Regra][] = [
  ["Funções trigonométricas inversas", { materias: TRIGO, texto: /invers/ }],
  ["Equações e inequações trigonométricas", { materias: TRIGO, texto: /equac|sistemas/ }],
  ["Identidades e arcos duplos", { materias: TRIGO, texto: /identidade|transformac|relac.* trigonometricas$|arcos? (duplo|multiplo)|somatorio/ }],
  ["Triângulo retângulo e leis dos senos e dos cossenos", { materias: TRIGO, texto: /triangulo|lei dos/ }],
  ["Ciclo e funções trigonométricas", { materias: TRIGO, menos: GENERICA }],
  ["Exponencial e logaritmo", { texto: /exponencia|logarit/ }],
  ["Função quadrática", { texto: /quadratica|2o grau|parabola/ }],
  ["Função composta e inversa", { texto: /compost|invers/ }],
  ["Domínio, gráficos e módulo", { texto: /dominio|grafico|modul/ }],
  ["Funções em geral", { texto: /func/, menos: GENERICA }],
];

const BASICA: [string, Regra][] = [
  ["Porcentagem e finanças", { texto: /porcentagem|financeira/ }],
  ["Razão, proporção e regra de três", { texto: /razao|razoes|proporc|regra de tres|trabalho e vazao/ }],
  ["Frações, potências e raízes", { texto: /frac|radicais|dizima|numeros reais|operacoes/ }],
  ["MDC, MMC e divisibilidade", { texto: /mdc|divisor|congruencia/ }],
  ["Conjuntos e lógica", { texto: /conjunto|logica/ }],
];
const CONTAGEM = ["Probabilidade e Combinatória"];

/** Só as cadeiras de matemática. As de educação, física e estágio ficam de fora. Sem período, é optativa. */
const CADEIRAS: Cadeira[] = [
  { codigo: "EAD01038", nome: "Matemática Básica", periodo: 1, cederj: [["Frações e unidades", { materias: ["Matemática Básica"] }], ["Equação do segundo grau", { materias: ["Álgebra"] }]], outras: { de: { materias: ["Matemática Básica"] }, em: BASICA } },
  { codigo: "EAD01082", nome: "Pré-Cálculo", periodo: 2, cederj: [["Identidades trigonométricas", { materias: TRIGO }]], outras: { de: { materias: ["Funções", "Trigonometria"] }, em: FUNCOES } },
  { codigo: "EAD01062", nome: "Geometria Plana", periodo: 2, outras: { de: { materias: GEO }, em: doEdital("Geometria plana") } },
  { codigo: "EAD01083", nome: "Cálculo I", periodo: 3, cederj: [["Limites e continuidade", { materias: ["Cálculo"] }]], outras: { de: { materias: ["Cálculo"], texto: /> .*(limite|deriva|taxa|assintota|grafico|maximo|inflexao)/, menos: INTEGRAL }, em: [["Derivadas e aplicações", { texto: /deriva|taxa|maximo|inflexao/ }], ["Limites", { texto: /limite/ }], ["Gráficos e assíntotas", {}]] } },
  { codigo: "EAD01087", nome: "Geometria Analítica", periodo: 3, outras: { de: { materias: ANALITICA }, em: [["Cônicas", { texto: /conica|elipse|hiperbole|parabola/ }], ...doEdital("Geometria analítica")] } },
  { codigo: "EAD01063", nome: "Geometria Espacial", periodo: 3, cederj: [["Poliedros e sólidos", { materias: ESPACO }]], outras: { de: { materias: ESPACO }, em: doEdital("Geometria espacial") } },
  { codigo: "EAD01039", nome: "Matemática Financeira", periodo: 3, outras: { de: { texto: /juros|financeir|porcentagem|desconto/ } } },
  { codigo: "EAD01084", nome: "Cálculo II", periodo: 4, outras: { de: { materias: ["Cálculo"], texto: INTEGRAL } } },
  { codigo: "EAD01088", nome: "Lógica e Teoria dos Conjuntos", periodo: 4, cederj: [["Conjuntos e demonstrações", { texto: /teoria dos conjuntos/ }], ["Lógica", { texto: /logica/ }]] },
  {
    codigo: "EAD01089", nome: "Álgebra Linear I", periodo: 4,
    cederj: [
      ["Produto interno e projeção", { materias: AL1, texto: /produto interno|normados|ortogona/ }],
      ["Matrizes e determinantes", { materias: AL1, texto: /^(matriz|determinante)/ }],
      ["Sistemas lineares", { materias: AL1, texto: /^sistema/ }],
      ["Transformações lineares", { materias: AL1, texto: /^(transformac|operador)/ }],
      ["Espaços vetoriais", { materias: AL1 }],
    ],
  },
  {
    codigo: "EAD01007", nome: "Construções Geométricas", periodo: 4,
    cederj: [
      ["Triângulos e pontos notáveis", { texto: /^construcoes.*triangulo/ }],
      ["Circunferências e tangência", { texto: /^construcoes.*(circunferencia|arco capaz)/ }],
      ["Polígonos regulares e estrelados", { texto: /^construcoes.*poligono/ }],
      ["Ângulos e bissetrizes", { texto: /^construcoes.*angulo/ }],
      ["Construções fundamentais", { texto: /^construcoes/ }],
    ],
  },
  {
    codigo: "EAD01085", nome: "Cálculo III", periodo: 5,
    cederj: [
      ["Máximos, mínimos e Lagrange", { materias: C3, texto: /maximo|otimizac|lagrange|extremo/, menos: /curvas no espaco/ }],
      ["Curvas e funções vetoriais", { materias: C3, texto: /vetoria(l|is)|^curvas (no|param)|diferencial de curvas/, menos: /^(campos|teoremas)/ }],
      ["Limites e continuidade", { materias: C3, texto: /^limites|> (limite|continuidade)/ }],
      ["Derivadas parciais, gradiente e plano tangente", { materias: C3, texto: /deriva|diferencia|gradiente|tangente|cadeia|implicit/, menos: /^(campos|teoremas)/ }],
      ["Gráficos e curvas de nível", { materias: C3, menos: /^(integrais|campos|teoremas)/ }],
    ],
  },
  { codigo: "EAD01090", nome: "Álgebra Linear II", periodo: 5, cederj: [["Autovalores, operadores e formas quadráticas", { materias: ["Álgebra Linear"] }]] },
  { codigo: "EAD01091", nome: "Teoria dos Números e Álgebra", periodo: 5, outras: { de: { materias: ["Teoria dos Números"] } } },
  { codigo: "EAD01093", nome: "Introdução à Combinatória de Contagem", periodo: 6, outras: { de: { materias: CONTAGEM, texto: /analise combinatoria|contagem|permutac|combinac|arranjo|solucoes inteiras/, menos: /porcentagem|> .*probabilidade/ } } },
  { codigo: "EAD01094", nome: "Polinômios e Números Complexos", periodo: 6, outras: { de: { materias: ["Polinômios e Complexos"] }, em: [["Números complexos", { texto: /complexos? *$|> .*(numeros? complexo|potencias de i|unidade)/, menos: /> (polin|teor|equac|raizes de|relac|divis)/ }], ["Polinômios e equações", { menos: GENERICA }]] } },
  { codigo: "EAD01095", nome: "Curvas e Superfícies", periodo: 6 },
  { codigo: "EAD01097", nome: "Estatística para Educação Básica", periodo: 7, outras: { de: { texto: /estatistica/ } } },
  { codigo: "EAD01099", nome: "Fundamentos de Análise Real", periodo: 8 },
  { codigo: "EAD01055", nome: "Probabilidade e Estatística", periodo: null, outras: { de: { materias: CONTAGEM, texto: /> .*probabilidade|estatistica/ }, em: [["Estatística", { texto: /estatistica/ }], ["Probabilidade", {}]] } },
  { codigo: "EAD01028", nome: "Equações Diferenciais", periodo: null },
  { codigo: "EAD01086", nome: "Cálculo IV", periodo: null, cederj: [["Integrais múltiplas e teoremas de Green e Gauss", { materias: C3, texto: /^(integrais|campos|teoremas)/ }]] },
  { codigo: "EAD01048", nome: "Introdução a Funções Complexas I", periodo: null },
];

/** Prova de concurso ou de vestibular. Olimpíada fica de fora: o nível não é o de quem está começando a cadeira. */
const deProva = (q: Etiquetas) => q.categoria_banca === "Concurso Militar" || q.banca === "UNICAMP" || q.banca === "FUVEST";

export interface CadeiraNoPlano {
  codigo: string;
  nome: string;
  periodo: number | null;
  /** Questões do CEDERJ. */
  cederj: Assunto[];
  /** Questões de concurso e de vestibular sobre a mesma matéria. */
  outras: Assunto[];
}

/** O que a etiqueta do banco não separa. Nunca é sugestão de por onde começar. */
export const SEM_ASSUNTO = "Outros assuntos";

const separar = (questoes: Etiquetas[], regras: [string, Regra][], resto: string) => {
  // "Geral > Vestibular" não diz o assunto, então nem tenta separar
  const semAssunto = questoes.filter((q) => serve(q, { texto: GENERICA }));
  const { assuntos, sobra: soltas } = repartir(questoes.filter((q) => !semAssunto.includes(q)), regras);
  const sobra = [...soltas, ...semAssunto.map((q) => q.id)];
  const cheios = assuntos.filter((a) => a.ids.length).sort((a, b) => b.ids.length - a.ids.length);
  // O que a etiqueta do banco não separa fica por último, com nome que diz isso
  return sobra.length ? [...cheios, { nome: cheios.length ? SEM_ASSUNTO : resto, ids: sobra }] : cheios;
};

export function planoDaGrade(acervo: Etiquetas[]): CadeiraNoPlano[] {
  const cederj = acervo.filter((q) => q.banca === "CEDERJ").sort(maisNovasAntes);
  const provas = acervo.filter(deProva).sort(maisNovasAntes);
  return CADEIRAS.map(({ codigo, nome, periodo, cederj: regras, outras }) => ({
    codigo,
    nome,
    periodo,
    cederj: regras ? repartir(cederj, regras).assuntos.filter((a) => a.ids.length).sort((a, b) => b.ids.length - a.ids.length) : [],
    outras: outras ? separar(provas.filter((q) => serve(q, outras.de)), outras.em ?? [], "Todos os assuntos") : [],
  }));
}

/* ---------- Escolha da pessoa ---------- */

export const CHAVE_PLANO = "lemmas_plano";
export const POR_SESSAO = 10;

/** As matérias ficam guardadas mesmo com a prova escolhida: quem vai e volta não marca tudo de novo. */
export interface Escolha {
  tipo: "grade" | "edital";
  cadeiras: string[];
}

export function lerEscolha(texto: string | null): Escolha | null {
  try {
    const e = JSON.parse(texto ?? "null");
    if ((e?.tipo === "grade" || e?.tipo === "edital") && Array.isArray(e.cadeiras)) return { tipo: e.tipo, cadeiras: e.cadeiras.filter((c: unknown) => CADEIRAS.some((x) => x.codigo === c)) };
  } catch {
    // Texto estragado vale como nada escolhido
  }
  return null;
}

/** As próximas do assunto: primeiro as que a pessoa ainda não respondeu. */
export const proximas = (ids: number[], respondidas: Set<number>) =>
  [...ids.filter((id) => !respondidas.has(id)), ...ids.filter((id) => respondidas.has(id))].slice(0, POR_SESSAO);

/** Por onde começar: o maior assunto que ainda tem questão sem resposta. */
export const comecePor = (assuntos: Assunto[], respondidas: Set<number>) =>
  assuntos.filter((a) => a.nome !== SEM_ASSUNTO && a.ids.some((id) => !respondidas.has(id))).sort((a, b) => b.ids.length - a.ids.length)[0] ?? null;

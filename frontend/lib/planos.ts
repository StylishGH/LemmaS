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

/* ---------- Editais das provas ---------- */

const GEO = ["Geometria Plana"];
const ESPACO = ["Geometria Espacial"];
const ANALITICA = ["Geometria Analítica"];
const TRIGO = ["Trigonometria"];
const CONTAGEM = ["Probabilidade e Combinatória"];
const COMPLEXOS = ["Polinômios e Complexos"];
const CALCULO = ["Cálculo"];
const NUMEROS = ["Álgebra", "Matemática Básica", "Teoria dos Números"];
const ALGEBRA = [...NUMEROS, "Funções"];
const INTEGRAL = /> .*(integra|area|volume|comprimento de arco|equac(ao|oes) diferencia)/;

/**
 * Os assuntos que os editais pedem, agrupados por matéria. Cada prova usa só os que estão no edital dela.
 * A ordem importa: a questão fica no primeiro que serve, então o mais específico vem antes.
 */
const ASSUNTOS = [
  ["Contagem e estatística", "Média, moda e mediana", { materias: [...NUMEROS, ...CONTAGEM], texto: /media|moda\b|mediana|tendencia central/, menos: /polinom/ }],
  ["Contagem e estatística", "Medidas de dispersão", { materias: [...NUMEROS, ...CONTAGEM], texto: /dispersao|desvio/ }],
  ["Contagem e estatística", "Tabelas, gráficos e frequência", { texto: /estatistica/, menos: /dispersao|> estatistica$/ }],
  ["Cálculo", "Integrais", { materias: CALCULO, texto: INTEGRAL }],
  ["Cálculo", "Derivadas", { texto: /deriva(da|cao)|taxas? relacionada/ }],
  ["Cálculo", "Limites", { texto: /limites/ }],
  ["Cálculo", "Gráficos, assíntotas e inflexão", { materias: CALCULO }],
  ["Trigonometria", "Leis dos senos e dos cossenos", { texto: /lei dos (co)?ssenos|lei dos senos/ }],
  ["Trigonometria", "Razões no triângulo", { materias: [...TRIGO, ...GEO], texto: /trigonom.* no triangulo|> triangulos?( |$)|relacoes em triangulos/, menos: /^geometria plana > triangulo/ }],
  ["Trigonometria", "Equações e inequações trigonométricas", { materias: TRIGO, texto: /equac/ }],
  ["Trigonometria", "Identidades, soma e arco duplo", { materias: TRIGO, texto: /identidade|relac|transformac/ }],
  ["Trigonometria", "Arcos, ciclo e funções trigonométricas", { materias: TRIGO }],
  ["Geometria analítica", "Retas, planos e vetores no espaço", { materias: ANALITICA, texto: /espac|\br3\b|vetor|planos|ponto a plano/ }],
  ["Geometria analítica", "Elipse, hipérbole e parábola", { materias: ANALITICA, texto: /conica|elipse|hiperbole|parabola/ }],
  ["Geometria analítica", "Circunferência", { materias: ANALITICA, texto: /circunferencia/ }],
  ["Geometria analítica", "Reta", { materias: ANALITICA, texto: /reta/ }],
  ["Geometria analítica", "Ponto, distância e baricentro", { materias: ANALITICA, menos: /espac|\br3\b|vetor|planos|conica|elipse|hiperbole|parabola/ }],
  ["Geometria espacial", "Posição de retas e planos", { materias: ESPACO, texto: /posic|postulado|ponto a plano|retas e planos/ }],
  ["Geometria espacial", "Cilindro, cone e esfera", { materias: ESPACO, texto: /cilindro|cone|esfera|revolucao|corpos redondos/ }],
  ["Geometria espacial", "Paralelepípedo e cubo", { materias: ESPACO, texto: /paralelepipedo|cubo|unidades de medida/, menos: /piramide/ }],
  ["Geometria espacial", "Prisma e pirâmide", { materias: ESPACO, texto: /prisma|piramide|tetraedro/ }],
  ["Geometria espacial", "Poliedros", { materias: ESPACO }],
  ["Geometria plana", "Áreas", { materias: GEO, texto: /area/ }],
  ["Geometria plana", "Circunferência e círculo", { materias: GEO, texto: /circunferencia|potencia de ponto/ }],
  ["Geometria plana", "Triângulos e semelhança", { materias: GEO, texto: /triangulo|semelhanca|tales/ }],
  ["Geometria plana", "Ângulos, polígonos e quadriláteros", { materias: GEO }],
  ["Álgebra", "Números complexos", { texto: /complexos$|numeros? complexos?|potencias de i/, menos: /> (polinomios|teorema|equac|divisao)/ }],
  ["Álgebra", "Equações polinomiais", { materias: COMPLEXOS, texto: /> .*(equac|girard)/ }],
  ["Álgebra", "Polinômios", { texto: /> .*(polinomio|teorema do resto)/ }],
  ["Álgebra", "Polinômios", { materias: COMPLEXOS }],
  ["Conjuntos e aritmética", "Lógica", { texto: /logica/ }],
  ["Conjuntos e aritmética", "Conjuntos", { texto: /teoria dos conjuntos|venn|inclusao-exclusao/ }],
  ["Contagem e estatística", "Binômio de Newton", { texto: /binomio|stifel/ }],
  ["Contagem e estatística", "Probabilidade", { materias: CONTAGEM, texto: /^probabilidade( condicional)? >|> .*probabilidade/ }],
  ["Contagem e estatística", "Análise combinatória", { materias: CONTAGEM, menos: /estatistica|tendencia|logica/ }],
  ["Álgebra", "Matrizes e determinantes", { texto: /matriz|determinante/ }],
  ["Álgebra", "Sistemas lineares", { texto: /sistemas lineares/ }],
  ["Álgebra", "Progressões", { texto: /progress|sequencia|recorrencia|serie geometrica/ }],
  ["Funções", "Exponencial e logaritmo", { texto: /exponencia|logarit|mudanca de base/ }],
  ["Funções", "Módulo", { materias: ALGEBRA, texto: /modul(o|ar)/ }],
  ["Funções", "Equação e função do 2º grau", { materias: ALGEBRA, texto: /quadratica|2.? grau|segundo grau/ }],
  ["Conjuntos e aritmética", "Razão, proporção e porcentagem", { materias: ALGEBRA, texto: /razao|razoes|proporc|regra de tres|porcentagem|financeir|desconto|vazao/ }],
  ["Conjuntos e aritmética", "Divisibilidade e números inteiros", { materias: NUMEROS, texto: /divisor|divisibil|\bmdc|\bmmc|congruencia|teorias? dos numeros|diofantin|paridade|sistemas? de numeracao|fatorial/ }],
  ["Álgebra", "Expressões, produtos notáveis e fatoração", { materias: NUMEROS, texto: /produtos notaveis|fatorac|expressoes|simplificacao|fracoes algebricas/ }],
  ["Conjuntos e aritmética", "Frações, potências e raízes", { materias: NUMEROS, texto: /frac|fracoes|radic|potenc|dizima|numeros reais|decimais|conjuntos numericos|operacoes/, menos: /equac/ }],
  ["Álgebra", "Equações, inequações e sistemas", { materias: ALGEBRA, texto: /equac|sistema|desigualdade|primeiro grau|problemas (algebricos|aritmeticos)/ }],
  ["Funções", "Funções", { materias: ["Funções"], menos: /^geral/ }],
  ["Funções", "Funções", { materias: ["Álgebra"], texto: /func/ }],
] as const satisfies readonly (readonly [bloco: string, nome: string, regra: Regra])[];

type NomeDeAssunto = (typeof ASSUNTOS)[number][1];

const CONTAR: NomeDeAssunto[] = ["Análise combinatória", "Probabilidade"];
const DADOS: NomeDeAssunto[] = ["Média, moda e mediana", "Tabelas, gráficos e frequência"];
const ARITMETICA: NomeDeAssunto[] = ["Conjuntos", "Divisibilidade e números inteiros", "Frações, potências e raízes"];
const FUNCAO: NomeDeAssunto[] = ["Funções", "Equação e função do 2º grau", "Equações, inequações e sistemas"];
const TODA_FUNCAO: NomeDeAssunto[] = [...FUNCAO, "Módulo", "Exponencial e logaritmo"];
const PLANA: NomeDeAssunto[] = ["Áreas", "Circunferência e círculo", "Triângulos e semelhança", "Ângulos, polígonos e quadriláteros"];
const NO_TRIANGULO: NomeDeAssunto[] = ["Razões no triângulo", "Leis dos senos e dos cossenos"];
const TODA_TRIGO: NomeDeAssunto[] = [...NO_TRIANGULO, "Equações e inequações trigonométricas", "Identidades, soma e arco duplo", "Arcos, ciclo e funções trigonométricas"];
const SOLIDOS: NomeDeAssunto[] = ["Cilindro, cone e esfera", "Paralelepípedo e cubo", "Prisma e pirâmide", "Poliedros"];
const NO_PLANO: NomeDeAssunto[] = ["Circunferência", "Reta", "Ponto, distância e baricentro"];
const LINEAR: NomeDeAssunto[] = ["Matrizes e determinantes", "Sistemas lineares", "Progressões"];
const POLINOMIOS: NomeDeAssunto[] = ["Números complexos", "Equações polinomiais", "Polinômios"];
const DERIVAR: NomeDeAssunto[] = ["Limites", "Derivadas", "Integrais", "Gráficos, assíntotas e inflexão"];
/** O que ESA, EsPCEx, AFA, ITA e IME pedem em comum. */
const MEDIO: NomeDeAssunto[] = [
  ...ARITMETICA, "Expressões, produtos notáveis e fatoração", ...TODA_FUNCAO, ...PLANA, ...TODA_TRIGO, ...SOLIDOS, "Posição de retas e planos",
  ...NO_PLANO, "Elipse, hipérbole e parábola", ...LINEAR, ...POLINOMIOS, ...CONTAR, "Binômio de Newton",
];

interface Prova {
  /** Como a banca está escrita no banco de questões. É também o que fica guardado na escolha. */
  banca: string;
  /** Edital lido e o que ele pede. Sem isto, o plano é por ano de prova. */
  edital?: { documento: string; assuntos: NomeDeAssunto[] };
}

/** Na ordem em que aparecem na tela. */
const PROVAS: Prova[] = [
  { banca: "ENEM" },
  { banca: "EEAR", edital: { documento: "Portaria DIRENS/1DCR nº 1.068, de 13 de maio de 2026 (CFS 2/2027)", assuntos: [...TODA_FUNCAO, ...PLANA, ...TODA_TRIGO, ...LINEAR, ...CONTAR, ...DADOS, ...SOLIDOS, ...NO_PLANO, ...POLINOMIOS] } },
  { banca: "ESA", edital: { documento: "Edital nº 1/SCA, de 26 de março de 2026", assuntos: [...MEDIO, "Razão, proporção e porcentagem", ...DADOS, "Medidas de dispersão", "Lógica"] } },
  { banca: "EsPCEx", edital: { documento: "Edital nº 01/26, de 22 de abril de 2026", assuntos: [...MEDIO, "Razão, proporção e porcentagem"] } },
  { banca: "AFA", edital: { documento: "Portaria DIRENS/1DCR nº 1.051, de 24 de março de 2026 (AFA 2027)", assuntos: [...MEDIO, ...DADOS, "Medidas de dispersão"] } },
  {
    banca: "EPCAR",
    edital: {
      documento: "Portaria DIRENS nº 879/1DCR, de 27 de dezembro de 2024 (CPCAR 2026)",
      assuntos: [...ARITMETICA, "Razão, proporção e porcentagem", "Expressões, produtos notáveis e fatoração", "Polinômios", ...FUNCAO, ...PLANA, ...NO_TRIANGULO, "Paralelepípedo e cubo", ...CONTAR, ...DADOS],
    },
  },
  {
    banca: "Colégio Naval",
    edital: {
      documento: "edital do CPACN/2026, anexo III",
      assuntos: [...ARITMETICA, "Razão, proporção e porcentagem", "Expressões, produtos notáveis e fatoração", "Polinômios", ...FUNCAO, ...PLANA, ...NO_TRIANGULO, "Paralelepípedo e cubo", "Média, moda e mediana"],
    },
  },
  {
    banca: "Escola Naval",
    edital: {
      documento: "edital do CPAEN/2026, de 28 de abril de 2026, anexo III",
      assuntos: ["Lógica", "Conjuntos", "Razão, proporção e porcentagem", ...TODA_FUNCAO, ...LINEAR, ...CONTAR, ...POLINOMIOS, ...TODA_TRIGO, ...PLANA, ...SOLIDOS, "Posição de retas e planos", ...NO_PLANO, "Elipse, hipérbole e parábola", "Retas, planos e vetores no espaço", ...DERIVAR, ...DADOS, "Medidas de dispersão"],
    },
  },
  {
    banca: "EFOMM",
    edital: {
      documento: "edital do processo seletivo EFOMM/2025, publicado em maio de 2024",
      assuntos: ["Lógica", "Conjuntos", "Razão, proporção e porcentagem", ...TODA_FUNCAO, ...LINEAR, ...CONTAR, "Binômio de Newton", ...POLINOMIOS, ...TODA_TRIGO, ...PLANA, ...SOLIDOS, "Posição de retas e planos", ...NO_PLANO, "Elipse, hipérbole e parábola", "Retas, planos e vetores no espaço", ...DERIVAR, ...DADOS, "Medidas de dispersão"],
    },
  },
  { banca: "ITA", edital: { documento: "edital do vestibular ITA 2027", assuntos: MEDIO } },
  { banca: "IME", edital: { documento: "Edital nº 2, de 5 de maio de 2026", assuntos: [...MEDIO, "Retas, planos e vetores no espaço"] } },
  { banca: "FUVEST" },
  { banca: "UNICAMP" },
];

export const NOMES_DAS_PROVAS = PROVAS.map((p) => p.banca);

export interface PlanoEdital {
  banca: string;
  /** null: as questões desta prova ainda não têm assunto no banco, então os blocos são os anos. */
  documento: string | null;
  blocos: { nome: string; assuntos: Assunto[] }[];
  total: number;
  anos: [number, number] | null;
  /** Questões cuja etiqueta não corresponde a nenhum item do edital. */
  sobra: number[];
}

const doBloco = (bloco: string) => ASSUNTOS.filter(([b]) => b === bloco).map(([, nome, regra]): [string, Regra] => [nome, regra]);
const soma = (assuntos: Assunto[]) => assuntos.reduce((n, a) => n + a.ids.length, 0);

function planoDaProva(acervo: Etiquetas[], { banca, edital }: Prova): PlanoEdital {
  const questoes = acervo.filter((q) => q.banca === banca).sort(maisNovasAntes);
  const anos = [...new Set(questoes.flatMap((q) => (q.ano ? [q.ano] : [])))];
  const comum = { banca, total: questoes.length, anos: anos.length ? ([Math.min(...anos), Math.max(...anos)] as [number, number]) : null };
  if (!edital) {
    const porAno = anos.map((ano) => ({ nome: `Prova de ${ano}`, ids: questoes.filter((q) => q.ano === ano).map((q) => q.id) }));
    return { ...comum, documento: null, blocos: [{ nome: "Por ano", assuntos: porAno }], sobra: questoes.filter((q) => !q.ano).map((q) => q.id) };
  }
  const regras = ASSUNTOS.filter(([, nome]) => edital.assuntos.includes(nome));
  const { assuntos, sobra } = repartir(questoes, regras.map(([, nome, regra]) => [nome, regra]));
  const blocos = [...new Set(regras.map(([b]) => b))].map((nome) => {
    // O mesmo assunto pode ter mais de uma regra
    const dele = new Map<string, number[]>();
    assuntos.forEach((a, i) => regras[i][0] === nome && dele.set(a.nome, [...(dele.get(a.nome) ?? []), ...a.ids]));
    return { nome, assuntos: [...dele].map(([n, ids]) => ({ nome: n, ids })).sort((a, b) => b.ids.length - a.ids.length) };
  });
  return { ...comum, documento: edital.documento, blocos: blocos.sort((a, b) => soma(b.assuntos) - soma(a.assuntos)), sobra };
}

export const planosDasProvas = (acervo: Etiquetas[]): PlanoEdital[] => PROVAS.map((p) => planoDaProva(acervo, p));

/* ---------- Grade da UFF no CEDERJ ---------- */

export const GRADE_UFF = {
  nome: "Licenciatura em Matemática, UFF e UNIRIO no CEDERJ",
  documento: "Matriz curricular 2023.1 (matriz nova), Fundação Cecierj",
  endereco: "https://www.cecierj.edu.br/wp-content/uploads/2023/02/Matriz-Matematica-UFF-UNIRIO-2023.1-Nova.pdf",
};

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

/** Só as cadeiras de matemática. As de educação, física e estágio ficam de fora. Sem período, é optativa. */
const CADEIRAS: Cadeira[] = [
  { codigo: "EAD01038", nome: "Matemática Básica", periodo: 1, cederj: [["Frações e unidades", { materias: ["Matemática Básica"] }], ["Equação do segundo grau", { materias: ["Álgebra"] }]], outras: { de: { materias: ["Matemática Básica"] }, em: BASICA } },
  { codigo: "EAD01082", nome: "Pré-Cálculo", periodo: 2, cederj: [["Identidades trigonométricas", { materias: TRIGO }]], outras: { de: { materias: ["Funções", "Trigonometria"] }, em: FUNCOES } },
  { codigo: "EAD01062", nome: "Geometria Plana", periodo: 2, outras: { de: { materias: GEO }, em: doBloco("Geometria plana") } },
  { codigo: "EAD01083", nome: "Cálculo I", periodo: 3, cederj: [["Limites e continuidade", { materias: ["Cálculo"] }]], outras: { de: { materias: ["Cálculo"], texto: /> .*(limite|deriva|taxa|assintota|grafico|maximo|inflexao)/, menos: INTEGRAL }, em: [["Derivadas e aplicações", { texto: /deriva|taxa|maximo|inflexao/ }], ["Limites", { texto: /limite/ }], ["Gráficos e assíntotas", {}]] } },
  { codigo: "EAD01087", nome: "Geometria Analítica", periodo: 3, outras: { de: { materias: ANALITICA }, em: doBloco("Geometria analítica") } },
  { codigo: "EAD01063", nome: "Geometria Espacial", periodo: 3, cederj: [["Poliedros e sólidos", { materias: ESPACO }]], outras: { de: { materias: ESPACO }, em: doBloco("Geometria espacial") } },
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

/** Matérias e prova ficam guardadas juntas: quem troca de uma para a outra não marca tudo de novo. */
export interface Escolha {
  tipo: "grade" | "edital";
  cadeiras: string[];
  prova: string;
}

export function lerEscolha(texto: string | null): Escolha | null {
  try {
    const e = JSON.parse(texto ?? "null");
    if ((e?.tipo === "grade" || e?.tipo === "edital") && Array.isArray(e.cadeiras)) {
      // Quem escolheu antes de existirem outras provas tinha escolhido a EEAR
      const prova = NOMES_DAS_PROVAS.includes(e.prova) ? e.prova : "EEAR";
      return { tipo: e.tipo, cadeiras: e.cadeiras.filter((c: unknown) => CADEIRAS.some((x) => x.codigo === c)), prova };
    }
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

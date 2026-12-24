/* O que o cadastro respondeu, traduzido para os objetivos e as provas que o resto do site entende. */

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- JSON livre gravado pelo cadastro e pelo perfil
type Motivos = Record<string, any>;

/** `motivos` chega do banco como texto ou já como objeto. */
export function lerMotivos(valor: unknown): Motivos {
  if (!valor) return {};
  try {
    const lido = typeof valor === "string" ? JSON.parse(valor) : valor;
    return lido && typeof lido === "object" && !Array.isArray(lido) ? (lido as Motivos) : {};
  } catch {
    return {};
  }
}

/** Nomes antigos que ainda estão gravados em contas e não existem mais na lista de objetivos. */
const NOMES_ANTIGOS: Record<string, string> = { militares_altodesempenho: "concursos_militares" };
export const objetivoAtual = <T extends string | null | undefined>(id: T): T | string => (id && NOMES_ANTIGOS[id]) || id;

const POR_CATEGORIA: Record<string, string> = {
  militar: "concursos_militares",
  publico: "concursos_publicos",
  vestibular: "enem_vestibulares",
  faculdade: "ensino_superior",
  professor: "superior_docencia",
};
const POR_SEGMENTO: Record<string, string> = {
  dados_ia: "data_science_ml",
  "Ciência de Dados / IA": "data_science_ml",
  concursos_publicos: "concursos_publicos",
  Engenharia: "ensino_superior",
  "Carreira Acadêmica": "ensino_superior",
};

/* Só para contas sem as respostas do cadastro: procura palavras inteiras no texto do foco. */
const POR_PALAVRA: [string, string][] = [
  ["fundamentos_logica_intuicao", "fundamentos?|l[óo]gica|intui[çc][ãa]o"],
  ["concursos_militares", "militar(?:es)?|esa|eear|espcex|ime|ita|afa|efomm|epcar|naval"],
  ["superior_docencia", "doc[êe]ncia|licenciatura"],
  ["ensino_superior", "superior|gradua[çc][ãa]o|c[áa]lculo|[áa]lgebra linear"],
  ["data_science_ml", "dados|machine learning|ml|data science"],
  ["olimpiadas_mat", "ol[íi]mp[íi]adas?|obmep|obm|canguru"],
  ["enem_vestibulares", "enem|vestibular(?:es)?|fuvest|unicamp"],
  ["concursos_publicos", "concursos? p[úu]blicos?|receita|bancos?|tribuna(?:l|is)|pf|prf"],
];

/** Objetivos da conta: os salvos no perfil; senão, os do cadastro; senão, o que o texto do foco disser. */
export function inferirMotivacoes(foco: string | null | undefined, salvas: string[] | undefined, motivos?: unknown): string[] {
  if (Array.isArray(salvas) && salvas.length > 0) return [...new Set(salvas.map((id) => objetivoAtual(id)))];

  const m = lerMotivos(motivos);
  const categoria = m.objetivo_categoria;
  if (categoria === "profissional") return [POR_SEGMENTO[m.detalhes_objetivo?.profissional?.segmento] ?? "fundamentos_logica_intuicao"];
  if (POR_CATEGORIA[categoria]) return [POR_CATEGORIA[categoria]];

  const texto = (foco || "").trim().toLowerCase();
  if (!texto) return [];
  const achados = POR_PALAVRA.filter(([, re]) => new RegExp(`(?:^|[^\\p{L}])(?:${re})(?![\\p{L}])`, "u").test(texto)).map(([id]) => id);
  return achados.length ? achados : ["fundamentos_logica_intuicao"];
}

/* Nome da prova no cadastro para o nome dela no catálogo do perfil. O que não está aqui não tem questão no banco. */
const PROVAS: Record<string, string> = {
  ESA: "ESA (Sargentos do Exército)",
  EEAR: "EEAR (Especialistas de Aeronáutica)",
  EsPCEx: "EsPCEx / AMAN (Oficiais do Exército)",
  EFOMM: "EFOMM (Marinha Mercante)",
  "Colégio Naval": "Colégio Naval",
  EPCAr: "EPCAR (Cadetes do Ar)",
  AFA: "AFA (Academia da Força Aérea)",
  ITA: "ITA (Engenharia Aeronáutica)",
  IME: "IME (Engenharia Militar)",
  ENEM: "ENEM (Matriz de Referência TRI)",
  Fuvest: "FUVEST (USP)",
  Unicamp: "UNICAMP (Comvest)",
};

/* Nome da matéria no cadastro para o nome dela no catálogo do perfil. */
const MATERIAS: Record<string, string> = {
  Cálculo: "Cálculo Diferencial e Integral",
  "Cálculo 3": "Cálculo 3",
  "Álgebra Linear": "Álgebra Linear",
};

/** Matérias da conta: as do perfil, se a pessoa já salvou o perfil; senão, as que ela marcou no cadastro. */
export function materiasDaConta(motivos: unknown): string[] {
  const m = lerMotivos(motivos);
  if (Array.isArray(m.conteudos_selecionados)) return m.conteudos_selecionados;
  if (Array.isArray(m.conceitos_selecionados) && m.conceitos_selecionados.length) return m.conceitos_selecionados;
  const doCadastro = m.detalhes_objetivo?.faculdade?.materias;
  return Array.isArray(doCadastro) ? doCadastro.map((nome: string) => MATERIAS[nome]).filter(Boolean) : [];
}

/** Provas da conta: as do perfil, se a pessoa já salvou o perfil; senão, as que ela marcou no cadastro. */
export function provasDaConta(motivos: unknown): string[] {
  const m = lerMotivos(motivos);
  if (Array.isArray(m.concursos_selecionados)) return m.concursos_selecionados;
  const doCadastro = m.detalhes_objetivo?.concursos_militares ?? m.detalhes_objetivo?.vestibular?.focos;
  return Array.isArray(doCadastro) ? doCadastro.map((nome: string) => PROVAS[nome]).filter(Boolean) : [];
}

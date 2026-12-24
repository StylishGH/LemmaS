/** Catálogo de lemas: o que tem nome e conteúdo próprio. Funções puras, sem rede. */

export interface Lema {
  codigo: string;
  titulo: string;
  materia: string;
  topico: string;
  formula: string;
  /** Vazio quando o texto do banco é genérico. */
  quando: string;
  porque: string;
}

export interface LemaBruto {
  codigo: string;
  titulo: string | null;
  materia: string;
  topico: string | null;
  formula_latex: string | null;
  gatilho_reconhecimento: string | null;
  intuicao_prova?: string | null;
}

/** "Lema Tático de Triângulos: Configuração Canônica #148": entrada numerada, ainda sem conteúdo. */
const NUMERADO = /#\s*\d+/;
/** "Combinatória: Arranjos simples" → "Arranjos simples": a matéria e o tópico já aparecem na tela. */
const ETIQUETA =
  /^(Fórmula de Geometria|Identidade Trigonométrica|Cálculo|Matemática Básica|Combinatória|Soma\/Série|Álgebra Linear|Álgebra|Estatística|Geometria Analítica|Teoria dos Números|Probabilidade|Números Complexos):\s*/;
const semEtiqueta = (titulo: string) => titulo.replace(ETIQUETA, "").replace(/^./, (c) => c.toUpperCase());
/** Mesma frase em tantos lemas assim é enchimento ("Problema de contagem com a estrutura indicada"). */
const REPETIDA = 4;

/** Só os lemas com nome próprio e fórmula, sem as frases que se repetem pelo catálogo. */
export function lemasComNome(linhas: LemaBruto[]): Lema[] {
  const bons = linhas.filter((l) => l.titulo && l.formula_latex && !NUMERADO.test(l.titulo));
  const vezes = new Map<string, number>();
  for (const l of bons)
    for (const frase of [l.gatilho_reconhecimento, l.intuicao_prova]) if (frase) vezes.set(frase, (vezes.get(frase) || 0) + 1);
  const propria = (frase?: string | null) => (frase && vezes.get(frase)! < REPETIDA ? frase : "");

  return bons.map((l) => ({
    codigo: l.codigo,
    titulo: semEtiqueta(l.titulo!.trim()),
    materia: l.materia,
    topico: l.topico || "Geral",
    formula: l.formula_latex!,
    quando: propria(l.gatilho_reconhecimento),
    porque: propria(l.intuicao_prova),
  }));
}

export const semAcento = (t: string) =>
  t
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

/** Todas as palavras precisam aparecer. Quem tem a busca no título vem antes. */
export function procurarLemas(lemas: Lema[], texto: string): Lema[] {
  const busca = semAcento(texto.trim());
  if (!busca) return lemas;
  const palavras = busca.split(/\s+/);
  const noTitulo = (l: Lema) => (semAcento(l.titulo).includes(busca) ? 0 : 1);
  return lemas
    .filter((l) => {
      const tudo = semAcento([l.titulo, l.topico, l.materia, l.quando, l.codigo].join(" "));
      return palavras.every((p) => tudo.includes(p));
    })
    .sort((a, b) => noTitulo(a) - noTitulo(b));
}

/** Endereço da página do lema: o nome para quem lê, o número no fim para achar. Se o nome mudar, o número ainda leva até ela. */
export function enderecoLema({ titulo, codigo }: Pick<Lema, "titulo" | "codigo">): string {
  const palavras = semAcento(titulo)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const nome = palavras.length > 70 ? palavras.slice(0, 71).replace(/-[^-]*$/, "") : palavras;
  return `/lemas/${[nome, codigo.replace(/^LEMA-/, "")].filter(Boolean).join("-")}`;
}

/** "lei-dos-cossenos-0073" → "LEMA-0073" */
export const codigoDoEndereco = (trecho: string) => {
  const n = /(?:^|-)(\d{4,})$/.exec(trecho)?.[1];
  return n ? `LEMA-${n}` : null;
};

const EXPOENTES: Record<string, string> = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "-": "⁻", n: "ⁿ" };

/** Para a aba do navegador e o resultado da busca, onde não existe fórmula desenhada. */
export const textoSimples = (texto: string) =>
  texto
    .replace(/\$/g, "")
    .replace(/\\sqrt\[3\]\{([^{}]*)\}/g, "∛($1)")
    .replace(/\\sqrt\{([^{}]*)\}/g, "√($1)")
    .replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, "($1)/($2)")
    .replace(/\\(arc)?sin(h?)(?![a-z])/g, "$1sen$2")
    .replace(/\\([a-zA-Z]+)/g, "$1")
    .replace(/\^(?:\{(-?\d+|n)\}|(\d+|n)(?![a-z]))/g, (_, a, b) => [...(a ?? b)].map((c) => EXPOENTES[c]).join(""))
    .replace(/_\{?([a-zA-Z0-9]+)\}?/g, "$1")
    .replace(/[{]/g, "(")
    .replace(/[}]/g, ")")
    .replace(/>=/g, "≥")
    .replace(/<=/g, "≤")
    .replace(/([√∛])\((\w)\)/g, "$1$2")
    .replace(/\s+/g, " ")
    .trim();

/** Os próximos da mesma matéria, na ordem do índice e dando a volta no fim: seguindo os links se chega a todos. */
export function vizinhos(lemas: Lema[], lema: Lema, quantos = 6): Lema[] {
  const ordem = porTopico(lemas.filter((l) => l.materia === lema.materia)).flatMap(([, itens]) => itens);
  const i = ordem.findIndex((l) => l.codigo === lema.codigo);
  return [...ordem.slice(i + 1), ...ordem.slice(0, i)].slice(0, quantos);
}

/** Agrupa por tópico, na ordem alfabética, para a lista ficar como um índice. */
export function porTopico(lemas: Lema[]): [string, Lema[]][] {
  const grupos = new Map<string, Lema[]>();
  for (const l of lemas) grupos.set(l.topico, [...(grupos.get(l.topico) || []), l]);
  // Os valores de 37° e 53° entraram no fim do catálogo; na lista eles ficam entre 30° e 60°
  const graus = (l: Lema) => Number(l.titulo.match(/(\d+)°$/)?.[1] ?? Infinity);
  grupos.get("Ângulos Notáveis")?.sort((a, b) => graus(a) - graus(b) || 0);
  return [...grupos].sort(([a], [b]) => a.localeCompare(b, "pt-BR"));
}

/**
 * O lema só aparece dentro de uma questão depois que uma pessoa, ou a ancoragem de alta
 * confiança, ligou os dois. "unassigned" foi distribuído por matéria e não explica a questão.
 */
export const lemaConferido = (q: { lema_provenance?: string | null; lema_codigo?: string | null; lema_id?: number | null }) =>
  Boolean(q.lema_codigo || q.lema_id) && (q.lema_provenance === "human_verified" || q.lema_provenance === "llm_anchored_high_conf");

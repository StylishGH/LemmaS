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

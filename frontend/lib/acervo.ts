import { unstable_cache } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import { resumir, type DadosVitrine, type InicioVitrine } from "@/components/landing/dados";
import { lemasComNome, type Lema } from "@/lib/lemas";
import { planoDaGrade, planosDasProvas } from "@/lib/planos";
import { getQuestionMetadataIndex, getUiMateriaName, type SupabaseLike } from "@/lib/question-filters";
import { DEFAULT_SUPABASE_URL, getSafeAnonKey } from "@/lib/supabase";

const PAGINA = 1000;
const HORA = 3600;
const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || DEFAULT_SUPABASE_URL).trim();

/* O acervo é público e igual para todos. Sem o cookie de quem visita, uma leitura por hora serve ao site inteiro. */
function banco() {
  const prazo = AbortSignal.timeout(30_000);
  return createClient(url, getSafeAnonKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (alvo, opcoes) => fetch(alvo, { ...opcoes, signal: prazo }) },
  });
}

/** Os lemas com nome próprio, guardados por uma hora. */
export const lemasDoAcervo = unstable_cache(
  async (): Promise<Lema[]> => {
    const supabase = banco();
    const paginas = await Promise.all(
      [0, 1, 2, 3].map((i) =>
        supabase
          .from("lemmas")
          .select("codigo, titulo, materia, topico, gatilho_reconhecimento, formula_latex, intuicao_prova")
          .order("id", { ascending: true })
          .range(i * PAGINA, (i + 1) * PAGINA - 1),
      ),
    );
    const erro = paginas.find((p) => p.error)?.error;
    if (erro) throw new Error(erro.message);
    const lemas = lemasComNome(paginas.flatMap((p) => p.data || []));
    // Vazio aqui é falha de leitura, e falha não pode ficar guardada
    if (!lemas.length) throw new Error("Nenhum lema lido");
    return lemas;
  },
  ["acervo-lemas-1", url],
  { revalidate: HORA },
);

/** Quantas questões existem em cada encontro de prova e assunto, e os lemas do mapa. Conta do banco, sem número fixo. */
export const vitrineDoAcervo = unstable_cache(
  async (): Promise<DadosVitrine> => {
    const [indice, lemas] = await Promise.all([getQuestionMetadataIndex(banco() as unknown as SupabaseLike), lemasDoAcervo()]);
    const provas: DadosVitrine["provas"] = {};
    for (const q of indice.rows) {
      const prova = q.categoria_banca === "Olimpíadas" ? "Olimpíadas" : q.banca;
      const materia = getUiMateriaName(q.materia);
      if (!prova || !materia) continue;
      provas[prova] ??= {};
      provas[prova][materia] = (provas[prova][materia] || 0) + 1;
    }
    return { total: indice.rows.length, provas, lemas: lemas.map((l) => [l.titulo, l.materia, l.quando, l.formula, l.porque, l.codigo]) };
  },
  ["acervo-vitrine-1", url],
  { revalidate: HORA },
);

/** No ar, um erro ao refazer a página mantém a última versão boa. No build e no computador, sem banco, ela sai sem os dados. */
export const noAr = () => process.env.NODE_ENV === "production" && process.env.NEXT_PHASE !== "phase-production-build";

/** O que vai junto com a página da landing, para o mapa já nascer com os pontos. */
export async function inicioDaVitrine(): Promise<InicioVitrine | null> {
  try {
    return resumir(await vitrineDoAcervo());
  } catch (e) {
    if (noAr()) throw e;
    console.warn("Landing sem o acervo:", e instanceof Error ? e.message : e);
    return null;
  }
}

/** A grade e os editais já ligados às questões do banco. São só números de questão, iguais para todo mundo. */
export const planosDoAcervo = unstable_cache(
  async () => {
    const { rows } = await getQuestionMetadataIndex(banco() as unknown as SupabaseLike);
    // Resposta vazia do banco não pode virar plano guardado por uma hora
    if (!rows.length) throw new Error("O banco não devolveu nenhuma questão");
    return { grade: planoDaGrade(rows), provas: planosDasProvas(rows) };
  },
  ["acervo-planos-2", url],
  { revalidate: HORA },
);

import { NextResponse } from "next/server";
import { getQuestionMetadataIndex, getUiMateriaName } from "@/lib/question-filters";
import { createClient } from "@/lib/supabase-server";
import type { DadosVitrine, LemaVitrine } from "@/components/landing/dados";

/** "Lema Tático de Triângulos: Configuração Canônica #148": entrada numerada, sem conteúdo para mostrar. */
const NUMERADO = /#\d+/;
const PAGINA = 1000;

/**
 * Dados do mapa da landing: quantas questões existem em cada encontro de prova
 * e assunto, e os lemas com nome próprio. Conta do banco, sem número fixo.
 */
export async function GET() {
  const supabase = await createClient();
  try {
    const lerLemas = (de: number) =>
      supabase
        .from("lemmas")
        .select("titulo, materia, gatilho_reconhecimento, formula_latex, intuicao_prova")
        .order("id", { ascending: true })
        .range(de, de + PAGINA - 1);

    const [indice, ...paginas] = await Promise.all([
      getQuestionMetadataIndex(supabase),
      ...[0, 1, 2, 3].map((i) => lerLemas(i * PAGINA)),
    ]);
    const erro = paginas.find((p) => p.error)?.error;
    if (erro) throw new Error(erro.message);

    const provas: DadosVitrine["provas"] = {};
    for (const q of indice.rows) {
      const prova = q.categoria_banca === "Olimpíadas" ? "Olimpíadas" : q.banca;
      const materia = getUiMateriaName(q.materia);
      if (!prova || !materia) continue;
      provas[prova] ??= {};
      provas[prova][materia] = (provas[prova][materia] || 0) + 1;
    }

    const lemas: LemaVitrine[] = paginas
      .flatMap((p) => p.data || [])
      .filter((l) => l.titulo && l.formula_latex && !NUMERADO.test(l.titulo))
      .map((l) => [l.titulo, l.materia, l.gatilho_reconhecimento || "", l.formula_latex, l.intuicao_prova || ""]);

    const corpo: DadosVitrine = { total: indice.rows.length, provas, lemas };
    return NextResponse.json(corpo, {
      headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" },
    });
  } catch (err: unknown) {
    console.error("Exceção no /api/vitrine:", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "Não deu para ler o acervo agora." }, { status: 503 });
  }
}

import { NextResponse } from "next/server";
import { resolveAttemptOwner } from "@/lib/attempt-owner";
import { PAINEL_VAZIO, TETO_SEGUNDOS, montarPainel, type QuestaoResumo, type TentativaBruta } from "@/lib/painel";
import { resumirEnunciado } from "@/lib/resumo-enunciado";
import { createClient } from "@/lib/supabase-server";

const MAX_TENTATIVAS = 1000;
const MAX_REVISOES = 300;
// Simulado entregue em branco não é erro nem acerto.
const RESPONDIDAS = "tipo_erro.is.null,tipo_erro.neq.simulado_em_branco";

/** Dados do painel do aluno logado. O dono vem sempre da sessão, nunca da URL. */
export async function GET() {
  try {
    const supabase = await createClient();
    const dono = await resolveAttemptOwner(supabase);
    if (!dono.ok) {
      return dono.status === 401
        ? NextResponse.json(PAINEL_VAZIO)
        : NextResponse.json({ error: dono.message }, { status: dono.status });
    }

    const [respostas, acertos, revisoes] = await Promise.all([
      supabase
        .from("tentativas")
        .select("questao_id, data_hora, tempo_segundos, acertou, tipo_erro, questoes (materia, topico)", { count: "exact" })
        .eq("aluno_id", dono.alunoId)
        .or(RESPONDIDAS)
        .order("data_hora", { ascending: false })
        .limit(MAX_TENTATIVAS),
      supabase.from("tentativas").select("id", { count: "exact", head: true }).eq("aluno_id", dono.alunoId).eq("acertou", 1),
      supabase
        .from("revisao_espacada")
        .select("item_id, repeticoes, proxima_revisao")
        .eq("aluno_id", dono.alunoId)
        .eq("item_tipo", "questao")
        .order("proxima_revisao", { ascending: true })
        .limit(MAX_REVISOES),
    ]);
    const falha = respostas.error || acertos.error || revisoes.error;
    if (falha) throw new Error(falha.message);

    const tentativas = (respostas.data || []).map((t): TentativaBruta => {
      const { questoes, ...resto } = t;
      const q = (Array.isArray(questoes) ? questoes[0] : questoes) as { materia: string | null; topico: string | null } | null;
      return { ...resto, materia: q?.materia, topico: q?.topico };
    });
    const somaTempo = tentativas.reduce((soma, t) => soma + Math.min(Math.max(0, t.tempo_segundos || 0), TETO_SEGUNDOS), 0);
    const tempoMedio = tentativas.length ? Math.round(somaTempo / tentativas.length) : null;

    const ids = [...new Set([...(revisoes.data || []).map((r) => r.item_id), ...tentativas.slice(0, 6).map((t) => t.questao_id)])];
    let questoes: QuestaoResumo[] = [];
    if (ids.length > 0) {
      const { data, error } = await supabase
        .from("questoes")
        .select("id, banca, ano, materia, topico, enunciado, figura_path")
        .in("id", ids);
      if (error) throw new Error(error.message);
      questoes = (data || []).map(({ enunciado, figura_path, ...q }) => ({ ...q, resumo: resumirEnunciado(enunciado), figura: figura_path }));
    }

    return NextResponse.json({
      ...montarPainel({
        tentativas,
        revisoes: revisoes.data || [],
        questoes,
        total: respostas.count ?? tentativas.length,
        certas: acertos.count ?? 0,
        tempoMedio,
        agora: new Date(),
      }),
      // O plano de estudo pula o que já foi feito. Os pontos do painel param em MAX_REVISOES, estes não.
      respondidas: [...new Set(tentativas.map((t) => t.questao_id))],
    });
  } catch (err: unknown) {
    // Falha não pode parecer conta nova: a tela avisa e oferece tentar de novo.
    console.error("[Painel] Falha ao montar os dados:", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "Não foi possível carregar o painel." }, { status: 500 });
  }
}

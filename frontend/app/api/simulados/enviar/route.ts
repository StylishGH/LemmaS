import { NextRequest, NextResponse } from "next/server";
import { temComoCorrigir } from "@/lib/gabarito";
import { resolveAttemptOwner } from "@/lib/attempt-owner";
import { createClient } from "@/lib/supabase-server";
import { calcularProximoIntervaloSM2 } from "@/lib/sm2";

interface EnviarSimuladoRequest {
  simuladoId?: string | null;
  questionIds?: number[];
  respostasDoUsuario: Record<number, string>; // questionId -> resposta (A, B, C, D, E)
  tempoGastoSegundos: number;
}

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient();

    const owner = await resolveAttemptOwner(supabase);
    if (!owner.ok) {
      return NextResponse.json({ error: owner.message }, { status: owner.status });
    }
    const { alunoId: validAlunoId, userId: authUserId } = owner;

    const body: EnviarSimuladoRequest = await req.json();
    const { questionIds: providedQuestionIds, respostasDoUsuario, tempoGastoSegundos = 0 } = body;
    // Vai para dentro de uma busca: só passa o que é mesmo um identificador
    const simuladoId = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(body.simuladoId ?? "") ? body.simuladoId! : null;

    if (!respostasDoUsuario) {
      return NextResponse.json({ error: "Respostas do simulado não informadas" }, { status: 400 });
    }

    // 2. Determina quais IDs de questões compõem o simulado
    let targetQuestionIds: number[] = [];
    if (Array.isArray(providedQuestionIds) && providedQuestionIds.length > 0) {
      targetQuestionIds = providedQuestionIds.map((id) => Number(id)).filter(Boolean);
    } else {
      targetQuestionIds = Object.keys(respostasDoUsuario).map((id) => Number(id)).filter(Boolean);
    }

    if (targetQuestionIds.length === 0) {
      return NextResponse.json({ error: "Nenhuma questão informada para este simulado" }, { status: 400 });
    }

    // 3. Busca metadados e gabaritos oficiais das questões
    const { data: questionsRaw, error: questionsError } = await supabase
      .from("questoes")
      .select("id, gabarito, materia, topico, banca, ano, dificuldade, tipo")
      .in("id", targetQuestionIds);

    if (questionsError || !questionsRaw || questionsRaw.length === 0) {
      return NextResponse.json({ error: "Erro ao buscar questões do simulado no banco" }, { status: 500 });
    }

    // Preserva a ordem original dos questionIds
    const questionsMap = new Map<number, any>();
    questionsRaw.forEach((q) => questionsMap.set(q.id, q));
    const questions = targetQuestionIds.map((id) => questionsMap.get(id)).filter(Boolean);

    // 4. Processa cada resposta, computa métricas e prepara gravações
    const resultados: Array<Record<string, unknown>> = [];
    const tentativasParaInserir = [];
    let acertos = 0;
    let erros = 0;
    let emBranco = 0;
    let avaliadas = 0;

    const totalRespondidas = questions.filter((q) => Boolean(respostasDoUsuario[q.id])).length;
    const tempoPorQuestao = totalRespondidas > 0 
      ? Math.max(1, Math.floor(tempoGastoSegundos / totalRespondidas)) 
      : 0;

    // Pré-carrega todo o estado SM-2 do lote em uma única consulta (elimina N+1)
    const sm2Map = new Map<number, any>();
    try {
      const { data: sm2Batch } = await supabase
        .from("revisao_espacada")
        .select("item_id, repeticoes, fator_facilidade, intervalo_dias")
        .eq("aluno_id", validAlunoId)
        .eq("item_tipo", "questao")
        .in("item_id", targetQuestionIds);

      if (Array.isArray(sm2Batch)) {
        for (const row of sm2Batch) {
          sm2Map.set(row.item_id, row);
        }
      }
    } catch (sm2PrefetchErr) {
      console.warn("Aviso ao pré-carregar SM-2 no simulado:", sm2PrefetchErr);
    }

    const sm2Upserts: any[] = [];
    const nowIso = new Date().toISOString();

    for (const question of questions) {
      const respostaAluno = respostasDoUsuario[question.id];
      const gabaritoOficial = (question.gabarito || "").trim().toUpperCase();

      // Anulada ou sem gabarito oficial: fica fora da conta, respondida ou não
      if (!temComoCorrigir(question.gabarito, question.tipo === "discursiva")) {
        resultados.push({
          questao_id: question.id,
          acertou: false,
          gabarito_ausente: true,
          resposta_enviada: respostaAluno ? String(respostaAluno).trim().toUpperCase() : null,
          gabarito: null,
        });
        continue;
      }
      avaliadas++;

      if (!respostaAluno) {
        emBranco++;
        tentativasParaInserir.push({
          questao_id: question.id,
          aluno_id: validAlunoId,
          tempo_segundos: 0,
          acertou: 0,
          tipo_erro: "simulado_em_branco",
          estrategia_usada: "Modo Simulado",
          confianca_aluno: 1,
          resposta_aluno: null,
          anotacoes: `${simuladoId ? `Simulado ${simuladoId}` : "Simulado Cronometrado"} [EM_BRANCO]`,
        });
        resultados.push({
          questao_id: question.id,
          acertou: false,
          em_branco: true,
          resposta_enviada: null,
          gabarito: gabaritoOficial,
        });
        continue;
      }

      const respostaUpper = String(respostaAluno).trim().toUpperCase();

      const acertou = respostaUpper === gabaritoOficial;

      if (acertou) acertos++;
      else erros++;

      tentativasParaInserir.push({
        questao_id: question.id,
        aluno_id: validAlunoId,
        tempo_segundos: tempoPorQuestao,
        acertou: acertou ? 1 : 0,
        tipo_erro: acertou ? "nenhum" : "simulado_incorreto",
        estrategia_usada: "Modo Simulado",
        confianca_aluno: acertou ? 4 : 2,
        resposta_aluno: respostaUpper,
        anotacoes: `${simuladoId ? `Simulado ${simuladoId}` : "Simulado Cronometrado"} [RESPOSTA:${respostaUpper}]`,
      });

      const sm2Atual = sm2Map.get(question.id);
      const repeticoesAnt = sm2Atual ? sm2Atual.repeticoes : 0;
      const efAnt = sm2Atual ? sm2Atual.fator_facilidade : 2.5;
      const intervaloAnt = sm2Atual ? sm2Atual.intervalo_dias : 1;

      const novoSm2 = calcularProximoIntervaloSM2(
        repeticoesAnt,
        efAnt,
        intervaloAnt,
        acertou,
        acertou ? 4 : 1
      );

      sm2Upserts.push({
        aluno_id: validAlunoId,
        item_tipo: "questao",
        item_id: question.id,
        repeticoes: novoSm2.repeticoes,
        fator_facilidade: novoSm2.fator_facilidade,
        intervalo_dias: novoSm2.intervalo_dias,
        proxima_revisao: novoSm2.proxima_revisao_data,
        ultima_revisao: nowIso,
      });

      resultados.push({
        questao_id: question.id,
        acertou,
        em_branco: false,
        resposta_enviada: respostaUpper,
        gabarito: gabaritoOficial,
        sm2: novoSm2,
      });
    }

    // Entregar de novo a mesma prova só completa o que faltou: as respostas entram uma vez
    let salvo = true;
    let jaGravada = false;
    if (simuladoId && tentativasParaInserir.length > 0) {
      const { data: antes } = await supabase
        .from("tentativas")
        .select("id")
        .eq("aluno_id", validAlunoId)
        .like("anotacoes", `Simulado ${simuladoId} %`)
        .limit(1);
      jaGravada = Boolean(antes?.length);
    }

    // 5. Grava todas as tentativas no Supabase com fallback resiliente para schema legado
    if (tentativasParaInserir.length > 0 && !jaGravada) {
      const { error: attemptError } = await supabase
        .from("tentativas")
        .insert(tentativasParaInserir);

      if (attemptError) {
        console.warn("Aviso ao gravar tentativas no simulado, acionando fallback de compatibilidade:", attemptError.message);
        const fallbackTentativas = tentativasParaInserir
          .filter((item) => item.tipo_erro !== "simulado_em_branco")
          .map(({ resposta_aluno, ...rest }) => rest);
        if (fallbackTentativas.length > 0) {
          const { error: fallbackError } = await supabase
            .from("tentativas")
            .insert(fallbackTentativas);
          if (fallbackError) {
            console.error("Erro crítico ao gravar tentativas do simulado no fallback:", fallbackError);
            salvo = false;
          }
        }
      }
    }

    // A agenda de revisão só anda depois que as respostas entraram: assim, tentar de novo não conta duas vezes
    if (sm2Upserts.length > 0 && salvo && !jaGravada) {
      const { error: sm2Error } = await supabase
        .from("revisao_espacada")
        .upsert(sm2Upserts, { onConflict: "aluno_id,item_tipo,item_id" });
      if (sm2Error) {
        console.warn("Aviso ao gravar lote SM-2 no simulado:", sm2Error.message);
        // Sem agenda gravada, a tela não pode prometer o dia da revisão
        for (const r of resultados) delete r.sm2;
      }
    } else if (jaGravada) for (const r of resultados) delete r.sm2;

    // 6. Atualiza ou insere o registro do simulado na tabela simulados (se usuário autenticado)
    if (authUserId) {
      try {
        const idFinalSimulado = simuladoId || crypto.randomUUID();
        const bancasPresentes = Array.from(
          new Set(questions.map((q) => q.banca).filter(Boolean))
        ) as string[];

        const desfecho = {
          status: "finalizado",
          acertos,
          erros,
          em_branco: emBranco,
          tempo_gasto_segundos: tempoGastoSegundos,
          finalizado_em: new Date().toISOString(),
        };
        // O registro nasce em /criar com o tempo da prova. Aqui só entra o resultado, para esse tempo não se perder.
        const { data: atualizado, error: erroAoAtualizar } = await supabase
          .from("simulados")
          .update(desfecho)
          .eq("id", idFinalSimulado)
          .eq("aluno_id", authUserId)
          .select("id");

        if (erroAoAtualizar) throw erroAoAtualizar;
        if (!atualizado?.length) {
          const { error: erroAoInserir } = await supabase.from("simulados").insert({
            ...desfecho,
            id: idFinalSimulado,
            aluno_id: authUserId,
            bancas: bancasPresentes.length > 0 ? bancasPresentes : ["Geral"],
            total_questoes: questions.length,
            tempo_total_segundos: tempoGastoSegundos,
            com_tempo: true,
          });
          if (erroAoInserir) throw erroAoInserir;
        }
      } catch (simuladoSaveErr) {
        console.error("Erro ao persistir registro em simulados:", simuladoSaveErr);
        salvo = false;
      }
    }

    const taxa = avaliadas > 0 ? Math.round((acertos / avaliadas) * 100) : 0;

    return NextResponse.json({
      success: true,
      /** Falso: a correção vale, mas algo não entrou no histórico e a tela oferece salvar de novo. */
      salvo,
      resultado: {
        simuladoId: simuladoId || null,
        totalQuestoes: questions.length,
        acertos,
        erros,
        emBranco,
        foraDaConta: questions.length - avaliadas,
        taxaAcerto: taxa,
        tempoGastoSegundos,
        resultados,
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Erro interno ao processar envio do simulado";
    console.error("Erro crítico ao enviar simulado:", err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
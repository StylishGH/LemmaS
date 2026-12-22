import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase-server";
import { inferirMotivacoes, lerMotivos, objetivoAtual, provasDaConta } from "@/lib/objetivos";
import { CPF_REPETIDO, cpfRepetido } from "@/lib/validation";

export async function GET() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user?.email) {
      return NextResponse.json({ ok: false, error: "Não autenticado" }, { status: 401 });
    }

    const { data: dbUser, error: dbError } = await supabase
      .from("usuarios")
      .select("*")
      .eq("email", user.email)
      .maybeSingle();

    if (dbError) {
      console.error("[API Profile GET] Erro ao buscar usuário no Supabase:", dbError);
      return NextResponse.json({ ok: false, error: "Erro ao consultar banco de dados" }, { status: 500 });
    }

    const parsedMotivos = lerMotivos(dbUser?.motivos);

    const motivacoes = inferirMotivacoes(
      dbUser?.concursos_foco,
      parsedMotivos.motivacoes_selecionadas,
      parsedMotivos
    );

    const rawGoogleAvatar = user.user_metadata?.avatar_url || user.user_metadata?.picture || null;
    const googleAvatar = typeof rawGoogleAvatar === "string" && !rawGoogleAvatar.startsWith("data:") ? rawGoogleAvatar : null;

    // Foto do banco (base64 ou URL) tem prioridade absoluta sobre o avatar padrão do Google
    const fotoFinal = parsedMotivos.foto_url !== undefined ? parsedMotivos.foto_url : googleAvatar;

    return NextResponse.json({
      ok: true,
      profile: {
        id: dbUser?.id || user.id,
        nome: dbUser?.nome || user.user_metadata?.full_name || user.email.split("@")[0],
        email: user.email,
        escolaridade: dbUser?.escolaridade || "Ensino Superior",
        faculdade: dbUser?.faculdade || "",
        curso: dbUser?.curso || "",
        concursos_foco: dbUser?.concursos_foco || "",
        cpf: dbUser?.cpf || "",
        celular: dbUser?.celular || "",
        cep: dbUser?.cep || "",
        logradouro: dbUser?.logradouro || "",
        numero: dbUser?.numero || "",
        bairro: dbUser?.bairro || "",
        cidade: dbUser?.cidade || "",
        estado: dbUser?.estado || "RJ",
        verificado: dbUser?.verificado ?? (user.email_confirmed_at ? 1 : 0),
        fotoUrl: fotoFinal,
        motivacoesSelecionadas: motivacoes,
        objetivoPrincipal: parsedMotivos.objetivo_principal !== undefined
          ? objetivoAtual(parsedMotivos.objetivo_principal)
          : (motivacoes[0] || null),
        objetivosSecundarios: Array.isArray(parsedMotivos.objetivos_secundarios)
          ? parsedMotivos.objetivos_secundarios.map((id: string) => objetivoAtual(id))
          : motivacoes.slice(1),
        disponibilidadeMinutos: typeof parsedMotivos.disponibilidade_minutos === "number"
          ? parsedMotivos.disponibilidade_minutos
          : 45,
        metaTipo: parsedMotivos.meta_tipo || "questoes",
        conteudosSelecionados: Array.isArray(parsedMotivos.conteudos_selecionados)
          ? parsedMotivos.conteudos_selecionados
          : (Array.isArray(parsedMotivos.conceitos_selecionados) ? parsedMotivos.conceitos_selecionados : []),
        conteudosRecomendados: Array.isArray(parsedMotivos.conteudos_recomendados)
          ? parsedMotivos.conteudos_recomendados
          : [],
        concursosSelecionados: provasDaConta(parsedMotivos),
        conceitosSelecionados: Array.isArray(parsedMotivos.conceitos_selecionados) ? parsedMotivos.conceitos_selecionados : [],
        pedagogicalPreference: parsedMotivos.pedagogical_preference || "conceitual",
        complemento: parsedMotivos.faturamento?.complemento || "",
        dataNascimento: parsedMotivos.faturamento?.data_nascimento || "",
        optInNotificacoes: parsedMotivos.faturamento?.opt_in_notificacoes ?? false,
      },
    });
  } catch (err: any) {
    console.error("[API Profile GET] Erro inesperado:", err);
    return NextResponse.json({ ok: false, error: err?.message || "Erro interno" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user?.email) {
      return NextResponse.json({ ok: false, error: "Não autenticado" }, { status: 401 });
    }

    const body = await req.json();

    // 1. Busca registro atual para merge seguro de JSON em `motivos`
    const { data: existing, error: readError } = await supabase
      .from("usuarios")
      .select("id, motivos, concursos_foco")
      .eq("email", user.email)
      .maybeSingle();

    if (readError) {
      console.error("[API Profile POST] Erro ao ler usuário atual:", readError);
    }

    let currentMotivos: Record<string, any> = {};
    if (existing?.motivos) {
      try {
        currentMotivos = typeof existing.motivos === "string" ? JSON.parse(existing.motivos) : existing.motivos;
      } catch (err) {
        console.warn("[API Profile POST] Falha no parse dos motivos existentes:", err);
      }
    }

    // 2. Merge de campos no objeto `motivos`
    const mergedMotivos: Record<string, any> = { ...currentMotivos };

    // Tratamento de foto: null explícito remove; string atualiza; undefined preserva
    if (body.fotoUrl !== undefined) {
      mergedMotivos.foto_url = body.fotoUrl;
    }
    if (body.motivacoesSelecionadas !== undefined) {
      mergedMotivos.motivacoes_selecionadas = body.motivacoesSelecionadas;
    }
    if (body.concursosSelecionados !== undefined) {
      mergedMotivos.concursos_selecionados = body.concursosSelecionados;
    }
    if (body.conceitosSelecionados !== undefined) {
      mergedMotivos.conceitos_selecionados = body.conceitosSelecionados;
    }
    if (body.pedagogicalPreference !== undefined) {
      mergedMotivos.pedagogical_preference = body.pedagogicalPreference;
    }
    if (body.objetivoPrincipal !== undefined) {
      mergedMotivos.objetivo_principal = body.objetivoPrincipal;
    }
    if (body.objetivosSecundarios !== undefined) {
      mergedMotivos.objetivos_secundarios = body.objetivosSecundarios;
    }
    if (body.disponibilidadeMinutos !== undefined) {
      mergedMotivos.disponibilidade_minutos = body.disponibilidadeMinutos;
    }
    if (typeof body.metaQuestoesDia === "number" && body.metaQuestoesDia > 0) {
      mergedMotivos.meta_questoes_dia = body.metaQuestoesDia;
    }
    if (typeof body.semestre === "string") {
      mergedMotivos.semestre = body.semestre.slice(0, 40);
    }
    if (body.metaTipo !== undefined) {
      mergedMotivos.meta_tipo = body.metaTipo;
    }
    if (body.conteudosSelecionados !== undefined) {
      mergedMotivos.conteudos_selecionados = body.conteudosSelecionados;
    }
    if (body.conteudosRecomendados !== undefined) {
      mergedMotivos.conteudos_recomendados = body.conteudosRecomendados;
    }

    // Faturamento (dados adicionais que não possuem coluna própria na tabela usuarios)
    if (
      body.complemento !== undefined ||
      body.dataNascimento !== undefined ||
      body.optInNotificacoes !== undefined
    ) {
      mergedMotivos.faturamento = {
        ...(mergedMotivos.faturamento || {}),
        ...(body.complemento !== undefined ? { complemento: body.complemento } : {}),
        ...(body.dataNascimento !== undefined ? { data_nascimento: body.dataNascimento } : {}),
        ...(body.optInNotificacoes !== undefined ? { opt_in_notificacoes: body.optInNotificacoes } : {}),
      };
    }

    // 3. Monta payload para atualizar as colunas reais de `public.usuarios`
    const updatePayload: Record<string, any> = {
      motivos: JSON.stringify(mergedMotivos),
    };

    if (body.nome !== undefined) updatePayload.nome = body.nome;
    if (body.escolaridade !== undefined) updatePayload.escolaridade = body.escolaridade;
    if (body.faculdade !== undefined) updatePayload.faculdade = body.faculdade;
    if (body.focoConcurso !== undefined) updatePayload.concursos_foco = body.focoConcurso;

    // Colunas de dados fiscais e endereço
    // Vazio vai como nulo: a coluna não aceita dois valores iguais, e "" contaria como um
    if (body.cpf !== undefined) updatePayload.cpf = String(body.cpf || "").replace(/\D/g, "") || null;
    if (body.celular !== undefined) updatePayload.celular = body.celular;
    if (body.cep !== undefined) updatePayload.cep = body.cep;
    if (body.logradouro !== undefined) updatePayload.logradouro = body.logradouro;
    if (body.numero !== undefined) updatePayload.numero = body.numero;
    if (body.bairro !== undefined) updatePayload.bairro = body.bairro;
    if (body.cidade !== undefined) updatePayload.cidade = body.cidade;
    if (body.estado !== undefined) updatePayload.estado = body.estado;

    // 4. Executa UPDATE se existir, ou INSERT se for primeiro acesso
    if (existing?.id) {
      const { error: updateError } = await supabase
        .from("usuarios")
        .update(updatePayload)
        .eq("email", user.email);

      if (updateError) {
        if (cpfRepetido(updateError)) return NextResponse.json({ ok: false, error: CPF_REPETIDO }, { status: 409 });
        console.error("[API Profile POST] Erro no update do Supabase:", updateError);
        return NextResponse.json({ ok: false, error: updateError.message }, { status: 500 });
      }
    } else {
      const { error: insertError } = await supabase
        .from("usuarios")
        .insert({
          email: user.email,
          nome: body.nome || user.user_metadata?.full_name || user.email.split("@")[0],
          senha_hash: "supabase_managed",
          verificado: user.email_confirmed_at ? 1 : 0,
          ...updatePayload,
        });

      if (insertError) {
        if (cpfRepetido(insertError)) return NextResponse.json({ ok: false, error: CPF_REPETIDO }, { status: 409 });
        console.error("[API Profile POST] Erro no insert do Supabase:", insertError);
        return NextResponse.json({ ok: false, error: insertError.message }, { status: 500 });
      }
    }

    return NextResponse.json({
      ok: true,
      message: "Perfil atualizado com sucesso",
      savedMotivos: mergedMotivos,
    });
  } catch (err: any) {
    console.error("[API Profile POST] Erro inesperado:", err);
    return NextResponse.json({ ok: false, error: err?.message || "Erro interno" }, { status: 500 });
  }
}

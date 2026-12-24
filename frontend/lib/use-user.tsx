"use client";

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from "react";
import { PAINEL } from "@/lib/destino";
import { createClient } from "@/lib/supabase";
import { inferirMotivacoes, lerMotivos, materiasDaConta, objetivoAtual, provasDaConta } from "@/lib/objetivos";

export interface UserProfile {
  id?: number | string;
  nome: string;
  email: string;
  escolaridade: string;
  faculdade: string;
  semestre: string;
  concursosSelecionados: string[];
  motivacoesSelecionadas: string[];
  conceitosSelecionados?: string[];
  // Personalização Pedagógica V2
  objetivoPrincipal?: string | null;
  objetivosSecundarios?: string[];
  disponibilidadeMinutos?: number;
  metaTipo?: "questoes" | "sessoes";
  conteudosSelecionados?: string[];
  conteudosRecomendados?: string[];
  metaQuestoesDia: number;
  streakDias: number;
  focoConcurso: string;
  pedagogicalPreference?: string;
  fotoUrl?: string | null;
  isGuest: boolean;
  emailVerificado: boolean;
  // Dados fiscais, endereço e faturamento (NFS-e)
  cpf?: string;
  celular?: string;
  cep?: string;
  logradouro?: string;
  numero?: string;
  complemento?: string;
  bairro?: string;
  cidade?: string;
  estado?: string;
  dataNascimento?: string;
  optInNotificacoes?: boolean;
}

export const DEFAULT_GUEST_PROFILE: UserProfile = {
  nome: "Visitante",
  email: "",
  escolaridade: "",
  faculdade: "",
  semestre: "",
  concursosSelecionados: [],
  motivacoesSelecionadas: [],
  conceitosSelecionados: [],
  objetivoPrincipal: null,
  objetivosSecundarios: [],
  disponibilidadeMinutos: 45,
  metaTipo: "questoes",
  conteudosSelecionados: [],
  conteudosRecomendados: [],
  metaQuestoesDia: 0,
  streakDias: 0,
  focoConcurso: "Matemática Geral",
  pedagogicalPreference: "conceitual",
  fotoUrl: null,
  isGuest: true,
  emailVerificado: false,
  cpf: "",
  celular: "",
  cep: "",
  logradouro: "",
  numero: "",
  complemento: "",
  bairro: "",
  cidade: "",
  estado: "RJ",
  dataNascimento: "",
  optInNotificacoes: false,
};

export function getInitials(name?: string): string {
  if (!name || !name.trim()) return "AL";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/**
 * Calcula o streak de dias consecutivos com base no histórico de tentativas.
 */
export function calcularStreakDias(tentativas: { data_hora?: string | null }[]): number {
  if (!tentativas || tentativas.length === 0) return 0;

  const datasSet = new Set<string>();
  for (const t of tentativas) {
    if (!t.data_hora) continue;
    const d = new Date(t.data_hora);
    const ano = d.getFullYear();
    const mes = String(d.getMonth() + 1).padStart(2, "0");
    const dia = String(d.getDate()).padStart(2, "0");
    datasSet.add(`${ano}-${mes}-${dia}`);
  }

  if (datasSet.size === 0) return 0;

  const agora = new Date();
  const formatYMD = (date: Date) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  };

  const hojeStr = formatYMD(agora);
  const ontem = new Date(agora);
  ontem.setDate(ontem.getDate() - 1);
  const ontemStr = formatYMD(ontem);

  // Se não estudou hoje nem ontem, o streak quebrou
  if (!datasSet.has(hojeStr) && !datasSet.has(ontemStr)) {
    return 0;
  }

  let cursor = datasSet.has(hojeStr) ? new Date(agora) : new Date(ontem);
  let streak = 0;

  while (true) {
    const cursorStr = formatYMD(cursor);
    if (datasSet.has(cursorStr)) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }

  return streak;
}

const STORAGE_KEY = "lemmas_user_profile";
export const CUSTOM_AVATAR_KEY = "lemmas_custom_avatar";

function getCachedProfile(): UserProfile | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        return parsed;
      }
    }
  } catch {
    // Falha silenciosa de JSON
  }
  return null;
}

export interface UserContextType {
  profile: UserProfile;
  isAuthenticated: boolean;
  loading: boolean;
  /** Só é verdade quando o banco respondeu que a conta está sem CPF. Falha de leitura não conta. */
  faltaCpf: boolean;
  initials: string;
  /** Falha com a mensagem pronta para a tela quando o banco não guarda. */
  saveProfile: (updated: Partial<UserProfile>) => Promise<void>;
  logout: () => Promise<void>;
  refresh: (providedUser?: any) => Promise<UserProfile | null>;
  reenviarEmailVerificacao: () => Promise<{ success: boolean; error?: string }>;
  validarCodigoVerificacao: (codigo: string) => Promise<{ success: boolean; error?: string }>;
}

const UserContext = createContext<UserContextType | null>(null);

export function isUserEmailVerified(user: any): boolean {
  if (!user) return false;
  if (user.email_confirmed_at || user.confirmed_at) return true;
  const isGoogleOrOAuth = Boolean(
    user.app_metadata?.provider === "google" ||
    (Array.isArray(user.app_metadata?.providers) && user.app_metadata.providers.includes("google")) ||
    user.user_metadata?.email_verified === true ||
    (Array.isArray(user.identities) && user.identities.some((id: any) => id.provider === "google" || id.identity_data?.email_verified === true))
  );
  return isGoogleOrOAuth;
}

export function UserProvider({ children }: { children: React.ReactNode }) {
  const supabase = useMemo(() => createClient(), []);

  // Start with guest profile and loading state true
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_GUEST_PROFILE);
  const [loading, setLoading] = useState<boolean>(true);
  const [faltaCpf, setFaltaCpf] = useState(false);

  const fetchProfile = useCallback(async (providedUser?: any): Promise<UserProfile | null> => {
    try {
      let user = providedUser;
      if (!user) {
        const { data } = await supabase.auth.getUser();
        user = data?.user;
      }

      if (user && user.email) {
        const rawGoogleAvatar = user.user_metadata?.avatar_url || user.user_metadata?.picture || null;
        // Descarta data: base64 do metadata para impedir que cookies inflem
        const googleAvatar = typeof rawGoogleAvatar === "string" && !rawGoogleAvatar.startsWith("data:") ? rawGoogleAvatar : null;

        if (user.user_metadata?.avatar_url && typeof user.user_metadata.avatar_url === "string" && user.user_metadata.avatar_url.startsWith("data:")) {
          try {
            await supabase.auth.updateUser({ data: { avatar_url: null } });
          } catch {}
        }

        const cached = getCachedProfile();
        let cachedCustomAvatar: string | null = null;
        if (typeof window !== "undefined") {
          try {
            cachedCustomAvatar = localStorage.getItem(CUSTOM_AVATAR_KEY);
          } catch {}
        }

        // Prioridade estrita do avatar:
        // Foto customizada persistida (base64 ou URL) NUNCA é descartada pelo Google Avatar
        const initialAvatar =
          cachedCustomAvatar ||
          (cached?.fotoUrl && cached.fotoUrl !== googleAvatar ? cached.fotoUrl : null) ||
          googleAvatar ||
          null;

        const emailConfirmadoNoAuth = isUserEmailVerified(user);

        let loadedProfile: UserProfile = {
          ...DEFAULT_GUEST_PROFILE,
          ...(cached || {}),
          id: user.id,
          nome: user.user_metadata?.full_name || user.user_metadata?.name || cached?.nome || user.email.split("@")[0] || "Aluno LEMMAS",
          email: user.email,
          fotoUrl: initialAvatar,
          isGuest: false,
          emailVerificado: emailConfirmadoNoAuth,
        };

        try {
          const { data: dbUser } = await supabase
            .from("usuarios")
            .select("id, nome, email, escolaridade, faculdade, curso, concursos_foco, motivos, verificado, cpf, celular, cep, logradouro, numero, bairro, cidade, estado")
            .eq("email", user.email)
            .maybeSingle();

          let targetId = dbUser?.id;
          const estaVerificado = emailConfirmadoNoAuth || Boolean(dbUser?.verificado === 1);
          loadedProfile.emailVerificado = estaVerificado;

          // Se o email está confirmado no Auth/Google mas a tabela usuarios ainda tem verificado=0, sincroniza
          if (estaVerificado && dbUser && dbUser.verificado !== 1) {
            try {
              await supabase
                .from("usuarios")
                .update({ verificado: 1 })
                .eq("email", user.email);
            } catch (syncErr) {
              console.warn("Aviso ao sincronizar verificado=1 no Postgres:", syncErr);
            }
          }

          if (dbUser) setFaltaCpf(!dbUser.cpf);

          if (dbUser) {
            let fotoDoBanco: string | null | undefined = undefined;
            let concursosSalvos: string[] = [];
            let motivacoesSalvas: string[] = [];
            let conceitosSalvos: string[] = [];
            let pedPrefSalva: string | undefined = undefined;
            let parsedFaturamento: Record<string, any> = {};

            if (dbUser.motivos) {
              try {
                const parsed = typeof dbUser.motivos === "string" ? JSON.parse(dbUser.motivos) : dbUser.motivos;
                if (parsed && typeof parsed === "object") {
                  if (parsed.foto_url !== undefined) {
                    fotoDoBanco = parsed.foto_url;
                    if (typeof window !== "undefined") {
                      if (parsed.foto_url) {
                        localStorage.setItem(CUSTOM_AVATAR_KEY, parsed.foto_url);
                      } else if (parsed.foto_url === null) {
                        localStorage.removeItem(CUSTOM_AVATAR_KEY);
                      }
                    }
                  }
                  concursosSalvos = provasDaConta(parsed);
                  if (Array.isArray(parsed.motivacoes_selecionadas)) motivacoesSalvas = parsed.motivacoes_selecionadas;
                  if (Array.isArray(parsed.conceitos_selecionados)) conceitosSalvos = parsed.conceitos_selecionados;
                  if (parsed.pedagogical_preference) pedPrefSalva = parsed.pedagogical_preference;
                  if (parsed.faturamento && typeof parsed.faturamento === "object") {
                    parsedFaturamento = parsed.faturamento;
                  }
                }
              } catch (parseErr) {
                console.warn("Aviso no parse de motivos do usuário:", parseErr);
              }
            }

            // Resolução robusta de objetivos ativos:
            // Se `motivacoesSalvas` estiver vazio (ex: usuário veio de onboarding),
            // recupera via heurística a partir de `concursos_foco`.
            const motivacoesRecuperadas = inferirMotivacoes(
              dbUser.concursos_foco,
              motivacoesSalvas,
              dbUser.motivos
            );

            // Parsing dos novos campos de personalização pedagógica V2 (com compatibilidade retroativa)
            const parsedMotivosObj = lerMotivos(dbUser.motivos);

            const objetivoPrincipalSalvo = parsedMotivosObj.objetivo_principal !== undefined
              ? objetivoAtual(parsedMotivosObj.objetivo_principal)
              : (motivacoesRecuperadas[0] || null);

            const objetivosSecundariosSalvos = Array.isArray(parsedMotivosObj.objetivos_secundarios)
              ? parsedMotivosObj.objetivos_secundarios.map((id: string) => objetivoAtual(id))
              : motivacoesRecuperadas.slice(1);

            const disponibilidadeSalva = typeof parsedMotivosObj.disponibilidade_minutos === "number"
              ? parsedMotivosObj.disponibilidade_minutos
              : (loadedProfile.disponibilidadeMinutos || 45);

            const metaTipoSalva = parsedMotivosObj.meta_tipo === "sessoes" || parsedMotivosObj.meta_tipo === "questoes"
              ? parsedMotivosObj.meta_tipo
              : "questoes";

            const conteudosSelecionadosSalvos = materiasDaConta(parsedMotivosObj);

            const conteudosRecomendadosSalvos = Array.isArray(parsedMotivosObj.conteudos_recomendados)
              ? parsedMotivosObj.conteudos_recomendados
              : [];

            // Resolução do avatar: banco explícito > cache local customizado > Google Avatar
            let resolvedFoto: string | null = null;
            if (fotoDoBanco !== undefined) {
              resolvedFoto = fotoDoBanco;
            } else if (cachedCustomAvatar) {
              resolvedFoto = cachedCustomAvatar;
            } else if (googleAvatar) {
              resolvedFoto = googleAvatar;
            }

            loadedProfile = {
              ...loadedProfile,
              id: dbUser.id,
              nome: dbUser.nome || loadedProfile.nome,
              escolaridade: dbUser.escolaridade || loadedProfile.escolaridade,
              faculdade: dbUser.faculdade || loadedProfile.faculdade,
              focoConcurso: dbUser.concursos_foco || loadedProfile.focoConcurso,
              fotoUrl: resolvedFoto,
              concursosSelecionados: concursosSalvos.length > 0 ? concursosSalvos : (loadedProfile.concursosSelecionados || []),
              motivacoesSelecionadas: motivacoesRecuperadas.length > 0 ? motivacoesRecuperadas : (loadedProfile.motivacoesSelecionadas || []),
              conceitosSelecionados: conceitosSalvos.length > 0 ? conceitosSalvos : (loadedProfile.conceitosSelecionados || []),
              objetivoPrincipal: objetivoPrincipalSalvo,
              objetivosSecundarios: objetivosSecundariosSalvos,
              disponibilidadeMinutos: disponibilidadeSalva,
              metaQuestoesDia: typeof parsedMotivosObj.meta_questoes_dia === "number"
                ? parsedMotivosObj.meta_questoes_dia
                : loadedProfile.metaQuestoesDia,
              semestre: typeof parsedMotivosObj.semestre === "string" ? parsedMotivosObj.semestre : loadedProfile.semestre,
              metaTipo: metaTipoSalva,
              conteudosSelecionados: conteudosSelecionadosSalvos,
              conteudosRecomendados: conteudosRecomendadosSalvos,
              pedagogicalPreference: pedPrefSalva || loadedProfile.pedagogicalPreference || "conceitual",
              emailVerificado: estaVerificado,
              cpf: dbUser.cpf || loadedProfile.cpf || "",
              celular: dbUser.celular || loadedProfile.celular || "",
              cep: dbUser.cep || loadedProfile.cep || "",
              logradouro: dbUser.logradouro || loadedProfile.logradouro || "",
              numero: dbUser.numero || loadedProfile.numero || "",
              bairro: dbUser.bairro || loadedProfile.bairro || "",
              cidade: dbUser.cidade || loadedProfile.cidade || "",
              estado: dbUser.estado || loadedProfile.estado || "RJ",
              complemento: parsedFaturamento.complemento || loadedProfile.complemento || "",
              dataNascimento: parsedFaturamento.data_nascimento || loadedProfile.dataNascimento || "",
              optInNotificacoes: parsedFaturamento.opt_in_notificacoes ?? loadedProfile.optInNotificacoes ?? false,
            };
          } else if (user.email) {
            const { data: novoDbUser } = await supabase
              .from("usuarios")
              .insert({
                nome: loadedProfile.nome,
                email: user.email,
                senha_hash: "supabase_managed",
                verificado: estaVerificado ? 1 : 0,
              })
              .select("id, nome, email, escolaridade, faculdade, curso, concursos_foco, verificado")
              .maybeSingle();

            if (novoDbUser) {
              setFaltaCpf(true);
              targetId = novoDbUser.id;
              loadedProfile = {
                ...loadedProfile,
                id: novoDbUser.id,
                nome: novoDbUser.nome || loadedProfile.nome,
                escolaridade: novoDbUser.escolaridade || loadedProfile.escolaridade,
                faculdade: novoDbUser.faculdade || loadedProfile.faculdade,
                focoConcurso: novoDbUser.concursos_foco || loadedProfile.focoConcurso,
                emailVerificado: estaVerificado,
              };
            }
          }

          // Calcula streak factual consultando as datas das tentativas
          if (targetId) {
            const { data: tentativasDatas } = await supabase
              .from("tentativas")
              .select("data_hora")
              .eq("aluno_id", targetId)
              .order("data_hora", { ascending: false })
              .limit(100);

            if (tentativasDatas && tentativasDatas.length > 0) {
              loadedProfile.streakDias = calcularStreakDias(tentativasDatas);
            }
          }
        } catch (dbErr) {
          console.warn("Aviso na sincronização do perfil com Postgres:", dbErr);
        }

        setProfile(loadedProfile);
        if (typeof window !== "undefined") {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(loadedProfile));
        }
        setLoading(false);
        return loadedProfile;
      }

      // Sessão sem usuário autenticado (modo local/visitante)
      const cached = getCachedProfile();
      if (cached) {
        setProfile(cached);
      } else {
        setProfile(DEFAULT_GUEST_PROFILE);
      }
    } catch {
      const cached = getCachedProfile();
      if (cached) {
        setProfile(cached);
      } else {
        setProfile(DEFAULT_GUEST_PROFILE);
      }
    } finally {
      setLoading(false);
    }
    return null;
  }, [supabase]);

  useEffect(() => {
    // Carrega cache imediatamente para UX instantânea sem piscar tela
    const cached = getCachedProfile();
    if (cached) {
      setProfile(cached);
      setLoading(false);
    }
    // SEMPRE dispara revalidação em segundo plano (SWR) para garantir sincronização com Supabase Auth e Postgres
    fetchProfile();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" || event === "USER_UPDATED" || event === "TOKEN_REFRESHED") {
        setTimeout(() => {
          fetchProfile(session?.user);
        }, 0);
      } else if (event === "SIGNED_OUT") {
        if (typeof window !== "undefined") {
          localStorage.removeItem(STORAGE_KEY);
        }
        setFaltaCpf(false);
        setProfile(DEFAULT_GUEST_PROFILE);
      }
    });

    const handleStorageEvent = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (parsed && typeof parsed === "object") {
            setProfile(parsed);
          }
        } catch {}
      }
    };

    if (typeof window !== "undefined") {
      window.addEventListener("storage", handleStorageEvent);
    }

    return () => {
      subscription.unsubscribe();
      if (typeof window !== "undefined") {
        window.removeEventListener("storage", handleStorageEvent);
      }
    };
  }, [fetchProfile, supabase]);

  const saveProfile = async (updated: Partial<UserProfile>) => {
    const next = { ...profile, ...updated };
    setProfile(next);

    if (typeof window !== "undefined") {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));

      if (updated.fotoUrl !== undefined) {
        if (updated.fotoUrl) {
          localStorage.setItem(CUSTOM_AVATAR_KEY, updated.fotoUrl);
        } else {
          localStorage.removeItem(CUSTOM_AVATAR_KEY);
        }
      }
    }

    // O banco recusou: a tela volta ao que está mesmo guardado
    const desfazer = () => {
      setProfile(profile);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
        if (updated.fotoUrl !== undefined) {
          if (profile.fotoUrl) localStorage.setItem(CUSTOM_AVATAR_KEY, profile.fotoUrl);
          else localStorage.removeItem(CUSTOM_AVATAR_KEY);
        }
      } catch {}
    };

    if (!next.isGuest && next.email) {
      let recusa: string | null = null;
      // 1. Tenta salvar via rota de API dedicada (SSR Server Supabase com cookies autenticados)
      try {
        const res = await fetch("/api/user/profile", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            nome: next.nome,
            escolaridade: next.escolaridade,
            faculdade: next.faculdade,
            focoConcurso: next.focoConcurso,
            fotoUrl: next.fotoUrl,
            concursosSelecionados: next.concursosSelecionados,
            motivacoesSelecionadas: next.motivacoesSelecionadas,
            conceitosSelecionados: next.conceitosSelecionados,
            objetivoPrincipal: next.objetivoPrincipal,
            objetivosSecundarios: next.objetivosSecundarios,
            disponibilidadeMinutos: next.disponibilidadeMinutos,
            metaQuestoesDia: next.metaQuestoesDia,
            semestre: next.semestre,
            metaTipo: next.metaTipo,
            conteudosSelecionados: next.conteudosSelecionados,
            conteudosRecomendados: next.conteudosRecomendados,
            pedagogicalPreference: next.pedagogicalPreference,
            cpf: next.cpf,
            celular: next.celular,
            cep: next.cep,
            logradouro: next.logradouro,
            numero: next.numero,
            complemento: next.complemento,
            bairro: next.bairro,
            cidade: next.cidade,
            estado: next.estado,
            dataNascimento: next.dataNascimento,
            optInNotificacoes: next.optInNotificacoes,
          }),
        });

        if (res.ok) {
          return;
        }
        if (res.status === 409) recusa = (await res.json().catch(() => null))?.error || "Não deu para salvar agora.";
      } catch (apiErr) {
        console.warn("Aviso na chamada da API /api/user/profile, usando fallback direto no Supabase Client:", apiErr);
      }

      if (recusa) {
        desfazer();
        throw new Error(recusa);
      }

      // 2. Fallback direto no Supabase Client
      try {
        let parsed: Record<string, any> = {};
        try {
          const { data: dbUser } = await supabase
            .from("usuarios")
            .select("motivos")
            .eq("email", next.email)
            .maybeSingle();

          if (dbUser?.motivos) {
            parsed = typeof dbUser.motivos === "string" ? JSON.parse(dbUser.motivos) : dbUser.motivos;
          }
        } catch {}

        if (next.fotoUrl !== undefined) {
          parsed.foto_url = next.fotoUrl;
        }
        if (next.concursosSelecionados !== undefined) {
          parsed.concursos_selecionados = next.concursosSelecionados;
        }
        if (next.motivacoesSelecionadas !== undefined) {
          parsed.motivacoes_selecionadas = next.motivacoesSelecionadas;
        }
        if (next.pedagogicalPreference !== undefined) {
          parsed.pedagogical_preference = next.pedagogicalPreference;
        }
        if (next.objetivoPrincipal !== undefined) {
          parsed.objetivo_principal = next.objetivoPrincipal;
        }
        if (next.objetivosSecundarios !== undefined) {
          parsed.objetivos_secundarios = next.objetivosSecundarios;
        }
        if (next.disponibilidadeMinutos !== undefined) {
          parsed.disponibilidade_minutos = next.disponibilidadeMinutos;
        }
        if (next.metaQuestoesDia) {
          parsed.meta_questoes_dia = next.metaQuestoesDia;
        }
        if (next.semestre) {
          parsed.semestre = next.semestre;
        }
        if (next.metaTipo !== undefined) {
          parsed.meta_tipo = next.metaTipo;
        }
        if (next.conteudosSelecionados !== undefined) {
          parsed.conteudos_selecionados = next.conteudosSelecionados;
        }
        if (next.conteudosRecomendados !== undefined) {
          parsed.conteudos_recomendados = next.conteudosRecomendados;
        }
        if (next.conceitosSelecionados !== undefined) {
          parsed.conceitos_selecionados = next.conceitosSelecionados;
        }
        if (
          next.complemento !== undefined ||
          next.dataNascimento !== undefined ||
          next.optInNotificacoes !== undefined
        ) {
          parsed.faturamento = {
            ...(parsed.faturamento || {}),
            ...(next.complemento !== undefined ? { complemento: next.complemento } : {}),
            ...(next.dataNascimento !== undefined ? { data_nascimento: next.dataNascimento } : {}),
            ...(next.optInNotificacoes !== undefined ? { opt_in_notificacoes: next.optInNotificacoes } : {}),
          };
        }

        const updatePayload: Record<string, any> = {
          nome: next.nome,
          escolaridade: next.escolaridade,
          faculdade: next.faculdade,
          concursos_foco: next.focoConcurso,
          motivos: JSON.stringify(parsed),
        };

        if (next.cpf) updatePayload.cpf = next.cpf;
        if (next.celular) updatePayload.celular = next.celular;
        if (next.cep) updatePayload.cep = next.cep;
        if (next.logradouro) updatePayload.logradouro = next.logradouro;
        if (next.numero) updatePayload.numero = next.numero;
        if (next.bairro) updatePayload.bairro = next.bairro;
        if (next.cidade) updatePayload.cidade = next.cidade;
        if (next.estado) updatePayload.estado = next.estado;

        const { error: upsertErr } = await supabase
          .from("usuarios")
          .upsert({
            email: next.email,
            ...updatePayload,
            senha_hash: "supabase_managed",
          }, { onConflict: "email" });

        if (upsertErr) {
          console.warn("Aviso no upsert de perfil no Supabase, tentando update:", upsertErr);
          const { data: guardou, error: updateErr } = await supabase
            .from("usuarios")
            .update(updatePayload)
            .eq("email", next.email)
            .select("id");
          if (updateErr || !guardou?.length) throw updateErr ?? new Error("nada gravado");
        }

        // NUNCA grave data: URLs (base64) no Supabase Auth user_metadata para não inflar o JWT/cookies além do limite de 32KB do Vercel
        if (next.fotoUrl && typeof next.fotoUrl === "string" && !next.fotoUrl.startsWith("data:")) {
          await supabase.auth.updateUser({
            data: { avatar_url: next.fotoUrl },
          });
        } else if (next.fotoUrl === null) {
          await supabase.auth.updateUser({
            data: { avatar_url: null },
          });
        }
      } catch (err) {
        console.error("Erro ao sincronizar perfil no Supabase:", err);
        desfazer();
        throw new Error("Não deu para salvar agora. Confira a internet e tente de novo.");
      }
    }
  };

  const logout = async () => {
    try {
      // Só neste aparelho: sair no celular não derruba o computador
      await supabase.auth.signOut({ scope: "local" });
    } catch (e) {
      console.warn("Erro ao fazer logout:", e);
    }
    if (typeof window !== "undefined") {
      // Computador de escola ou de família: CPF, endereço e foto não podem ficar para a próxima pessoa
      for (const chave of [STORAGE_KEY, CUSTOM_AVATAR_KEY, "lemmas_apelido", "lemmas_plano", "lemmas_dados_faturamento", "lemmas_onboarding_profile", "lemmas_user_email", "lemmas_user_name"])
        localStorage.removeItem(chave);
    }
    setFaltaCpf(false);
    setProfile(DEFAULT_GUEST_PROFILE);
  };

  const reenviarEmailVerificacao = async (): Promise<{ success: boolean; error?: string }> => {
    if (!profile.email) {
      return { success: false, error: "Nenhum e-mail vinculado à sessão atual." };
    }
    try {
      const redirectUri = typeof window !== "undefined"
        ? `${window.location.origin}/auth/callback?next=${PAINEL}`
        : `/auth/callback?next=${PAINEL}`;

      const { error } = await supabase.auth.resend({
        type: "signup",
        email: profile.email.trim(),
        options: {
          emailRedirectTo: redirectUri,
        },
      });

      if (error) {
        return { success: false, error: error.message };
      }
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err?.message || "Erro ao reenviar e-mail de confirmação." };
    }
  };

  const validarCodigoVerificacao = async (codigo: string): Promise<{ success: boolean; error?: string }> => {
    const tokenLimpo = codigo.trim();
    if (!tokenLimpo || tokenLimpo.length < 6) {
      return { success: false, error: "Digite o código de 6 dígitos recebido no seu e-mail." };
    }
    if (!profile.email) {
      return { success: false, error: "Nenhum e-mail vinculado para validação." };
    }

    try {
      let res = await supabase.auth.verifyOtp({
        email: profile.email.trim(),
        token: tokenLimpo,
        type: "signup",
      });

      if (res.error) {
        res = await supabase.auth.verifyOtp({
          email: profile.email.trim(),
          token: tokenLimpo,
          type: "email",
        });
      }

      if (res.error) {
        return { success: false, error: res.error.message };
      }

      // Sincroniza verificado = 1 no Postgres
      try {
        await supabase
          .from("usuarios")
          .update({ verificado: 1 })
          .eq("email", profile.email.trim());
      } catch (dbErr) {
        console.warn("Aviso ao atualizar verificado=1 pós-OTP:", dbErr);
      }

      await fetchProfile(res.data?.user);
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err?.message || "Código inválido ou expirado." };
    }
  };

  const value = {
    profile,
    isAuthenticated: !profile.isGuest && Boolean(profile.email),
    loading,
    faltaCpf,
    initials: getInitials(profile.nome),
    saveProfile,
    logout,
    refresh: fetchProfile,
    reenviarEmailVerificacao,
    validarCodigoVerificacao,
  };

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
}

export function useUserProfile() {
  const context = useContext(UserContext);
  if (!context) {
    return {
      profile: DEFAULT_GUEST_PROFILE,
      isAuthenticated: false,
      loading: false,
      faltaCpf: false,
      initials: "AL",
      saveProfile: async () => {},
      logout: async () => {},
      refresh: async () => {},
      reenviarEmailVerificacao: async () => ({ success: false, error: "Contexto indisponível." }),
      validarCodigoVerificacao: async () => ({ success: false, error: "Contexto indisponível." }),
    };
  }
  return context;
}

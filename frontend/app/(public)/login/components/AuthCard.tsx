"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Entrada } from "@/components/atlas/Entrada";
import { Enunciado } from "@/components/atlas/Enunciado";
import s from "@/components/atlas/entrada.module.css";
import { LegalConsentCheckbox } from "@/components/LegalConsentCheckbox";
import { createClient } from "@/lib/supabase";
import { validarRequisitosSenha } from "@/lib/validation";

/* Questão 713 do banco. As perguntas são o tom da ajuda, a resposta não aparece. */
const EXEMPLO = {
  enunciado: "Ao somar o número de diagonais e o número de lados de um dodecágono obtém-se",
  fonte: "EEAR 2017",
  dicas: [
    "Parado em um vértice, para quantos outros dá para traçar uma diagonal?",
    "São 12 vértices. O que acontece se você só multiplicar?",
    "Quantas vezes cada diagonal entrou na conta?",
  ],
};

function Previa({ titulo }: { titulo: string }) {
  return (
    <div>
      <h2>{titulo}</h2>
      <p className={s.questao}>
        <Enunciado texto={EXEMPLO.enunciado} />
      </p>
      <ol className="at-rota">
        {EXEMPLO.dicas.map((d) => (
          <li key={d}>{d}</li>
        ))}
      </ol>
      <p className="at-apoio">{EXEMPLO.fonte}. A resposta fica com você.</p>
    </div>
  );
}

function SimboloGoogle() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M22.560 12.250c0-.780-.070-1.530-.200-2.250H12v4.260h5.920c-.260 1.370-1.040 2.530-2.210 3.310v2.770h3.570c2.080-1.920 3.280-4.740 3.280-8.090z" />
      <path fill="#34A853" d="M12 23c2.970 0 5.460-.980 7.280-2.660l-3.570-2.770c-.980.660-2.230 1.060-3.710 1.060-2.860 0-5.290-1.930-6.160-4.530H2.180v2.840C3.990 20.530 7.700 23 12 23z" />
      <path fill="#FBBC05" d="M5.840 14.090c-.220-.660-.350-1.360-.350-2.090s.130-1.430.350-2.090V7.070H2.180C1.430 8.550 1 10.220 1 12s.430 3.450 1.180 4.930l2.850-2.220.810-.620z" />
      <path fill="#EA4335" d="M12 5.380c1.620 0 3.060.560 4.210 1.640l3.150-3.150C17.450 2.090 14.970 1 12 1 7.700 1 3.990 3.470 2.180 7.070l3.660 2.840c.870-2.600 3.300-4.530 6.160-4.530z" />
    </svg>
  );
}

export function AuthCard() {
  const supabase = createClient();
  const router = useRouter();
  const searchParams = useSearchParams();

  // Tab inicial a partir da query param: ?tab=signup ou ?tab=signin ou ?tab=forgot
  const tabParam = searchParams.get("tab");
  const [tab, setTab] = useState<"signup" | "signin" | "forgot">(
    tabParam === "signin" ? "signin" : tabParam === "forgot" ? "forgot" : "signup"
  );

  useEffect(() => {
    if (tabParam === "signin" || tabParam === "signup" || tabParam === "forgot") {
      setTab(tabParam);
    }
  }, [tabParam]);

  // Estados dos campos
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [concordaTermos, setConcordaTermos] = useState(false);

  // Estados de submissão e feedback
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [mensagemSucesso, setMensagemSucesso] = useState<string | null>(null);

  // Estados da confirmação por link
  const [aguardandoCodigo, setAguardandoCodigo] = useState(false);
  const [reenviando, setReenviando] = useState(false);
  const [checandoLink, setChecandoLink] = useState(false);

  const requisitosSenha = validarRequisitosSenha(senha);

  const alternarTab = (novaTab: "signup" | "signin" | "forgot") => {
    setTab(novaTab);
    setErro(null);
    setMensagemSucesso(null);
    setAguardandoCodigo(false);
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", novaTab);
    router.replace(`/login?${params.toString()}`);
  };

  // Polling automático enquanto aguarda confirmação: se o usuário clicar no link em outra aba/celular, detecta e redireciona
  useEffect(() => {
    if (!aguardandoCodigo) return;

    const interval = setInterval(async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (user?.email_confirmed_at) {
          clearInterval(interval);
          try {
            await supabase
              .from("usuarios")
              .update({ verificado: 1 })
              .eq("email", user.email);
          } catch {}

          setMensagemSucesso("E-mail confirmado. Abrindo o próximo passo.");
          setTimeout(() => {
            router.push("/onboarding");
          }, 800);
        }
      } catch {}
    }, 4000);

    return () => clearInterval(interval);
  }, [aguardandoCodigo, router, supabase]);

  const handleChecarStatusConfirmacao = async () => {
    setErro(null);
    setChecandoLink(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user?.email_confirmed_at) {
        try {
          await supabase
            .from("usuarios")
            .update({ verificado: 1 })
            .eq("email", user.email);
        } catch {}

        setMensagemSucesso("E-mail confirmado. Abrindo o próximo passo.");
        setTimeout(() => {
          router.push("/onboarding");
        }, 800);
        return;
      }

      setErro("Ainda não vimos a confirmação. Clique no link do e-mail e tente de novo.");
    } catch {
      setErro("Não deu para conferir agora. Tente de novo em instantes.");
    } finally {
      setChecandoLink(false);
    }
  };

  const handleReenviarCodigo = async () => {
    setErro(null);
    setMensagemSucesso(null);
    setReenviando(true);
    try {
      const redirectUri = typeof window !== "undefined"
        ? `${window.location.origin}/auth/callback?next=/onboarding`
        : "/auth/callback?next=/onboarding";

      const { error } = await supabase.auth.resend({
        type: "signup",
        email: email.trim(),
        options: {
          emailRedirectTo: redirectUri,
        },
      });
      if (error) throw error;
      setMensagemSucesso("Mandamos outro e-mail. Olhe também o spam.");
    } catch (err: any) {
      setErro(err?.message || "Não deu para reenviar agora. Tente de novo em instantes.");
    } finally {
      setReenviando(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro(null);
    setMensagemSucesso(null);
    if (!email || !email.includes("@")) {
      setErro("Digite o e-mail da sua conta, como voce@exemplo.com.");
      return;
    }
    setLoading(true);
    try {
      const redirectUri = typeof window !== "undefined"
        ? `${window.location.origin}/auth/callback?next=/perfil&type=recovery`
        : "/auth/callback?next=/perfil&type=recovery";
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: redirectUri,
      });
      if (error) throw error;
      setMensagemSucesso(`Mandamos o link para ${email.trim()}. Olhe também o spam.`);
    } catch (err: any) {
      setErro(err?.message || "Não deu para mandar o e-mail agora. Tente de novo.");
    } finally {
      setLoading(false);
    }
  };

  const redirecionarPosLogin = async (session: any) => {
    try {
      const email = session?.user?.email;
      if (!email) {
        router.push("/questoes");
        return;
      }

      const { data: dbUser } = await supabase
        .from("usuarios")
        .select("cpf, escolaridade")
        .eq("email", email)
        .maybeSingle();
        
      if (dbUser && (dbUser.cpf || dbUser.escolaridade)) {
        router.push("/questoes");
      } else {
        router.push("/onboarding");
      }
    } catch {
      router.push("/questoes");
    }
  };

  // Escuta ativa de eventos de autenticação (OAuth, Magic Link, etc.)
  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" && session) {
        setErro(null);
        setMensagemSucesso("Tudo certo. Abrindo o LemmaS.");
        // Evita deadlock assíncrono dentro do callback síncrono do Supabase
        setTimeout(() => {
          redirecionarPosLogin(session);
        }, 0);
      }
    });

    // Se já houver sessão ativa válida e confirmada pelo servidor
    supabase.auth.getUser().then(({ data: { user }, error }) => {
      if (user && !error) {
        supabase.auth.getSession().then(({ data: { session } }) => {
          if (session) {
            setErro(null);
            redirecionarPosLogin(session);
          }
        });
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [router, supabase]);

  useEffect(() => {
    // Se a URL contém access_token no fragmento de hash, o Supabase está processando a sessão; não exibe erro
    if (typeof window !== "undefined" && window.location.hash.includes("access_token")) {
      return;
    }

    const errorParam = searchParams.get("error");
    if (errorParam === "oauth_exchange_failed") {
      setErro("O Google não concluiu a entrada. Tente de novo ou use e-mail e senha.");
    } else if (errorParam) {
      setErro("Não deu para entrar por esse link. Ele pode ter vencido. Entre com e-mail e senha ou peça outro.");
    }
  }, [searchParams]);

  const handleOAuthGoogle = async () => {
    setErro(null);
    setLoading(true);
    try {
      const redirectUri = `${window.location.origin}/auth/callback?next=/onboarding`;
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: redirectUri,
          queryParams: {
            access_type: "offline",
            prompt: "select_account",
          },
        },
      });
      if (error) {
        if (
          error.message?.toLowerCase().includes("provider is not enabled") ||
          error.message?.toLowerCase().includes("unsupported provider")
        ) {
          throw new Error(
            "A entrada com Google está fora do ar. Use e-mail e senha."
          );
        }
        throw error;
      }
    } catch (err: any) {
      setErro(err?.message || "Não deu para abrir o Google. Tente de novo.");
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro(null);
    setMensagemSucesso(null);

    if (!email || !email.includes("@")) {
      setErro("Digite um e-mail completo, como voce@exemplo.com.");
      return;
    }

    if (tab === "signup") {
      if (!nome.trim()) {
        setErro("Diga seu nome.");
        return;
      }
      if (!requisitosSenha.valida) {
        setErro("A senha ainda não cumpre os três requisitos.");
        return;
      }
      if (!concordaTermos) {
        setErro("Para criar a conta, é preciso concordar com os Termos e a Política de Privacidade.");
        return;
      }

      setLoading(true);
      try {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password: senha,
          options: {
            data: {
              full_name: nome.trim(),
            },
            emailRedirectTo: `${window.location.origin}/auth/callback?next=/onboarding`,
          },
        });

        if (error) throw error;

        // Armazena temporariamente dados de onboarding no localStorage
        if (typeof window !== "undefined") {
          localStorage.setItem("lemmas_user_name", nome.trim());
          localStorage.setItem("lemmas_user_email", email.trim());
        }

        // Se o Supabase já devolveu sessão direta (confirmação desligada)
        if (data?.session) {
          setMensagemSucesso("Conta criada. Faltam duas perguntas.");
          setTimeout(() => {
            router.push("/onboarding");
          }, 800);
        } else {
          // Confirmação de e-mail ativa: link e código enviados para a caixa de entrada
          setAguardandoCodigo(true);
        }
      } catch (err: any) {
        setErro(err?.message || "Não deu para criar a conta. Tente de novo.");
      } finally {
        setLoading(false);
      }
    } else {
      // Signin tradicional
      if (!senha) {
        setErro("Digite sua senha.");
        return;
      }

      setLoading(true);
      try {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password: senha,
        });

        if (error) throw error;

        setMensagemSucesso("Entrou. Abrindo o banco de questões.");
        setTimeout(() => {
          router.push("/questoes");
        }, 600);
      } catch (err: any) {
        if (err?.message?.toLowerCase().includes("email not confirmed")) {
          setErro("Seu e-mail ainda não foi confirmado. Clique no link que mandamos.");
          setAguardandoCodigo(true);
        } else {
          setErro(
            err?.message === "Invalid login credentials"
              ? "E-mail ou senha não conferem."
              : err?.message || "Não deu para entrar. Tente de novo."
          );
        }
      } finally {
        setLoading(false);
      }
    }
  };

  const recados = (
    <>
      {erro && (
        <p role="alert" className="at-aviso" data-erro>
          {erro}
        </p>
      )}
      {mensagemSucesso && (
        <p role="status" className="at-aviso">
          {mensagemSucesso}
        </p>
      )}
    </>
  );

  if (aguardandoCodigo) {
    return (
      <Entrada passo={0} lado={<Previa titulo="Enquanto isso, é assim que a ajuda chega" />}>
        <h1>Confirme seu e-mail</h1>
        <p>
          Mandamos um link para <b className="break-all">{email}</b>. Clique nele e esta tela segue sozinha.
        </p>
        <div className={s.campos}>
          {recados}
          <button type="button" onClick={handleChecarStatusConfirmacao} disabled={checandoLink} className="at-botao">
            {checandoLink ? "Conferindo" : "Já cliquei no link"}
          </button>
          <div className="flex flex-wrap gap-x-7">
            <button type="button" onClick={handleReenviarCodigo} disabled={reenviando} className="at-texto">
              {reenviando ? "Reenviando" : "Mandar de novo"}
            </button>
            <button
              type="button"
              className="at-texto"
              onClick={() => {
                setAguardandoCodigo(false);
                setErro(null);
                setMensagemSucesso(null);
              }}
            >
              Corrigir o e-mail
            </button>
          </div>
          <p className="at-apoio">Não achou? Olhe na pasta de spam.</p>
        </div>
      </Entrada>
    );
  }

  const campoEmail = (
    <label className="at-campo">
      E-mail
      <input
        className="at-entrada"
        type="email"
        autoComplete="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="voce@exemplo.com"
        required
      />
    </label>
  );

  if (tab === "forgot") {
    return (
      <Entrada lado={<Previa titulo="A ajuda é uma pergunta, não a resposta" />}>
        <h1>Troque sua senha</h1>
        <p>Mandamos um link para o e-mail da sua conta.</p>
        <form onSubmit={handleForgotPassword} className={s.campos}>
          {recados}
          {campoEmail}
          <button type="submit" disabled={loading} className="at-botao">
            {loading ? "Enviando" : "Mandar o link"}
          </button>
          <button type="button" onClick={() => alternarTab("signin")} className="at-texto justify-self-start">
            Voltar para entrar
          </button>
        </form>
      </Entrada>
    );
  }

  const criando = tab === "signup";
  const requisitos: [boolean, string][] = [
    [requisitosSenha.minimoCaracteres, "8 caracteres ou mais"],
    [requisitosSenha.temNumero, "um número"],
    [requisitosSenha.temSimbolo, "um símbolo, como ! ou #"],
  ];

  return (
    <Entrada
      passo={criando ? 0 : undefined}
      lado={<Previa titulo={criando ? "É assim que a ajuda chega" : "A ajuda é uma pergunta, não a resposta"} />}
    >
      <h1>{criando ? "Crie sua conta" : "Entre na sua conta"}</h1>
      <p>{criando ? "Grátis para começar. Depois são duas perguntas e a primeira questão já abre." : "Suas questões e revisões continuam de onde pararam."}</p>

      <div className={s.campos}>
        <div className="at-seg" role="group" aria-label="Conta">
          <button type="button" aria-pressed={criando} onClick={() => alternarTab("signup")}>
            Criar conta
          </button>
          <button type="button" aria-pressed={!criando} onClick={() => alternarTab("signin")}>
            Já tenho conta
          </button>
        </div>

        {recados}

        <button type="button" onClick={handleOAuthGoogle} disabled={loading} className={`at-contorno ${s.google}`}>
          <SimboloGoogle />
          Continuar com Google
        </button>
        <p className={s.ou}>ou</p>

        <form onSubmit={handleSubmit} className="grid gap-[18px]">
          {criando && (
            <label className="at-campo">
              Nome
              <input className="at-entrada" type="text" autoComplete="name" value={nome} onChange={(e) => setNome(e.target.value)} required />
            </label>
          )}
          {campoEmail}
          <div className="at-campo">
            <div className="flex items-end justify-between gap-4">
              <label htmlFor="senha">Senha</label>
              <button type="button" onClick={() => setMostrarSenha(!mostrarSenha)} className="at-texto -my-2" aria-pressed={mostrarSenha}>
                {mostrarSenha ? "Esconder" : "Mostrar"}
              </button>
            </div>
            <input
              id="senha"
              className="at-entrada"
              type={mostrarSenha ? "text" : "password"}
              autoComplete={criando ? "new-password" : "current-password"}
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              aria-describedby={criando ? "senha-requisitos" : undefined}
              required
            />
            {criando && (
              <ul id="senha-requisitos" className={s.requisitos}>
                {requisitos.map(([ok, texto]) => (
                  <li key={texto} data-ok={ok || undefined}>
                    {texto}
                    {ok && <span className="sr-only">, feito</span>}
                  </li>
                ))}
              </ul>
            )}
          </div>

          {criando && <LegalConsentCheckbox defaultChecked={concordaTermos} onConsentChange={setConcordaTermos} />}

          <button type="submit" disabled={loading} className="at-botao">
            {loading ? "Um instante" : criando ? "Criar conta" : "Entrar"}
          </button>
          {!criando && (
            <button type="button" onClick={() => alternarTab("forgot")} className="at-texto justify-self-start">
              Esqueci minha senha
            </button>
          )}
        </form>
      </div>
    </Entrada>
  );
}

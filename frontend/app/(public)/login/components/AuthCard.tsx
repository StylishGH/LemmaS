"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Entrada } from "@/components/atlas/Entrada";
import { Enunciado } from "@/components/atlas/Enunciado";
import s from "@/components/atlas/entrada.module.css";
import { BotaoGoogle } from "./BotaoGoogle";
import { CampoSenha } from "./CampoSenha";
import { LegalConsentCheckbox } from "@/components/LegalConsentCheckbox";
import { COOKIE_VOLTA, destinoSeguro, irParaOnboarding } from "@/lib/destino";
import { createClient, createRecoveryClient } from "@/lib/supabase";
import { emailCompleto, validarRequisitosSenha } from "@/lib/validation";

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

/** A tela troca sem trocar de página: sobe e avisa quem usa teclado ou leitor de tela. */
const irParaOTopo = (titulo: HTMLHeadingElement | null) => {
  if (!titulo) return;
  window.scrollTo({ top: 0 });
  titulo.focus({ preventScroll: true });
};

export function AuthCard() {
  const supabase = createClient();
  const router = useRouter();
  const searchParams = useSearchParams();

  // Sem ?tab, abre em entrar: é o que dizem os links "Entrar" e "Já tenho conta"
  const tabParam = searchParams.get("tab");
  const [tab, setTab] = useState<"signup" | "signin" | "forgot">(
    tabParam === "signup" || tabParam === "forgot" ? tabParam : "signin"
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
  const [concordaTermos, setConcordaTermos] = useState(false);

  // Estados de submissão e feedback
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [mensagemSucesso, setMensagemSucesso] = useState<string | null>(null);

  // Estados da confirmação por link
  const [aguardandoCodigo, setAguardandoCodigo] = useState(false);
  const [reenviando, setReenviando] = useState(false);
  const [checandoLink, setChecandoLink] = useState(false);

  const porGoogle = useRef(false);

  const requisitosSenha = validarRequisitosSenha(senha);
  const destino = destinoSeguro(searchParams.get("redirectTo"));
  // Quem criou a conta no meio de uma questão responde as duas perguntas e volta para ela
  const aposCadastro = irParaOnboarding(destino);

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
            router.push(aposCadastro);
          }, 800);
        }
      } catch {}
    }, 4000);

    return () => clearInterval(interval);
  }, [aguardandoCodigo, aposCadastro, router, supabase]);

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
          router.push(aposCadastro);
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
    if (!emailCompleto(email)) {
      setErro("Digite o e-mail da sua conta, como voce@exemplo.com.");
      return;
    }
    setLoading(true);
    try {
      // O link leva a sessão dentro dele: abre também no celular ou no navegador do aplicativo de e-mail
      const { error } = await createRecoveryClient().auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/nova-senha`,
      });
      if (error) throw error;
      setMensagemSucesso(`Mandamos o link para ${email.trim()}. Olhe também o spam.`);
    } catch (err: any) {
      setErro(err?.status === 429 ? "Já mandamos um link há pouco. Espere um minuto e tente de novo." : "Não deu para mandar o e-mail agora. Tente de novo.");
    } finally {
      setLoading(false);
    }
  };

  const saindo = useRef(false);
  const redirecionarPosLogin = async (session: any) => {
    if (saindo.current) return;
    saindo.current = true;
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
        router.push(destino ?? "/questoes");
      } else {
        router.push(aposCadastro);
      }
    } catch {
      router.push(destino ?? "/questoes");
    }
  };

  const lembrarVolta = () => {
    if (destino) document.cookie = `${COOKIE_VOLTA}=${encodeURIComponent(destino)}; path=/auth; max-age=3600; samesite=lax`;
  };

  // Escuta ativa de eventos de autenticação (OAuth, Magic Link, etc.)
  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" && session && !porGoogle.current) {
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
    } else if (errorParam === "link_vencido") {
      setErro("Esse link já foi usado ou venceu. Entre com e-mail e senha.");
    } else if (errorParam) {
      setErro("O link não abriu a conta neste navegador. Se era para confirmar o e-mail, ele já está confirmado: entre com e-mail e senha.");
    }
  }, [searchParams]);

  /** Entrada direto por aqui: o Google devolve a credencial e o Supabase abre a sessão. */
  const entrarComGoogle = async (credencial: string, nonce: string) => {
    setErro(null);
    setLoading(true);
    porGoogle.current = true;
    const { error } = await supabase.auth.signInWithIdToken({ provider: "google", token: credencial, nonce });
    if (error) {
      porGoogle.current = false;
      setLoading(false);
      setErro("O Google não concluiu a entrada. Recarregue a página e tente de novo, ou use e-mail e senha.");
      return;
    }
    setMensagemSucesso("Tudo certo. Abrindo o LemmaS.");
    lembrarVolta();
    // A mesma rota do caminho antigo grava a pessoa em "usuarios" e escolhe a próxima tela
    window.location.assign("/auth/callback?entrou=1&next=/onboarding");
  };

  const handleOAuthGoogle = async () => {
    setErro(null);
    setLoading(true);
    try {
      lembrarVolta();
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

    if (!emailCompleto(email)) {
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
      lembrarVolta();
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
            router.push(aposCadastro);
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

        // O SIGNED_IN escutado acima escolhe a próxima tela
        setMensagemSucesso("Entrou. Abrindo o LemmaS.");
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
        <h1 tabIndex={-1} ref={irParaOTopo}>
          Confirme seu e-mail
        </h1>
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
          <p className="at-apoio">
            Não achou? Olhe na pasta de spam. Se você já tinha conta com esse e-mail, o link não chega:{" "}
            <button type="button" className="underline underline-offset-4" onClick={() => alternarTab("signin")}>
              entre por aqui
            </button>
            .
          </p>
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

        <BotaoGoogle ocupado={loading} aoSair={handleOAuthGoogle} aoEntrar={entrarComGoogle} />
        {criando && (
          <p className="at-apoio">
            Ao continuar com o Google, você concorda com os{" "}
            <Link href="/termos" target="_blank" className="underline underline-offset-4">
              Termos de uso
            </Link>{" "}
            e a{" "}
            <Link href="/privacidade" target="_blank" className="underline underline-offset-4">
              Política de Privacidade
            </Link>
            .
          </p>
        )}
        <p className={s.ou}>ou</p>

        <form onSubmit={handleSubmit} className="grid gap-[18px]">
          {criando && (
            <label className="at-campo">
              Nome
              <input className="at-entrada" type="text" autoComplete="name" value={nome} onChange={(e) => setNome(e.target.value)} required />
            </label>
          )}
          {campoEmail}
          <CampoSenha valor={senha} aoMudar={setSenha} nova={criando} />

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

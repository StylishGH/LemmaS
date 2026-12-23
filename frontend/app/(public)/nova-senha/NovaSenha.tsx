"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Entrada } from "@/components/atlas/Entrada";
import s from "@/components/atlas/entrada.module.css";
import { CampoSenha } from "@/app/(public)/login/components/CampoSenha";
import { PAINEL } from "@/lib/destino";
import { createClient } from "@/lib/supabase";
import { validarRequisitosSenha } from "@/lib/validation";

/** Onde cai o link de "Esqueci minha senha". A sessão vem no fim do endereço e some dele assim que é lida. */
export function NovaSenha() {
  const router = useRouter();
  const [supabase] = useState(createClient);
  const [estado, setEstado] = useState<"abrindo" | "pronto" | "vencido" | "feito">("abrindo");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);
  const lido = useRef(false);

  useEffect(() => {
    if (lido.current) return;
    lido.current = true;
    const link = new URLSearchParams(window.location.hash.slice(1));
    window.history.replaceState(null, "", "/nova-senha");
    const access_token = link.get("access_token");
    const refresh_token = link.get("refresh_token");
    const abrir = access_token && refresh_token ? supabase.auth.setSession({ access_token, refresh_token }) : supabase.auth.getUser();
    abrir.then(({ data, error }) => setEstado(!link.get("error_code") && data.user && !error ? "pronto" : "vencido")).catch(() => setEstado("vencido"));
  }, [supabase]);

  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    if (!validarRequisitosSenha(senha).valida) {
      setErro("A senha ainda não cumpre os três requisitos.");
      return;
    }
    setErro("");
    setSalvando(true);
    const { error } = await supabase.auth.updateUser({ password: senha });
    if (error) {
      setSalvando(false);
      if (error.code === "same_password") setErro("Essa já é a sua senha. Escolha outra ou entre com ela.");
      else if (error.code === "reauthentication_needed" || error.status === 401 || error.status === 403) setEstado("vencido");
      else setErro("Não deu para trocar a senha agora. Tente de novo.");
      return;
    }
    // Quem trocou por medo de invasão não quer a sessão antiga aberta em outro aparelho
    await supabase.auth.signOut({ scope: "others" }).catch(() => {});
    setEstado("feito");
    setTimeout(() => router.push(PAINEL), 1500);
  };

  let conteudo: ReactNode;
  if (estado === "vencido") {
    conteudo = (
      <>
        <h1>Esse link não vale mais</h1>
        <p>Ele vale por pouco tempo e só uma vez.</p>
        <div className={s.campos}>
          <Link href="/login?tab=forgot" className="at-botao">
            Pedir outro link
          </Link>
        </div>
      </>
    );
  } else if (estado === "feito") {
    conteudo = (
      <>
        <h1>Senha trocada</h1>
        <p role="status">Abrindo o seu painel. Se havia outro aparelho conectado, ele vai pedir a senha nova.</p>
      </>
    );
  } else {
    conteudo = (
      <>
        <h1>Crie uma senha nova</h1>
        <p>Depois disso você já entra na sua conta.</p>
        <form onSubmit={salvar} className={s.campos}>
          {erro && (
            <p role="alert" className="at-aviso" data-erro>
              {erro}
            </p>
          )}
          <CampoSenha valor={senha} aoMudar={setSenha} rotulo="Senha nova" nova />
          <button type="submit" disabled={salvando || estado === "abrindo"} className="at-botao">
            {salvando ? "Um instante" : "Trocar a senha"}
          </button>
        </form>
      </>
    );
  }

  return (
    <Entrada
      lado={
        <div>
          <h2>Nada do seu estudo muda</h2>
          <p>Suas respostas, revisões e o seu plano continuam na conta. Só a senha é outra.</p>
        </div>
      }
    >
      {conteudo}
    </Entrada>
  );
}

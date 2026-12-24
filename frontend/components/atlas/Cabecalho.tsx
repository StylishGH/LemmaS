"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BotaoNoite } from "@/components/atlas/BotaoNoite";
import { Marca } from "@/components/atlas/Marca";
import { CommentAvatar } from "@/components/community/CommentAvatar";
import { PAINEL } from "@/lib/destino";
import { comoChamar, useApelido } from "@/lib/use-apelido";
import { useUserProfile } from "@/lib/use-user";

const LINKS = [
  { href: PAINEL, nome: "Painel" },
  { href: "/questoes", nome: "Questões" },
  { href: "/lemas", nome: "Lemas" },
  { href: "/resolver", nome: "Simulado" },
  { href: "/opinioes", nome: "Segunda opinião" },
];

export function Cabecalho() {
  const pathname = usePathname();
  const { profile, isAuthenticated, loading } = useUserProfile();
  const apelido = useApelido();
  const [aberto, setAberto] = useState(false);
  const caixa = useRef<HTMLElement>(null);
  const botaoMenu = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!aberto) return;
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setAberto(false);
      botaoMenu.current?.focus();
    };
    const fora = (e: PointerEvent) => {
      if (!caixa.current?.contains(e.target as Node)) setAberto(false);
    };
    document.addEventListener("keydown", tecla);
    document.addEventListener("pointerdown", fora);
    return () => {
      document.removeEventListener("keydown", tecla);
      document.removeEventListener("pointerdown", fora);
    };
  }, [aberto]);

  const atual = (href: string) => (href === PAINEL && pathname === "/") || pathname.startsWith(href);
  const temConta = isAuthenticated || loading;
  // Sem conta não há números para mostrar
  const links = temConta ? LINKS : LINKS.filter((l) => l.href !== PAINEL);
  const nome = comoChamar(apelido, profile.nome);

  return (
    <header className="at-cabecalho" ref={caixa}>
      <div>
        {temConta ? <Marca href={PAINEL} rotulo="LemmaS, painel" /> : <Marca href="/landing" rotulo="LemmaS, início" />}
        <button
          ref={botaoMenu}
          type="button"
          className="at-texto at-menu"
          aria-expanded={aberto}
          aria-controls="at-nav"
          onClick={() => setAberto(!aberto)}
        >
          {aberto ? "Fechar" : "Menu"}
        </button>
        <nav id="at-nav" aria-label="Principal" data-aberto={aberto || undefined}>
          {links.map(({ href, nome }) => (
            <Link key={href} href={href} aria-current={atual(href) ? "page" : undefined} onClick={() => setAberto(false)}>
              {nome}
            </Link>
          ))}
          {isAuthenticated ? (
            <Link className="at-eu" href="/perfil" aria-label={`Perfil de ${nome}`} aria-current={atual("/perfil") ? "page" : undefined} onClick={() => setAberto(false)}>
              <CommentAvatar alias={nome} avatarUrl={profile.fotoUrl} size="xs" decorativa />
              <span>{nome}</span>
            </Link>
          ) : (
            <Link href={loading ? "/perfil" : "/login?tab=signin"} aria-current={loading && atual("/perfil") ? "page" : undefined} onClick={() => setAberto(false)}>
              {loading ? "Perfil" : "Entrar"}
            </Link>
          )}
        </nav>
        <BotaoNoite />
      </div>
    </header>
  );
}

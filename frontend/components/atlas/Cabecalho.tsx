"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useTheme } from "@/components/theme-provider";
import { useUserProfile } from "@/lib/use-user";

const LINKS = [
  { href: "/", nome: "Painel" },
  { href: "/questoes", nome: "Questões" },
  { href: "/resolver", nome: "Simulado" },
  { href: "/opinioes", nome: "Segunda opinião" },
];

export function Cabecalho() {
  const pathname = usePathname();
  const { isAuthenticated, loading } = useUserProfile();
  const { isLight, toggleTheme } = useTheme();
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

  const atual = (href: string) => (href === "/" ? pathname === "/" || pathname === "/dashboard" : pathname.startsWith(href));
  const conta = isAuthenticated || loading ? { href: "/perfil", nome: "Perfil" } : { href: "/login", nome: "Entrar" };

  return (
    <header className="at-cabecalho" ref={caixa}>
      <div>
        <Link className="at-marca" href="/" aria-label="LemmaS, painel">
          Lem<i aria-hidden="true" />maS
        </Link>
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
          {[...LINKS, conta].map(({ href, nome }) => (
            <Link key={href} href={href} aria-current={atual(href) ? "page" : undefined} onClick={() => setAberto(false)}>
              {nome}
            </Link>
          ))}
        </nav>
        <button type="button" className="at-noite" aria-label="Modo noite" aria-pressed={!isLight} onClick={toggleTheme}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M20 14.5A8.5 8.5 0 1 1 9.500 4a6.800 6.800 0 0 0 10.500 10.500z" />
          </svg>
        </button>
      </div>
    </header>
  );
}

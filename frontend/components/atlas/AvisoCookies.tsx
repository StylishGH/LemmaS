"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { GA_ID, guardarEscolha, reabrirEscolha, useEscolha, useReaberto } from "@/lib/consentimento";

/** Duas respostas com o mesmo peso. Enquanto a pessoa resolve uma questão, a pergunta espera. */
export function AvisoCookies() {
  const pathname = usePathname();
  const escolha = useEscolha();
  const reaberto = useReaberto();
  if (!reaberto && (escolha !== null || /^\/(resolver|admin)/.test(pathname))) return null;

  return (
    <section className="at-cookies" aria-label="Cookies" data-cookies>
      <p>
        <b>Podemos medir a sua visita?</b> {GA_ID ? "Usamos o Google Analytics" : "Usamos um contador nosso"} para ver até onde as pessoas chegam no site. Se você disser não, tudo
        funciona igual. <Link href="/privacidade#cookies">Saber mais</Link>
      </p>
      <div>
        <button type="button" className="at-contorno" onClick={() => guardarEscolha("nao")}>
          Não medir
        </button>
        <button type="button" className="at-contorno" onClick={() => guardarEscolha("sim")}>
          Pode medir
        </button>
      </div>
    </section>
  );
}

export function PreferenciasCookies({ children = "Cookies", className }: { children?: string; className?: string }) {
  return (
    <button type="button" className={className} onClick={reabrirEscolha}>
      {children}
    </button>
  );
}

/** Os mesmos links em todo rodapé do site. */
export function LinksLegais() {
  return (
    <>
      <Link href="/portfolio">Como é feito</Link>
      <Link href="/regras">Regras</Link>
      <Link href="/termos">Termos</Link>
      <Link href="/privacidade">Privacidade</Link>
      <PreferenciasCookies />
    </>
  );
}

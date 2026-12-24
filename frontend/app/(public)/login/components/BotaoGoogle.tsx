"use client";

import { useEffect, useRef, useState } from "react";
import s from "@/components/atlas/entrada.module.css";

/**
 * Com esta chave, quem pede a entrada é o próprio lemmas.com.br e a tela do Google mostra o nome do site.
 * Sem ela (ou se o script for bloqueado), vale o caminho antigo, que passa pelo endereço do Supabase.
 */
const CLIENTE = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "";

type Google = {
  accounts: {
    id: {
      initialize(opcoes: { client_id: string; nonce: string; use_fedcm_for_button: boolean; callback: (r: { credential: string }) => void }): void;
      renderButton(onde: HTMLElement, opcoes: Record<string, string>): void;
    };
  };
};
declare global {
  interface Window {
    google?: Google;
  }
}

let carregando: Promise<Google> | null = null;
function carregarGoogle() {
  carregando ??= new Promise<Google>((pronto, falhou) => {
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client?hl=pt-BR";
    script.async = true;
    script.onload = () => (window.google?.accounts ? pronto(window.google) : falhou(new Error("sem resposta do Google")));
    script.onerror = () => {
      carregando = null;
      script.remove();
      falhou(new Error("script do Google bloqueado"));
    };
    document.head.append(script);
  });
  return carregando;
}

/** O Google recebe só o resumo do número; o Supabase recebe o número e confere se batem. */
async function criarNonce() {
  const nonce = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))));
  const resumo = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(nonce));
  return [nonce, [...new Uint8Array(resumo)].map((b) => b.toString(16).padStart(2, "0")).join("")];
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

type Props = {
  ocupado: boolean;
  /** Caminho antigo: sai do site e volta por /auth/callback. */
  aoSair: () => void;
  aoEntrar: (credencial: string, nonce: string) => void;
};

export function BotaoGoogle({ ocupado, aoSair, aoEntrar }: Props) {
  const lugar = useRef<HTMLDivElement>(null);
  const entrar = useRef(aoEntrar);
  const [pronto, setPronto] = useState(false);
  useEffect(() => {
    entrar.current = aoEntrar;
  });

  useEffect(() => {
    if (!CLIENTE || !lugar.current) return;
    const onde = lugar.current;
    let saiu = false;
    let desenhar = () => {};
    const tema = new MutationObserver(() => desenhar());
    Promise.all([carregarGoogle(), criarNonce()])
      .then(([google, [nonce, resumo]]) => {
        if (saiu) return;
        google.accounts.id.initialize({ client_id: CLIENTE, nonce: resumo, use_fedcm_for_button: true, callback: (r) => entrar.current(r.credential, nonce) });
        desenhar = () => {
          onde.replaceChildren();
          google.accounts.id.renderButton(onde, {
            type: "standard",
            theme: document.documentElement.classList.contains("dark") ? "outline_dark" : "outline",
            size: "large",
            text: "continue_with",
            shape: "square",
            logo_alignment: "center",
            locale: "pt-BR",
            width: String(Math.min(400, onde.parentElement!.clientWidth)),
          });
        };
        setPronto(true);
        desenhar();
        tema.observe(document.documentElement, { attributeFilter: ["class"] });
      })
      .catch(() => {}); // fica o botão antigo
    return () => {
      saiu = true;
      tema.disconnect();
    };
  }, []);

  return (
    <div>
      {!pronto && (
        <button type="button" onClick={aoSair} disabled={ocupado} className={`at-contorno w-full ${s.google}`}>
          <SimboloGoogle />
          Continuar com Google
        </button>
      )}
      <div ref={lugar} className={s.googleOficial} hidden={!pronto} inert={ocupado} />
    </div>
  );
}

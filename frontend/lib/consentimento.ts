"use client";

import { useSyncExternalStore } from "react";

/**
 * Escolha da pessoa sobre medição de visitas (LGPD). Sem um "sim" guardado,
 * nada de Google Analytics e nada do nosso funil. A pergunta volta depois de um ano.
 */
export type Escolha = "sim" | "nao";

const CHAVE = "lemmas-consentimento";
const VALIDADE = 365 * 24 * 60 * 60 * 1000;
export const GA_ID = process.env.NEXT_PUBLIC_GA_ID || "";

type Gtag = (...args: unknown[]) => void;
declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: Gtag;
  }
}

const ouvintes = new Set<() => void>();
const avisar = () => ouvintes.forEach((f) => f());
const assinar = (f: () => void) => {
  ouvintes.add(f);
  addEventListener("storage", f);
  return () => {
    ouvintes.delete(f);
    removeEventListener("storage", f);
  };
};

/** Lê o que está guardado. Texto estragado ou vencido conta como "ainda não escolheu". */
export function lerEscolha(guardado: string | null, agora = Date.now()): Escolha | null {
  try {
    const { escolha, data } = JSON.parse(guardado || "null") || {};
    if (escolha !== "sim" && escolha !== "nao") return null;
    return agora - Date.parse(data) < VALIDADE ? escolha : null;
  } catch {
    return null;
  }
}

let reaberto = false;
/** Navegador que bloqueia o armazenamento: vale para esta visita. */
let nestaVisita: Escolha | null = null;

const escolhaAtual = (): Escolha | null => {
  try {
    return lerEscolha(localStorage.getItem(CHAVE)) ?? nestaVisita;
  } catch {
    return nestaVisita;
  }
};

export function guardarEscolha(escolha: Escolha) {
  nestaVisita = escolha;
  reaberto = false;
  try {
    localStorage.setItem(CHAVE, JSON.stringify({ escolha, data: new Date().toISOString() }));
  } catch {}
  if (escolha === "nao") apagarMedicao();
  avisar();
}

export function reabrirEscolha() {
  reaberto = true;
  avisar();
}

/** Voltou atrás: some com os cookies do Google Analytics e com o número da visita. */
function apagarMedicao() {
  window.gtag?.("consent", "update", { analytics_storage: "denied" });
  if (GA_ID) (window as unknown as Record<string, unknown>)[`ga-disable-${GA_ID}`] = true;
  const dominios = ["", ...location.hostname.split(".").map((_, i, p) => `; domain=.${p.slice(i).join(".")}`)];
  for (const nome of document.cookie.split("; ").map((c) => c.split("=")[0]))
    if (/^_ga(_|$)/.test(nome)) for (const d of dominios) document.cookie = `${nome}=; max-age=0; path=/${d}`;
  try {
    for (const k of Object.keys(sessionStorage)) if (k.startsWith("lemmas_funnel_")) sessionStorage.removeItem(k);
  } catch {}
}

/** undefined enquanto a página ainda não chegou ao navegador. */
export const useEscolha = () => useSyncExternalStore<Escolha | null | undefined>(assinar, escolhaAtual, () => undefined);
export const useReaberto = () => useSyncExternalStore(assinar, () => reaberto, () => false);

/** Para quem precisa conferir na hora de enviar, fora de um componente. */
export const disseSim = () => escolhaAtual() === "sim";

/** Manda um evento para o Google Analytics. Sem o "sim", não faz nada. */
export function medir(evento: string, dados: Record<string, string | number> = {}) {
  if (disseSim()) window.gtag?.("event", evento, dados);
}

"use client";

import { useEffect, useSyncExternalStore } from "react";
import { communityRequest } from "@/lib/community";
import { useUserProfile } from "@/lib/use-user";

/** Fica no aparelho para o menu não piscar. Sai junto com a conta, em use-user. */
export const CHAVE_APELIDO = "lemmas_apelido";

const ouvintes = new Set<() => void>();
/** Conta cuja busca já foi feita nesta visita. */
let buscada: string | null = null;

const ler = () => {
  try {
    return localStorage.getItem(CHAVE_APELIDO);
  } catch {
    return null;
  }
};
const assinar = (avisar: () => void) => {
  ouvintes.add(avisar);
  window.addEventListener("storage", avisar);
  return () => {
    ouvintes.delete(avisar);
    window.removeEventListener("storage", avisar);
  };
};

/** O apelido guardado, só se for desta conta. */
export function apelidoDe(guardado: string | null, conta: string): string | null {
  if (!guardado || !conta) return null;
  try {
    const { de, alias } = JSON.parse(guardado);
    return de === conta && typeof alias === "string" && alias ? alias : null;
  } catch {
    return null;
  }
}

export function guardarApelido(conta: string, alias: string | null) {
  if (!conta) return;
  try {
    if (alias) localStorage.setItem(CHAVE_APELIDO, JSON.stringify({ de: conta, alias }));
    else localStorage.removeItem(CHAVE_APELIDO);
  } catch {}
  ouvintes.forEach((avisar) => avisar());
}

/** Como chamar a pessoa: o apelido, se ela escolheu um, ou o primeiro nome. */
export const comoChamar = (apelido: string | null, nome: string) => apelido || nome.trim().split(/\s+/)[0] || "Perfil";

export function useApelido(): string | null {
  const { profile, isAuthenticated } = useUserProfile();
  const conta = isAuthenticated ? profile.email : "";
  const guardado = useSyncExternalStore(assinar, ler, () => null);

  useEffect(() => {
    if (!conta || buscada === conta) return;
    buscada = conta;
    communityRequest<{ alias: string | null }>("/api/community/profile")
      .then(({ alias }) => {
        if (buscada === conta) guardarApelido(conta, alias);
      })
      .catch(() => {
        // Sem resposta agora: a próxima tela tenta de novo
        if (buscada === conta) buscada = null;
      });
  }, [conta]);

  return apelidoDe(guardado, conta);
}

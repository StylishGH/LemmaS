"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";

const CELULAR = "(max-width: 760px)";

/**
 * No celular a ficha cobre a tela inteira. Enquanto está aberta, o resto da página
 * sai do caminho do teclado e do leitor de tela, e o voltar e o avançar do aparelho a fecham e reabrem.
 */
export function useFolhaNoCelular(ref: RefObject<HTMLElement | null>) {
  const [aberta, setAberta] = useState(false);
  const jaAberta = useRef(false);
  const mudar = useCallback((nova: boolean) => {
    jaAberta.current = nova;
    setAberta(nova);
  }, []);

  /** Abre a ficha se a tela for estreita. Com ela já aberta, só troca o endereço. */
  const abrir = useCallback(
    (endereco?: string) => {
      const nova = !jaAberta.current && window.matchMedia(CELULAR).matches;
      if (nova) {
        window.history.pushState({ ...window.history.state, folha: true }, "", endereco);
        mudar(true);
      } else if (endereco) window.history.replaceState(window.history.state, "", endereco);
    },
    [mudar],
  );

  useEffect(() => {
    const navegou = (e: PopStateEvent) => mudar(Boolean(e.state?.folha) && window.matchMedia(CELULAR).matches);
    // Virou o tablet: a ficha volta para o lado da lista, e a lista precisa voltar a responder
    const tela = window.matchMedia(CELULAR);
    const cresceu = () => !tela.matches && mudar(false);
    window.addEventListener("popstate", navegou);
    tela.addEventListener("change", cresceu);
    return () => {
      window.removeEventListener("popstate", navegou);
      tela.removeEventListener("change", cresceu);
    };
  }, [mudar]);

  useEffect(() => {
    const folha = ref.current;
    if (!aberta || !folha) return;
    const quemAbriu = document.activeElement as HTMLElement | null;
    const parados: HTMLElement[] = [];
    // O aviso de cookies fica por cima da ficha, então continua respondendo
    for (let n: HTMLElement = folha; n !== document.body && n.parentElement; n = n.parentElement)
      for (const irmao of n.parentElement.children)
        if (irmao !== n && irmao instanceof HTMLElement && !irmao.inert && !irmao.matches("dialog, [data-cookies]")) {
          irmao.setAttribute("inert", "");
          parados.push(irmao);
        }
    folha.querySelector<HTMLElement>("button")?.focus({ preventScroll: true });
    return () => {
      for (const n of parados) n.removeAttribute("inert");
      quemAbriu?.focus({ preventScroll: true });
    };
  }, [aberta, ref]);

  return [aberta, abrir] as const;
}

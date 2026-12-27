"use client";

import { usePathname } from "next/navigation";
import Script from "next/script";
import { useEffect } from "react";
import { GA_ID, useEscolha } from "@/lib/consentimento";

/**
 * Endereço sem busca e sem #: neles podem ir o texto procurado ou a chave de entrada da conta.
 * Só ficam as marcas de campanha (utm_), que dizem de que link a pessoa veio.
 */
function semDetalhes(endereco: string) {
  const [pagina, busca = ""] = endereco.split("#")[0].split("?");
  const campanha = [...new URLSearchParams(busca)].filter(([nome]) => nome.startsWith("utm_"));
  return campanha.length ? `${pagina}?${new URLSearchParams(campanha)}` : pagina;
}

/** Google Analytics, só depois do "sim" e só quando NEXT_PUBLIC_GA_ID existe. */
export function Medicao() {
  const pathname = usePathname();
  const ligada = useEscolha() === "sim" && GA_ID !== "";

  useEffect(() => {
    if (!ligada) return;
    (window as unknown as Record<string, unknown>)[`ga-disable-${GA_ID}`] = false;
    if (!window.gtag) {
      window.dataLayer = window.dataLayer || [];
      window.gtag = function gtag() {
        // O Google lê o objeto arguments, não uma lista
        // eslint-disable-next-line prefer-rest-params
        window.dataLayer!.push(arguments);
      };
      // Parte do público é menor de idade: nada de anúncio nem de perfil para anúncio
      window.gtag("consent", "default", { analytics_storage: "granted", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" });
      const ajustes = {
        send_page_view: false,
        allow_google_signals: false,
        allow_ad_personalization_signals: false,
        page_location: semDetalhes(location.href),
        page_referrer: semDetalhes(document.referrer),
      };
      // O "set" vem antes do "js": a tag se configura sozinha ao iniciar e, sem ele,
      // manda uma visita a mais com o endereço inteiro
      window.gtag("set", ajustes);
      window.gtag("js", new Date());
      window.gtag("config", GA_ID, ajustes);
    } else window.gtag("consent", "update", { analytics_storage: "granted" });
  }, [ligada]);

  useEffect(() => {
    if (!ligada) return;
    // O título da página nova chega logo depois do endereço
    const id = setTimeout(() => {
      const pagina = { page_location: semDetalhes(location.href), page_title: document.title };
      window.gtag?.("set", pagina);
      window.gtag?.("event", "page_view", pagina);
    }, 300);
    return () => clearTimeout(id);
  }, [ligada, pathname]);

  return ligada ? <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" /> : null;
}

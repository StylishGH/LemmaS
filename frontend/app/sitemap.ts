import type { MetadataRoute } from "next";
import { lemasDoAcervo, noAr } from "@/lib/acervo";
import { vaiParaBusca } from "@/lib/exemplo-no-servidor";
import { enderecoLema } from "@/lib/lemas";

export const revalidate = 86400;

/** Uma linha por lema. No build e no computador, sem banco, o mapa sai só com as páginas fixas. */
async function paginasDosLemas(baseUrl: string): Promise<MetadataRoute.Sitemap> {
  try {
    const lemas = await lemasDoAcervo();
    const vao = await Promise.all(lemas.map((l) => vaiParaBusca(l.codigo, l.materia)));
    return lemas.filter((_, i) => vao[i]).map((l) => ({ url: baseUrl + enderecoLema(l), changeFrequency: "monthly", priority: 0.6 }));
  } catch (e) {
    if (noAr()) throw e;
    console.warn("Mapa do site sem os lemas:", e instanceof Error ? e.message : e);
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = "https://lemmas.com.br";
  const lastModified = new Date();

  return [
    { url: `${baseUrl}/landing`, lastModified, changeFrequency: "weekly", priority: 1.0 },
    { url: `${baseUrl}/questoes`, lastModified, changeFrequency: "daily", priority: 0.9 },
    { url: `${baseUrl}/lemas`, lastModified, changeFrequency: "weekly", priority: 0.8 },
    { url: `${baseUrl}/resolver`, lastModified, changeFrequency: "weekly", priority: 0.8 },
    { url: `${baseUrl}/opinioes`, lastModified, changeFrequency: "weekly", priority: 0.7 },
    { url: `${baseUrl}/portfolio`, lastModified, changeFrequency: "monthly", priority: 0.5 },
    { url: `${baseUrl}/sobre/proxima-questao`, lastModified, changeFrequency: "monthly", priority: 0.5 },
    { url: `${baseUrl}/login`, lastModified, changeFrequency: "monthly", priority: 0.5 },
    { url: `${baseUrl}/privacidade`, lastModified, changeFrequency: "yearly", priority: 0.3 },
    { url: `${baseUrl}/regras`, lastModified, changeFrequency: "yearly", priority: 0.3 },
    { url: `${baseUrl}/termos`, lastModified, changeFrequency: "yearly", priority: 0.3 },
    ...(await paginasDosLemas(baseUrl)),
  ];
}

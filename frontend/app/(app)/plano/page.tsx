import type { Metadata } from "next";
import { PlanoDeEstudo } from "@/components/atlas/plano/PlanoDeEstudo";
import { noAr, planosDoAcervo } from "@/lib/acervo";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Plano de estudo",
  description: "Escolha a sua faculdade ou a sua prova e pratique o que está na grade ou no edital.",
  alternates: { canonical: "/plano" },
  // Em teste: ainda não vai para o Google
  robots: { index: false },
};

export default async function PaginaDoPlano() {
  const planos = await planosDoAcervo().catch((e) => {
    if (noAr()) throw e;
    console.warn("Plano sem o acervo:", e instanceof Error ? e.message : e);
    return null;
  });
  return <PlanoDeEstudo planos={planos} />;
}

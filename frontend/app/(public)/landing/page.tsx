import type { Metadata } from "next";
import { preload } from "react-dom";
import { Landing } from "@/components/landing/Landing";
import { inicioDaVitrine } from "@/lib/acervo";

/* A página fica pronta no servidor e se refaz a cada hora, com os pontos do mapa dentro. */
export const revalidate = 3600;

const DESCRICAO =
  "Treine matemática com questões de concurso, vestibular e olimpíada. Travou? A IA acha o passo que falhou e te ajuda a chegar na resposta por conta própria.";

export const metadata: Metadata = {
  title: { absolute: "LemmaS: aprenda matemática resolvendo" },
  description: DESCRICAO,
  alternates: { canonical: "https://lemmas.com.br/landing" },
  openGraph: { title: "LemmaS: aprenda matemática resolvendo", description: DESCRICAO, url: "https://lemmas.com.br/landing", siteName: "LemmaS", locale: "pt_BR", type: "website" },
};

const DADOS_ESTRUTURADOS = JSON.stringify({
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "LemmaS",
  url: "https://lemmas.com.br",
  description: DESCRICAO,
  inLanguage: "pt-BR",
  applicationCategory: "EducationalApplication",
  operatingSystem: "Web",
  author: { "@type": "Person", name: "Guilherme Henrique", url: "https://www.linkedin.com/in/ghmendes02/" },
});

export default async function Page() {
  const inicio = await inicioDaVitrine();
  // Os textos dos lemas começam a descer com a página, sem esperar o código dela
  preload("/api/vitrine", { as: "fetch", crossOrigin: "anonymous", fetchPriority: "low" });
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: DADOS_ESTRUTURADOS }} />
      <Landing inicio={inicio} />
    </>
  );
}

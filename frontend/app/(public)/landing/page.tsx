import type { Metadata } from "next";
import { Landing } from "@/components/landing/Landing";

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

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: DADOS_ESTRUTURADOS }} />
      <Landing />
    </>
  );
}

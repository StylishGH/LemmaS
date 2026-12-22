import type { Metadata } from "next";
import { Landing } from "@/components/landing/Landing";

const DESCRICAO =
  "Questões de olimpíada, vestibular e concurso para resolver na lousa, um mapa de lemas para consultar e uma IA que pergunta em vez de entregar a resposta.";

export const metadata: Metadata = {
  title: { absolute: "LemmaS: matemática resolvida por você" },
  description: DESCRICAO,
  alternates: { canonical: "https://lemmas.com.br/landing" },
  openGraph: { title: "LemmaS: matemática resolvida por você", description: DESCRICAO, url: "https://lemmas.com.br/landing", siteName: "LemmaS", locale: "pt_BR", type: "website" },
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

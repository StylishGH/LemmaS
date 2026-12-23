import type { Metadata } from "next";
import { Portfolio } from "@/components/landing/Portfolio";

const TITULO = "LemmaS por dentro: dados, modelos e código";
const DESCRICAO = "O projeto de ciência de dados por trás do LemmaS: extração de provas em PDF, classificação de questões, teste de recomendação e IA com conferência.";

export const metadata: Metadata = {
  title: { absolute: TITULO },
  description: DESCRICAO,
  alternates: { canonical: "https://lemmas.com.br/portfolio" },
  openGraph: { title: TITULO, description: DESCRICAO, url: "https://lemmas.com.br/portfolio", siteName: "LemmaS", locale: "pt_BR", type: "website" },
};

export default function Page() {
  return <Portfolio />;
}

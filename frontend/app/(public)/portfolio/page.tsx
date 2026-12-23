import type { Metadata } from "next";
import { Portfolio } from "@/components/landing/Portfolio";

const TITULO = "LemmaS por dentro: dados, modelos e código";
const DESCRICAO = "O painel dizia que 98,8% das questões tinham lema. A maioria era enchimento. O diagnóstico, o teste e o plano com metas do projeto de dados do LemmaS.";

export const metadata: Metadata = {
  title: { absolute: TITULO },
  description: DESCRICAO,
  alternates: { canonical: "https://lemmas.com.br/portfolio" },
  openGraph: { title: TITULO, description: DESCRICAO, url: "https://lemmas.com.br/portfolio", siteName: "LemmaS", locale: "pt_BR", type: "website" },
};

export default function Page() {
  return <Portfolio />;
}

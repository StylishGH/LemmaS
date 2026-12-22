import type { Metadata } from "next";
import { Jost } from "next/font/google";
import Link from "next/link";
import { Cabecalho } from "@/components/atlas/Cabecalho";
import EmailVerificationBanner from "@/components/EmailVerificationBanner";
import FeedbackButton from "@/components/FeedbackButton";
import FeedbackPopup from "@/components/FeedbackPopup";
import "./atlas.css";

const jost = Jost({ subsets: ["latin"], variable: "--font-jost", display: "swap" });

export const metadata: Metadata = {
  title: "Painel | LemmaS",
  description: "O mapa das suas questões: o que rever hoje e o que volta nos próximos dias.",
};

/**
 * Moldura do Atlas. Para levar uma tela para a cara nova, mova a pasta dela
 * de app/(app) para app/(atlas): a URL continua a mesma.
 */
export default function AtlasLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`atlas ${jost.variable}`}>
      <Cabecalho />
      <EmailVerificationBanner />
      <main>{children}</main>
      <footer className="at-rodape">
        <Link className="at-texto" href="/landing">Sobre o LemmaS</Link>
      </footer>
      <FeedbackButton className="at-feedback" />
      <FeedbackPopup />
    </div>
  );
}

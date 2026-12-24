import type { Metadata } from "next";
import { ApoieLemmas } from "@/components/atlas/ApoieLemmas";
import { LinksLegais } from "@/components/atlas/AvisoCookies";
import { Cabecalho } from "@/components/atlas/Cabecalho";
import EmailVerificationBanner from "@/components/EmailVerificationBanner";
import FeedbackButton from "@/components/FeedbackButton";
import FeedbackPopup from "@/components/FeedbackPopup";

export const metadata: Metadata = {
  title: { default: "Painel", template: "%s | LemmaS" },
  description: "O mapa das suas questões: o que rever hoje e o que volta nos próximos dias.",
};

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="at-moldura">
      <Cabecalho />
      <EmailVerificationBanner />
      <main>{children}</main>
      <footer className="at-rodape">
        <LinksLegais />
        <ApoieLemmas />
        <FeedbackButton />
      </footer>
      <FeedbackPopup />
    </div>
  );
}

import type { Metadata } from "next";
import { Cabecalho } from "@/components/atlas/Cabecalho";

export const metadata: Metadata = {
  title: { default: "Administração", template: "%s | LemmaS" },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="at-moldura">
      <Cabecalho />
      <main className="at-pagina">{children}</main>
    </div>
  );
}

import type { Metadata } from "next";

export const metadata: Metadata = { title: { absolute: "Dados para nota fiscal | LemmaS" } };

export default function FaturamentoLayout({ children }: { children: React.ReactNode }) {
  return children;
}

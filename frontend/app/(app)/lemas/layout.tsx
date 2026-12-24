import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "Lemas", template: "%s | LemmaS" },
  description: "Resultados prontos de matemática: a fórmula, quando usar e por que vale.",
  alternates: { canonical: "/lemas" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

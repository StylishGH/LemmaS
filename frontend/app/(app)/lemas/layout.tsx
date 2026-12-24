import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Lemas",
  description: "Resultados prontos de matemática: a fórmula, quando usar e por que vale.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

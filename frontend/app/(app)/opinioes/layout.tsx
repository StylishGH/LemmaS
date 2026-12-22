import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Segunda opinião",
  description: "A mesma questão resolvida de dois jeitos: demonstrando cada passo e cortando caminho.",
};

export default function OpinioesLayout({ children }: { children: React.ReactNode }) {
  return children;
}

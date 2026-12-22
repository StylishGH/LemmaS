import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Resolver",
  description: "Resolva na lousa, peça uma direção quando travar e veja a correção da questão.",
};

export default function ResolverLayout({ children }: { children: React.ReactNode }) {
  return children;
}

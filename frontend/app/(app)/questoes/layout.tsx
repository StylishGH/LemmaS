import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Questões",
  description: "Questões de olimpíada, vestibular e concurso, por prova, assunto e dificuldade.",
};

export default function QuestoesLayout({ children }: { children: React.ReactNode }) {
  return children;
}

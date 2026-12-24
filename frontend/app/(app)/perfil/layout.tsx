import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Perfil",
  description: "O seu objetivo, o jeito das dicas, as matérias do plano e a sua conta.",
};

export default function PerfilLayout({ children }: { children: React.ReactNode }) {
  return children;
}

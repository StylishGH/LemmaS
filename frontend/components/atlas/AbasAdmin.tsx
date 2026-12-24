import { Vistas } from "./Vistas";

const ABAS = [
  { id: "atividade", nome: "Atividade", href: "/admin/analytics" },
  { id: "comentarios", nome: "Comentários", href: "/admin/comments" },
  { id: "figuras", nome: "Figuras", href: "/auditoria-figuras" },
];

export function AbasAdmin({ atual }: { atual: "atividade" | "comentarios" | "figuras" }) {
  return <Vistas rotulo="Administração" atual={atual} itens={ABAS} />;
}

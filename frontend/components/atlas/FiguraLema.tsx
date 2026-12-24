import s from "@/components/atlas/figura-lema.module.css";
import type { Figura } from "@/lib/exemplos";

/** Desenho gerado por scripts/tools/figuras. A resposta só entra na figura com a resolução aberta. */
export function FiguraLema({ figura: [largura, altura, descricao, dado, pergunta, resolucao, fundo], resolvida }: { figura: Figura; resolvida: boolean }) {
  return (
    <svg
      className={s.figura}
      viewBox={`0 0 ${largura} ${altura}`}
      role="img"
      aria-label={descricao}
      dangerouslySetInnerHTML={{ __html: resolvida ? fundo + dado + resolucao : dado + pergunta }}
    />
  );
}

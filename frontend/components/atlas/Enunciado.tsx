"use client";

import { useMemo } from "react";
import { MathDisplay, renderMathText } from "@/components/math/MathDisplay";
import { fracaoCheia } from "@/lib/partes-formula";

/** Fórmula alta demais para caber em uma linha de lista. */
const ALTA = /\\begin|\\\\/;

/**
 * Trecho de enunciado para listas e fichas. Tudo sai em linha corrida para o
 * corte por número de linhas funcionar; `linha` para antes de matriz ou sistema.
 */
export function Enunciado({ texto, linha = false }: { texto: string; linha?: boolean }) {
  const partes = useMemo(() => {
    const todas = renderMathText(texto);
    const corte = linha ? todas.findIndex((p) => p.type !== "text" && ALTA.test(p.content)) : -1;
    const partes = corte < 0 ? todas.map((p) => ({ ...p })) : [...todas.slice(0, corte), { type: "text" as const, content: "…" }].map((p) => ({ ...p }));
    // A pontuação vai com a conta: solta, a vírgula começava a linha de baixo sozinha
    partes.forEach((p, i) => {
      const conta = partes[i - 1];
      const ponto = p.type === "text" && conta && conta.type !== "text" ? /^[.,;:?!)]+/.exec(p.content)?.[0] : "";
      if (!ponto) return;
      conta.content = `${conta.content.trim()}\\text{${ponto}}`;
      p.content = p.content.slice(ponto.length);
    });
    return partes;
  }, [texto, linha]);

  return (
    <>
      {partes.map((parte, i) =>
        parte.type === "text" ? <span key={i}>{parte.content}</span> : <MathDisplay key={i}>{linha ? parte.content.trim() : fracaoCheia(parte.content.trim())}</MathDisplay>,
      )}
    </>
  );
}

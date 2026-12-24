"use client";

import { useMemo } from "react";
import { MathDisplay, renderMathText } from "@/components/math/MathDisplay";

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
    return corte < 0 ? todas : [...todas.slice(0, corte), { type: "text" as const, content: "…" }];
  }, [texto, linha]);

  return (
    <>
      {partes.map((parte, i) =>
        parte.type === "text" ? <span key={i}>{parte.content}</span> : <MathDisplay key={i}>{parte.content.trim()}</MathDisplay>,
      )}
    </>
  );
}

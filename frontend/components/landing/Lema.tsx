"use client";

import { useLayoutEffect, useRef } from "react";
import { ProsaLema } from "@/components/atlas/ProsaLema";
import { MathDisplay } from "@/components/math/MathDisplay";
import { fracoes } from "@/lib/fracoes";
import s from "./landing.module.css";

/** "A = B, \\quad C = D" vira duas partes, que descem de linha quando não cabem lado a lado. */
function partes(latex: string): string[] {
  if (/\\begin|\\left[^a-z]/.test(latex)) return [latex];
  const pedacos = latex.split(/\\q?quad(?![a-zA-Z])/).map((p) => p.trim()).filter(Boolean);
  const inteiro = (p: string) => (p.match(/(?<!\\)\{/g)?.length || 0) === (p.match(/(?<!\\)\}/g)?.length || 0);
  return pedacos.every(inteiro) ? pedacos : [latex];
}

/** Fórmula em destaque. Se não couber na largura, encolhe até caber, com piso legível. No balão do mapa só entra conta, não enunciado. */
export function Formula({ texto, noBalao = false }: { texto: string; noBalao?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const soFormula = /^\s*\$\$([\s\S]+)\$\$\s*$/.exec(texto)?.[1];

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.fontSize = "";
    if (el.scrollWidth > el.clientWidth) el.style.fontSize = `${Math.max(0.68, (el.clientWidth / el.scrollWidth) * 0.98)}em`;
  }, [texto]);

  if (noBalao && !soFormula) return null;
  return (
    <div className={noBalao ? s.formulaBalao : s.formula}>
      <div ref={ref} className={s.formulaDentro}>
        {soFormula ? (
          // Em linha, e não em bloco, o KaTeX quebra a conta no = e no + quando a tela é estreita
          partes(soFormula).map((p, i) => <MathDisplay key={i}>{`\\displaystyle ${fracoes(p)}`}</MathDisplay>)
        ) : (
          <p><ProsaLema texto={texto} /></p>
        )}
      </div>
    </div>
  );
}

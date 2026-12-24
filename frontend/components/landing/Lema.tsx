"use client";

import { useLayoutEffect, useRef } from "react";
import { ProsaLema } from "@/components/atlas/ProsaLema";
import { MathDisplay } from "@/components/math/MathDisplay";
import { fracoes } from "@/lib/fracoes";
import { fraseCrua, fraseDaParte, partesDaFormula, trechosDaParte } from "@/lib/partes-formula";
import s from "./landing.module.css";

/** Fórmula em destaque. Se não couber na largura, encolhe até caber, com piso legível. No balão do mapa só entra conta, não enunciado. */
export function Formula({ texto, noBalao = false }: { texto: string; noBalao?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const dentro = /^\s*\$\$([\s\S]+)\$\$\s*$/.exec(texto)?.[1];
  const crua = dentro ? fraseCrua(dentro) : null;
  const partes = dentro && !crua ? partesDaFormula(dentro).map((p) => ({ tex: p, frase: fraseDaParte(p) })) : null;

  useLayoutEffect(() => {
    const medir = () => {
      const el = ref.current;
      if (!el) return;
      el.style.fontSize = "";
      if (el.scrollWidth > el.clientWidth) el.style.fontSize = `${Math.max(0.68, (el.clientWidth / el.scrollWidth) * 0.98)}em`;
    };
    medir();
    // Na primeira fórmula da visita a fonte da matemática ainda não chegou, e a largura medida é a de outra
    document.fonts?.addEventListener("loadingdone", medir);
    return () => document.fonts?.removeEventListener("loadingdone", medir);
  }, [texto]);

  if (noBalao && (!partes || partes.some((p) => p.frase))) return null;
  return (
    <div className={noBalao ? s.formulaBalao : s.formula}>
      <div ref={ref} className={s.formulaDentro}>
        {partes ? (
          partes.map((p, i) =>
            p.frase ? (
              <p key={i}>
                {p.frase.map((f, j) => (f.conta ? <MathDisplay key={j}>{`\\displaystyle ${fracoes(f.texto)}`}</MathDisplay> : <span key={j}>{f.texto}</span>))}
              </p>
            ) : (
              <span key={i} className={s.parte}>
                {trechosDaParte(fracoes(p.tex)).map((t, j) => (
                  // Em linha, e não em bloco, o KaTeX ainda desce no + quando um trecho sozinho não cabe
                  <MathDisplay key={j}>{`\\displaystyle ${t}`}</MathDisplay>
                ))}
              </span>
            ),
          )
        ) : (
          <p><ProsaLema texto={crua ?? texto} /></p>
        )}
      </div>
    </div>
  );
}

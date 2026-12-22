"use client";

import { useLayoutEffect, useRef } from "react";
import { Enunciado } from "@/components/atlas/Enunciado";
import { MathDisplay } from "@/components/math/MathDisplay";
import s from "./landing.module.css";

/** Fórmula em destaque. Se não couber na largura, encolhe até caber, com piso legível. */
export function Formula({ texto }: { texto: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const soFormula = /^\s*\$\$([\s\S]+)\$\$\s*$/.exec(texto)?.[1];

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.fontSize = "";
    if (el.scrollWidth > el.clientWidth) el.style.fontSize = `${Math.max(0.68, (el.clientWidth / el.scrollWidth) * 0.98)}em`;
  }, [texto]);

  return (
    <div className={s.formula}>
      <div ref={ref} className={s.formulaDentro}>
        {soFormula ? <MathDisplay displayMode>{soFormula}</MathDisplay> : <Enunciado texto={texto} />}
      </div>
    </div>
  );
}

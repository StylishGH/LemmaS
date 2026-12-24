"use client";

import { useMemo } from "react";
import { MathDisplay } from "@/components/math/MathDisplay";
import { pedacosDaProsa } from "@/lib/prosa-matematica";

/** Texto de um lema (nome, quando usar, por que vale), com a conta do meio da frase formatada. */
export function ProsaLema({ texto }: { texto: string }) {
  const pedacos = useMemo(() => pedacosDaProsa(texto), [texto]);
  return <>{pedacos.map((p, i) => (p.conta ? <MathDisplay key={i}>{p.texto}</MathDisplay> : <span key={i}>{p.texto}</span>))}</>;
}

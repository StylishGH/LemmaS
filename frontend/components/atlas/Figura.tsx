"use client";

import { useState } from "react";
import { getFallbackFigureUrl, resolveFigureUrl } from "@/lib/image-url";

/** Figura do enunciado. Tenta o endereço principal, depois o reserva, e some se nenhum abrir. */
export function Figura({ caminho, className = "" }: { caminho: string; className?: string }) {
  const [tentativa, setTentativa] = useState(0);
  const src = [resolveFigureUrl(caminho), getFallbackFigureUrl(caminho)][tentativa];
  if (!src) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="Figura da questão" className={`question-diagram-invertible ${className}`} onError={() => setTentativa(tentativa + 1)} />
  );
}

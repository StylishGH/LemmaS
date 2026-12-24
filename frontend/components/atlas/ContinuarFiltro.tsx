"use client";

import Link from "next/link";
import { useSyncExternalStore, type ReactNode } from "react";
import { filtroGuardado, lerFiltro } from "@/lib/ultimo-filtro";

const semAvisos = () => () => {};

/** Leva de volta à lista que o aluno estava treinando. Sem filtro guardado, mostra o que vier em `reserva`. */
export function ContinuarFiltro({ reserva = null }: { reserva?: ReactNode }) {
  const filtro = lerFiltro(useSyncExternalStore(semAvisos, filtroGuardado, () => null));
  if (!filtro) return reserva;
  return (
    <Link href={filtro.href} className="at-texto">
      Continuar em {filtro.nome}
    </Link>
  );
}

"use client";

import { useEffect, useRef } from "react";
import s from "./resolver.module.css";

export type EstadoNumero = "certa" | "parcial" | "errada" | "respondida" | undefined;

interface Props {
  indices: number[];
  atual: number;
  total: number;
  estado: (i: number) => EstadoNumero;
  marcada: (i: number) => boolean;
  bloco: number;
  ir: (i: number) => void;
  valor: string;
  aoDigitar: (v: string) => void;
  aoIr: () => void;
}

const FALA = { certa: ", certa", parcial: ", certa em parte", errada: ", errada", respondida: ", respondida" };

/** As questões do treino em sequência, ligadas por uma linha. */
export function Numeros({ indices, atual, total, estado, marcada, bloco, ir, valor, aoDigitar, aoIr }: Props) {
  const fio = useRef<HTMLOListElement>(null);
  const inicio = indices[0] ?? 0;

  useEffect(() => {
    const ol = fio.current;
    const li = ol?.querySelector<HTMLElement>("[aria-current]")?.parentElement;
    if (ol && li) ol.scrollLeft = li.offsetLeft - (ol.clientWidth - li.offsetWidth) / 2;
  }, [atual]);

  return (
    <nav className={s.numeros} aria-label="Questões">
      {total > bloco && (
        <button type="button" className="at-ic" aria-label={`${bloco} questões anteriores`} title={`${bloco} anteriores`} disabled={inicio === 0} onClick={() => ir(Math.max(0, inicio - bloco))}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </button>
      )}
      <ol ref={fio}>
        {indices.map((i) => {
          const e = estado(i);
          return (
            <li key={i}>
              <button
                type="button"
                data-estado={e}
                data-marcada={marcada(i) || undefined}
                aria-current={i === atual ? "step" : undefined}
                aria-label={`Questão ${i + 1}${e ? FALA[e] : ""}${marcada(i) ? ", marcada para voltar" : ""}`}
                onClick={() => ir(i)}
              >
                {i + 1}
              </button>
            </li>
          );
        })}
      </ol>
      {total > bloco && (
        <>
          <button type="button" className="at-ic" aria-label={`Próximas ${bloco} questões`} title={`Próximas ${bloco}`} disabled={inicio + bloco >= total} onClick={() => ir(inicio + bloco)}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M9 5l7 7-7 7" />
            </svg>
          </button>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              aoIr();
            }}
          >
            <label htmlFor="jump-input">Ir para</label>
            <input
              id="jump-input"
              className="at-entrada"
              type="number"
              min={1}
              max={total}
              value={valor}
              onChange={(e) => aoDigitar(e.target.value)}
              onBlur={() => {
                if (valor.trim() !== "") aoIr();
              }}
            />
          </form>
        </>
      )}
    </nav>
  );
}

"use client";

import { useEffect, useRef } from "react";
import { nomeDaProva, type Question } from "./FolhaQuestao";
import s from "./banco.module.css";

const ALTURA = [30, 12, 34, 16, 26];
const PASSO = 158;

interface Props {
  questoes: Question[];
  atual: number | null;
  aoAbrir: (q: Question) => void;
  aoTirar: (id: number) => void;
  aoLimpar: () => void;
  aoTreinar: () => void;
  aoSimular: () => void;
}

/** As questões selecionadas, ligadas na ordem em que entraram. */
export function Trilha({ questoes, atual, aoAbrir, aoTirar, aoLimpar, aoTreinar, aoSimular }: Props) {
  const fio = useRef<HTMLDivElement>(null);
  const n = questoes.length;

  useEffect(() => {
    fio.current?.scrollTo({ left: fio.current.scrollWidth });
  }, [n]);

  return (
    <section className={s.trilha} aria-label="Sua seleção" data-barra="alta">
      <div className={s.trilhaNome}>
        <h2>Sua seleção</h2>
        <p className="at-apoio" aria-live="polite">
          {n} {n === 1 ? "questão" : "questões"}
        </p>
      </div>
      <div className={s.fio} ref={fio}>
        <ol style={{ width: n * PASSO }}>
          <svg aria-hidden="true" width={n * PASSO} height="48">
            <polyline points={questoes.map((_, i) => `${i * PASSO + 18},${ALTURA[i % 5]}`).join(" ")} />
          </svg>
          {questoes.map((q, i) => (
            <li key={q.id} style={{ left: i * PASSO }}>
              <button
                type="button"
                className={s.ponto}
                data-atual={q.id === atual || undefined}
                style={{ top: ALTURA[i % 5] - 18 }}
                aria-label={`Abrir ${nomeDaProva(q)}`}
                onClick={() => aoAbrir(q)}
              />
              <div>
                <span>{nomeDaProva(q)}</span>
                <button type="button" aria-label={`Tirar ${nomeDaProva(q)} da seleção`} onClick={() => aoTirar(q.id)}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                    <path d="M6 6l12 12M18 6L6 18" />
                  </svg>
                </button>
              </div>
            </li>
          ))}
        </ol>
      </div>
      <div className={s.trilhaAcoes}>
        <button type="button" className="at-texto" onClick={aoLimpar}>
          Limpar
        </button>
        <button type="button" className="at-contorno at-curto" onClick={aoSimular}>
          Montar simulado
        </button>
        <button type="button" className="at-botao at-curto" onClick={aoTreinar}>
          Treinar
        </button>
      </div>
    </section>
  );
}

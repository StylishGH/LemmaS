"use client";

import type { Desfecho } from "./tipos";
import s from "./cartao.module.css";

const LETRAS = ["A", "B", "C", "D", "E"];

export interface LinhaCartao {
  i: number;
  marcada?: string;
  /** Quantas alternativas a questão tem. Sem o número, vale até a E. */
  opcoes?: number;
  /** Discursiva ou sem letra: mostra só se já tem resolução. */
  semLetra?: boolean;
  respondida?: boolean;
  voltar?: boolean;
  gabarito?: string;
  desfecho?: Desfecho;
}

interface Props {
  linhas: LinhaCartao[];
  atual: number;
  ir: (i: number) => void;
  corrigido?: boolean;
}

const COL = 38;
const LIN = 34;

/**
 * Cartão-resposta. Durante a prova só mostra o que foi marcado; corrigido, o
 * traço liga o gabarito: ponto em cima do traço é certa, vazado fora dele é errada.
 */
export function Cartao({ linhas, atual, ir, corrigido = false }: Props) {
  const colunas = Math.max(2, ...linhas.map((l) => (l.semLetra ? 0 : l.opcoes || 5)));
  const letras = LETRAS.slice(0, colunas);
  const trechos: string[][] = [[]];
  if (corrigido) {
    linhas.forEach((l, n) => {
      const c = LETRAS.indexOf(l.gabarito ?? "");
      if (c < 0) trechos.push([]);
      else trechos.at(-1)!.push(`${44 + c * COL + COL / 2},${(n + 1) * LIN + LIN / 2}`);
    });
  }

  return (
    <div className={s.cartao} data-corrigido={corrigido || undefined} style={{ "--letras": colunas } as React.CSSProperties}>
      <div className={s.letras} aria-hidden="true">
        <span />
        {letras.map((l) => (
          <span key={l}>{l}</span>
        ))}
      </div>
      {corrigido && (
        <svg width={44 + COL * colunas} height={(linhas.length + 1) * LIN} aria-hidden="true">
          {trechos.filter((t) => t.length > 1).map((t, k) => (
            <polyline key={k} points={t.join(" ")} pathLength={1} />
          ))}
        </svg>
      )}
      <ol>
        {linhas.map((l) => {
          const resposta = l.semLetra && l.desfecho !== "fora" ? (l.respondida ? "com resolução" : "em branco") : l.marcada ? `marcada ${l.marcada}` : "em branco";
          const correcao = corrigido ? `, ${l.desfecho === "acerto" ? "certa" : l.desfecho === "erro" ? "errada" : l.desfecho === "fora" ? "não conta" : "sem resposta"}${l.gabarito ? `, gabarito ${l.gabarito}` : ""}` : "";
          return (
            <li key={l.i}>
              <button type="button" aria-current={l.i === atual ? "true" : undefined} aria-label={`Questão ${l.i + 1}, ${resposta}${correcao}${l.voltar ? ", voltar depois" : ""}`} onClick={() => ir(l.i)}>
                <b data-voltar={l.voltar || undefined}>{l.i + 1}</b>
                {l.semLetra ? (
                  <span className={s.livre} data-feita={l.respondida || undefined} data-errada={l.desfecho === "erro" || undefined}>
                    <i />
                    {l.desfecho === "fora" ? "não conta" : "discursiva"}
                  </span>
                ) : (
                  letras.map((x, n) => (
                    <i key={x} data-fora={n >= (l.opcoes || 5) || undefined} data-marcada={l.marcada === x || undefined} data-errada={(corrigido && l.marcada === x && l.desfecho === "erro") || undefined} data-gabarito={(corrigido && l.gabarito === x) || undefined} />
                  ))
                )}
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

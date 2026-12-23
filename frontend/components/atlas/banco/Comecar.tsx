"use client";

import { ContinuarFiltro } from "@/components/atlas/ContinuarFiltro";
import s from "./banco.module.css";

interface Props {
  passo: "prova" | "assunto";
  opcoes: { valor: string; nome: string }[];
  esperando: boolean;
  aoEscolher: (valor: string) => void;
  aoPular: () => void;
}

/** Duas perguntas para quem abre o banco sem filtro: a prova e o assunto. Dá para pular as duas. */
export function Comecar({ passo, opcoes, esperando, aoEscolher, aoPular }: Props) {
  return (
    <section className={s.comecar} aria-labelledby="comecar" aria-busy={esperando || undefined} inert={esperando}>
      <div>
        <h2 id="comecar">{passo === "prova" ? "Qual é a sua prova?" : "Qual assunto?"}</h2>
        {passo === "prova" && <ContinuarFiltro />}
      </div>
      <div className={s.escolhas}>
        {opcoes.map((o) => (
          <button key={o.valor} type="button" onClick={() => aoEscolher(o.valor)}>
            {o.nome}
          </button>
        ))}
        <button type="button" onClick={aoPular}>
          {passo === "prova" ? "Qualquer uma" : "Todos"}
        </button>
      </div>
    </section>
  );
}

"use client";

import { useState } from "react";
import { PILOTO, type Partida } from "./portfolio-dados";
import p from "./portfolio.module.css";

const casas = (n: number, quantas: number) => n.toLocaleString("pt-BR", { minimumFractionDigits: quantas, maximumFractionDigits: quantas });

function Rota({ titulo, lista, tipo }: { titulo: string; lista: Partida["peloTexto"]; tipo: "texto" | "lemas" | "ambos" }) {
  return (
    <div className={p.rota} data-tipo={tipo}>
      <h4>{titulo}</h4>
      <ol>
        {lista.map(([nome, nota]) => (
          <li key={nome}>
            {nome}
            <small>nota {casas(nota, 1)} de 3</small>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** As 8 questões de partida do piloto: a nota de cada método e o que cada um sugeriu. */
export function Piloto() {
  // Começa pela única em que os dois métodos discordam
  const [escolhida, setEscolhida] = useState(() => PILOTO.findIndex((q) => q.pelosLemas));
  const q = PILOTO[escolhida];
  return (
    <div className={p.piloto}>
      <div>
        <div className={p.eixo} aria-hidden="true">
          <span>Questão que a pessoa errou</span>
          <span>
            <span>0</span>
            <span>
              1<span className={p.noLargo}>, ordem perfeita</span>
            </span>
          </span>
        </div>
        <fieldset className={p.partidas} aria-label="Questão de partida">
          {PILOTO.map(({ nome, texto, lemas }, i) => (
            <label key={nome}>
              <span>
                <input type="radio" name="partida" checked={i === escolhida} onChange={() => setEscolhida(i)} />
                {nome}
                <span className="sr-only">
                  : só o texto {casas(texto, 2)}, texto e lemas {casas(lemas, 2)}
                </span>
              </span>
              <span className={p.trilho} aria-hidden="true" data-mudou={lemas !== texto || undefined}>
                <s style={{ left: `${texto * 100}%`, width: `${(lemas - texto) * 100}%` }} />
                <i style={{ left: `${texto * 100}%` }} />
                <b style={{ left: `${lemas * 100}%` }} />
              </span>
            </label>
          ))}
        </fieldset>
        <p className={p.legenda} aria-hidden="true">
          <span>
            <i />
            Só o texto
          </span>
          <span>
            <b />
            Texto e lemas
          </span>
          <span className={p.noEstreito}>1 é a ordem perfeita</span>
        </p>
      </div>
      <div className={p.sugeridas} aria-live="polite">
        <h3>{q.nome}</h3>
        <p>
          {q.pelosLemas
            ? "Aqui os caminhos se separam. O texto achou palavras parecidas. Os lemas acharam a mesma ideia."
            : "Os dois jeitos indicaram as mesmas três questões."}
        </p>
        <div>
          {q.pelosLemas ? (
            <>
              <Rota titulo="Só o texto" lista={q.peloTexto} tipo="texto" />
              <Rota titulo="Texto e lemas" lista={q.pelosLemas} tipo="lemas" />
            </>
          ) : (
            <Rota titulo="Texto, com ou sem lemas" lista={q.peloTexto} tipo="ambos" />
          )}
        </div>
      </div>
    </div>
  );
}

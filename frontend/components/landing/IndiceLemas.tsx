"use client";

import { useMemo, useState } from "react";
import { Enunciado } from "@/components/atlas/Enunciado";
import { ASSUNTOS, amostraDaMateria, numero, procurarLemas, type LemaVitrine } from "./dados";
import s from "./landing.module.css";

export function IndiceLemas({ lemas, aoAbrir }: { lemas: LemaVitrine[]; aoAbrir: (l: LemaVitrine) => void }) {
  const [materia, setMateria] = useState("Geometria Plana");
  const [busca, setBusca] = useState("");
  const lista = useMemo(() => (busca.trim() ? procurarLemas(lemas, busca) : amostraDaMateria(lemas, materia)), [busca, lemas, materia]);

  return (
    <section className={s.indice} id="lemas">
      <div className={s.indiceTopo}>
        <h2>O mapa inteiro é seu.</h2>
        <label className={s.busca}>
          Procurar um lema
          <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} autoComplete="off" placeholder="Heron, Girard, congruência" />
        </label>
      </div>
      <div className={s.duas}>
        <fieldset aria-label="Matéria" className={s.materias}>
          {ASSUNTOS.map((m) => (
            <label key={m}>
              <span>
                <input
                  type="radio"
                  name="materia"
                  checked={!busca.trim() && materia === m}
                  onChange={() => {
                    setMateria(m);
                    setBusca("");
                  }}
                />
                {m}
              </span>
              <span>{lemas.length ? numero(lemas.filter((l) => l[1] === m).length) : ""}</span>
            </label>
          ))}
        </fieldset>
        <dl aria-live="polite">
          {lista.map((l) => (
            <div key={l[0] + l[3]}>
              <dt>
                <button type="button" onClick={() => aoAbrir(l)}>
                  <Enunciado texto={l[0]} />
                </button>
              </dt>
              <dd>
                <Enunciado texto={l[2] || l[1]} />
              </dd>
            </div>
          ))}
          {!lista.length && busca.trim() && (
            <div>
              <dt>Nada com esse nome.</dt>
              <dd>Tente uma palavra só, como triângulo ou raiz.</dd>
            </div>
          )}
        </dl>
      </div>
    </section>
  );
}

"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Enunciado } from "@/components/atlas/Enunciado";
import { ASSUNTOS, amostraDaMateria, numero, type LemaVitrine } from "./dados";
import s from "./landing.module.css";

export function IndiceLemas({ lemas }: { lemas: LemaVitrine[] }) {
  const [materia, setMateria] = useState("Geometria Plana");
  const lista = useMemo(() => amostraDaMateria(lemas, materia), [lemas, materia]);

  return (
    <section className={s.indice} id="lemas">
      <div className={s.indiceTopo}>
        <h2>O que é um lema?</h2>
        <p>
          É um resultado curto, já provado, que você usa para encurtar a conta. Eles moram em uma página só deles, separada das questões: a fórmula, quando usar e por
          que vale.
        </p>
      </div>
      <div className={s.duas}>
        <fieldset aria-label="Matéria" className={s.materias}>
          {ASSUNTOS.map((m) => (
            <label key={m}>
              <span>
                <input type="radio" name="materia" checked={materia === m} onChange={() => setMateria(m)} />
                {m}
              </span>
              <span>{lemas.length ? numero(lemas.filter((l) => l[1] === m).length) : ""}</span>
            </label>
          ))}
        </fieldset>
        <div>
          <dl aria-live="polite">
            {lista.map((l) => (
              <div key={l[0] + l[3]}>
                <dt>
                  <Link href={`/lemas?lema=${l[5]}`}>
                    <Enunciado texto={l[0]} />
                  </Link>
                </dt>
                <dd>
                  <Enunciado texto={l[2] || l[1]} />
                </dd>
              </div>
            ))}
          </dl>
          <Link className="at-botao" href={`/lemas?materia=${encodeURIComponent(materia)}`}>
            Ver os lemas de {materia}
          </Link>
        </div>
      </div>
    </section>
  );
}

"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ProsaLema } from "@/components/atlas/ProsaLema";
import { enderecoLema } from "@/lib/lemas";
import { ASSUNTOS, amostraDaMateria, enderecoBanco, numero, type LemaVitrine } from "./dados";
import s from "./landing.module.css";

export function IndiceLemas({ lemas }: { lemas: LemaVitrine[] }) {
  const [materia, setMateria] = useState("Geometria Plana");
  const lista = useMemo(() => amostraDaMateria(lemas.filter((l) => l[0]), materia), [lemas, materia]);

  return (
    <section className={s.indice} id="lemas">
      <div className={s.indiceTopo}>
        <h2>Saiba qual ferramenta usar.</h2>
        <p>
          Muita questão trava porque falta uma ideia, não uma conta. Lema é isso: um resultado curto, já provado, que encurta o caminho. Aqui cada um vem com a fórmula,
          quando usar e por que vale.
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
                  <Link href={l[5] ? enderecoLema({ titulo: l[0], codigo: l[5] }) : "/lemas"}>
                    <ProsaLema texto={l[0]} />
                  </Link>
                </dt>
                <dd>
                  <ProsaLema texto={l[2] || l[1]} />
                </dd>
              </div>
            ))}
          </dl>
          <div className={s.convite}>
            <Link className="at-botao" href={`/lemas?materia=${encodeURIComponent(materia)}`}>
              Ver os lemas de {materia}
            </Link>
            <Link className="at-texto" href={enderecoBanco(undefined, materia)}>
              Fazer questões do assunto
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

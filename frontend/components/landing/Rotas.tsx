"use client";

import Link from "next/link";
import { useState } from "react";
import { Enunciado } from "@/components/atlas/Enunciado";
import { QUESTOES_COM_ROTAS, type Passo } from "./questoes-rotas";
import s from "./landing.module.css";

type XY = [number, number];
const SAIDA: XY = [16, 240];
const CHEGADA: XY = [1262, 58];
const JEITOS = [
  ["Aprender de verdade", "Entenda por que cada passo vale e pare de depender de decoreba."],
  ["Passar no concurso", "Bizu, rapidez e menos conta, para sobrar tempo na prova."],
  ["Matar a curiosidade", "Dê a volta que quiser e descubra outro jeito de ver a mesma questão."],
];

function curva(P: XY[]) {
  let d = `M${P[0]}`;
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[i - 1] || P[i];
    const b = P[i];
    const c = P[i + 1];
    const e = P[i + 2] || c;
    d += `C${b[0] + (c[0] - a[0]) / 6} ${b[1] + (c[1] - a[1]) / 6} ${c[0] - (e[0] - b[0]) / 6} ${c[1] - (e[1] - b[1]) / 6} ${c}`;
  }
  return d;
}

/** O desenho diz o jeito: ondas para aprender, reta para o concurso, laços para a curiosidade. */
function desenho(passos: Passo[], jeito: number): { nos: XY[]; d: string } {
  const w = 1094 / passos.length;
  const reta = (x: number) => SAIDA[1] + ((CHEGADA[1] - SAIDA[1]) * (x - SAIDA[0])) / (CHEGADA[0] - SAIDA[0]);
  const nos = passos.map((_, i): XY => {
    const x = 114 + w * i;
    return [x, jeito === 1 ? reta(x) : (jeito ? [214, 196, 232, 150] : [118, 216, 84, 182])[i]];
  });
  if (jeito === 1) return { nos, d: `M${SAIDA}L${CHEGADA}` };
  if (jeito === 0) return { nos, d: curva([SAIDA, ...nos, CHEGADA]) };
  let d = `M${SAIDA}C${SAIDA[0] + 40} ${SAIDA[1] - 30} ${nos[0][0] - 50} ${nos[0][1]} ${nos[0]}`;
  nos.forEach((p, i) => {
    const t = nos[i + 1];
    if (!t) return;
    const alto = [112, 150, 118][i];
    const largo = [76, 84, 80][i];
    for (let u = 0.025; u < 1.01; u += 0.025) {
      const a = Math.PI * 2 * u;
      d += `L${(p[0] + w * u + largo * Math.sin(a)).toFixed(1)} ${(p[1] + ((t[1] - p[1]) * (1 - Math.cos(a / 2))) / 2 - (alto * (1 - Math.cos(a))) / 2).toFixed(1)}`;
    }
  });
  const z = nos[nos.length - 1];
  return { nos, d: `${d}C${z[0] + 90} ${z[1]} ${CHEGADA[0] - 90} ${CHEGADA[1] + 10} ${CHEGADA}` };
}

/** Pontinhos soltos ao fundo, sempre nos mesmos lugares. */
const FUNDO = (() => {
  let semente = 99;
  const r = () => (semente = (semente * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: 90 }, () => [r() * 1300, r() * 300, 1 + r() * 2]);
})();

export function Rotas() {
  const [id, setId] = useState(QUESTOES_COM_ROTAS[0].id);
  const [jeito, setJeito] = useState(0);
  const q = QUESTOES_COM_ROTAS.find((x) => x.id === id)!;
  const passos = q.rotas[jeito];
  const tracos = q.rotas.map(desenho);

  return (
    <section id="rotas">
      <h2>Estude do jeito que funciona para você.</h2>
      <div className={s.rotasTopo}>
        <p className={s.questaoTexto}>
          <Enunciado texto={q.enunciado} />
        </p>
        <fieldset className={s.escolhas}>
          <legend>Questão real do banco</legend>
          {QUESTOES_COM_ROTAS.map((x) => (
            <label key={x.id}>
              <input type="radio" name="questao" checked={x.id === id} onChange={() => setId(x.id)} />
              {x.fonte}
            </label>
          ))}
        </fieldset>
      </div>

      <fieldset className={s.jeitos} aria-label="O que você quer">
        {JEITOS.map(([nome, texto], i) => (
          <label key={nome}>
            <input type="radio" name="jeito" checked={jeito === i} onChange={() => setJeito(i)} />
            <b>{nome}</b>
            {texto}
          </label>
        ))}
      </fieldset>

      <div className={s.trajeto}>
        <svg viewBox="0 0 1300 300" aria-hidden="true">
          {FUNDO.map(([x, y, r]) => (
            <circle key={`${x}`} cx={x} cy={y} r={r} className={s.poeira} />
          ))}
          {tracos.map((t, i) => i !== jeito && <path key={i} className={s.outraRota} d={t.d} />)}
          <path key={`${id}-${jeito}`} className={s.rotaAtual} pathLength={1} d={tracos[jeito].d} />
          <circle cx={SAIDA[0]} cy={SAIDA[1]} r="13" className={s.saida} />
          {tracos[jeito].nos.map(([x, y]) => (
            <circle key={x} cx={x} cy={y} r="12" className={s.parada} />
          ))}
          <circle cx={CHEGADA[0]} cy={CHEGADA[1]} r="17" className={s.chegada} />
        </svg>
        <div className={s.destino}>
          Resposta
          <br />
          <Enunciado texto={q.resposta} />
        </div>
      </div>

      <ol className={s.passos} aria-live="polite" style={{ "--n": passos.length } as React.CSSProperties}>
        {passos.map((p, i) => (
          <li key={`${id}-${jeito}-${p.nome}`} style={{ "--i": i } as React.CSSProperties}>
            <b>{p.nome}</b>
            <Enunciado texto={p.conta} />
          </li>
        ))}
        <li className={s.passoFinal} style={{ "--i": passos.length } as React.CSSProperties}>
          <b>Resposta</b>
          <Enunciado texto={q.resposta} />
        </li>
      </ol>
      <p className={s.rotasPe}>
        Aqui o caminho está aberto para você comparar. Na sua vez, a ajuda começa por uma pergunta, como <b>{passos[0].pergunta}</b>{" "}
        <Link href={`/resolver?id=${id}`}>Tentar esta questão</Link>
      </p>
    </section>
  );
}

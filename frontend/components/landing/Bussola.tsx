"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Enunciado } from "@/components/atlas/Enunciado";
import s from "./landing.module.css";

/* As quatro dicas têm o mesmo nome na tela de resolver. A questão é um exemplo escrito para esta página. */
const EXEMPLO = "Resolva $\\log_2 x + \\log_2 (x - 2) = 3$.";
const DICAS = [
  { nome: "Intuição", texto: "Que valores de $x$ podem entrar nesses dois logaritmos?" },
  { nome: "Lema", texto: "Que propriedade junta dois logaritmos de mesma base que estão somando?" },
  { nome: "Primeiro passo", texto: "Escreva os dois como um logaritmo só. Quanto vale o que está dentro dele?" },
  { nome: "Destravar", texto: "A equação do segundo grau traz dois valores. Os dois passam pela primeira pergunta?" },
];

/** Um quarto do aro, com folga nas pontas, a partir do norte. */
const arco = (i: number) => {
  const ponto = (graus: number) => `${(262 * Math.sin((graus * Math.PI) / 180)).toFixed(1)} ${(-262 * Math.cos((graus * Math.PI) / 180)).toFixed(1)}`;
  return `M${ponto(i * 90 - 42)}A262 262 0 0 1 ${ponto(i * 90 + 42)}`;
};

export function Bussola() {
  const [dica, setDica] = useState(0);
  const rosa = useRef<SVGSVGElement>(null);
  const agulha = useRef<SVGGElement>(null);
  const angulo = useRef(0);

  const apontar = useCallback((alvo: number) => {
    // Gira pelo lado mais curto
    angulo.current += ((((alvo - angulo.current) % 360) + 540) % 360) - 180;
    if (agulha.current) agulha.current.style.transform = `rotate(${angulo.current}deg)`;
  }, []);
  useEffect(() => apontar(dica * 90), [apontar, dica]);

  const direcao = (e: React.PointerEvent | React.MouseEvent) => {
    const r = rosa.current!.getBoundingClientRect();
    return (Math.atan2(e.clientX - r.x - r.width / 2, -(e.clientY - r.y - r.height / 2)) * 180) / Math.PI;
  };

  return (
    <section className={s.bussola} id="ajuda">
      <div className={s.bussolaTexto}>
        <h2>Travou? Você não está só.</h2>
        <p>
          A IA lê a sua resolução, acha o passo que falhou e devolve uma pergunta. São quatro dicas antes da resolução completa, e nenhuma mostra o resultado. Quem
          chega lá é você, e é isso que fica para a prova.
        </p>
      </div>

      <div className={s.bussolaExemplo}>
        <p>
          <Enunciado texto={EXEMPLO} />
        </p>
        <output aria-live="polite">
          <b>
            {dica + 1}ª dica: {DICAS[dica].nome.toLowerCase()}
          </b>
          <span className={s.pista}>
            <Enunciado texto={DICAS[dica].texto} />
          </span>
        </output>
        <button type="button" className="at-texto" onClick={() => setDica((dica + 1) % 4)}>
          {dica < 3 ? "Pedir a próxima dica" : "Voltar à primeira"}
        </button>
      </div>

      <fieldset className={s.rosa} aria-label="Escolha a dica" onPointerMove={(e) => apontar(direcao(e))} onPointerLeave={() => apontar(dica * 90)}>
        <svg ref={rosa} viewBox="-272 -272 544 544" aria-hidden="true" onClick={(e) => setDica((Math.round(direcao(e) / 90) + 4) % 4)}>
          <circle r="272" fill="transparent" />
          <circle r="244" fill="none" stroke="currentColor" strokeWidth="3" />
          {Array.from({ length: 72 }, (_, i) => (
            <path key={i} d={`M0 -244V${i % 6 ? -233 : -224}`} stroke="currentColor" strokeWidth={i % 6 ? 2 : 4} transform={`rotate(${i * 5})`} />
          ))}
          {DICAS.map((d, i) => (
            <path key={d.nome} className={s.arco} data-usada={i <= dica || undefined} d={arco(i)} pathLength={1} />
          ))}
          <path d="M0 -112L20 -20L112 0L20 20L0 112L-20 20L-112 0L-20 -20Z" fill="none" stroke="currentColor" strokeWidth="2" transform="rotate(45)" />
          <g ref={agulha} className={s.agulha}>
            <g>
              <path d="M0 -120L25 0H-25Z" fill="currentColor" />
              <path d="M0 120L25 0H-25Z" fill="#fff" />
            </g>
          </g>
          <circle r="10" fill="#f5320a" />
        </svg>
        {DICAS.map((d, i) => (
          <label key={d.nome}>
            <input type="radio" name="dica" checked={dica === i} onChange={() => setDica(i)} />
            {d.nome}
          </label>
        ))}
      </fieldset>

      <div className={s.bussolaFim}>
        <p>Quer silêncio? No modo foco, a tela inteira vira lousa: só você e a questão.</p>
        <Link className="at-botao" href="/resolver">
          Abrir a lousa
        </Link>
      </div>
    </section>
  );
}

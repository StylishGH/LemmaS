"use client";

import Link from "next/link";
import { useRef } from "react";
import s from "./landing.module.css";

export function Bussola() {
  const rosa = useRef<SVGSVGElement>(null);
  const agulha = useRef<SVGGElement>(null);
  const angulo = useRef(38);

  const seguir = (e: React.PointerEvent) => {
    if (!rosa.current || !agulha.current) return;
    const r = rosa.current.getBoundingClientRect();
    const alvo = (Math.atan2(e.clientX - r.x - r.width / 2, -(e.clientY - r.y - r.height / 2)) * 180) / Math.PI;
    // Gira pelo lado mais curto
    angulo.current += ((((alvo - angulo.current) % 360) + 540) % 360) - 180;
    agulha.current.style.transform = `rotate(${angulo.current}deg)`;
  };

  return (
    <section className={s.bussola} id="ajuda" onPointerMove={seguir}>
      <div>
        <h2>Travou? Você não está só.</h2>
        <p>
          A IA lê a sua resolução, acha o passo que falhou e devolve uma pergunta. São quatro dicas antes da resolução completa, e nenhuma mostra o resultado. Quem
          chega lá é você, e é isso que fica para a prova.
        </p>
        <p>Quer silêncio? No modo foco, a tela inteira vira lousa: só você e a questão.</p>
        <Link className="at-botao" href="/resolver">
          Abrir a lousa
        </Link>
      </div>
      <svg ref={rosa} viewBox="-260 -260 520 520" aria-hidden="true">
        <circle r="248" fill="none" stroke="currentColor" strokeWidth="3" />
        {Array.from({ length: 72 }, (_, i) => (
          <path key={i} d={`M0 -248V${i % 18 ? (i % 6 ? -236 : -228) : -214}`} stroke="currentColor" strokeWidth={i % 6 ? 2 : 4} transform={`rotate(${i * 5})`} />
        ))}
        <g ref={agulha} className={s.agulha} style={{ transform: "rotate(38deg)" }}>
          <path d="M0 -205L34 0H-34Z" fill="currentColor" />
          <path d="M0 205L34 0H-34Z" fill="#fff" />
        </g>
        <circle r="11" fill="#f5320a" />
      </svg>
    </section>
  );
}

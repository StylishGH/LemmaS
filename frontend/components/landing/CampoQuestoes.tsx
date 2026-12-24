"use client";

import { useEffect, useRef, useState } from "react";
import { criarCampo, type NomeNoCampo } from "./campo-questoes";
import { numero } from "./dados";
import { ENCHIMENTO, RETRATO, SEM_LEMA, TOTAL } from "./portfolio-dados";
import p from "./portfolio.module.css";

function Leitura({ achado, bloco }: { achado: boolean; bloco: number | null }) {
  if (bloco !== null) {
    const [materia, total, enchimento, vazias] = RETRATO[bloco];
    if (!achado) return `${materia}: ${numero(total - vazias)} de ${numero(total)} questões com lema.`;
    if (!enchimento) return `${materia}: nenhuma das ${numero(total)} questões ligada a enchimento.`;
    return (
      <>
        {materia}: <b>{numero(enchimento)}</b> de {numero(total)} questões ligadas a enchimento.
      </>
    );
  }
  return (
    <>
      {achado ? (
        <>
          Cada ponto é uma questão. Em vermelho, <b>{numero(ENCHIMENTO)}</b> ligadas a um lema de enchimento.
        </>
      ) : (
        `Cada ponto é uma questão. São ${numero(TOTAL)}, e só ${numero(SEM_LEMA)} sem lema.`
      )}
      <span className={p.toque}> Toque num bloco para ver a matéria.</span>
    </>
  );
}

/** A abertura da página técnica: o banco inteiro, antes e depois da conferência. */
export function CampoQuestoes({ children }: { children: React.ReactNode }) {
  const [achado, setAchado] = useState(false);
  const [bloco, setBloco] = useState<number | null>(null);
  const [nomes, setNomes] = useState<NomeNoCampo[]>([]);
  const tela = useRef<HTMLCanvasElement>(null);
  const campo = useRef<ReturnType<typeof criarCampo>>(null);
  const espera = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    if (!tela.current) return;
    campo.current = criarCampo(tela.current, setNomes);
    // O primeiro olhar é o do painel. A descoberta vem logo depois, se a pessoa não escolher antes.
    espera.current = setTimeout(() => setAchado(true), 1500);
    return () => {
      clearTimeout(espera.current);
      campo.current?.fim();
    };
  }, []);
  useEffect(() => campo.current?.revelar(achado), [achado]);
  useEffect(() => campo.current?.acender(bloco), [bloco]);

  const escolher = (valor: boolean) => {
    clearTimeout(espera.current);
    setAchado(valor);
  };
  const apontar = (e: React.MouseEvent) => setBloco(campo.current?.blocoEm(e.clientX, e.clientY) ?? null);

  return (
    <>
      <div className={p.fala}>
        {children}
        <fieldset className={`at-seg ${p.escolha}`} aria-label="O que mostrar">
          <label>
            <input type="radio" name="campo" checked={!achado} onChange={() => escolher(false)} />O que o painel dizia
          </label>
          <label>
            <input type="radio" name="campo" checked={achado} onChange={() => escolher(true)} />O que eu achei
          </label>
        </fieldset>
      </div>
      <div className={p.campo}>
        <p className={p.leitura} aria-live="polite">
          <Leitura achado={achado} bloco={bloco} />
        </p>
        <div>
          <canvas
            ref={tela}
            role="img"
            aria-label={`${numero(TOTAL)} pontos, um por questão, agrupados por matéria. ${numero(ENCHIMENTO)} estão ligados a um lema de enchimento.`}
            onClick={apontar}
            onPointerMove={(e) => e.pointerType === "mouse" && apontar(e)}
            onPointerLeave={(e) => e.pointerType === "mouse" && setBloco(null)}
          />
        </div>
        <div className={p.nomes} aria-hidden="true">
          {nomes.map(({ nome, x }) => (
            <span key={nome} style={{ left: x }}>
              {nome}
            </span>
          ))}
        </div>
      </div>
    </>
  );
}

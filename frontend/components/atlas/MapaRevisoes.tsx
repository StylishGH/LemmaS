"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { COLUNAS, desenharMapa, haQuanto, quandoVolta, tempoPorExtenso, type DadosPainel, type Ponto } from "@/lib/painel";
import { Enunciado } from "./Enunciado";
import { Figura } from "./Figura";
import s from "./painel.module.css";

interface Props {
  dados: DadosPainel;
  /** Questões da revisão de hoje, na ordem do traço. */
  rota: Ponto[];
  /** Texto dentro do mapa quando ainda não há pontos. */
  aviso: string;
}

export function MapaRevisoes({ dados, rota, aviso }: Props) {
  const { pontos, areas } = dados;
  const ceu = useRef<HTMLDivElement>(null);
  const ficha = useRef<HTMLElement>(null);
  const [largura, setLargura] = useState(0);
  const [escolhido, setEscolhido] = useState<number | null>(null);
  const [tabela, setTabela] = useState(false);
  /** Parte cheia do mapa que a pessoa abriu pelo "+12". */
  const [pilha, setPilha] = useState<string | null>(null);
  const [dica, setDica] = useState<{ x: number; y: number; texto: string } | null>(null);

  useEffect(() => {
    const el = ceu.current;
    if (!el) return;
    const observa = new ResizeObserver(([e]) => setLargura(Math.round(e.contentRect.width)));
    observa.observe(el);
    return () => observa.disconnect();
  }, []);

  useEffect(() => {
    if (!dica) return;
    const some = () => setDica(null);
    window.addEventListener("scroll", some, { passive: true });
    return () => window.removeEventListener("scroll", some);
  }, [dica]);

  const mapa = useMemo(() => (largura ? desenharMapa(pontos, largura) : null), [pontos, largura]);
  const atual = pontos.find((p) => p.id === escolhido) ?? rota[0] ?? mapa?.pontos[0]?.ponto ?? null;
  const aberta = mapa?.sobras.find((c) => `${c.area}|${c.coluna}` === pilha);
  const lugar = new Map(mapa?.pontos.map((p) => [p.ponto.id, p]));
  const naRota = new Set(rota.map((p) => p.id));
  const traco = rota.flatMap((p) => lugar.get(p.id) ?? []);

  const escolher = (id: number) => {
    setEscolhido(id);
    setPilha(null);
    mostrarFicha();
  };

  const mostrarFicha = () => {
    setDica(null);
    // Em tela estreita a ficha fica embaixo do mapa: sem rolar, o toque parece não fazer nada.
    if (window.innerWidth <= 1080) requestAnimationFrame(() => ficha.current?.scrollIntoView({ block: "nearest" }));
  };

  const andar = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const passo = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!passo) return;
    const botoes = [...e.currentTarget.querySelectorAll<HTMLButtonElement>("button[data-id]")];
    const vizinho = botoes[botoes.indexOf(document.activeElement as HTMLButtonElement) + passo];
    e.preventDefault();
    if (!vizinho) return;
    setEscolhido(Number(vizinho.dataset.id));
    setPilha(null);
    vizinho.focus();
  };

  return (
    <section aria-labelledby="titulo-mapa">
      <h2 id="titulo-mapa" className="sr-only">Mapa das suas revisões</h2>
      <div className={s.mapa}>
        <div
          ref={ceu}
          className={s.ceu}
          data-estreito={mapa?.estreito || undefined}
          style={{ height: mapa?.altura ?? 480 }}
          role="group"
          aria-label="Cada ponto é uma questão, na linha da área e na coluna do dia em que ela volta. Use as setas para andar entre os pontos."
          onKeyDown={andar}
        >
          {mapa?.colunas.map((c, i) => (
            <div key={c.nome} className={s.coluna} data-hoje={i === 0 || undefined} style={{ left: c.x }}>{c.nome}</div>
          ))}
          {mapa?.faixas.map((f, i) => (
            <div key={f.area} className={s.faixa} style={{ top: f.y }}>
              <b>{f.area}</b>
              {!mapa.estreito && (
                <span>
                  {areas[i].respostas
                    ? `${Math.round((areas[i].certas / areas[i].respostas) * 100)}% de ${areas[i].respostas} ${areas[i].respostas === 1 ? "resposta" : "respostas"}`
                    : "Sem respostas"}
                </span>
              )}
            </div>
          ))}
          {traco.length > 1 && (
            <svg aria-hidden="true">
              <polyline pathLength={1} points={traco.map((p) => `${p.x},${p.y}`).join(" ")} />
            </svg>
          )}
          {mapa && pontos.length === 0 && <p className={s.vazio} style={{ left: mapa.colunas[0].x + 24, width: mapa.colunas[1].x - mapa.colunas[0].x - 32 }}>{aviso}</p>}
          {mapa?.pontos.map(({ ponto: p, x, y }) => (
            <button
              key={p.id}
              type="button"
              data-id={p.id}
              data-rota={naRota.has(p.id) || undefined}
              data-errada={!p.certa || undefined}
              className={s.ponto}
              style={{ left: x, top: y }}
              tabIndex={p === atual ? 0 : -1}
              aria-pressed={p === atual}
              aria-label={`${p.fonte}. ${p.area}. ${quandoVolta(p.volta)}. ${p.certa ? "Certa" : "Errada"} na última vez.`}
              onClick={() => escolher(p.id)}
              onPointerEnter={(e) => {
                if (e.pointerType === "touch") return;
                const r = e.currentTarget.getBoundingClientRect();
                setDica({ x: Math.max(150, Math.min(window.innerWidth - 150, r.left + 18)), y: r.top - 4, texto: `${p.fonte}. ${quandoVolta(p.volta)}.` });
              }}
              onPointerLeave={() => setDica(null)}
            />
          ))}
          {mapa?.sobras.map((c) => (
            <button
              key={`${c.area}|${c.coluna}`}
              type="button"
              className={s.sobra}
              style={{ left: c.x, top: c.y }}
              aria-pressed={c === aberta}
              aria-label={`Mais ${c.pontos.length} de ${c.area}, ${c.coluna.toLowerCase()}`}
              onClick={() => {
                setPilha(`${c.area}|${c.coluna}`);
                mostrarFicha();
              }}
            >
              +{c.pontos.length}
            </button>
          ))}
        </div>

        <article ref={ficha} className={s.ficha} aria-live="polite">
          {aberta ? (
            <>
              <h3>
                Mais {aberta.pontos.length} de {aberta.area}
              </h3>
              <ul className={s.pilha} tabIndex={0} aria-label="Questões que não couberam no mapa">
                {aberta.pontos.map((p) => (
                  <li key={p.id}>
                    <Link href={`/resolver?id=${p.id}`}>
                      {p.fonte}
                      <span className="at-apoio">
                        {quandoVolta(p.volta)}. {p.certa ? "Certa" : "Errada"} na última vez.
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          ) : atual ? (
            <>
              <h3>{quandoVolta(atual.volta)}</h3>
              <div className={`at-corte ${s.enunciado}`}><Enunciado texto={atual.resumo} /></div>
              {atual.figura && <Figura key={atual.id} caminho={atual.figura} />}
              <p className="at-apoio">{atual.fonte}</p>
              <p>{historia(atual)}</p>
              <Link className="at-texto" href={`/resolver?id=${atual.id}`}>Resolver esta</Link>
            </>
          ) : (
            <>
              <h3>Como o mapa funciona</h3>
              <p>Cada questão que você resolve vira um ponto na linha da área dela.</p>
              <p>Se você acerta, ela vai para a direita e volta mais tarde. Se erra, volta no dia seguinte.</p>
            </>
          )}
        </article>
      </div>

      {pontos.length > 0 && (
        <>
          <div className={s.legenda}>
            <span><i className="at-bola" />Certa na última vez</span>
            <span><i className="at-bola" data-errada />Errada na última vez</span>
            {traco.length > 1 && <span><i className={s.risco} />Rota de hoje</span>}
            <button type="button" className="at-texto" aria-expanded={tabela} aria-controls="tabela-mapa" onClick={() => setTabela(!tabela)}>
              {tabela ? "Esconder a tabela" : "Ver em tabela"}
            </button>
          </div>
          <div id="tabela-mapa" className={s.rolagem} hidden={!tabela}>
            <table>
              <thead>
                <tr><th scope="col">Área</th><th scope="col">Certas</th>{COLUNAS.map((c) => <th key={c.nome} scope="col">{c.nome}</th>)}</tr>
              </thead>
              <tbody>
                {areas.map((a) => (
                  <tr key={a.area}>
                    <th scope="row">{a.area}</th>
                    <td>{a.certas} de {a.respostas}</td>
                    {COLUNAS.map((c) => <td key={c.nome}>{pontos.filter((p) => p.area === a.area && c.cabe(p.volta)).length}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      {dica && <div className={s.dica} style={{ left: dica.x, top: dica.y }} aria-hidden="true">{dica.texto}</div>}
    </section>
  );
}

function historia(p: Ponto): string {
  if (p.respondidaHa === null) return p.certa ? "Certa na última vez." : "Errada na última vez.";
  const tempo = p.segundos ? ` em ${tempoPorExtenso(p.segundos)}` : "";
  return `${p.certa ? "Certa" : "Errada"}${tempo}, ${haQuanto(p.respondidaHa)}. ${p.vezes > 1 ? `Você já respondeu ${p.vezes} vezes.` : "Foi a primeira vez."}`;
}

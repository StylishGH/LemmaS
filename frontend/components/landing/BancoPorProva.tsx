"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Enunciado } from "@/components/atlas/Enunciado";
import { Figura } from "@/components/atlas/Figura";
import { corrigirLatex, extrairEnunciadoEAlternativas } from "@/lib/math-parser";
import { fonteDaQuestao } from "@/lib/painel";
import { ASSUNTOS, PROVAS, enderecoBanco, questoes, type DadosVitrine } from "./dados";
import s from "./landing.module.css";

interface Questao {
  id: number;
  banca: string | null;
  ano: number | null;
  enunciado: string;
  figura_path: string | null;
  topico: string | null;
}

const curto = (m: string) => ({ "Probabilidade e Combinatória": "Combinatória", "Polinômios e Complexos": "Polinômios" })[m] || m;

export function BancoPorProva({ provas }: { provas: DadosVitrine["provas"] }) {
  const [prova, setProva] = useState("EEAR");
  const [materia, setMateria] = useState("Geometria Plana");
  const [vez, setVez] = useState(0);
  const [sobre, setSobre] = useState<[string, string] | null>(null);
  const [questao, setQuestao] = useState<(Questao & { de: string }) | null>(null);
  const [falhou, setFalhou] = useState(false);

  const quantas = (p: string, m: string) => provas[p]?.[m] || 0;
  const total = quantas(prova, materia);
  const maior = Math.max(1, ...PROVAS.filter((p) => p !== "Olimpíadas").flatMap((p) => ASSUNTOS.map((m) => quantas(p, m))));
  const [lp, lm] = sobre || [prova, materia];

  useEffect(() => {
    if (!total) return;
    const controle = new AbortController();
    // Uma questão por página: "outra" é a página seguinte, dando a volta no fim
    const pagina = (vez % Math.min(total, 40)) + 1;
    fetch(`/api/questions?${enderecoBanco(prova, materia).split("?")[1]}&limit=1&page=${pagina}`, { signal: controle.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((d) => {
        setQuestao(d.questoes?.[0] ? { ...d.questoes[0], de: `${prova}|${materia}` } : null);
        setFalhou(!d.questoes?.[0]);
      })
      .catch(() => {
        if (!controle.signal.aborted) setFalhou(true);
      });
    return () => controle.abort();
  }, [prova, materia, vez, total]);

  const escolher = (p: string, m: string) => {
    setProva(p);
    setMateria(m);
    setVez(0);
    setFalhou(false);
  };

  const antiga = !falhou && questao !== null && questao.de !== `${prova}|${materia}`;
  const partes = questao ? extrairEnunciadoEAlternativas(questao.enunciado) : null;
  const corpo = partes ? corrigirLatex(partes.corpo).replace(/!\[[^\]]*\]\([^)]*\)/g, " ") : "";
  const figura = questao?.figura_path || /!\[[^\]]*\]\(([^)]*)\)/.exec(partes?.corpo || "")?.[1];

  return (
    <section className={s.banco} id="questoes">
      <h2>Treine para a sua prova.</h2>
      <p className={s.bancoNota}>
        Escolha a prova e o assunto e já resolva uma questão. Quanto maior o círculo, mais questões ali. Olimpíada fica fora da escala, porque são{" "}
        {questoes(ASSUNTOS.reduce((a, m) => a + quantas("Olimpíadas", m), 0))}.
      </p>
      <div className={s.duas}>
        <div>
          <table className={s.matriz} onPointerLeave={() => setSobre(null)}>
            <thead>
              <tr>
                <td />
                {ASSUNTOS.map((m) => (
                  <th key={m} scope="col" data-aceso={m === lm || undefined}>
                    <span>{curto(m)}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {PROVAS.map((p) => (
                <tr key={p} data-olimpiada={p === "Olimpíadas" || undefined}>
                  <th scope="row" data-aceso={p === lp || undefined}>
                    {p}
                  </th>
                  {ASSUNTOS.map((m) => {
                    const n = quantas(p, m);
                    return (
                      <td key={m}>
                        {n > 0 && (
                          <button
                            type="button"
                            aria-label={`${questoes(n)} de ${m}, ${p}`}
                            aria-pressed={p === prova && m === materia}
                            onClick={() => escolher(p, m)}
                            onPointerEnter={() => setSobre([p, m])}
                          >
                            <i style={{ "--s": `${p === "Olimpíadas" ? 16 : Math.max(5, Math.sqrt(n / maior) * 32).toFixed(1)}px` } as React.CSSProperties} />
                          </button>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          <p className={s.matrizLegenda}>{quantas(lp, lm) ? `${questoes(quantas(lp, lm))} de ${lm}, ${lp}` : ""}</p>
          <div className={s.matrizCelular}>
            <label className="at-campo">
              Prova
              <select
                className="at-entrada"
                value={prova}
                onChange={(e) => escolher(e.target.value, quantas(e.target.value, materia) ? materia : ASSUNTOS.find((m) => quantas(e.target.value, m)) || materia)}
              >
                {PROVAS.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </label>
            <label className="at-campo">
              Assunto
              <select className="at-entrada" value={materia} onChange={(e) => escolher(prova, e.target.value)}>
                {ASSUNTOS.filter((m) => quantas(prova, m)).map((m) => (
                  <option key={m} value={m}>
                    {m} ({quantas(prova, m).toLocaleString("pt-BR")})
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {/* Trocou a prova: até a nova chegar, a questão antiga fica apagada e não abre */}
        <article className={s.questao} aria-live="polite" aria-busy={antiga || undefined} inert={antiga}>
          {falhou ? (
            <p>
              Não deu para abrir a questão agora. <Link className="underline underline-offset-4" href={enderecoBanco(prova, materia)}>Ver no banco</Link>
            </p>
          ) : questao && partes ? (
            <>
              <p className={s.questaoTexto}>
                <Enunciado texto={corpo} />
              </p>
              {figura && <Figura key={questao.id} caminho={figura} />}
              {Object.keys(partes.alternativas).length > 0 && (
                <ol>
                  {Object.entries(partes.alternativas).map(([letra, texto]) => (
                    <li key={letra}>
                      <b>{letra}</b>
                      <span>
                        <Enunciado texto={corrigirLatex(texto)} />
                      </span>
                    </li>
                  ))}
                </ol>
              )}
              <p className="at-apoio">{fonteDaQuestao({ banca: questao.banca, ano: questao.ano, topico: questao.topico, materia })}</p>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                <Link className="at-botao" href={`/resolver?id=${questao.id}`}>
                  Resolver esta
                </Link>
                {total > 1 && (
                  <button type="button" className="at-texto" onClick={() => setVez(vez + 1)}>
                    Outra deste encontro
                  </button>
                )}
                <Link className="at-texto" href={enderecoBanco(prova, materia)}>
                  Ver todas
                </Link>
              </div>
            </>
          ) : (
            <p className="at-apoio">Abrindo uma questão.</p>
          )}
        </article>
      </div>
    </section>
  );
}

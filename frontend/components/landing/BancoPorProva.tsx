"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Enunciado } from "@/components/atlas/Enunciado";
import { Figura } from "@/components/atlas/Figura";
import { corrigirLatex, extrairEnunciadoEAlternativas } from "@/lib/math-parser";
import { fonteDaQuestao } from "@/lib/painel";
import { ASSUNTOS, PROVAS, enderecoBanco, numero, type DadosVitrine } from "./dados";
import s from "./landing.module.css";

interface Questao {
  id: number;
  banca: string | null;
  ano: number | null;
  enunciado: string;
  figura_path: string | null;
  topico: string | null;
}

export function BancoPorProva({ provas }: { provas: DadosVitrine["provas"] }) {
  const [prova, setProva] = useState("EEAR");
  const [materia, setMateria] = useState("Geometria Plana");
  const [vez, setVez] = useState(0);
  const [questao, setQuestao] = useState<(Questao & { de: string }) | null>(null);
  const [falhou, setFalhou] = useState(false);

  const quantas = (p: string, m: string) => provas[p]?.[m] || 0;
  const total = quantas(prova, materia);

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
      <div className={s.duas}>
        <div className={s.escolhaProva}>
          <h2>Treine para a sua prova.</h2>
          <fieldset className={s.escolhas} aria-label="Prova">
            {PROVAS.map((p) => (
              <label key={p}>
                <input
                  type="radio"
                  name="prova"
                  checked={p === prova}
                  onChange={() => escolher(p, quantas(p, materia) ? materia : ASSUNTOS.find((m) => quantas(p, m)) || materia)}
                />
                {p}
              </label>
            ))}
          </fieldset>
          <label className="at-campo">
            Assunto
            <select className="at-entrada" value={materia} onChange={(e) => escolher(prova, e.target.value)}>
              {ASSUNTOS.filter((m) => quantas(prova, m)).map((m) => (
                <option key={m} value={m}>
                  {m} ({numero(quantas(prova, m))})
                </option>
              ))}
            </select>
          </label>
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
                    Outra questão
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

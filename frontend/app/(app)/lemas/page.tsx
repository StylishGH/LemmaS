"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { ProsaLema } from "@/components/atlas/ProsaLema";
import f from "@/components/atlas/banco/banco.module.css";
import s from "@/components/atlas/lemas.module.css";
import { Formula } from "@/components/landing/Lema";
import { ASSUNTOS, enderecoBanco, numero } from "@/components/landing/dados";
import { porTopico, procurarLemas, type Lema } from "@/lib/lemas";

export default function LemasPage() {
  const [lemas, setLemas] = useState<Lema[] | null>(null);
  const [falhou, setFalhou] = useState(false);
  const [tentativa, setTentativa] = useState(0);
  const [materia, setMateria] = useState(ASSUNTOS[0]);
  const [busca, setBusca] = useState("");
  const [codigo, setCodigo] = useState<string | null>(null);
  const [semLema, setSemLema] = useState("");
  const [folhaNoCelular, setFolhaNoCelular] = useState(false);
  const folha = useRef<HTMLElement>(null);

  useEffect(() => {
    const controle = new AbortController();
    fetch("/api/lemmas?nomeados=1", { signal: controle.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((d: { lemas: Lema[] }) => {
        // Endereço guardado ou recebido de alguém: /lemas?lema=LEMA-0073 ou ?materia=Trigonometria
        const p = new URLSearchParams(location.search);
        const pedido = d.lemas.find((l) => l.codigo === p.get("lema")?.toUpperCase());
        const assunto = pedido?.materia || p.get("materia");
        if (assunto && ASSUNTOS.includes(assunto)) setMateria(assunto);
        if (pedido) {
          setCodigo(pedido.codigo);
          if (window.matchMedia("(max-width: 760px)").matches) {
            // No celular o link abre a ficha, e o voltar cai na lista em vez de sair do site
            const endereco = location.pathname + location.search;
            window.history.replaceState(window.history.state, "", "/lemas");
            window.history.pushState({ ...window.history.state, folha: true }, "", endereco);
            setFolhaNoCelular(true);
          }
        }
        else setSemLema(p.get("lema")?.toUpperCase().slice(0, 20) ?? "");
        setLemas(d.lemas);
      })
      .catch(() => {
        if (!controle.signal.aborted) setFalhou(true);
      });
    return () => controle.abort();
  }, [tentativa]);

  const contagem = useMemo(() => {
    const soma = new Map<string, number>();
    for (const l of lemas || []) soma.set(l.materia, (soma.get(l.materia) || 0) + 1);
    return soma;
  }, [lemas]);
  const procurando = busca.trim() !== "";
  const visiveis = useMemo(
    () => (lemas ? (procurando ? procurarLemas(lemas, busca) : lemas.filter((l) => l.materia === materia)) : []),
    [lemas, procurando, busca, materia],
  );
  // Na busca o título que bate vem primeiro; fora dela, a lista vira um índice por tópico.
  const grupos = useMemo<[string, Lema[]][]>(() => (procurando ? [["", visiveis.slice(0, 60)]] : porTopico(visiveis)), [procurando, visiveis]);
  const aberto = visiveis.find((l) => l.codigo === codigo) ?? grupos[0]?.[1][0] ?? null;

  const abrir = (l: Lema) => {
    setCodigo(l.codigo);
    setSemLema("");
    folha.current?.scrollTo({ top: 0 });
    const noCelular = window.matchMedia("(max-width: 760px)").matches;
    const endereco = `/lemas?lema=${l.codigo}`;
    if (noCelular && !folhaNoCelular) {
      window.history.pushState({ ...window.history.state, folha: true }, "", endereco);
      setFolhaNoCelular(true);
    } else window.history.replaceState(window.history.state, "", endereco);
  };

  useEffect(() => {
    if (!folhaNoCelular) return;
    const voltar = () => setFolhaNoCelular(false);
    window.addEventListener("popstate", voltar);
    folha.current?.querySelector<HTMLElement>("button")?.focus({ preventScroll: true });
    return () => {
      window.removeEventListener("popstate", voltar);
    };
  }, [folhaNoCelular]);

  return (
    <>
      <div className={s.cabeca}>
        <h1>Lemas</h1>
        <p>Um lema é um resultado pronto que encurta a conta. Aqui você vê a fórmula e, na maior parte deles, quando usar e por que vale.</p>
      </div>
      <div className={s.barra} role="search" aria-label="Procurar lemas">
        <input
          type="search"
          className="at-entrada"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Heron, Girard, congruência"
          aria-label="Procurar um lema"
          autoComplete="off"
        />
        <select
          className="at-entrada"
          aria-label="Matéria"
          value={procurando ? "" : materia}
          onChange={(e) => {
            setMateria(e.target.value);
            setBusca("");
            setCodigo(null);
          }}
        >
          {procurando && <option value="">Todas as matérias</option>}
          {ASSUNTOS.map((m) => (
            <option key={m} value={m}>
              {m}
              {contagem.get(m) ? ` (${numero(contagem.get(m)!)})` : ""}
            </option>
          ))}
        </select>
      </div>

      {falhou ? (
        <div className={f.vazio} role="alert">
          <h2>Não deu para abrir os lemas</h2>
          <button
            type="button"
            className="at-contorno"
            onClick={() => {
              setFalhou(false);
              setTentativa(tentativa + 1);
            }}
          >
            Tentar de novo
          </button>
        </div>
      ) : !lemas ? (
        <div className={f.vazio}>
          <p className="at-apoio">Abrindo o catálogo.</p>
        </div>
      ) : visiveis.length === 0 ? (
        <div className={f.vazio}>
          <h2>Nenhum lema com esse nome</h2>
          <p>Tente uma palavra só, como triângulo ou raiz.</p>
          <button type="button" className="at-contorno" onClick={() => setBusca("")}>
            Limpar a busca
          </button>
        </div>
      ) : (
        <div className={f.mesa}>
          <div className={`${f.coluna} ${s.coluna}`} inert={folhaNoCelular}>
            {semLema && (
              <p className={s.conta} role="status">
                O lema {semLema} ainda não está no catálogo. Procure pelo nome ou escolha um da lista.
              </p>
            )}
            <p className={s.conta} aria-live="polite">
              {numero(visiveis.length)} {visiveis.length === 1 ? "lema" : "lemas"} {procurando ? (visiveis.length === 1 ? "encontrado" : "encontrados") : `de ${materia}`}
              {procurando && visiveis.length > 60 ? ", os 60 primeiros na lista" : ""}
            </p>
            {grupos.map(([topico, itens]) => (
              <section key={topico || "busca"}>
                {topico && (
                  <h2>
                    <ProsaLema texto={topico} />
                  </h2>
                )}
                <ul>
                  {itens.map((l) => (
                    <li key={l.codigo}>
                      <button type="button" aria-current={l === aberto || undefined} onClick={() => abrir(l)}>
                        <ProsaLema texto={l.titulo} />
                        {procurando && <span className="at-apoio">{l.materia}</span>}
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>

          <section ref={folha} className={`${f.folha} ${s.folha}`} data-aberta={folhaNoCelular || undefined} aria-label="Lema aberto">
            {aberto && (
              <>
                <div className={f.folhaTopo}>
                  <button type="button" className={`at-texto ${f.volta}`} onClick={() => window.history.back()}>
                    Voltar à lista
                  </button>
                  <span>
                    {aberto.materia}, <ProsaLema texto={aberto.topico} />
                  </span>
                </div>
                <article className={s.lema}>
                  <h2>
                    <ProsaLema texto={aberto.titulo} />
                  </h2>
                  <Formula key={aberto.codigo} texto={aberto.formula} />
                  {aberto.quando && (
                    <>
                      <h3>Quando usar</h3>
                      <p>
                        <ProsaLema texto={aberto.quando} />
                      </p>
                    </>
                  )}
                  {aberto.porque && (
                    <>
                      <h3>Por que vale</h3>
                      <p>
                        <ProsaLema texto={aberto.porque} />
                      </p>
                    </>
                  )}
                  {!aberto.quando && !aberto.porque && <p className="at-apoio">Deste lema temos só a fórmula por enquanto.</p>}
                  <Link className="at-contorno" href={enderecoBanco(undefined, aberto.materia)}>
                    Questões de {aberto.materia}
                  </Link>
                </article>
              </>
            )}
          </section>
        </div>
      )}
    </>
  );
}

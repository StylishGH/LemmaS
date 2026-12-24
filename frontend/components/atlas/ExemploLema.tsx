"use client";

import { useEffect, useState } from "react";
import { FiguraLema } from "@/components/atlas/FiguraLema";
import s from "@/components/atlas/lemas.module.css";
import { MathText } from "@/components/math/MathDisplay";
import { arquivoDeExemplos, arquivoDeFiguras, colarPontuacao, type Exemplos, type Figura } from "@/lib/exemplos";

const guardados = new Map<string, Promise<unknown>>();

/** Um arquivo por matéria, lido uma vez. Se falhar, a próxima abertura tenta de novo. */
function ler<T>(arquivo: string) {
  let pedido = guardados.get(arquivo);
  if (!pedido) {
    pedido = fetch(arquivo).then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))));
    pedido.catch(() => guardados.delete(arquivo));
    guardados.set(arquivo, pedido);
  }
  return pedido as Promise<T>;
}

interface Props {
  codigo: string;
  materia: string;
  /** Na página do lema o exemplo já vem do servidor, e nada é buscado. */
  pronto?: { exemplo: Exemplos[string]; figura?: Figura };
}

/** Primeiro o problema. A resolução só aparece quando a pessoa pede. */
export function ExemploLema({ codigo, materia, pronto }: Props) {
  const [exemplos, setExemplos] = useState<Exemplos | null>(null);
  const [figuras, setFiguras] = useState<Record<string, Figura> | null>(null);
  const jaVeio = pronto !== undefined;
  const [aberto, setAberto] = useState(false);

  useEffect(() => {
    if (jaVeio) return;
    let vale = true;
    const desenhos = arquivoDeFiguras(materia);
    // Os dois juntos, para a figura não empurrar o texto depois de aparecer. Sem ela, o exemplo continua valendo.
    Promise.all([ler<Exemplos>(arquivoDeExemplos(materia)), desenhos ? ler<Record<string, Figura>>(desenhos).catch(() => null) : null]).then(
      ([e, f]) => {
        if (!vale) return;
        setExemplos(e);
        setFiguras(f);
      },
      () => {},
    );
    return () => {
      vale = false;
    };
  }, [materia, jaVeio]);

  const exemplo = pronto?.exemplo ?? exemplos?.[codigo];
  if (!exemplo) return null;
  const figura = pronto?.figura ?? figuras?.[codigo];
  const [enunciado, resolucao, resposta] = exemplo.map(colarPontuacao);

  return (
    <div className={s.exemplo}>
      <h3>Exemplo</h3>
      <p>
        <MathText text={enunciado} />
      </p>
      {figura && <FiguraLema figura={figura} resolvida={aberto} />}
      <button type="button" className="at-texto" aria-expanded={aberto} onClick={() => setAberto(!aberto)}>
        {aberto ? "Esconder a resolução" : "Ver a resolução"}
      </button>
      <div role="status" hidden={!aberto}>
        <p>
          <MathText text={resolucao} />
        </p>
        <p className="mt-2">
          <b>Resposta:</b> <MathText text={resposta} />
        </p>
        <p className="at-apoio mt-3">Conta conferida em Python.</p>
      </div>
    </div>
  );
}

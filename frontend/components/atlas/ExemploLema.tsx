"use client";

import { useEffect, useState } from "react";
import s from "@/components/atlas/lemas.module.css";
import { MathText } from "@/components/math/MathDisplay";
import { arquivoDeExemplos, colarPontuacao, type Exemplos } from "@/lib/exemplos";

const guardados = new Map<string, Promise<Exemplos>>();

/** Um arquivo por matéria, lido uma vez. Se falhar, a próxima abertura tenta de novo. */
function lerExemplos(materia: string) {
  const arquivo = arquivoDeExemplos(materia);
  let pedido = guardados.get(arquivo);
  if (!pedido) {
    pedido = fetch(arquivo).then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))));
    pedido.catch(() => guardados.delete(arquivo));
    guardados.set(arquivo, pedido);
  }
  return pedido;
}

/** Primeiro o problema. A resolução só aparece quando a pessoa pede. */
export function ExemploLema({ codigo, materia }: { codigo: string; materia: string }) {
  const [exemplos, setExemplos] = useState<Exemplos | null>(null);
  const [aberto, setAberto] = useState(false);

  useEffect(() => {
    let vale = true;
    lerExemplos(materia).then(
      (e) => vale && setExemplos(e),
      () => {},
    );
    return () => {
      vale = false;
    };
  }, [materia]);

  const exemplo = exemplos?.[codigo];
  if (!exemplo) return null;
  const [enunciado, resolucao, resposta] = exemplo.map(colarPontuacao);

  return (
    <div className={s.exemplo}>
      <h3>Exemplo</h3>
      <p>
        <MathText text={enunciado} />
      </p>
      <button type="button" className="at-texto" aria-expanded={aberto} onClick={() => setAberto(!aberto)}>
        {aberto ? "Esconder a resolução" : "Ver a resolução"}
      </button>
      {aberto && (
        <div role="status">
          <p>
            <MathText text={resolucao} />
          </p>
          <p className="mt-2">
            <b>Resposta:</b> <MathText text={resposta} />
          </p>
          <p className="at-apoio mt-3">Exemplo escrito com IA. Um programa refez a conta.</p>
        </div>
      )}
    </div>
  );
}

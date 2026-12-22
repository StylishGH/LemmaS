import { useMemo, useState } from "react";
import type { RecomendacaoBanca, RecomendacaoPedagogica } from "@/lib/pedagogical-engine";
import s from "./perfil.module.css";

interface Props {
  materias: RecomendacaoPedagogica[];
  provas: RecomendacaoBanca[];
  materiasMarcadas: string[];
  provasMarcadas: string[];
  aoMarcarMateria: (nome: string) => void;
  aoMarcarProva: (nome: string) => void;
  aoLimpar: () => void;
}

const FAIXAS = [
  ["prioritaria", "Comece por estas"],
  ["complementar", "Ajudam também"],
  ["futura", "Para depois"],
] as const;

const quantas = (n: number | null, disponivel: boolean) =>
  disponivel && n ? `${n.toLocaleString("pt-BR")} questões` : "ainda sem questões";

/** Matérias e provas do plano, na ordem que o motor pedagógico calcula para o objetivo. */
export function Plano({ materias, provas, materiasMarcadas, provasMarcadas, aoMarcarMateria, aoMarcarProva, aoLimpar }: Props) {
  const [busca, setBusca] = useState("");
  const termo = busca.toLowerCase().trim();
  const marcadas = materiasMarcadas.length + provasMarcadas.length;

  const materiasVisiveis = termo ? materias.filter((m) => `${m.titulo} ${m.descricao ?? ""}`.toLowerCase().includes(termo)) : materias;
  const grupos = useMemo(() => {
    const visiveis = termo ? provas.filter((p) => `${p.label} ${p.categoriaOrigem}`.toLowerCase().includes(termo)) : provas;
    const mapa = new Map<string, RecomendacaoBanca[]>();
    for (const p of visiveis) mapa.set(p.categoriaOrigem, [...(mapa.get(p.categoriaOrigem) ?? []), p]);
    return [...mapa];
  }, [provas, termo]);

  return (
    <section className={s.parte}>
      <div className={s.cabeca}>
        <h2>O meu plano</h2>
        <span className="at-apoio tabular-nums">
          {marcadas === 0 ? "nada marcado" : marcadas === 1 ? "1 item marcado" : `${marcadas} itens marcados`}
        </span>
        {marcadas > 0 && (
          <button type="button" className="at-texto" onClick={aoLimpar}>
            Desmarcar tudo
          </button>
        )}
      </div>
      <p className="mt-1 max-w-[62ch]">A ordem segue o seu objetivo e o que cada matéria pede antes. Só entra no plano o que você marcar.</p>
      <label className="at-campo mt-4 max-w-xl">
        Buscar matéria ou prova
        <input
          type="search"
          className="at-entrada"
          value={busca}
          onChange={(e) => {
            e.stopPropagation();
            setBusca(e.target.value);
          }}
          onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
        />
      </label>

      {FAIXAS.map(([faixa, titulo]) => {
        const itens = materiasVisiveis.filter((m) => m.categoria === faixa);
        if (itens.length === 0) return null;
        const lista = itens.map((m) => (
          <div key={m.topicId} className={s.materia}>
            <label className="at-opcao">
              <input type="checkbox" checked={materiasMarcadas.includes(m.titulo)} onChange={() => aoMarcarMateria(m.titulo)} />
              <span>
                <b>{m.titulo}</b>
                <span>{m.descricao?.replace(/\s*\(Trilha Teórica Planejada\)\.?$/, ".")}</span>
              </span>
              <span className={s.quantas}>{quantas(m.quantidadeQuestoes, m.disponivel)}</span>
            </label>
            <details>
              <summary>Por que nesta ordem</summary>
              <ul>
                {m.motivos.map((motivo) => (
                  <li key={motivo}>{motivo}</li>
                ))}
              </ul>
            </details>
          </div>
        ));
        if (faixa !== "futura") {
          return (
            <div key={faixa} className={s.faixa}>
              <h3>{titulo}</h3>
              {lista}
            </div>
          );
        }
        const jaMarcadas = itens.filter((m) => materiasMarcadas.includes(m.titulo)).length;
        return (
          <details key={faixa} className={`${s.faixa} ${s.dobra}`} open={termo !== ""}>
            <summary>
              <b>{titulo}</b>
              <span>
                {itens.length} {itens.length === 1 ? "matéria" : "matérias"}
                {jaMarcadas > 0 && `, ${jaMarcadas} no plano`}
              </span>
            </summary>
            {lista}
          </details>
        );
      })}

      {grupos.map(([grupo, itens]) => (
        <div key={grupo} className={s.faixa}>
          <h3>{grupo.replace("&", "e")}</h3>
          <div className={s.duas}>
            {itens.map((p) => (
              <label key={p.bancaId} className="at-opcao" title={p.motivos[0]}>
                <input type="checkbox" checked={provasMarcadas.includes(p.label)} onChange={() => aoMarcarProva(p.label)} />
                <span>
                  {p.label}
                  <span className="at-apoio block tabular-nums">{quantas(p.quantidadeQuestoes, p.disponivel)}</span>
                </span>
              </label>
            ))}
          </div>
        </div>
      ))}

      {materiasVisiveis.length === 0 && grupos.length === 0 && <p className="mt-5">Nada com esse nome. Se for um concurso fora da lista, escreva no campo abaixo.</p>}
    </section>
  );
}

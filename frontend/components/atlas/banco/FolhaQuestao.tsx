"use client";

import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import { MathText } from "@/components/math/MathDisplay";
import { gabaritoParaMostrar } from "@/lib/gabarito";
import { extrairEnunciadoEAlternativas, hasImageAlternatives } from "@/lib/math-parser";
import { Figura } from "../Figura";
import { ProsaLema } from "../ProsaLema";
import s from "./banco.module.css";

export interface Question {
  id: number;
  materia: string;
  topico: string;
  subtopico?: string;
  banca?: string;
  ano?: number;
  dificuldade?: number | null;
  tipo: string;
  enunciado: string;
  gabarito: string;
  figura_path?: string | null;
  edicao?: string;
  etapa?: string;
  tipo_material?: string;
  pais?: string;
  categoria_banca?: string;
  tipo_prova?: string;
  fase_nivel?: string;
  solucao?: string | null;
  estrategias_esperadas?: string | string[] | null;
  lema_id?: number | null;
  lema_codigo?: string | null;
  lema_provenance?: string | null;
}

export const ehDiscursiva = (q: Question) => q.tipo?.toLowerCase() === "discursiva" || !!q.gabarito?.toLowerCase().includes("discursiv");
export const nomeDaProva = (q: Pick<Question, "banca" | "ano">) => [q.banca, q.ano].filter(Boolean).join(" ") || "Banco do LemmaS";

export function Dificuldade({ nivel }: { nivel?: number | null }) {
  if (!nivel) return null;
  return (
    <span className={s.dificuldade} role="img" aria-label={`Dificuldade ${nivel} de 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <i key={i} data-cheia={i <= nivel || undefined} />
      ))}
    </span>
  );
}

interface Props {
  q: Question;
  topo: ReactNode;
  naTrilha: boolean;
  aoAlternarTrilha: () => void;
  aoReportar: () => void;
}

/** A questão aberta ao lado da lista. */
export function FolhaQuestao({ q, topo, naTrilha, aoAlternarTrilha, aoReportar }: Props) {
  const [revelado, setRevelado] = useState(false);
  const discursiva = ehDiscursiva(q);
  const { corpo, alternativas } = useMemo(() => extrairEnunciadoEAlternativas(q.enunciado, discursiva), [q.enunciado, discursiva]);
  const letras = Object.entries(alternativas);
  const comImagem = hasImageAlternatives(alternativas);
  const detalhes = [
    [q.materia, q.topico, q.subtopico].filter((x, i, l) => x && l.indexOf(x) === i).join(", "),
    q.dificuldade ? `dificuldade ${q.dificuldade} de 5` : "",
    discursiva ? "discursiva" : "",
    q.fase_nivel && q.fase_nivel !== "Geral" ? q.fase_nivel : "",
    q.tipo_prova && q.tipo_prova !== "Oficial" ? q.tipo_prova : "",
  ].filter(Boolean);

  return (
    <>
      {topo}
      <article className={s.questao}>
        <div className={s.enunciado}>
          <MathText text={corpo} />
        </div>
        {q.figura_path && !corpo.includes("![") && !comImagem && <Figura caminho={q.figura_path} className={s.figura} />}
        {letras.length > 0 && (
          <ol className={s.alternativas} data-imagens={comImagem || undefined}>
            {letras.map(([letra, texto]) => (
              <li key={letra} data-certa={(revelado && letra.toUpperCase() === q.gabarito?.trim().toUpperCase()) || undefined}>
                <b>{letra}</b>
                <MathText text={texto} />
              </li>
            ))}
          </ol>
        )}
        <p className="at-apoio">
          {nomeDaProva(q)}. <ProsaLema texto={detalhes.join(", ")} />.
        </p>
        {revelado && (
          <p className={s.gabarito} role="status">
            Gabarito: <MathText text={gabaritoParaMostrar(q.gabarito) || "sem registro"} />
          </p>
        )}
        <div className={s.miudos}>
          {!discursiva && (
            <button type="button" className="at-texto" aria-expanded={revelado} onClick={() => setRevelado(!revelado)}>
              {revelado ? "Esconder o gabarito" : "Ver o gabarito"}
            </button>
          )}
          <button type="button" className="at-texto" onClick={aoReportar}>
            Avisar de um erro
          </button>
          <span className="at-apoio">#{q.id}</span>
        </div>
      </article>
      <div className={s.acoes}>
        <Link className="at-botao at-curto" href={`/resolver?id=${q.id}`}>
          Resolver
        </Link>
        <button type="button" className="at-texto" aria-pressed={naTrilha} onClick={aoAlternarTrilha}>
          {naTrilha ? "Desmarcar" : "Selecionar"}
        </button>
      </div>
    </>
  );
}

"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import s from "./banco.module.css";

export interface Opcao {
  valor: string;
  nome: string;
  total: number;
}

export interface Grupo {
  titulo?: string;
  opcoes: Opcao[];
  escolhidas: string[];
  alternar: (valor: string) => void;
  /** Campo de busca acima da lista, para listas longas. */
  procurar?: string;
}

export interface Assunto {
  id: string;
  /** Palavra antes da escolha na frase: "de", "sobre", "com". */
  ligacao?: string;
  /** O que aparece na frase quando nada foi escolhido. */
  vazio: string;
  escolhido: string | null;
  grupos: Grupo[];
  topo?: ReactNode;
  limpar: () => void;
}

const semAcento = (t: string) =>
  t
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

function ListaDeOpcoes({ grupo }: { grupo: Grupo }) {
  const [texto, setTexto] = useState("");
  const visiveis = useMemo(() => {
    const busca = semAcento(texto.trim());
    return busca ? grupo.opcoes.filter((o) => semAcento(o.nome).includes(busca)) : grupo.opcoes;
  }, [grupo.opcoes, texto]);

  return (
    <fieldset className={s.grupo}>
      {grupo.titulo && <legend>{grupo.titulo}</legend>}
      {grupo.procurar && grupo.opcoes.length > 10 && (
        <input
          type="search"
          className="at-entrada"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          placeholder={grupo.procurar}
          aria-label={grupo.procurar}
          autoComplete="off"
        />
      )}
      <div className={s.opcoes}>
        {visiveis.map((o) => (
          <label key={o.valor} className="at-opcao">
            <input type="checkbox" checked={grupo.escolhidas.includes(o.valor)} onChange={() => grupo.alternar(o.valor)} />
            <span>{o.nome}</span>
            <span className={s.conta}>{o.total.toLocaleString("pt-BR")}</span>
          </label>
        ))}
        {!visiveis.length && <p className="at-apoio">Nada com esse nome nos filtros de agora.</p>}
      </div>
    </fieldset>
  );
}

/** "Quero questões de ITA sobre Geometria com qualquer dificuldade": cada escolha abre uma lista marcável. */
export function Filtros({ frase, assuntos, children }: { frase: string; assuntos: Assunto[]; children: ReactNode }) {
  const [aberto, setAberto] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const atual = assuntos.find((a) => a.id === aberto);

  useEffect(() => {
    if (!aberto) return;
    const fora = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setAberto(null);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setAberto(null);
      ref.current?.querySelector<HTMLElement>(`[data-filtro="${aberto}"]`)?.focus();
    };
    document.addEventListener("pointerdown", fora);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", fora);
      document.removeEventListener("keydown", esc);
    };
  }, [aberto]);

  return (
    <div className={s.filtros} role="search" aria-label="Filtrar questões">
      <div ref={ref} className={s.frase}>
        <div className="at-frase">
          {frase}{" "}
          {assuntos.map((a) => (
            <span key={a.id}>
              {a.ligacao}{" "}
              <button
                type="button"
                data-filtro={a.id}
                data-escolhido={a.escolhido ? "" : undefined}
                aria-expanded={aberto === a.id}
                aria-controls="painel-de-filtro"
                onClick={() => setAberto(aberto === a.id ? null : a.id)}
              >
                {a.escolhido || a.vazio}
              </button>{" "}
            </span>
          ))}
        </div>
        {atual && (
          <div key={atual.id} id="painel-de-filtro" className={s.painel}>
            {atual.topo}
            <div className={s.grupos}>
              {atual.grupos.map((g, i) => (
                <ListaDeOpcoes key={g.titulo || i} grupo={g} />
              ))}
            </div>
            <div className={s.painelPe}>
              <button type="button" className="at-botao at-curto" onClick={() => setAberto(null)}>
                Pronto
              </button>
              {atual.escolhido && (
                <button type="button" className="at-texto" onClick={atual.limpar}>
                  Limpar esta parte
                </button>
              )}
            </div>
          </div>
        )}
      </div>
      {children}
    </div>
  );
}

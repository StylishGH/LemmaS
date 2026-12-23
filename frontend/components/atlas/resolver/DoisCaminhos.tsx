"use client";

import Link from "next/link";
import { useState } from "react";
import { MathText } from "@/components/math/MathDisplay";
import { LIMITE_PERGUNTA, LIMITE_PERGUNTAS } from "@/lib/apoio-da-questao";
import { pedirCaminhos, perguntarSobre, type Caminhos, type LemaCitado, type TrocaCaminhos } from "@/lib/caminhos";
import { ContaDiverge, SemGabarito } from "./Leitura";
import s from "./resolver.module.css";

export interface RegistroCaminhos {
  caminhos: Caminhos;
  conversa: TrocaCaminhos[];
}

const CAMINHOS = [
  ["porQueFunciona", "Por que funciona"],
  ["atalho", "Atalho de prova"],
] as const;

/** Abre em outra aba: quem está no meio do treino não perde a página nem a conversa. */
const LinkLema = ({ codigo, titulo }: LemaCitado) => (
  <Link href={`/lemas?lema=${encodeURIComponent(codigo)}`} target="_blank">
    <MathText text={titulo || codigo} />
  </Link>
);

/** A mesma questão por dois caminhos, com espaço para perguntar. Só é pedida quando a pessoa clica. */
export function DoisCaminhos({ questaoId, registro, aoSalvar }: { questaoId: number; registro?: RegistroCaminhos; aoSalvar: (r: RegistroCaminhos) => void }) {
  const [qual, setQual] = useState<(typeof CAMINHOS)[number][0]>("porQueFunciona");
  const [pergunta, setPergunta] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");

  const tentar = async (acao: () => Promise<void>) => {
    if (ocupado) return;
    setErro("");
    setOcupado(true);
    try {
      await acao();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não chegou. Tente de novo.");
    } finally {
      setOcupado(false);
    }
  };

  const abrir = () => tentar(async () => aoSalvar({ caminhos: await pedirCaminhos(questaoId), conversa: [] }));

  const perguntar = (e: React.FormEvent) => {
    e.preventDefault();
    const texto = pergunta.trim();
    if (!registro || !texto) return;
    tentar(async () => {
      const resposta = await perguntarSobre(questaoId, texto, registro.conversa, registro.caminhos[qual]);
      aoSalvar({ ...registro, conversa: [...registro.conversa, { pergunta: texto, resposta }] });
      setPergunta("");
    });
  };

  const falha = erro && (
    <p className="at-aviso mt-4" role="alert">
      {erro}
    </p>
  );

  if (!registro) {
    return (
      <section className={s.doisCaminhos} aria-label="Dois caminhos">
        <h3>Dois caminhos</h3>
        <p className="at-apoio">A mesma questão pela ideia e pelo jeito mais rápido. Dá para perguntar sobre os dois.</p>
        <button type="button" className="at-contorno mt-4" disabled={ocupado} onClick={abrir}>
          {ocupado ? "Escrevendo…" : "Ver os dois caminhos"}
        </button>
        <p className="at-apoio mt-3" role="status">
          {ocupado && "Pode levar meio minuto."}
        </p>
        {falha}
      </section>
    );
  }

  const { caminhos, conversa } = registro;
  return (
    <section className={s.doisCaminhos} aria-label="Dois caminhos">
      <h3>Dois caminhos</h3>
      <div className="at-seg" role="radiogroup" aria-label="Qual caminho ler">
        {CAMINHOS.map(([id, nome]) => (
          <label key={id}>
            <input type="radio" name={`caminho-${questaoId}`} checked={qual === id} onChange={() => setQual(id)} />
            {nome}
          </label>
        ))}
      </div>
      {caminhos.diverge && <ContaDiverge />}
      {caminhos.semGabarito && <SemGabarito />}
      <div className={s.dica}>
        <MathText text={caminhos[qual]} />
      </div>
      {caminhos.lemaDaQuestao && (
        <p className={s.fontes}>
          Lema desta questão: <LinkLema {...caminhos.lemaDaQuestao} />
        </p>
      )}
      {caminhos.lemasUsados.length > 0 && (
        <div className={s.fontes}>
          Lemas do banco que a IA usou:
          <ul>
            {caminhos.lemasUsados.map((l) => (
              <li key={l.codigo}>
                <LinkLema {...l} />
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="at-apoio mt-4">Texto escrito por IA. Confira a conta.</p>

      <div aria-live="polite">
        {conversa.map((t, i) => (
          <div key={i} className={s.troca}>
            <b>{t.pergunta}</b>
            <MathText text={t.resposta} />
          </div>
        ))}
      </div>
      {conversa.length < LIMITE_PERGUNTAS ? (
        <form onSubmit={perguntar} className="mt-6 grid justify-items-start gap-3">
          <label className="at-campo w-full">
            Pergunte sobre este caminho
            <textarea className="at-entrada" rows={2} maxLength={LIMITE_PERGUNTA} value={pergunta} onChange={(e) => setPergunta(e.target.value)} placeholder="Ex.: por que dá para dividir por 2 aqui?" />
          </label>
          <button type="submit" className="at-contorno" disabled={ocupado || !pergunta.trim()}>
            {ocupado ? "Escrevendo…" : "Perguntar"}
          </button>
        </form>
      ) : (
        <p className="at-apoio mt-4">Foram {LIMITE_PERGUNTAS} perguntas, o máximo por questão.</p>
      )}
      {falha}
    </section>
  );
}

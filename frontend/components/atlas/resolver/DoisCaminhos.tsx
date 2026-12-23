"use client";

import { useState } from "react";
import { Caminho, LemasUsados, LinkLema, NOMES, type Tipo } from "@/components/atlas/caminhos/Caminho";
import { Conversa } from "@/components/atlas/caminhos/Conversa";
import { pedirCaminhos, type Caminhos, type TrocaCaminhos } from "@/lib/caminhos";
import { ContaDiverge, SemGabarito } from "./Leitura";
import s from "./resolver.module.css";

export interface RegistroCaminhos {
  caminhos: Caminhos;
  conversa: TrocaCaminhos[];
}

/** A mesma questão por dois caminhos, com espaço para perguntar. Só é pedida quando a pessoa clica. */
export function DoisCaminhos({ questaoId, registro, aoSalvar }: { questaoId: number; registro?: RegistroCaminhos; aoSalvar: (r: RegistroCaminhos) => void }) {
  const [qual, setQual] = useState<Tipo>("ideia");
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");

  const abrir = async () => {
    if (ocupado) return;
    setErro("");
    setOcupado(true);
    try {
      aoSalvar({ caminhos: await pedirCaminhos(questaoId), conversa: [] });
    } catch (e) {
      setErro((e instanceof Error && e.message) || "Não chegou. Tente de novo.");
    } finally {
      setOcupado(false);
    }
  };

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
        {erro && (
          <p className="at-aviso mt-4" role="alert">
            {erro}
          </p>
        )}
      </section>
    );
  }

  const { caminhos, conversa } = registro;
  const texto = qual === "ideia" ? caminhos.porQueFunciona : caminhos.atalho;
  return (
    <section className={s.doisCaminhos} aria-label="Dois caminhos">
      <h3>Dois caminhos</h3>
      <div className="at-seg" role="radiogroup" aria-label="Qual caminho ler">
        {(Object.keys(NOMES) as Tipo[]).map((id) => (
          <label key={id}>
            <input type="radio" name={`caminho-${questaoId}`} checked={qual === id} onChange={() => setQual(id)} />
            {NOMES[id]}
          </label>
        ))}
      </div>
      {caminhos.diverge && <ContaDiverge />}
      {caminhos.semGabarito && <SemGabarito />}
      <Caminho tipo={qual} texto={texto} />
      {caminhos.lemaDaQuestao && (
        <p className={s.fontes}>
          Lema desta questão: <LinkLema {...caminhos.lemaDaQuestao} />
        </p>
      )}
      {caminhos.lemasUsados.length > 0 && (
        <div className={s.fontes}>
          <LemasUsados lemas={caminhos.lemasUsados} />
        </div>
      )}
      <p className="at-apoio mt-4">Texto escrito por IA. Confira a conta.</p>

      <Conversa alvo={{ questaoId }} caminho={texto} rotulo="Pergunte sobre este caminho" conversa={conversa} aoResponder={(nova) => aoSalvar({ ...registro, conversa: nova })} />
    </section>
  );
}

"use client";

import { useState } from "react";
import { MathText } from "@/components/math/MathDisplay";
import { LIMITE_PERGUNTA, LIMITE_PERGUNTAS } from "@/lib/apoio-da-questao";
import { perguntarSobre, type Alvo, type TrocaCaminhos } from "@/lib/caminhos";
import s from "./caminhos.module.css";

/** Perguntas sobre o que a pessoa está lendo. Quem usa guarda a conversa. */
export function Conversa({ alvo, caminho, rotulo, conversa, aoResponder }: { alvo: Alvo; caminho: string; rotulo: string; conversa: TrocaCaminhos[]; aoResponder: (conversa: TrocaCaminhos[]) => void }) {
  const [pergunta, setPergunta] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");

  const perguntar = async (e: React.FormEvent) => {
    e.preventDefault();
    const texto = pergunta.trim();
    if (!texto || ocupado) return;
    setErro("");
    setOcupado(true);
    try {
      aoResponder([...conversa, { pergunta: texto, resposta: await perguntarSobre(alvo, texto, conversa, caminho) }]);
      setPergunta("");
    } catch (e) {
      setErro((e instanceof Error && e.message) || "Não chegou. Tente de novo.");
    } finally {
      setOcupado(false);
    }
  };

  return (
    <div className={s.conversa}>
      <div aria-live="polite">
        {conversa.map((t, i) => (
          <div key={i} className={s.troca}>
            <b>{t.pergunta}</b>
            <MathText text={t.resposta} />
          </div>
        ))}
      </div>
      {conversa.length < LIMITE_PERGUNTAS ? (
        <form onSubmit={perguntar}>
          <label className="at-campo w-full">
            {rotulo}
            <textarea className="at-entrada" rows={2} maxLength={LIMITE_PERGUNTA} value={pergunta} onChange={(e) => setPergunta(e.target.value)} placeholder="Ex.: por que dá para dividir por 2 aqui?" />
          </label>
          <button type="submit" className="at-contorno" disabled={ocupado || !pergunta.trim()}>
            {ocupado ? "Escrevendo…" : "Perguntar"}
          </button>
        </form>
      ) : (
        <p className="at-apoio">Foram {LIMITE_PERGUNTAS} perguntas, o máximo por questão.</p>
      )}
      {erro && (
        <p className="at-aviso" role="alert">
          {erro}
        </p>
      )}
    </div>
  );
}

"use client";

import { useState } from "react";
import Link from "next/link";
import { MathText } from "@/components/math/MathDisplay";
import { pedirCaminhos, type Caminhos, type TrocaCaminhos } from "@/lib/caminhos";
import { ContaDiverge, SemGabarito } from "./Leitura";
import s from "./resolver.module.css";

export type RegistroCaminhos = { caminhos: Caminhos; conversa: TrocaCaminhos[] };
export type CacheCaminhos = Record<number, RegistroCaminhos>;

export function DoisCaminhos({ questaoId, registro, aoSalvar }: { questaoId: number; registro?: RegistroCaminhos; aoSalvar: (registro: RegistroCaminhos) => void }) {
  const [selecionado, setSelecionado] = useState<"ideia" | "atalho">("ideia");
  const [pergunta, setPergunta] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const carregar = async () => {
    setErro(""); setOcupado(true);
    try { aoSalvar({ caminhos: await pedirCaminhos(questaoId) as Caminhos, conversa: [] }); }
    catch { setErro("Os caminhos não chegaram. Tente de novo."); }
    finally { setOcupado(false); }
  };
  const perguntar = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!registro || !pergunta.trim() || ocupado || registro.conversa.length >= 6) return;
    setErro(""); setOcupado(true);
    try {
      const caminho = selecionado === "ideia" ? registro.caminhos.porQueFunciona : registro.caminhos.atalho;
      const { resposta } = await pedirCaminhos(questaoId, pergunta.trim(), registro.conversa, caminho.slice(0, 4000)) as { resposta: string };
      aoSalvar({ ...registro, conversa: [...registro.conversa, { pergunta: pergunta.trim(), resposta }] });
      setPergunta("");
    } catch { setErro("A resposta não chegou. Tente de novo."); }
    finally { setOcupado(false); }
  };
  const fontes = registro?.caminhos.fontes;
  return (
    <section className={s.doisCaminhos} aria-label="Dois caminhos">
      <h3>Dois caminhos</h3>
      {!registro && <button type="button" className="at-contorno" disabled={ocupado} onClick={carregar}>Ver dois caminhos</button>}
      {ocupado && <p role="status">Escrevendo a resposta.</p>}
      {erro && <p className="at-aviso" role="alert">{erro}</p>}
      {registro && <>
        {registro.caminhos.diverge && <ContaDiverge />}
        {registro.caminhos.semGabarito && <SemGabarito />}
        <fieldset className={s.segmentado}>
          <legend className="sr-only">Escolha um caminho</legend>
          <label><input type="radio" name={`caminho-${questaoId}`} checked={selecionado === "ideia"} onChange={() => setSelecionado("ideia")} /> <span>Por que funciona</span></label>
          <label><input type="radio" name={`caminho-${questaoId}`} checked={selecionado === "atalho"} onChange={() => setSelecionado("atalho")} /> <span>Atalho de prova</span></label>
        </fieldset>
        <div className={s.textoCaminho}><MathText text={selecionado === "ideia" ? registro.caminhos.porQueFunciona : registro.caminhos.atalho} /></div>
        {fontes && <div className={s.fontesCaminho}>
          {fontes.confirmado && <p>Lema conferido: <Link href={`/lemas?lema=${encodeURIComponent(fontes.confirmado.codigo)}`}>{fontes.confirmado.titulo || fontes.confirmado.codigo}</Link></p>}
          {fontes.lemas.length > 0 && <p>Lemas parecidos: {fontes.lemas.map((l, i) => <span key={l.codigo}>{i > 0 && ", "}<Link href={`/lemas?lema=${encodeURIComponent(l.codigo)}`}>{l.titulo || l.codigo}</Link></span>)}</p>}
          {fontes.questoes.length > 0 && <p>Questões parecidas: {fontes.questoes.map((q, i) => <span key={q.id}>{i > 0 && ", "}<Link href={`/resolver?id=${q.id}`}>Questão {q.id}</Link></span>)}</p>}
        </div>}
        <div aria-live="polite" className={s.conversaCaminho}>{registro.conversa.map((t, i) => <div key={i}><p><b>Você:</b> {t.pergunta}</p><MathText text={t.resposta} /></div>)}</div>
        {registro.conversa.length < 6 ? <form onSubmit={perguntar} className={s.perguntaCaminho}>
          <label htmlFor={`pergunta-caminho-${questaoId}`}>Pergunte sobre este caminho</label>
          <textarea id={`pergunta-caminho-${questaoId}`} className="at-entrada" maxLength={500} value={pergunta} onChange={(event) => setPergunta(event.target.value)} />
          <button className="at-contorno" type="submit" disabled={ocupado || !pergunta.trim()}>Perguntar</button>
        </form> : <p>Você fez as seis perguntas desta questão.</p>}
      </>}
    </section>
  );
}

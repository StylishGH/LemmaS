"use client";

import Link from "next/link";
import { Janela } from "../Janela";
import s from "./resolver.module.css";

const aqui = () => encodeURIComponent(typeof window !== "undefined" ? window.location.pathname + window.location.search : "/resolver");

/** Quem ainda não entrou lê tudo, mas para responder precisa de conta. A sessão também pode cair com a questão aberta. */
export function PedirLogin({ sessaoCaiu = false, aoFechar }: { sessaoCaiu?: boolean; aoFechar: () => void }) {
  if (sessaoCaiu)
    return (
      <Janela titulo="Entre de novo" aoFechar={aoFechar} largura={480}>
        <p className="mt-3">A sua sessão terminou, e esta resposta ainda não foi guardada. Depois de entrar, você volta para esta questão.</p>
        <div className={s.acoesJanela}>
          <Link href={`/login?redirectTo=${aqui()}`} className="at-botao">
            Entrar
          </Link>
          <button type="button" className="at-texto" onClick={aoFechar}>
            Agora não
          </button>
        </div>
      </Janela>
    );
  return (
    <Janela titulo="Entre para continuar" aoFechar={aoFechar} largura={480}>
      <p className="mt-3">Com a conta, a MathAI Engine lê a sua resolução, suas respostas ficam guardadas e cada questão volta na hora certa de revisar. É grátis.</p>
      <div className={s.acoesJanela}>
        <Link href={`/login?redirectTo=${aqui()}`} className="at-botao">
          Entrar
        </Link>
        <Link href={`/login?tab=signup&redirectTo=${aqui()}`} className="at-contorno">
          Criar conta
        </Link>
        <button type="button" className="at-texto" onClick={aoFechar}>
          Continuar só olhando
        </button>
      </div>
    </Janela>
  );
}

interface EntregaProps {
  total: number;
  respondidas: number;
  emBranco: number;
  enviando: boolean;
  aoFechar: () => void;
  aoEntregar: () => void;
}

export function ConfirmarEntrega({ total, respondidas, emBranco, enviando, aoFechar, aoEntregar }: EntregaProps) {
  return (
    <Janela titulo="Entregar a prova?" aoFechar={aoFechar} largura={480} travada={enviando}>
      <p className="mt-3 tabular-nums">
        Você respondeu {respondidas} de {total}.{" "}
        {emBranco > 0
          ? `${emBranco === 1 ? "Uma questão continua" : `${emBranco} questões continuam`} em branco e não ${emBranco === 1 ? "soma" : "somam"} pontos.`
          : "Nenhuma ficou em branco."}
      </p>
      <div className={s.acoesJanela}>
        <button type="button" className="at-botao" onClick={aoEntregar} disabled={enviando}>
          {enviando ? "Corrigindo…" : "Entregar"}
        </button>
        <button type="button" className="at-texto" onClick={aoFechar} disabled={enviando}>
          Voltar à prova
        </button>
      </div>
    </Janela>
  );
}

interface DesistenciaProps {
  carregando: boolean;
  erro: string | null;
  aoFechar: () => void;
  aoDesistir: () => void;
}

export function ConfirmarDesistencia({ carregando, erro, aoFechar, aoDesistir }: DesistenciaProps) {
  return (
    <Janela titulo="Quer mesmo parar aqui?" aoFechar={aoFechar} largura={520} travada={carregando}>
      <p className="mt-3">Você vai ver a resolução completa. Em troca, a questão conta como errada, fecha para resposta neste treino e volta para revisão amanhã.</p>
      {erro && (
        <div role="alert" className="at-aviso mt-4" data-erro>
          <b>A resolução não carregou.</b>
          <p className="[overflow-wrap:anywhere]">{erro}</p>
          <p>Nada foi descontado. Você pode tentar de novo.</p>
        </div>
      )}
      <div className={s.acoesJanela}>
        <button type="button" className="at-botao" onClick={aoFechar} disabled={carregando}>
          Continuar tentando
        </button>
        <button type="button" className="at-texto" onClick={aoDesistir} disabled={carregando}>
          {carregando ? "Buscando a resolução…" : "Desistir e ver a resolução"}
        </button>
      </div>
    </Janela>
  );
}

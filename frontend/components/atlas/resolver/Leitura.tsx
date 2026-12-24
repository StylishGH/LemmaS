import type { ReactNode } from "react";
import { MathText } from "@/components/math/MathDisplay";
import ThoughtLine from "@/components/ui/thought-line";
import s from "./resolver.module.css";

const porcento = (c?: number | string) => (c === undefined ? "" : typeof c === "number" ? `${Math.round(c * 100)}%` : c);

interface Props {
  titulo: string;
  /** Cheio: validado. Meio: em parte. Vazado: não validado. */
  ponto?: "cheio" | "meio" | "vazado";
  modelo?: string;
  confianca?: number | string;
  children: ReactNode;
}

/** O que a IA leu da resolução. Fica sempre assinado, separado do que o aluno escreveu. */
export function Leitura({ titulo, ponto, modelo, confianca, children }: Props) {
  return (
    <section className={s.leitura}>
      <h3>
        {ponto && <i className={s.ponto} data-ponto={ponto} />}
        {titulo}
      </h3>
      {children}
      <p className="at-apoio text-xs">
        <span title={modelo}>Leitura feita por IA</span>
        {confianca !== undefined && `, confiança ${porcento(confianca)}`}. Pode errar: confira com a sua conta.
      </p>
    </section>
  );
}

/** A IA resolveu e não chegou na letra do banco. Dizer isso vale mais que inventar uma conta que feche. */
export function ContaDiverge() {
  return (
    <p className="at-aviso" data-erro>
      A conta da IA não chegou no gabarito do banco. Um dos dois está errado: confira os passos e, se for o gabarito, use Avisar de um erro.
    </p>
  );
}

/** Sem gabarito no banco, a leitura só tem a conta da própria IA para se apoiar. */
export function SemGabarito() {
  return <p className="at-aviso">Esta questão não tem gabarito no banco. A IA fez a conta sozinha e pode ter errado: confira cada passo.</p>;
}

/** Trecho com título dentro de uma leitura. */
export function Trecho({ titulo, texto, lista }: { titulo: string; texto?: string; lista?: string[] }) {
  if (!texto && !lista?.length) return null;
  return (
    <div className={s.trecho}>
      <b>{titulo}</b>
      {texto && <MathText text={texto} />}
      {!!lista?.length && (
        <ul>
          {lista.map((item, i) => (
            <li key={i}>
              <MathText text={item} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function LendoResolucao() {
  return (
    <div className={s.leitura}>
      <ThoughtLine
        working
        label="Lendo a sua resolução…"
        steps={["Passando a sua letra e as fórmulas para texto", "Conferindo se cada passo segue do anterior", "Comparando com o gabarito", "Escrevendo o próximo passo"]}
        fontSize={16}
      />
    </div>
  );
}

export function EscrevendoExplicacao() {
  return (
    <div className="mt-4">
      <ThoughtLine working label="Escrevendo a explicação…" steps={["Procurando os lemas da questão", "Montando o caminho passo a passo", "Escrevendo as fórmulas"]} fontSize={16} />
    </div>
  );
}

export function ExplicacaoNaoChegou() {
  return (
    <p role="alert" className="at-aviso mt-4">
      A explicação não saiu agora. Espere um pouco e peça de novo.
    </p>
  );
}

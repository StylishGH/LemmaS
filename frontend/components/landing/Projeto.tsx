import Link from "next/link";
import type { ReactNode } from "react";
import { ASSUNTOS, enderecoBanco, numero } from "./dados";
import s from "./landing.module.css";

export const REPO = "https://github.com/StylishGH/LemmaS";
/** O plano, as metas e os resultados da classificação das questões. */
export const PROJETO_DADOS = "https://github.com/StylishGH/lemmas-data-science";

/** O caminho de uma questão, na ordem em que acontece. */
const ETAPAS: [string, ReactNode][] = [
  ["Extrair", "PyMuPDF tira texto e figuras das provas em PDF. Olimpíada vem de bases prontas, como a MathNet."],
  ["Limpar", "Pandas e regex separam cada questão. A IA só entra para consertar fórmula quebrada."],
  ["Classificar", "Cada questão recebe prova, matéria, tópico e dificuldade, e vai para o Postgres."],
  [
    "Aproximar",
    <>
      Texto e lemas em comum apontam a próxima questão. Em teste: duas pessoas e três IAs já deram nota às sugestões. <Link href="/sobre/proxima-questao">Ver o teste</Link>
    </>,
  ],
  ["Acompanhar", "Cada resposta vira dado, e o SM-2 calcula o dia em que a questão volta."],
];

export function Projeto({ porAssunto }: { porAssunto: Record<string, number> }) {
  const linhas = ASSUNTOS.map((m) => [m, porAssunto[m] || 0] as const)
    .filter(([, n]) => n > 0)
    .sort((a, b) => b[1] - a[1]);
  const maior = linhas[0]?.[1] || 1;

  return (
    <section className={s.projeto} id="projeto">
      <h2>Também é um projeto de ciência de dados.</h2>
      <ol className={s.etapas}>
        {ETAPAS.map(([nome, texto]) => (
          <li key={nome}>
            <b>{nome}</b>
            {texto}
          </li>
        ))}
      </ol>
      <div className={s.duas}>
        <div>
          <h3>Três coisas que nunca se misturam</h3>
          <dl className={s.separados}>
            <div>
              <dt>O que o aluno fez</dt>
              <dd>Fica guardado como chegou.</dd>
            </div>
            <div>
              <dt>O que a IA achou</dt>
              <dd>É hipótese, com o nome do modelo que escreveu.</dd>
            </div>
            <div>
              <dt>O que foi confirmado</dt>
              <dd>Só vale com gabarito, regra de conta ou uma pessoa.</dd>
            </div>
          </dl>
          <p>Separar os três é o que permite medir se a IA acerta, em vez de confiar nela.</p>
          <div className={s.projetoLinks}>
            <Link className="at-botao" href="/sobre">
              Ver como é feito
            </Link>
            <a className="at-texto" href={PROJETO_DADOS} target="_blank" rel="noreferrer">
              Acompanhar no GitHub
            </a>
          </div>
        </div>
        {linhas.length > 0 && (
          <div>
            <h3>Questões classificadas por matéria</h3>
            <ul className={s.barras}>
              {linhas.map(([m, n]) => (
                <li key={m}>
                  <Link href={enderecoBanco(undefined, m)}>
                    <span>{m}</span>
                    <span>{numero(n)}</span>
                    <i style={{ width: `${Math.max(0.6, (n / maior) * 100)}%` }} />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}

import Link from "next/link";
import { MathText } from "@/components/math/MathDisplay";
import { separarPassos, type LemaCitado } from "@/lib/caminhos";
import s from "./caminhos.module.css";

/** Azul é a ideia, amarelo é o atalho: a mesma cor vale na segunda opinião e no resolver. */
export const NOMES = { ideia: "Por que funciona", atalho: "Atalho de prova" } as const;
export type Tipo = keyof typeof NOMES;

/** Um jeito de resolver, com os passos ligados como paradas de uma rota. */
export function Caminho({ tipo, texto, comTitulo = false }: { tipo: Tipo; texto: string; comTitulo?: boolean }) {
  const passos = separarPassos(texto);
  return (
    <article className={s.caminho} data-tipo={tipo} aria-label={NOMES[tipo]}>
      {comTitulo && <h2>{NOMES[tipo]}</h2>}
      {passos.some((p) => p.titulo) ? (
        <ol className={s.rota}>
          {passos.map((p, i) => (
            <li key={i}>
              {p.titulo && (
                <b>
                  <MathText text={p.titulo} />
                </b>
              )}
              {p.texto && <MathText text={p.texto} />}
            </li>
          ))}
        </ol>
      ) : (
        passos.map((p, i) => <MathText key={i} text={p.texto} />)
      )}
    </article>
  );
}

/** Abre em outra aba: quem está no meio do treino não perde a página nem a conversa. */
export const LinkLema = ({ codigo, titulo }: LemaCitado) => (
  <Link href={`/lemas?lema=${encodeURIComponent(codigo)}`} target="_blank">
    <MathText text={titulo || codigo} />
  </Link>
);

export function LemasUsados({ lemas }: { lemas: LemaCitado[] }) {
  if (!lemas.length) return null;
  return (
    <div className={s.lemas}>
      <p>Lemas do banco que entram na conta:</p>
      <ul>
        {lemas.map((l) => (
          <li key={l.codigo}>
            <LinkLema {...l} />
          </li>
        ))}
      </ul>
    </div>
  );
}

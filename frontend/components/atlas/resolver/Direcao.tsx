"use client";

import { MathText } from "@/components/math/MathDisplay";
import ThoughtLine from "@/components/ui/thought-line";
import { ContaDiverge, SemGabarito } from "./Leitura";
import type { Dica } from "./tipos";
import s from "./resolver.module.css";

const PASSOS = ["Intuição", "Lema", "Primeiro passo", "Destravar"];

export interface DirecaoProps {
  dicas: Dica[];
  /** Próximo nível que será pedido, de 1 a 5. */
  nivel: number;
  desistiu: boolean;
  /** Já respondeu antes de pedir ajuda: abrir a resolução não muda o que ficou guardado. */
  respondida?: boolean;
  carregando: boolean;
  erro: string | null;
  gabarito?: string;
  /** Durante o simulado ninguém ajuda. */
  guardada: boolean;
  aoPedir: () => void;
  aoPular: () => void;
}

export function Agulha({ nivel }: { nivel: number }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <path className={s.agulha} style={{ transform: `rotate(${nivel * 48}deg)` }} d="M12 5.500l2.800 6.500-2.800 6.500-2.800-6.500z" fill="currentColor" stroke="none" />
    </svg>
  );
}

/** As dicas em ordem, ligadas pela rota até a resolução. */
export function Direcao({ dicas, nivel, desistiu, respondida = false, carregando, erro, gabarito, guardada, aoPedir, aoPular }: DirecaoProps) {
  if (guardada) return <p className="at-apoio">Durante o simulado as dicas ficam guardadas. Depois de entregar, você pede a explicação de cada questão.</p>;

  const lida = (n: number) => dicas.filter((d) => d.nivel === n).at(-1);
  const final = lida(5);
  const aberta = desistiu || (respondida && !!final);
  const modelo = dicas.filter((d) => !d.doBanco).at(-1)?.modelo;

  return (
    <>
      <ol className={s.rota} aria-live="polite">
        {PASSOS.map((nome, i) => {
          const dica = lida(i + 1);
          return (
            <li key={nome} data-hint-level={i + 1} data-aberta={!!dica || undefined} data-segue={!!(lida(i + 2) || (i === 3 && aberta)) || undefined}>
              <b>{nome}</b>
              {dica ? (
                <div className={s.dica}>
                  <MathText text={dica.dica} />
                </div>
              ) : (
                !aberta && !respondida && nivel === i + 1 && <p>{i ? "Tente mais um pouco antes da próxima." : "Tente primeiro. Se travar, peça uma direção."}</p>
              )}
            </li>
          );
        })}
        <li data-fim data-hint-level={5} data-aberta={aberta || undefined}>
          <b>Resolução completa</b>
          {aberta ? (
            <>
              {gabarito && (
                <p className={s.gabarito}>
                  Gabarito: <MathText text={gabarito} />
                </p>
              )}
              {final && (
                <div className={s.dica}>
                  {final.diverge && <ContaDiverge />}
                  {final.semReferencia && <SemGabarito />}
                  {final.outraLingua && <p className="at-aviso">A explicação em português não saiu agora. Esta é a resolução original, em outra língua.</p>}
                  <MathText text={final.dica} />
                  {final.doBanco && <p className="at-apoio mt-4 text-xs">Resolução que veio com a questão no banco.</p>}
                </div>
              )}
              {desistiu && <p>A questão contou como errada e volta para revisão amanhã.</p>}
            </>
          ) : (
            <p>{respondida ? "Você já respondeu. Abrir não muda o seu resultado." : "Abrir conta a questão como errada."}</p>
          )}
        </li>
      </ol>

      {modelo && <p className="at-apoio mt-4 text-xs"><span title={modelo}>Dicas escritas por IA.</span> Confira cada passo.</p>}
      {erro && (
        <p role="alert" className="at-aviso mt-4 [overflow-wrap:anywhere]" data-erro>
          {erro}
        </p>
      )}
      {carregando && (
        <div className="mt-4">
          <ThoughtLine working label="Lendo a questão…" steps={["Separando dados e incógnita", "Procurando o lema que se aplica", "Escrevendo a próxima direção"]} fontSize={16} />
        </div>
      )}

      {!aberta && (
        <div className={s.pedir}>
          {nivel === 5 ? (
            <button type="button" className="at-contorno at-largo" onClick={aoPedir} disabled={carregando}>
              Ver a resolução completa
            </button>
          ) : (
            <>
              <button type="button" className="at-contorno at-largo" onClick={aoPedir} disabled={carregando}>
                {nivel === 1 ? "Pedir uma direção" : "Pedir a próxima"}
              </button>
              <button type="button" className="at-texto" onClick={aoPular} disabled={carregando}>
                {respondida ? "Ver a resolução completa" : "Desistir e ver a resolução"}
              </button>
            </>
          )}
        </div>
      )}
    </>
  );
}

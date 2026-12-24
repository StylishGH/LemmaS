import type { ReactNode } from "react";
import { BotaoNoite } from "@/components/atlas/BotaoNoite";
import { Marca } from "@/components/atlas/Marca";
import s from "./entrada.module.css";

const PASSOS = ["Conta", "Sobre você", "Objetivo"];
const XY = [[4, 70], [50, 24], [96, 62]];
const pontos = (n: number) => XY.slice(0, n).map((p) => p.join()).join(" ");

interface Props {
  /** Passo atual do cadastro, de 0 a 2. Sem ele, o caminho não aparece. */
  passo?: number;
  children: ReactNode;
  lado: ReactNode;
}

/** Moldura de login, cadastro e onboarding: o formulário à esquerda, o que muda com ele à direita. */
export function Entrada({ passo, children, lado }: Props) {
  return (
    <div className={s.tela}>
      <header className={s.topo}>
        <Marca href="/landing" rotulo="LemmaS, início" />
        {passo !== undefined && (
          <ol className={s.caminho} aria-label="Seu cadastro">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              <polyline vectorEffect="non-scaling-stroke" points={pontos(3)} />
              <polyline vectorEffect="non-scaling-stroke" className={s.andado} points={pontos(passo + 1)} />
            </svg>
            {PASSOS.map((nome, i) => (
              <li
                key={nome}
                style={{ left: `${XY[i][0]}%`, top: `${XY[i][1]}%` }}
                data-feito={i < passo || undefined}
                aria-current={i === passo ? "step" : undefined}
              >
                <span className="sr-only">{nome}</span>
              </li>
            ))}
          </ol>
        )}
        <BotaoNoite />
      </header>
      <main className={s.corpo}>{children}</main>
      <aside className={s.lado}>{lado}</aside>
    </div>
  );
}

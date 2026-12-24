import Link from "next/link";
import type { ReactNode } from "react";
import { ApoieLemmas } from "./ApoieLemmas";
import { LinksLegais } from "./AvisoCookies";
import { BotaoNoite } from "./BotaoNoite";
import { Marca } from "./Marca";
import s from "./documento.module.css";

interface Props {
  titulo: string;
  resumo: ReactNode;
  children: ReactNode;
}

/** Página de leitura: termos, privacidade e a de como o LemmaS é feito. */
export function Documento({ titulo, resumo, children }: Props) {
  return (
    <div className="at-moldura">
      <header className="at-cabecalho">
        <div>
          <Marca href="/landing" rotulo="LemmaS, início" />
          <Link className="at-texto" href="/" prefetch={false}>
            Voltar ao site
          </Link>
          <BotaoNoite />
        </div>
      </header>
      <main className={s.documento}>
        <h1 className="at-titulo">{titulo}</h1>
        <p className={s.resumo}>{resumo}</p>
        <div className={s.corpo}>{children}</div>
      </main>
      <footer className="at-rodape">
        <LinksLegais />
        <ApoieLemmas />
      </footer>
    </div>
  );
}

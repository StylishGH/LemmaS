"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { BotaoNoite } from "@/components/atlas/BotaoNoite";
import { Marca } from "@/components/atlas/Marca";
import { useUserProfile } from "@/lib/use-user";
import { BancoPorProva } from "./BancoPorProva";
import { Bussola } from "./Bussola";
import { IndiceLemas } from "./IndiceLemas";
import { MapaLemas } from "./MapaLemas";
import { Rotas } from "./Rotas";
import type { DadosVitrine, LemaVitrine } from "./dados";
import s from "./landing.module.css";

const VAZIO: LemaVitrine[] = [];

const DUVIDAS = [
  {
    p: "Preciso criar conta?",
    r: "Não para olhar o banco e testar esta página. Com a conta, que é grátis, suas respostas ficam guardadas, o painel monta as revisões e a ajuda da IA abre.",
  },
  {
    p: "Preciso de tablet ou caneta?",
    r: "Não. Dá para escrever na lousa com o mouse, digitar a resolução ou mandar foto do caderno.",
  },
  {
    p: "O que acontece quando eu peço a resolução inteira?",
    r: "Ela aparece, depois de uma confirmação, e a questão conta como erro para voltar na revisão. As quatro dicas antes dela não contam. Em simulado, a ajuda fica desligada.",
  },
  {
    p: "A IA pode errar?",
    r: "Pode. Confira os passos, compare com o gabarito e avise na própria questão quando achar algo estranho.",
  },
];

export function Landing() {
  const { isAuthenticated } = useUserProfile();
  const [dados, setDados] = useState<DadosVitrine | null>(null);
  const [pedido, setPedido] = useState<LemaVitrine | null>(null);

  useEffect(() => {
    // Endereço antigo da vitrine técnica
    if (/^#(portfolio|tech)$/.test(location.hash)) {
      location.replace("/sobre");
      return;
    }
    fetch("/api/vitrine")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then(setDados)
      .catch((e) => console.warn("Vitrine sem dados do acervo:", e));
  }, []);

  const lemas = dados?.lemas || VAZIO;
  const porAssunto = useMemo(() => {
    const soma: Record<string, number> = {};
    for (const p of Object.values(dados?.provas || {})) for (const [m, n] of Object.entries(p)) soma[m] = (soma[m] || 0) + n;
    return soma;
  }, [dados]);
  const atendido = useCallback(() => setPedido(null), []);

  return (
    <div className={s.pagina}>
      <header className={s.topo}>
        <Marca href="/landing" rotulo="LemmaS, início" />
        <nav aria-label="Nesta página">
          <a href="#questoes">Questões</a>
          <a href="#rotas">Caminhos</a>
          <a href="#lemas">Lemas</a>
          <a href="#ajuda">Como a IA ajuda</a>
        </nav>
        <Link href={isAuthenticated ? "/" : "/login?tab=signin"} className={s.entrar}>
          {isAuthenticated ? "Meu painel" : "Entrar"}
        </Link>
        <BotaoNoite />
      </header>

      <main>
        <MapaLemas lemas={lemas} total={dados?.total ?? null} porAssunto={porAssunto} pedido={pedido} aoAtenderPedido={atendido} />
        {dados && <BancoPorProva provas={dados.provas} />}
        <Rotas />
        <IndiceLemas lemas={lemas} aoAbrir={setPedido} />
        <Bussola />
        <section className={s.duvidas}>
          <h2>Antes de começar</h2>
          <div>
            {DUVIDAS.map((d) => (
              <details key={d.p}>
                <summary>{d.p}</summary>
                <p>{d.r}</p>
              </details>
            ))}
          </div>
        </section>
      </main>

      <footer className={s.rodape}>
        <div>
          <h2>Escolha um ponto.</h2>
          <Link className="at-botao" href="/questoes">
            Escolher uma questão
          </Link>
        </div>
        <nav aria-label="Rodapé">
          <span>© 2026 LemmaS</span>
          <Link href="/questoes">Questões</Link>
          <Link href="/opinioes">Segunda opinião</Link>
          <Link href="/sobre">Como é feito</Link>
          <Link href="/termos">Termos</Link>
          <Link href="/privacidade">Privacidade</Link>
        </nav>
      </footer>
    </div>
  );
}
